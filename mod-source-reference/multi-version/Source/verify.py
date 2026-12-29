import struct,zipfile,re,json,pathlib
root=pathlib.Path(__file__).parent
exec((root/'check.py').read_text().split('for p in sorted')[0])
def refs(data):
 i=8; count=struct.unpack_from('>H',data,i)[0];i+=2; cp=[None]*count; j=1
 while j<count:
  k=data[i];i+=1
  if k==1:
   n=struct.unpack_from('>H',data,i)[0];i+=2;cp[j]=(k,data[i:i+n].decode('utf8','replace'));i+=n
  elif k in (3,4):i+=4
  elif k in (5,6):i+=8;j+=1
  elif k in (7,8,16,19,20):cp[j]=(k,struct.unpack_from('>H',data,i)[0]);i+=2
  elif k in (9,10,11,12,17,18):cp[j]=(k,*struct.unpack_from('>HH',data,i));i+=4
  elif k==15:i+=3
  else:raise ValueError(k)
  j+=1
 for x in cp:
  if x and x[0] in (9,10,11):
   owner=cp[cp[x[1]][1]][1]; _,name,desc=cp[x[2]];name=cp[name][1];desc=cp[desc][1]
   if owner.startswith('net/minecraft/') and name.startswith(('method_','field_')):yield ('f' if x[0]==9 else 'm',owner,name,desc)
def get_refs(path):
 with zipfile.ZipFile(path) as z:
  return {r for n in z.namelist() if n.endswith('.class') for r in refs(z.read(n))}
def index(s):return { (a[0],a[2],a[3]) for a in s if len(a)==4}
b=index(base)
for d in sorted((root/'out/Fabric').iterdir()):
 v=d.name;mp=root/f'{v}.jar' if v in ['1.21','1.21.1'] else root/'mappings'/f'{v}.jar'; target=index(syms(mp))
 for j in sorted(d.glob('*.jar')):
  with zipfile.ZipFile(j) as z:
   assert z.testzip() is None
   assert json.loads(z.read('fabric.mod.json'))['depends']['minecraft']==v
  r=get_refs(j); unknown=[x for x in r if (x[0],x[2],x[3]) not in target]
  new_missing=[x for x in unknown if (x[0],x[2],x[3]) in b]
  print(v,j.name,len(r),'member references;',len(new_missing),'new missing mapped signatures;',len(unknown),'unresolved by mapping table')
  if new_missing:print('  ',new_missing);raise AssertionError('target linkage regression')
