"""Recompute subjective ranks for fixed alternative metrics, keeping content groups together."""
import hashlib
import json
from pathlib import Path
import numpy as np
import scipy
from scipy.stats import spearmanr

root = Path(__file__).resolve().parent.parent
path = root / 'benchmarks/applications/results/quality-variants.json'
raw = path.read_bytes()
data = json.loads(raw)
assert len(data['rows']) == 964
for name, expected in data['source'].items():
    assert hashlib.sha256((root / name).read_bytes()).hexdigest() == expected, name
result = {}
for corpus, expected in [('LIVE', 779), ('IVC', 185)]:
    rows = [r for r in data['rows'] if r['corpus'].startswith(corpus)]
    assert len(rows) == expected
    groups = sorted({r['reference'] for r in rows})
    common = [r for r in rows if all(v is not None for v in r['scores'].values())]
    y = np.array([-r['opinion'] if corpus == 'LIVE' else r['opinion'] for r in common])
    values = {name: np.array([r['scores'][name] for r in common]) for name in data['profiles']}
    scores = {name: float(spearmanr(x, y).statistic) for name, x in values.items()}
    by_group = {name: np.array([i for i, r in enumerate(common) if r['reference'] == name]) for name in groups}
    rng = np.random.default_rng(20261129)
    deltas = {name: [] for name in data['profiles'] if name != 'author'}
    for _ in range(500):
        indices = np.concatenate([by_group[name] for name in rng.choice(groups, len(groups), replace=True)])
        baseline = spearmanr(values['author'][indices], y[indices]).statistic
        for name in deltas:
            value = spearmanr(values[name][indices], y[indices]).statistic - baseline
            if np.isfinite(value):
                deltas[name].append(value)
    result[corpus] = {
        'records': len(rows), 'commonFiniteRecords': len(common), 'contentGroups': len(groups),
        'nonfiniteByProfile': {name: sum(r['scores'][name] is None for r in rows) for name in data['profiles']},
        'spearman': scores,
        'availableSpearman': {name: {'records': sum(r['scores'][name] is not None for r in rows), 'spearman': float(spearmanr([r['scores'][name] for r in rows if r['scores'][name] is not None], [-r['opinion'] if corpus == 'LIVE' else r['opinion'] for r in rows if r['scores'][name] is not None]).statistic)} for name in data['profiles']},
        'pairedContentBootstrapDelta95': {name: [float(v) for v in np.quantile(vs, [.025, .975])] for name, vs in deltas.items()},
    }
out = {'inputSha256': hashlib.sha256(raw).hexdigest(), 'analysisSha256': hashlib.sha256(Path(__file__).read_bytes()).hexdigest(), 'numpy': np.__version__, 'scipy': scipy.__version__, 'protocol': '500 paired source-content bootstrap samples, seed 20261129. Descriptive intervals conditional on these fixed metric choices; not new external confirmation, simultaneous intervals or a human study. Correlations compare a common finite subset and disclose exclusions.', 'results': result}
(root / 'benchmarks/applications/results/quality-analysis.json').write_text(json.dumps(out, indent=2)+'\n')
print(json.dumps(result, indent=2))
