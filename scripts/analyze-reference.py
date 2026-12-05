"""Analyze reference fidelity separately from subjective quality correlations."""
import argparse
import hashlib
import json
from pathlib import Path
import platform
import scipy
from scipy.stats import spearmanr, kendalltau

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--input',type=Path,required=True)
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
raw=args.input.read_bytes()
data=json.loads(raw)
assert len(data['results'])==1167, 'full LIVE/IVC reference run required'
assert data['protocol']['competitors'], 'full competitor accuracy run required'
summary={}
for corpus in ['LIVE','IVC']:
    rows=[r for r in data['results'] if r['corpus'].startswith(corpus) and r['distorted']]
    assert len(rows)==(779 if corpus=='LIVE' else 185)
    opinions=[-r['opinion'] if corpus=='LIVE' else r['opinion'] for r in rows]
    profiles={}
    for profile in ['author']+data['profiles']:
        scores=[r['score'] if profile=='author' else r['scores'][profile] for r in rows]
        profiles[profile]={'pairs':len(rows),'spearman':float(spearmanr(scores,opinions).statistic),
                           'kendallTauB':float(kendalltau(scores,opinions).statistic)}
    summary[corpus]=profiles
out={'source':str(args.input),'sourceSha256':hashlib.sha256(raw).hexdigest(),
     'bundleSha256':data['bundleSha256'],
     'analysisScriptSha256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
     'requirementsSha256':hashlib.sha256((Path(__file__).resolve().parent.parent/'generate/reference-requirements.txt').read_bytes()).hexdigest(),
     'environment':{'python':platform.python_version(),'scipy':scipy.__version__},
     'protocol':{'LIVE':'779 distorted images, 203 published-original records excluded; negate DMOS so higher is better',
                 'IVC':'185 distorted images; MOS higher is better',
                 'rankTies':'scipy average ranks; Kendall tau-b tie correction',
                 'claims':'Descriptive correlations on these data; no significance/superiority claim, no logistic fit, no new subjective experiment.'},
     'referenceFidelity':data['groups'],'opinionCorrelations':summary}
args.output.write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps(summary,indent=2))
