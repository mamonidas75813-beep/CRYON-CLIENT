import sys,zipfile,re,pathlib,json
root=pathlib.Path(__file__).parent
def syms(path):
 t=zipfile.ZipFile(path).read('mappings/mappings.tiny').decode().splitlines(); cmap={x.split('\t')[1]:x.split('\t')[2] for x in t if x.startswith('c\t')}; refs=set(); owner=''
 for l in t:
  p=l.split('\t')
  if p[0]=='c': owner=p[2];refs.add(('c',owner))
  elif p[:2] in (['','f'],['','m']): refs.add((p[1],owner,p[4],re.sub(r'L([^;]+);',lambda m:'L'+cmap.get(m[1],m[1])+';',p[2])))
 return refs
def mod_bytes(path):
 with zipfile.ZipFile(path) as z:
  return b'\n'.join(z.read(n) for n in z.namelist() if n.endswith(('.class','.json')))
base=syms(root/'1.21.1.jar')
mods={p.name:set(re.findall(rb'net/minecraft/class_[0-9]+(?:\$class_[0-9]+)*|(?:method|field)_[0-9]+',mod_bytes(p))) for p in pathlib.Path('current-cryon').glob('*.jar')}
for p in sorted([root/'1.21.jar',*(root/'mappings').glob('*.jar')]):
 try: other=syms(p)
 except Exception as e: print(p.stem,e);continue
 missing=base-other
 print(p.stem,len(missing),[(name.split('-')[0],len({x for x in missing if (x[1] if x[0]=='c' else x[2]).encode() in b})) for name,b in mods.items()])
