import pathlib,zipfile,re,json,struct
root=pathlib.Path(__file__).parent
def mapping(v):
 t=zipfile.ZipFile(root/'maps'/f'{v}.jar').read('mappings/mappings.tiny').decode().splitlines()
 members={};classes={};owner=''
 for l in t:
  p=l.split('\t')
  if p[0]=='c': owner=p[1];classes[owner]=p[2]
  elif p[:2] in (['','m'],['','f']): members[(owner,p[1],p[3],p[2])]=p[4]
 return classes,members
def refs(data):
 i=8; count=struct.unpack_from('>H',data,i)[0];i+=2; cp=[None]*count;j=1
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
   owner=cp[cp[x[1]][1]][1];_,name,desc=cp[x[2]];name=cp[name][1];desc=cp[desc][1]
   if owner.startswith('net/minecraft/') and (name.startswith(('method_','field_','comp_')) or name=='<init>'):yield (owner,'f' if x[0]==9 else 'm',name,desc)
def jarrefs(path):
 with zipfile.ZipFile(path) as z:
  return {r for n in z.namelist() if n.endswith('.class') for r in refs(z.read(n))}
def index(m):return {(k[1],k[2],k[3]):(k[0],n) for k,n in m.items()}
if __name__=='__main__':
 basec,basem=mapping('1.21.1'); bi=index(basem)
 for v in ['1.21.2','1.21.4','1.21.5','1.21.6','1.21.9','1.21.11']:
  c,m=mapping(v);ki=index(m)
  print('\nVERSION',v)
  for jar in sorted((root/'base/Fabric/1.21.1').glob('*.jar')):
   print(jar.name)
   for r in sorted(jarrefs(jar)):
    if r[1:] in ki:continue
    old=bi.get(r[1:]); name=old[1] if old else '?'; owner=old[0] if old else r[0]
    alts=[(k[2],k[3]) for k,n in m.items() if k[0]==owner and (n==name or k[2]==r[2])]
    print(r[2],r[3],basec.get(owner,owner),name,'=>',alts)
