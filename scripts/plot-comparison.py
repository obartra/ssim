"""Render the recorded dense SSIM measurements; requires matplotlib."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root = Path(__file__).resolve().parent.parent
report = json.loads((root / 'docs/benchmarks/comparison-node24.json').read_text())
rows = {row['adapter']: {v['fixture']: v for v in row['results']} for row in report['summary']}
libraries = [('native-dense', 'BlazeDiff native (Rust)', '#8b7ac7'),
             ('ssim-dense', 'SSIM.js candidate', '#126bba'),
             ('blaze-dense', 'BlazeDiff SSIM (JS)', '#8595a5')]
libraries = [row for row in libraries if row[0] in rows]
fixtures = [('noise-256', '256 × 256\nDense changes'),
            ('ui-1024', '1024 × 768\nLocal UI edit'),
            ('ui-1080p', '1920 × 1080\nLocal UI edit')]
plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 10,
                     'svg.fonttype': 'none', 'svg.hashsalt': 'ssim-comparison', 'axes.edgecolor': '#d5dde5'})
fig, axes = plt.subplots(1, 3, figsize=(11.4, 3.6), sharey=True)
for ax, (fixture, title) in zip(axes, fixtures):
    times = [rows[key][fixture]['medianMs'] for key, _, _ in libraries]
    ax.barh(range(len(libraries)), times, color=[color for _, _, color in libraries], height=.52)
    ax.set_yticks(range(len(libraries)), [label for _, label, _ in libraries])
    ax.set_title(title, fontsize=11, weight='bold', pad=14)
    ax.set_xlim(0, max(times) * 1.26)
    ax.set_xlabel('Milliseconds per comparison', fontsize=9, labelpad=8)
    ax.set_axisbelow(True)
    ax.grid(axis='x', color='#e7edf2', linewidth=.6)
    for spine in ['top', 'right', 'left']:
        ax.spines[spine].set_visible(False)
    ax.tick_params(axis='y', length=0)
    for y, time in enumerate(times):
        ax.text(time + max(times)*.035, y, f'{time:.2f}', va='center', fontsize=10)
axes[0].invert_yaxis()
fig.suptitle('Dense box-window SSIM • lower time is better', x=.55, y=.99,
             fontsize=14, weight='bold', color='#162c42')
fig.text(.55, .015, f"{report['environment']['node']} · decoded RGBA · 3 rounds · full resolution · window 11 / stride 1\nOutput types and numerical methods differ; see the comparison report.",
         ha='center', va='bottom', fontsize=8, color='#506377')
fig.tight_layout(rect=[0, .13, 1, .91], w_pad=2)
fig.savefig(root / 'docs/assets/comparison.svg',
            metadata={'Date': report['date'], 'Title': 'Dense SSIM timings: SSIM.js, BlazeDiff JS and native Rust',
                      'Description': 'Full-resolution box-window comparisons on three shared fixtures; lower time is better. Exact methods and raw samples are in docs/Comparison.md.'})
svg = root / 'docs/assets/comparison.svg'
svg.write_text('\n'.join(line.rstrip() for line in svg.read_text().splitlines()) + '\n')
plt.close(fig)
