"""Independent compiled SSIM reference. Called by scientific.mjs; no image I/O timed."""
import argparse
import gc
import hashlib
import json
import math
import platform
import statistics
import time

import numpy as np
import scipy
import skimage
from skimage.metrics import structural_similarity

parser = argparse.ArgumentParser()
parser.add_argument('--worker', choices=['skimage-gaussian', 'skimage-uniform'], required=True)
parser.add_argument('--manifest', required=True)
parser.add_argument('--round', type=int, required=True)
parser.add_argument('--quick', action='store_true')
args = parser.parse_args()
warmups, samples = (3, 5) if args.quick else (8, 12)
manifest = json.load(open(args.manifest, encoding='utf8'))
results = []
seed, sink = 123456789, 0.0
for fixture in manifest:
    width, height = fixture['width'], fixture['height']
    a = np.fromfile(fixture['aFile'], dtype=np.uint8).reshape(height, width, 4)
    b = np.fromfile(fixture['bFile'], dtype=np.uint8).reshape(height, width, 4)
    fingerprint = lambda: hashlib.sha256(a.tobytes() + b.tobytes()).hexdigest()
    assert fingerprint() == fixture['inputSha256']
    gaussian = args.worker == 'skimage-gaussian'

    def gray(image):
        rgb = image[:, :, :3].astype(np.uint16)
        output = ((77 * rgb[:, :, 0] + 150 * rgb[:, :, 1] + 29 * rgb[:, :, 2] + 128) >> 8).astype(np.float64)
        factor = max(1, math.floor(min(width, height) / 256 + 0.5)) if gaussian else 1
        if factor > 1:
            out_h, out_w = math.ceil(height / factor), math.ceil(width / factor)
            pad = factor // 2
            output = np.pad(output, ((pad, max(0, out_h * factor - pad - height)), (pad, max(0, out_w * factor - pad - width))), mode='symmetric')
            output = output[:out_h * factor, :out_w * factor].reshape(out_h, factor, out_w, factor).sum(axis=(1, 3)) * (1 / (factor * factor))
        return output

    def run():
        global seed, sink
        score, local = structural_similarity(gray(a), gray(b), data_range=255, win_size=11,
                                           gaussian_weights=gaussian, sigma=1.5,
                                           use_sample_covariance=False, full=True)
        seed = (seed * 1664525 + 1013904223) & 0xffffffff
        sink += float(score) + float(local.flat[seed % local.size])
        return float(score)

    value = run()
    assert math.isfinite(value)
    for _ in range(warmups):
        run()
    gc.collect()
    start = time.perf_counter_ns()
    run()
    pilot = (time.perf_counter_ns() - start) / 1e6
    batch = max(1, min(32, math.ceil(8 / max(.001, pilot))))
    times = []
    for _ in range(samples):
        start = time.perf_counter_ns()
        for _ in range(batch):
            run()
        times.append((time.perf_counter_ns() - start) / 1e6 / batch)
    assert math.isfinite(sink) and fingerprint() == fixture['inputSha256']
    results.append(dict(fixture=fixture['id'], width=width, height=height,
                        inputSha256=fixture['inputSha256'], value=value, batch=batch,
                        samplesMs=times, medianMs=statistics.median(times)))
print(json.dumps(dict(adapter=args.worker, round=args.round, results=results,
                     environment=dict(python=platform.python_version(), numpy=np.__version__, scipy=scipy.__version__, skimage=skimage.__version__))))
