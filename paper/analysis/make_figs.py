import json, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
plt.rcParams.update({'font.family':'serif','font.size':8.5,'axes.spines.top':False,'axes.spines.right':False,'pdf.fonttype':42})
C={'rules':'#0072B2','model':'#D55E00','hybrid':'#009E73'}
d=json.load(open('analysis/results.json')); P=json.load(open('../src/research/pcos-results.json'))
# Fig: adaptive-analysis trajectory
stages=['Development\n(59 notes)','Blind set 1,\nfirst run (72)','Blind set 1,\nafter fixes','Blind set 2,\nfrozen run (80)','Blind set 2,\nafter probes']
vals={'rules':[66.7,55.8,79.0,79.5,80.2],'model':[76.5,39.6,38.7,33.6,33.6],'hybrid':[89.5,65.0,83.1,80.7,81.4]}
fig,ax=plt.subplots(figsize=(6.4,2.7))
w=0.26
for i,m in enumerate(['rules','model','hybrid']):
    xs=[k+(i-1)*w for k in range(5)]
    b=ax.bar(xs,vals[m],w,color=C[m],label=m)
    for x,v in zip(xs,vals[m]): ax.text(x,v+1,f'{v:.1f}',ha='center',fontsize=6.5)
ax.set_xticks(range(5)); ax.set_xticklabels(stages,fontsize=7.2); ax.set_ylabel('micro-F1 (%)'); ax.set_ylim(0,100)
ax.axvspan(-0.5,0.5,color='#eeeeee',zorder=0); ax.axvspan(1.5,2.5,color='#eeeeee',zorder=0)
ax.text(0,96,'seen while building',ha='center',fontsize=6.5,color='#555'); ax.text(2,96,'errors inspected',ha='center',fontsize=6.5,color='#555')
ax.legend(frameon=False,ncol=3,loc='upper center',bbox_to_anchor=(0.5,1.2),fontsize=7.5)
plt.tight_layout(); plt.savefig('figs/trajectory.pdf'); plt.close()
# Fig: blind2 F1 intervals + paired diff
b=d['bootstrap']['blind2']; h=d['headline']['blind2']
fig,ax=plt.subplots(figsize=(3.1,1.9))
for i,m in enumerate(['rules','model','hybrid']):
    lo,hi=[x*100 for x in b['ci'][m]['f1']]; v=h[m]['f1']*100
    ax.errorbar(v,i,xerr=[[v-lo],[hi-v]],fmt='o',color=C[m],capsize=3,ms=4)
    ax.text(hi+1.5,i,f'{v:.1f} [{lo:.1f}, {hi:.1f}]',va='center',fontsize=6.8)
ax.set_yticks(range(3)); ax.set_yticklabels(['rules','model','hybrid']); ax.set_xlim(0,125); ax.set_xlabel('blind set 2 micro-F1 (%), 95% bootstrap CI'); ax.invert_yaxis()
plt.tight_layout(); plt.savefig('figs/blind2_ci.pdf'); plt.close()
# Fig: ablation
names=[('no-negated','negation blocker off'),('no-asserted-negation-lift','asserted-negation lift off'),('no-other-person','other-person blocker off'),('no-uncertain','uncertainty blocker off'),('no-quoted','quote blocker off'),('no-hypothetical','hypothetical blocker off'),('no-blockers-at-all','all five blockers off')]
fig,ax=plt.subplots(figsize=(6.2,2.6))
base=d['ablation']['none']
for j,(s,col) in enumerate([('blind2:hybrid','#009E73'),('blind1:hybrid','#999999')]):
    ys=[i+(j-0.5)*0.36 for i in range(len(names))]
    dv=[(d['ablation'][k][s]['f1']-base[s]['f1'])*100 for k,_ in names]
    ax.barh(ys,dv,0.34,color=col,label='blind set 2' if j==0 else 'blind set 1')
    for y,v in zip(ys,dv): ax.text(v+(0.2 if v>=0 else -0.2),y,f'{v:+.1f}',va='center',ha='left' if v>=0 else 'right',fontsize=6.5)
ax.set_yticks(range(len(names))); ax.set_yticklabels([n for _,n in names],fontsize=7.5); ax.invert_yaxis(); ax.axvline(0,color='k',lw=0.6)
ax.set_xlabel('change in hybrid micro-F1 (points) when the component is removed'); ax.set_xlim(-12,3.5); ax.legend(frameon=False,fontsize=7,loc='lower left')
plt.tight_layout(); plt.savefig('figs/ablation.pdf'); plt.close()
# Fig: PCOS AUROC
fig,ax=plt.subplots(figsize=(3.2,2.2))
cols={'history':'#56B4E9','labs':'#E69F00','imaging':'#CC79A7'}
for gi,g in enumerate(['all','age25plus','under25']):
    for mi,m in enumerate(['history','labs','imaging']):
        x=P['groups'][g]['models'][m]; y=gi+(mi-1)*0.26
        deg=x['auc95'][0]==x['auc95'][1]
        ax.errorbar(x['auc'],y,xerr=None if deg else [[x['auc']-x['auc95'][0]],[x['auc95'][1]-x['auc']]],fmt='o',color=cols[m],capsize=2,ms=3.5,label=m if gi==0 else None)
ax.set_yticks(range(3)); ax.set_yticklabels(['all (n=135)','25 and over (n=123)','under 25 (n=12)'],fontsize=7); ax.invert_yaxis(); ax.set_xlim(0.65,1.02); ax.set_xlabel('holdout AUROC, 95% bootstrap CI'); 
ax.legend(frameon=False,fontsize=6.5,loc='lower left',bbox_to_anchor=(0.0,0.0)); plt.tight_layout(); plt.savefig('figs/pcos_auc.pdf'); plt.close()
print('figs ok')
