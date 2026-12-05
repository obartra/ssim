"""Plot absolute score errors against the unmodified published reference values."""
import json
from pathlib import Path
import numpy as np
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
root=Path(__file__).resolve().parent.parent
report=json.loads((root/'docs/benchmarks/author-reference-node24.json').read_text())
profiles=[('gaussian','SSIM.js author Gaussian'),('fast-legacy','SSIM.js legacy Gaussian'),('blaze-gaussian','BlazeDiff JS Gaussian'),('native-gaussian','BlazeDiff Rust Gaussian'),('weber-legacy','SSIM.js Weber'),('bezkrovny-legacy','SSIM.js Bezkrovny')]
values=[[max(1e-16,abs(r['scores'][profile]-r['score'])) for r in report['results'] if r['distorted']] for profile,_ in profiles]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'svg.fonttype':'none','svg.hashsalt':'ssim-reference'})
fig,ax=plt.subplots(figsize=(10,4.3))
boxes=ax.boxplot(values,vert=False,tick_labels=[label for _,label in profiles],patch_artist=True,showfliers=True,flierprops={'markersize':2,'alpha':.4},medianprops={'color':'black'})
for patch,color in zip(boxes['boxes'],['#126bba','#9ba8b8','#9ba8b8','#8973bd','#b7c2ce','#b7c2ce']):patch.set_facecolor(color)
ax.set_xscale('log');ax.set_xlim(8e-17,1);ax.set_xticks([1e-16,1e-12,1e-8,1e-4,1]);ax.invert_yaxis()
ax.set_xlabel('Absolute mean-score error against author values (zero shown at 1e-16)')
ax.set_title('Reference fidelity · LIVE + IVC · 964 distorted image pairs',weight='bold')
ax.grid(axis='x',color='#e7edf2');ax.set_axisbelow(True)
for spine in ['top','right']:ax.spines[spine].set_visible(False)
fig.text(.5,.015,'Public pipelines differ in grayscale, scale selection, weights and pooling; this measures reference agreement.',ha='center',fontsize=8,color='#42566d')
fig.tight_layout(rect=[0,.04,1,1])
p=root/'docs/assets/reference-fidelity.svg'
fig.savefig(p,metadata={'Date':report['date'],'Title':'Published SSIM reference agreement','Description':'Absolute mean score errors for 779 LIVE and 185 IVC distorted images; lower error is closer to the published authors values.'})
p.write_text('\n'.join(line.rstrip() for line in p.read_text().splitlines())+'\n')
plt.close(fig)
