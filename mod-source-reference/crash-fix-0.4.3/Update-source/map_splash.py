import pathlib,re,zipfile,json
root=pathlib.Path('deps')
primitive={'void':'V','int':'I','float':'F','boolean':'Z','long':'J','double':'D','byte':'B','short':'S','char':'C'}
for vdir in sorted(root.iterdir()):
 if not vdir.is_dir() or not (vdir/'mapping.txt').exists():continue
 lines=(vdir/'mapping.txt').read_text().splitlines(); obf={}; owner=''
 for l in lines:
  if l and not l.startswith((' ','#')) and l.endswith(':'):
   a,b=l[:-1].split(' -> ');obf[a]=b
 it=zipfile.ZipFile(vdir/'intermediary.jar').read('mappings/mappings.tiny').decode().splitlines()
 ic={p[1]:p[2] for l in it if (p:=l.split('\t'))[0]=='c'}
 im={};owner=''
 for l in it:
  p=l.split('\t')
  if p[0]=='c':owner=p[1]
  elif p[:2] in (['','m'],['','f']):im[owner,p[1],p[3],p[2]]=p[4]
 def desc(s):return '['+desc(s[:-2]) if s.endswith('[]') else primitive.get(s,'L'+obf.get(s,s.replace('.','/'))+';')
 def idesc(d):return re.sub(r'L([^;]+);',lambda m:'L'+ic.get(m[1],m[1])+';',d)
 def cls(n):return ic[obf[n]]
 def members(c,n):
  owner='';out=[]
  for l in lines:
   if not l or l.startswith('#'):continue
   if not l.startswith(' '):owner=l.split(' -> ')[0];continue
   if owner!=c:continue
   ls=re.sub(r'^\d+:\d+:','',l.strip()); d, nm=ls.rsplit(' -> ',1); t, m=d.split(' ',1)
   if '(' in m:
    m,a=re.match(r'([^\(]+)\(([^)]*)\)',m).groups();ds='('+''.join(desc(x) for x in a.split(',') if x)+')'+desc(t);k='m'
   else:ds=desc(t);k='f'
   if m==n:
    name=im.get((obf[c],k,nm,ds),nm)
    out.append((name,idesc(ds),nm,ds))
  return out
 def find(c,n,p=lambda d:True):
  a=[x for x in members(c,n) if p(x[1])]
  assert len(a)==1,(vdir,c,n,a)
  return a[0]
 S='net.minecraft.client.gui.screens.LoadingOverlay'; L=S+'$LogoTexture'; G='net.minecraft.client.gui.GuiGraphics'; N='com.mojang.blaze3d.platform.NativeImage'
 vals={'splash':cls(S),'logo':cls(L),'gui':cls(G),'native':cls(N)}
 for label,c,n,condition in [('render',S,'render',lambda d:d.endswith('IIF)V')),('progress',S,'drawProgressBar',lambda d:True),('load',L,'getTextureImage' if members(L,'getTextureImage') else 'loadContents',lambda d:True),('read',N,'read',lambda d:d.startswith('(Ljava/io/InputStream;)')),('fill',G,'fill',lambda d:d=='(IIIII)V')]:
  name,d,_,_=find(c,n,condition);vals[label]=name;vals[label+'Desc']=d
 # base class direct official fields found via mapper; fps frame hook detects method references from mod.
 (vdir/'splash.tsv').write_text(''.join(f'{k}\t{vv}\n' for k,vv in vals.items()))
 print(vdir.name,vals)
