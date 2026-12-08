import re,sys,json
f,names=sys.argv[1],sys.argv[2].split(',')
x=open(f,encoding='utf-8',errors='ignore').read()
res={}
for m in re.finditer(r'<Sequence ObjectUID="([^"]+)"[^>]*>(.*?)</Sequence>',x,re.S):
    body=m.group(2)
    nm=re.findall(r'<Name>([^<]*)</Name>',body)
    if nm and nm[-1] in names: res.setdefault(nm[-1],[]).append(m.group(1))
print(json.dumps(res))
