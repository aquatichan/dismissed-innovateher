import json
d=json.load(open('analysis/results.json')); P=json.load(open('../src/research/pcos-results.json')); X=json.load(open('analysis/extra.json'))
pc=lambda x:f'{x*100:.1f}'
def w(name,s): open(f'tables/{name}.tex','w').write(s)
H=d['headline']; B=d['bootstrap']
names={'development':'Development (59)','blind1':'Blind set 1, retired (72)','blind2':'Blind set 2, current code (80)'}
# headline
r=[]
for s in ['development','blind1','blind2']:
    for m in ['rules','model','hybrid']:
        x=H[s][m]; lo,hi=B[s]['ci'][m]['f1']
        r.append(f"{names[s] if m=='rules' else ''} & {m} & {x['tp']} & {x['fp']} & {x['fn']} & {pc(x['p'])} & {pc(x['r'])} & {pc(x['f1'])} & [{pc(lo)}, {pc(hi)}] \\\\")
    if s!='blind2': r.append('\\addlinespace')
w('headline',"\\begin{tabular}{@{}llrrrrrrr@{}}\\toprule\nSet (notes) & Mode & TP & FP & FN & P & R & F1 & F1 95\\% CI \\\\\\midrule\n"+'\n'.join(r)+"\n\\bottomrule\\end{tabular}")
# sets description
O=d['overlap']
rows=[]
lab={'development':'Development','blind1':'Blind set 1','blind2':'Blind set 2'}
for s in ['development','blind1','blind2']:
    h=H[s]; o=O[s]
    rows.append(f"{lab[s]} & {h['n']} & {h['positives']} & {h['distractorCases']} & {o['meanTokens']:.1f} & {pc(o['oovTokenRate'])}\\% & {o['medianNearestJaccard']:.2f} & {o['maxNearestJaccard']:.2f} \\\\")
w('sets',"\\begin{tabular}{@{}lrrrrrrr@{}}\\toprule\nSet & Notes & Labels & Empty-label notes & Tokens/note & OOV tokens & Median NN-Jaccard & Max NN-Jaccard \\\\\\midrule\n"+'\n'.join(rows)+"\n\\bottomrule\\end{tabular}")
# ablation
A=d['ablation']; base=A['none']
lbl={'none':'Full extractor','no-negated':'Negation blocker off','no-asserted-negation-lift':'Asserted-negation lift off','no-other-person':'Other-person blocker off','no-uncertain':'Uncertainty blocker off','no-quoted':'Quote blocker off','no-hypothetical':'Hypothetical blocker off','no-relief-polarity-filter':'Relief-polarity filter off','no-blockers-at-all':'All five blockers off'}
rows=[]
for k,v in A.items():
    b2=v['blind2:hybrid']; b1=v['blind1:hybrid']
    if k=='none': rows.append(f"{lbl[k]} & {pc(b2['f1'])} & -- & -- & {b2['distractorEmit']} & {pc(b1['f1'])} & {b1['distractorEmit']} \\\\\\midrule"); continue
    rows.append(f"{lbl[k]} & {pc(b2['f1'])} & {b2['fp']-base['blind2:hybrid']['fp']:+d} & {b2['fn']-base['blind2:hybrid']['fn']:+d} & {b2['distractorEmit']} & {pc(b1['f1'])} & {b1['distractorEmit']} \\\\")
w('ablation',"\\begin{tabular}{@{}lrrrrrr@{}}\\toprule\n & \\multicolumn{4}{c}{Blind set 2 (28 empty-label notes)} & \\multicolumn{2}{c}{Blind set 1 (26)} \\\\\\cmidrule(lr){2-5}\\cmidrule(lr){6-7}\nHybrid variant & F1 & $\\Delta$FP & $\\Delta$FN & Notes with output & F1 & Notes with output \\\\\\midrule\n"+'\n'.join(rows)+"\n\\bottomrule\\end{tabular}")
# category blind2
pcat=d['perCategory']['blind2']; rows=[]
order=['pain','timing','bleeding','bowel','bladder','sex','relief','impact','cycle','androgen']
for k in order:
    r_=pcat[k]['rules']; h_=pcat[k]['hybrid']; m_=pcat[k]['model']
    rows.append(f"{k} & {h_['support']} & {r_['tp']}/{h_['support']} & {m_['tp']}/{h_['support']} & {h_['tp']}/{h_['support']} & {h_['fp']} \\\\")
w('category',"\\begin{tabular}{@{}lrrrrr@{}}\\toprule\nCategory & Labels & Rules recall & Model recall & Hybrid recall & Hybrid FP \\\\\\midrule\n"+'\n'.join(rows)+"\n\\bottomrule\\end{tabular}")
# threshold
T=d['threshold']; rows=[]
for t,v in T.items():
    m=v['blind2:model']; h=v['blind2:hybrid']; hd=v['development:hybrid']
    rows.append(f"{float(t):.2f}{' (shipped)' if t=='0.66' else ''} & {pc(m['p'])} & {pc(m['r'])} & {pc(m['f1'])} & {pc(h['p'])} & {pc(h['r'])} & {pc(h['f1'])} \\\\")
w('threshold',"\\begin{tabular}{@{}lrrrrrr@{}}\\toprule\n & \\multicolumn{3}{c}{Model only} & \\multicolumn{3}{c}{Hybrid} \\\\\\cmidrule(lr){2-4}\\cmidrule(lr){5-7}\nThreshold & P & R & F1 & P & R & F1 \\\\\\midrule\n"+'\n'.join(rows)+"\n\\bottomrule\\end{tabular}")
# pcos
rows=[]
nm={'history':'History proxies (7)','labs':'+ labs (12)','imaging':'+ ultrasound (16)'}
for g,gl in [('all','All'),('age25plus','25 and over'),('under25','Under 25')]:
    for m in ['history','labs','imaging']:
        x=P['groups'][g]['models'][m]
        ci=('degenerate' if x['auc95'][0]==x['auc95'][1] else f"[{x['auc95'][0]:.3f}, {x['auc95'][1]:.3f}]")
        rows.append(f"{gl if m=='history' else ''} & {x['n'] if m=='history' else ''} & {x['positives'] if m=='history' else ''} & {nm[m]} & {x['auc']:.3f} & {ci} & {pc(x['sensitivity'])} & {pc(x['specificity'])} & {x['brier']:.3f} \\\\")
    rows.append('\\addlinespace')
w('pcos',"\\begin{tabular}{@{}lrrlrrrrr@{}}\\toprule\nHoldout group & n & Pos. & Feature set & AUROC & 95\\% CI & Sens. & Spec. & Brier \\\\\\midrule\n"+'\n'.join(rows[:-1])+"\n\\bottomrule\\end{tabular}")
# PPV illustration at base rates for the history model
x=P['groups']['all']['models']['history']; se=x['sensitivity']; sp=x['specificity']
rows=[]
for prev in [0.05,0.125,0.327]:
    ppv=se*prev/(se*prev+(1-sp)*(1-prev)); npv=sp*(1-prev)/(sp*(1-prev)+(1-se)*prev)
    rows.append(f"{prev*100:.1f}\\% & {ppv*100:.1f}\\% & {npv*100:.1f}\\% \\\\")
w('ppv',"\\begin{tabular}{@{}lrr@{}}\\toprule\nAssumed prevalence & PPV & NPV \\\\\\midrule\n"+'\n'.join(rows)+"\n\\bottomrule\\end{tabular}")
json.dump({'ppv_rows':rows,'se':se,'sp':sp},open('analysis/ppv.json','w'))
# error taxonomy blind2 (kind-level FN rows, FP rows)
w('errors',"""\\begin{tabular}{@{}p{6.4cm}rp{6.2cm}@{}}\\toprule
Failure mode (blind set 2, hybrid) & Labels & Example note (abridged) \\\\\\midrule
Negation or past-only cue suppresses a symptom stated in the same clause & 13 & \\emph{the pill didn't fix the pain, still a 7/10$\\dots$} \\\\
Other-person blocker fires when a partner or relative is mentioned nearby & 3 & \\emph{my gf says sex hurts for her$\\dots$ for me $\\dots$ peeing hurts} \\\\
No rule or model match (vocabulary gap) & 6 & \\emph{TTM is so unpredictable, sometimes twice in one month} \\\\
Rule coverage gap with no abstention & 4 & \\emph{soaking a pad every hour$\\dots$ school nurse sent me home} \\\\
\\midrule
\\emph{False positives: third-party or reported wording read as first person} & 3 & \\emph{bestie's cycle is super irregular, she skipped 3 months} \\\\
\\emph{False positives: model fires on benign period mentions} & 2 & \\emph{day 3 of my period, light flow, feeling fine} \\\\
\\bottomrule\\end{tabular}""")
print('tables ok')

# replay table
rows=[json.loads(l) for l in open('analysis/history_raw.jsonl')]
def g(c,flag): 
    r=[x for x in rows if x['commit']==c and x['flag']==flag]; return r[0] if r else None
states=[('cf0615e','Blind set 1 added and run once; first measured numbers'),('6a1c393','Rule and negation edits after inspecting set-1 errors (37-line diff)'),('9d6005e','Blind set 2 frozen and run once'),('b9d011d','Probe-note fixes after the set-2 run; set 2 no longer blind')]
out=[]
for c,desc in states:
    dev=g(c,''); b1=g(c,'--blind-1' if c!='cf0615e' else '--blind'); b2=g(c,'--blind') if c in ('9d6005e','b9d011d') else None
    if c=='6a1c393': b1=g(c,'--blind')
    f=lambda r:('%s / %s'%(pc(r['rules']['f1']),pc(r['hybrid']['f1']))) if r else '--'
    out.append(f"\\texttt{{{c}}} & {desc} & {f(dev)} & {f(b1)} & {f(b2)} \\\\")
w('replay',"\\begin{tabular}{@{}lp{6.2cm}rrr@{}}\\toprule\nCommit & Event & Dev. & Blind 1 & Blind 2 \\\\\\midrule\n"+'\n'.join(out)+"\n\\bottomrule\\end{tabular}")
print('replay ok')
