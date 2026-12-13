import sys, json, urllib.parse, subprocess, time
def q(text, rows=3):
    u='https://api.crossref.org/works?rows=%d&select=DOI,title,author,issued,container-title,type,volume,issue,page,publisher&query.bibliographic=%s'%(rows,urllib.parse.quote(text))
    for a in range(3):
        try:
            r=subprocess.run(['curl','-sS','--max-time','30','-A','literature-check/1.0',u],capture_output=True,text=True)
            return json.loads(r.stdout)['message']['items']
        except Exception as e:
            err=e; time.sleep(2)
    return [{'error':str(err)}]
def doi(d):
    r=subprocess.run(['curl','-sS','--max-time','30','-A','literature-check/1.0','https://api.crossref.org/works/'+d],capture_output=True,text=True)
    try: return [json.loads(r.stdout)['message']]
    except Exception as e: return [{'error':r.stdout[:80]}]
for line in open(sys.argv[1]):
    line=line.strip()
    if not line or line.startswith('#'): continue
    key,_,text=line.partition('|')
    print('##',key.strip(),'::',text.strip())
    for it in (doi(text.strip()[4:]) if text.strip().startswith('doi:') else q(text.strip())):
        if 'error' in it: print('  ERR',it['error']); continue
        au=', '.join((a.get('family','?')+' '+a.get('given','')[:1]) for a in it.get('author',[])[:4])
        print('  -',(it.get('title') or ['?'])[0][:110],'|',au,'|',it.get('issued',{}).get('date-parts',[[None]])[0][0],'|',(it.get('container-title') or [''])[0][:50],'|',it['DOI'])
