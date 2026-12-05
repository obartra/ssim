"""Export unchanged author-published MAT scores to JSON; requires optional SciPy.
Run explicitly with --output. Never rewrites numerical values to match SSIM.js.
"""
import argparse
import hashlib
import json
from pathlib import Path
from scipy.io import loadmat
import xlrd

root = Path(__file__).resolve().parent.parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, required=True)
args = parser.parse_args()
paths = ['assets/ssim/ssim.m', 'generate/LIVE_SSIM_results.mat',
         'assets/ssim/IVC_SSIM_results.mat', 'generate/refnames_all.mat',
         'spec/samples/IVC_SubQualityDB/MOS.xls']
hashes = {p: hashlib.sha256((root/p).read_bytes()).hexdigest() for p in paths}
assert hashes['assets/ssim/ssim.m'] == '7e41e698b918e56a97dc3dc8e26b1ed4800cca33f48971f966086b691434cbe8'
assert hashes['generate/LIVE_SSIM_results.mat'] == '44130e9c21738b12f9fafc59528710bd5bac4083594f7dadef6c5b25f74f0fe4'
assert hashes['assets/ssim/IVC_SSIM_results.mat'] == '2df622c225fdfc864b6be731c8a071aa96e60b09fb1e4f470f2f443d36c5423d'
live = loadmat(root/'generate/LIVE_SSIM_results.mat')
refs = loadmat(root/'generate/refnames_all.mat')['refnames_all'].ravel()
rows, offset = [], 0
for kind, count in [('jp2k',227),('jpeg',233),('wn',174),('gblur',174),('fastfading',174)]:
    for i in range(count):
        index = offset+i
        rows.append({'corpus':'LIVE/'+kind, 'reference':'LIVE/refimgs/'+str(refs[index][0]),
                     'file':f'LIVE/{kind}/img{i+1}.bmp',
                     'score':float(live['LIVE_ssim_all'].ravel()[index]),
                     'opinion':float(live['dmos_all'].ravel()[index]),
                     'distorted':float(live['LIVE_ssim_all'].ravel()[index]) != 1})
    offset += count
ivc = loadmat(root/'assets/ssim/IVC_SSIM_results.mat')
# Sheet2 explicitly names the distortion-major order used in the author MAT file.
# Verify against the independent opinion vector, never against computed SSIM.
sheet = xlrd.open_workbook(root/'spec/samples/IVC_SubQualityDB/MOS.xls').sheet_by_name('Sheet2')
keys, opinions = [], []
types = {'J2000':'j2000','JPEG':'jpeg','Blur':'flou','JPEG_lumi+chr':'jpeg_lumichr','LAR':'lar'}
for row in [2,6,10,14,18]:
    for column in range(1,51,5):
        header = sheet.cell_value(row,column)
        if not header:
            continue
        name, distortion = header.split(' ')
        for i in range(5):
            level = sheet.cell_value(row+1,column+i)
            key = f'{name}_{types[distortion]}_{level}.bmp'
            assert (root/'spec/samples/IVC_SubQualityDB/color'/key).is_file()
            keys.append(key)
            opinions.append(float(sheet.cell_value(row+2,column+i)))
assert len(keys) == len(ivc['IVC_ssim'].ravel()) == 185
assert all(abs(a-b)<0.000051 for a,b in zip(opinions,ivc['mos'].ravel()))
assert set(keys)=={key for key in json.loads((root/'spec/samples/IVC_color.json').read_text()) if '_' in key}
for i, key in enumerate(keys):
    rows.append({'corpus':'IVC', 'reference':'IVC_SubQualityDB/color/'+key.split('_')[0]+'.bmp',
                 'file':'IVC_SubQualityDB/color/'+key,
                 'score':float(ivc['IVC_ssim'].ravel()[i]),
                 'opinion':float(ivc['mos'].ravel()[i]), 'distorted':True})
result = {'sourcePage':'https://ece.uwaterloo.ca/~z70wang/research/ssim/',
          'sourceFiles':hashes,
          'provenance':'Author ssim.m and both score MAT files verified byte-identical to downloads on 2026-11-29. LIVE order follows recompile.m and supplied refnames; IVC distortion-major order comes from MOS.xls Sheet2; every supplied MOS agrees within its rounding precision. Scores exported unchanged.',
          'opinionDirection':{'LIVE':'lower DMOS is better','IVC':'higher MOS is better'},
          'pairs':rows}
args.output.write_text(json.dumps(result,indent=2)+'\n')
print(f'Exported {len(rows)} unmodified author scores to {args.output}')
