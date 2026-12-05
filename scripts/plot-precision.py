"""Plot measured alternative exact configurations; requires matplotlib."""
from pathlib import Path
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

root=Path(__file__).resolve().parent.parent
report=json.loads((root/'benchmarks/precision/results/timing.json').read_text())
rows={p['id']:{r['fixture']:r['medianMs'] for r in p['results']} for p in report['summary']}
items=[('baseline','Study full-map baseline','#929fae'),('workspace','Reusable JavaScript','#5080b7'),('wasm-indexed64','F64 SIMD · number array','#356baf'),('wasm-typed64','F64 SIMD · Float64 map','#214d89'),('wasm-cached-indexed64','Cached F64 SIMD · number array','#5d9a65'),('wasm-cached-typed64','Cached F64 SIMD · Float64 map','#397a45'),('wasm-cached-score64','Cached F64 SIMD · score only','#1d592a')]
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':10,'svg.fonttype':'none','svg.hashsalt':'ssim-precision'})
fig,axes=plt.subplots(1,2,figsize=(12,4.7),sharey=True)
for ax,(fixture,title) in zip(axes,[('noise-256','256 × 256 · dense changes'),('ui-1080p','1920 × 1080 · UI edit')]):
    values=[rows[id][fixture] for id,_,_ in items]
    ax.barh(range(len(items)),values,color=[color for _,_,color in items],height=.62)
    ax.set_yticks(range(len(items)),[label for _,label,_ in items]);ax.set_title(title,weight='bold');ax.set_xlabel('Warm median milliseconds / call')
    ax.set_xlim(0,max(values)*1.2);ax.grid(axis='x',color='#e7edf2');ax.set_axisbelow(True)
    for i,value in enumerate(values):ax.text(value+max(values)*.02,i,f'{value:.2f}',va='center',fontsize=9)
    for spine in ['top','right','left']:ax.spines[spine].set_visible(False)
axes[0].invert_yaxis()
fig.suptitle('Exact-result alternatives · different ownership and reuse contracts',weight='bold',fontsize=13)
fig.text(.5,.02,'Measured complete calls, not additive stages. Cache construction / WASM initialization excluded and reported separately.',ha='center',fontsize=9,color='#42566d')
fig.tight_layout(rect=[0,.05,1,.94])
for ext in ['svg','png']:fig.savefig(root/f'docs/assets/precision-speed.{ext}',dpi=160)
