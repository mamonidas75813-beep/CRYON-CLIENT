import pathlib,zipfile,re
want={
 'net.minecraft.client.Minecraft':['onGameLoadFinished','options','getInstance','isWindowActive','getWindow','getFramerateLimitTracker','getFramerateLimit'],
 'net.minecraft.client.Options':['framerateLimit','enableVsync','save'],
 'net.minecraft.client.OptionInstance':['set','get'],
 'com.mojang.blaze3d.platform.Window':['setFramerateLimit','updateVsync','isIconified'],
 'com.mojang.blaze3d.platform.FramerateLimitTracker':['getFramerateLimit','setFramerateLimit']
}
prims={'void':'V','boolean':'Z','byte':'B','char':'C','short':'S','int':'I','long':'J','float':'F','double':'D'}
def main(v):
 d=pathlib.Path('deps')/v
 mc='net.minecraft.client.Minecraft';opt='net.minecraft.client.Options';inst='net.minecraft.client.OptionInstance';win='com.mojang.blaze3d.platform.Window';tr='com.mojang.blaze3d.platform.FramerateLimitTracker'
 if v.startswith('26.'):
  cookie='net/minecraft/client/'+('GameLoadCookie' if not v.startswith('26.1') else 'Minecraft$GameLoadCookie')
  values=[mc.replace('.','/'),'onGameLoadFinished','(L'+cookie+';)V',opt.replace('.','/'),'options','framerateLimit','enableVsync',inst.replace('.','/'),'set','get','save','getInstance','isWindowActive',win.replace('.','/'),'getWindow','isIconified',tr.replace('.','/'),'getFramerateLimitTracker','setFramerateLimit',tr.replace('.','/'),'getFramerateLimit','updateVsync' if v.startswith('26.1') else '-']
 else:
  lines=(d/'mapping.txt').read_text().splitlines()
  cls={l.split(' -> ')[0]:l.split(' -> ')[1][:-1].replace('.','/') for l in lines if l and not l.startswith((' ','#')) and l.endswith(':') and ' -> ' in l}
  tiny=zipfile.ZipFile(d/'intermediary.jar').read('mappings/mappings.tiny').decode().splitlines();c={};f={};m={};o=None
  for l in tiny:
   p=l.split('\t')
   if p[0]=='c':o=p[1];c[o]=p[2]
   elif len(p)>=5 and p[1] in ('m','f'):(m if p[1]=='m' else f)[o,p[3],p[2]]=p[4]
  def desc(x,obf=True):
   if x.endswith('[]'):return '['+desc(x[:-2],obf)
   if x in prims:return prims[x]
   n=cls.get(x,x.replace('.','/'));return 'L'+(n if obf else c.get(n,n))+';'
  result={};curr=None
  for l in lines:
   if l and not l.startswith((' ','#')) and l.endswith(':'):curr=l.split(' -> ')[0];continue
   if curr not in want or not l.startswith('    ') or ' -> ' not in l:continue
   x,y=l.strip().split(' -> ');x=re.sub(r'^\d+:\d+:','',x)
   if ' ' not in x:continue
   t,rest=x.split(' ',1)
   if '(' in rest:
    name,args=rest.split('(',1);args=args.split(')')[0];args=args.split(',') if args else []
    if name not in want[curr]:continue
    old='('+''.join(desc(a) for a in args)+')'+desc(t);new='('+''.join(desc(a,False) for a in args)+')'+desc(t,False)
    if name=='set' and old!='(Ljava/lang/Object;)V':continue
    if name=='get' and old!='()Ljava/lang/Object;':continue
    result[curr,name]=(m.get((cls[curr],y,old),y),new)
   elif rest in want[curr]:result[curr,rest]=(f[cls[curr],y,desc(t)],desc(t,False))
  def C(k):return c[cls[k]]
  def R(k,n):return result[k,n][0]
  tracker=tr in cls
  values=[C(mc),R(mc,'onGameLoadFinished'),result[mc,'onGameLoadFinished'][1],C(opt),R(mc,'options'),R(opt,'framerateLimit'),R(opt,'enableVsync'),C(inst),R(inst,'set'),R(inst,'get'),R(opt,'save'),R(mc,'getInstance'),R(mc,'isWindowActive'),C(win),R(mc,'getWindow'),result.get((win,'isIconified'),('-',))[0],C(tr) if tracker else C(win),R(mc,'getFramerateLimitTracker') if tracker else R(mc,'getWindow'),R(tr if tracker else win,'setFramerateLimit'),C(tr) if tracker else C(mc),R(tr if tracker else mc,'getFramerateLimit'),R(win,'updateVsync')]
 (d/'fps.tsv').write_text('\t'.join(values)+'\n')
 print(v,values)
for v in sorted(p.name for p in pathlib.Path('base/Fabric').iterdir()):main(v)
