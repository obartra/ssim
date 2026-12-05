"""Render the site's figures from committed per-image evidence (matplotlib required)."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root = Path(__file__).resolve().parents[1]
rows = json.loads((root / 'docs/benchmarks/author-reference-node24.json').read_text())['results']
out = root / 'demo/research-plots'
out.mkdir(exist_ok=True)
plt.rcParams.update({'font.size': 11, 'axes.spines.top': False, 'axes.spines.right': False, 'axes.labelcolor': '#39495b', 'text.color': '#142132', 'svg.fonttype': 'none'})
fig, ax = plt.subplots(figsize=(8, 4.8), layout='constrained')
ax.plot([0,1],[0,1], color='#93a0ad', lw=2, label='Exact agreement')
for dataset, color in [('LIVE','#517b25'),('IVC','#236bb4')]:
    r = [x for x in rows if x['corpus'] == dataset]
    ax.scatter([x['score'] for x in r], [x['scores']['gaussian'] for x in r], s=12, alpha=.45, color=color, label=f'{dataset} ({len(r)} scores)')
ax.set(xlabel='Published author SSIM', ylabel='SSIM.js Gaussian SSIM', xlim=(0,1.02), ylim=(0,1.02))
ax.legend(frameon=False, loc='upper left')
fig.savefig(out/'fidelity.svg'); plt.close(fig)
fig, axes = plt.subplots(1,2,figsize=(10,4.7),layout='constrained')
for ax, dataset, color in zip(axes, ['LIVE','IVC'], ['#517b25','#236bb4']):
    r = [x for x in rows if x['corpus'] == dataset and x['distorted']]
    ax.scatter([x['scores']['gaussian'] for x in r], [(-1 if dataset=='LIVE' else 1)*x['opinion'] for x in r], s=13, alpha=.45, color=color, edgecolors='none')
    ax.set(title=f'{dataset} · {len(r)} distorted images',xlabel='SSIM.js Gaussian SSIM',ylabel='Human quality (−DMOS)' if dataset=='LIVE' else 'Human quality (MOS)')
    ax.grid(alpha=.12)
fig.savefig(out/'opinion.svg');plt.close(fig)
print('Rendered figures from', len(rows), 'published-score records')
