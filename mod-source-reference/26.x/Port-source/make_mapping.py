import zipfile,re,pathlib
root=pathlib.Path(__file__).parent
lines=(root/'1.21.11/mapping.txt').read_text().splitlines()
official={}
for s in lines:
 if s and not s.startswith((' ','#')) and s.endswith(':'):
  a,b=s[:-1].split(' -> ');official[a.replace('.','/')]=b
prim={'void':'V','boolean':'Z','byte':'B','char':'C','short':'S','int':'I','float':'F','long':'J','double':'D'}
def desc(s):
 if s.endswith('[]'):return '['+desc(s[:-2])
 return prim[s] if s in prim else 'L'+official.get(s.replace('.','/'),s.replace('.','/'))+';'
names={};owner=''
for s in lines:
 if not s or s.startswith('#'):continue
 if not s.startswith(' '):
  owner=s[:-1].split(' -> ')[1];continue
 s=re.sub(r'^\d+:\d+:','',s.strip())
 try:
  decl,obf=s.rsplit(' -> ',1);t,name=decl.split(' ',1)
  if '(' in name:
   m=re.match(r'([^\(]+)\(([^)]*)\)',name);n,args=m.groups();d='('+''.join(map(desc,args.split(',')))+ ')' +desc(t) if args else '()'+desc(t);names[(owner,obf,d)]=n
  else:names[(owner,obf,desc(t))]=name
 except ValueError:pass
inter=zipfile.ZipFile(root/'intermediary.jar').read('mappings/mappings.tiny').decode().splitlines()
ic={s.split('\t')[1]:s.split('\t')[2] for s in inter if s.startswith('c\t')}
rev={b:a for a,b in official.items()}
def idesc(d):return re.sub(r'L([^;]+);',lambda m:'L'+ic.get(m[1],m[1])+';',d)
with (root/'mapping.tsv').open('w') as f:
 for o,i in ic.items():
  if o in rev:print('c',i,rev[o],sep='\t',file=f)
 for s in inter:
  p=s.split('\t')
  if p[0]=='c':owner=p[1]
  elif p[:2] in (['','m'],['','f']):
   _,k,d,o,i=p
   n=names.get((owner,o,d))
   if n:print(k,ic[owner],i,idesc(d),n,sep='\t',file=f)
