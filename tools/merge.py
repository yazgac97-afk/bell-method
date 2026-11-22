import json,glob,re
arr=json.load(open('tools/strings.json'))
out={}
for f in sorted(glob.glob('tools/tr*.tsv')):
    for ln in open(f,encoding='utf8').read().split('\n'):
        if not ln.strip(): continue
        p=ln.split('|')
        if p[0]=='K': out[p[1].strip()]=p[2]
        else:
            i=int(p[0]); out[arr[i]['k']]=p[1]
# sanity: placeholder counts
bad=[]
for k,v in out.items():
    kn=len(re.findall(r'\{[ns]\}',k)); 
    if re.search(r'\{\d\}',v):
        mx=max(int(x) for x in re.findall(r'\{(\d)\}',v))
        if mx>kn: bad.append((k,v))
    else:
        vn=len(re.findall(r'\{[ns]\}',v))
        if vn!=kn: bad.append((k,v))
for b in bad: print('PLACEHOLDER MISMATCH:',b)
open('src/i18n_tr.js','w',encoding='utf8').write('// Generated from tools/tr*.tsv by tools/merge.py\nexport const TR = '+json.dumps(out,ensure_ascii=False,indent=0)+';\n')
print(len(out),'entries')
