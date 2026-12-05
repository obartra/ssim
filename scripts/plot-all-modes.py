"""Plot paired automatic-downsampling timings for every algorithm and grayscale mode."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root = Path(__file__).resolve().parent.parent
modes = ['weber', 'fast', 'original', 'bezkrovny']
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 10,
                     'svg.fonttype': 'none', 'svg.hashsalt': 'ssim-all-modes'})
fig, axes = plt.subplots(1, 2, figsize=(10.5, 3.8), sharex=True, sharey=True)
for ax, gray, title in zip(axes, ['integer', 'original'], ['Integer luminance (default)', 'MATLAB-style luminance']):
    rows = [json.loads((root / f'docs/benchmarks/all-modes-{mode}{"-original-gray" if gray == "original" else ""}-node24.json').read_text())['results'][1]['medianMs'] for mode in modes]
    ax.barh([i - .17 for i in range(4)], [r['baseline'] for r in rows], height=.28, color='#9ba8b8', label='Previous local candidate')
    ax.barh([i + .17 for i in range(4)], [r['javascript'] for r in rows], height=.28, color='#126bba', label='Current candidate')
    ax.set_yticks(range(4), modes)
    ax.set_title(title, fontsize=11, weight='bold')
    ax.set_xlabel('Milliseconds per complete comparison')
    ax.set_axisbelow(True)
    ax.grid(axis='x', color='#e7edf2', linewidth=.6)
    for spine in ['top', 'right', 'left']:
        ax.spines[spine].set_visible(False)
    for i, row in enumerate(rows):
        for key, offset in [('baseline', -.17), ('javascript', .17)]:
            ax.text(row[key] + .35, i + offset, f"{row[key]:.2f}", va='center', fontsize=8)
    ax.set_xlim(0, 51)
axes[0].invert_yaxis()
handles, labels = axes[0].get_legend_handles_labels()
fig.legend(handles, labels, loc='lower center', ncol=2, frameon=False)
fig.suptitle('All four SSIM modes · 1024×768 · automatic downsampling', weight='bold', fontsize=13)
fig.tight_layout(rect=[0, .1, 1, .93], w_pad=2)
report = json.loads((root / 'docs/benchmarks/comparison-node24.json').read_text())
fig.savefig(root / 'docs/assets/all-modes.svg', metadata={'Date': report['date'], 'Title': 'Paired all-mode SSIM API timings', 'Description': 'Eight warmups and sixteen rotating measurements, same input dimensions/options; lower time is better. Complete reports in docs/history/All-mode-optimization.md.'})
path = root / 'docs/assets/all-modes.svg'
path.write_text('\n'.join(line.rstrip() for line in path.read_text().splitlines()) + '\n')
plt.close(fig)
