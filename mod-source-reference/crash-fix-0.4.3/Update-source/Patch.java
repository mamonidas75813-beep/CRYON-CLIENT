import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;import static org.objectweb.asm.Opcodes.*;
import java.util.*;import java.io.*;import java.nio.file.*;import java.util.zip.*;
class Patch{
 static final String HUD="dev/cryon/hud/",MENU="dev/cryon/menu/",S=HUD+"core/FpsState",CFG=HUD+"core/Config",CLIENT=HUD+"client/CryonHudClient",B=MENU+"splash/BrandAssets",MIX=MENU+"mixin/",CIR="org/spongepowered/asm/mixin/injection/callback/CallbackInfoReturnable",AN="Lorg/spongepowered/asm/mixin/",IN=AN+"injection/";
 static Map<String,String> map=new HashMap<>();static Map<String,ClassNode> game=new HashMap<>();static Map<String,String> intermediaries=new HashMap<>(),members=new HashMap<>();static String v;static boolean modern;
 static String get(String k){return Objects.requireNonNull(map.get(k),k);}
 static String r(String c){return "L"+c+";";}
 static void require(boolean ok,String msg){if(!ok)throw new AssertionError(msg);}
 static ClassNode read(byte[] b,int flags){ClassNode c=new ClassNode();new ClassReader(b).accept(c,flags);return c;}
 static byte[] write(ClassNode c)throws Exception{ClassWriter w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] b=w.toByteArray();for(var m:read(b,ClassReader.EXPAND_FRAMES).methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(c.name,m);return b;}
 static ClassNode newMixin(String name,String owner){ClassNode c=new ClassNode();c.version=V21;c.name=MIX+name;c.access=ACC_PUBLIC|ACC_ABSTRACT;c.superName="java/lang/Object";AnnotationNode an=new AnnotationNode(AN+"Mixin;");an.values=new ArrayList<>(List.of("targets",List.of(owner.replace('/','.')),"remap",false));c.invisibleAnnotations=new ArrayList<>(List.of(an));return c;}
 static MethodNode method(ClassNode c,int acc,String name,String desc){var m=new MethodNode(acc,name,desc,null,null);c.methods.add(m);return m;}
 static void annotations(MethodNode m,String kind,String method,String target,Integer index,int require){
  var at=new AnnotationNode(IN+"At;");at.values=new ArrayList<>(List.of("value","INVOKE","target",target,"remap",false));
  var an=new AnnotationNode(IN+kind+";");an.values=new ArrayList<>(List.of("method",List.of(method),"at",at,"remap",false,"require",require));if(index!=null)an.values.addAll(List.of("index",index));m.visibleAnnotations=new ArrayList<>(List.of(an));
 }
 static void add(MethodNode m,AbstractInsnNode... ins){for(var i:ins)m.instructions.add(i);}static VarInsnNode a(int i){return new VarInsnNode(ALOAD,i);}static InsnNode op(int i){return new InsnNode(i);}static MethodInsnNode call(int op,String c,String n,String d){return new MethodInsnNode(op,c,n,d,op==INVOKEINTERFACE);}
 static String descObf(String d){var matcher=java.util.regex.Pattern.compile("L([^;]+);").matcher(d);return matcher.replaceAll(x->java.util.regex.Matcher.quoteReplacement("L"+intermediaries.getOrDefault(x.group(1),x.group(1))+";"));}
 static String obf(String o){return intermediaries.getOrDefault(o,o);}
 static String mappedMember(String owner,String name,String desc){if(modern)return name;String key=owner+" "+name+" "+desc;String x=members.get(key);if(x!=null)return x; // inherited overrides
  Set<String> ns=new HashSet<>();for(var e:members.entrySet())if(e.getKey().endsWith(" "+name+" "+desc))ns.add(e.getValue());if(ns.size()==1)return ns.iterator().next();
  return name;
 }
 static MethodNode actualMethod(String owner,String name,String desc){String o=obf(owner),d=descObf(desc),n=mappedMember(owner,name,desc);ClassNode c=game.get(o);require(c!=null,"No class "+o);for(var m:c.methods)if(m.name.equals(n)&&m.desc.equals(d))return m;throw new AssertionError("Missing "+v+" "+owner+" "+name+desc+" -> "+o+" "+n+d);}
 static int verifyInvoke(String owner,String name,String desc,String callOwner,String callName,String callDesc){
  var m=actualMethod(owner,name,desc);int n=0;String co=obf(callOwner),cn=mappedMember(callOwner,callName,callDesc),cd=descObf(callDesc);
  for(var i:m.instructions)if(i instanceof MethodInsnNode x&&x.owner.equals(co)&&x.name.equals(cn)&&x.desc.equals(cd))n++;
  require(n>0,"No invoke "+v+" "+owner+"."+name+" -> "+co+"."+cn+cd);return n;
 }
 static void loadGame()throws Exception{
  var p=Path.of("deps",v);modern=v.startsWith("26.");if(!modern){
   for(String line:Files.readAllLines(p.resolve("splash.tsv"))){String[] z=line.split("\t");map.put(z[0],z[1]);}
   map.put("render","method_25394");map.put("load",get("load").equals("b")?"method_18153":"method_65809");
   try(var z=new ZipFile(p.resolve("intermediary.jar").toFile())){String text=new String(z.getInputStream(z.getEntry("mappings/mappings.tiny")).readAllBytes());String o="";for(String l:text.split("\n")){String[] t=l.split("\t");if(t[0].equals("c")){o=t[2];intermediaries.put(o,t[1]);}}Map<String,String> inv=new HashMap<>();intermediaries.forEach((k,val)->inv.put(val,k));for(String l:text.split("\n")){String[] t=l.split("\t");if(t[0].equals("c"))o=t[2];else if(t.length>=5&&(t[1].equals("m")||t[1].equals("f"))){String d=java.util.regex.Pattern.compile("L([^;]+);").matcher(t[2]).replaceAll(x->java.util.regex.Matcher.quoteReplacement("L"+inv.getOrDefault(x.group(1),x.group(1))+";"));members.put(o+" "+t[4]+" "+d,t[3]);}}}
  }else{
   map.put("splash","net/minecraft/client/gui/screens/LoadingOverlay");map.put("logo",get("splash")+"$LogoTexture");map.put("gui","net/minecraft/client/gui/GuiGraphicsExtractor");map.put("native","com/mojang/blaze3d/platform/NativeImage");map.put("render","extractRenderState");map.put("renderDesc","("+r(get("gui"))+(v.startsWith("26.4")?"":"IIF")+")V");map.put("progress","extractProgressBar");map.put("progressDesc","("+r(get("gui"))+"IIIIF)V");map.put("load","loadContents");map.put("loadDesc","(Lnet/minecraft/server/packs/resources/ResourceManager;)Lnet/minecraft/client/renderer/texture/TextureContents;");map.put("read","read");map.put("readDesc","(Ljava/io/InputStream;)"+r(get("native")));map.put("fill","fill");map.put("fillDesc","(IIIII)V");
  }
  try(var z=new ZipFile(p.resolve("client.jar").toFile())){
   // only load classes needed by generated hooks; FrameLimit verified independently via mapped target names
   Set<String> wanted=new HashSet<>(List.of(obf(get("splash")),obf(get("logo")),obf(get("gui")),obf(get("native")),"net/minecraft/client/renderer/texture/VanillaTextureProvider2d","net/minecraft/client/renderer/texture/TextureContents"));
   for(String o:wanted){var e=z.getEntry(o+".class");if(e!=null)game.put(o,read(z.getInputStream(e).readAllBytes(),ClassReader.SKIP_DEBUG|ClassReader.SKIP_FRAMES));}
  }
 }
 static ClassNode splash(){
  String owner=get("splash"),gui=get("gui"),render=get("render")+get("renderDesc"),prog=get("progress")+get("progressDesc");
  verifyInvoke(owner,get("render"),get("renderDesc"),"java/util/function/IntSupplier","getAsInt","()I");
  int n=verifyInvoke(owner,get("progress"),get("progressDesc"),gui,get("fill"),get("fillDesc"));
  var c=newMixin("CryonSplashPalette",owner);var m=method(c,ACC_PRIVATE,"cryonBackground","(Ljava/util/function/IntSupplier;)I");
  annotations(m,"Redirect",render,"Ljava/util/function/IntSupplier;getAsInt()I",null,1);add(m,new LdcInsnNode(0xff0b1323),op(IRETURN));
  m=method(c,ACC_PRIVATE,"cryonProgressColor","(I)I");annotations(m,"ModifyArg",prog,r(gui)+get("fill")+get("fillDesc"),4,1);add(m,new VarInsnNode(ILOAD,1),new LdcInsnNode(0xff000000),op(IAND),new LdcInsnNode(0x5ce9ff),op(IOR),op(IRETURN));return c;
 }
 static ClassNode logo(){
  String owner=get("logo"),nativeC=get("native");
  if(!v.startsWith("26.4")){
   verifyInvoke(owner,get("load"),get("loadDesc"),nativeC,get("read"),get("readDesc"));
   var c=newMixin("CryonSplashLogo",owner);var m=method(c,ACC_PRIVATE,"cryonLogo",get("readDesc"));
   annotations(m,"Redirect",get("load")+get("loadDesc"),r(nativeC)+get("read")+get("readDesc"),null,1);add(m,a(1),call(INVOKESTATIC,B,"stream","(Ljava/io/InputStream;)Ljava/io/InputStream;"),call(INVOKESTATIC,nativeC,get("read"),get("readDesc")),op(ARETURN));return c;
  }
  String P="net/minecraft/server/packs/resources/ResourceProvider",I="net/minecraft/resources/Identifier",T="net/minecraft/client/renderer/texture/TextureContents",MD="net/minecraft/client/resources/metadata/texture/TextureMetadataSection",V="net/minecraft/client/renderer/texture/VanillaTextureProvider2d";
  String ld="("+r(P)+r(I)+")"+r(T), pd="(Lnet/minecraft/server/packs/resources/ResourceManager;"+r(I)+")"+r(T);
  verifyInvoke(V,"prepareState",pd,T,"load",ld);
  var c=newMixin("CryonSplashLogo",V);var m=method(c,ACC_PRIVATE,"cryonLogo",ld);
  annotations(m,"Redirect","prepareState"+pd,r(T)+"load"+ld,null,1);
  LabelNode fallback=new LabelNode(),original=new LabelNode();
  add(m,a(2),call(INVOKEVIRTUAL,I,"toString","()Ljava/lang/String;"),new LdcInsnNode("minecraft:textures/gui/title/mojangstudios.png"),call(INVOKEVIRTUAL,"java/lang/String","equals","(Ljava/lang/Object;)Z"),new JumpInsnNode(IFEQ,original),op(ACONST_NULL),call(INVOKESTATIC,B,"stream","(Ljava/io/InputStream;)Ljava/io/InputStream;"),new VarInsnNode(ASTORE,3),a(3),new JumpInsnNode(IFNULL,original),a(1),a(2),call(INVOKESTATIC,T,"load",ld),new VarInsnNode(ASTORE,4),a(4),call(INVOKEVIRTUAL,T,"metadata","()"+r(MD)),new VarInsnNode(ASTORE,5),a(4),call(INVOKEVIRTUAL,T,"close","()V"),new TypeInsnNode(NEW,T),op(DUP),a(3),call(INVOKESTATIC,nativeC,get("read"),get("readDesc")),a(5),call(INVOKESPECIAL,T,"<init>","("+r(nativeC)+r(MD)+")V"),op(ARETURN),original,new FrameNode(F_SAME,0,null,0,null),a(1),a(2),call(INVOKESTATIC,T,"load",ld),op(ARETURN));return c;
 }
 static void patchHud(ClassNode c){
  if(c.name.endsWith("/ExtremeFps"))for(var m:c.methods)if(m.name.equals("toggle"))for(var n:m.instructions.toArray())if(n instanceof MethodInsnNode x&&x.owner.equals(HUD+"core/BoostProfile")&&List.of("enable","disable").contains(x.name)){InsnList l=new InsnList();l.add(op(x.name.equals("enable")?ICONST_1:ICONST_0));l.add(call(INVOKESTATIC,S,"set","(Z)V"));m.instructions.insert(x,l);}
  if(!c.name.endsWith("/FrameLimitMixin"))return;
  for(var m:c.methods)if(m.name.equals("cryonBackgroundCap")){
   MethodInsnNode mc=null,focus=null;for(var n:m.instructions)if(n instanceof MethodInsnNode x){if((x.name.equals("method_1551")||x.name.equals("getInstance"))&&x.desc.startsWith("()Lnet/minecraft/"))mc=x;else if(x.name.equals("method_1569")||x.name.equals("isWindowActive"))focus=x;}
   require(mc!=null&&focus!=null,"Cannot locate original focus check "+v);
   String mcOwner=mc.owner,world=modern?"level":"field_1687",worldDesc=modern?"Lnet/minecraft/client/multiplayer/ClientLevel;":"Lnet/minecraft/class_638;";
   m.instructions.clear();m.tryCatchBlocks.clear();m.localVariables=null;m.visibleLocalVariableAnnotations=null;m.invisibleLocalVariableAnnotations=null;
   // Store raw native limit. Only write a callback value when changed.
   LabelNode noWorld=new LabelNode(),worldDone=new LabelNode(),done=new LabelNode();
   add(m,a(1),call(INVOKEVIRTUAL,CIR,"getReturnValueI","()I"),new VarInsnNode(ISTORE,2),new VarInsnNode(ILOAD,2),call(INVOKESTATIC,mc.owner,mc.name,mc.desc),call(INVOKEVIRTUAL,focus.owner,focus.name,focus.desc),call(INVOKESTATIC,mc.owner,mc.name,mc.desc),new FieldInsnNode(GETFIELD,mcOwner,world,worldDesc),new JumpInsnNode(IFNULL,noWorld),op(ICONST_1),new JumpInsnNode(GOTO,worldDone),noWorld,new FrameNode(F_FULL,3,new Object[]{c.name,CIR,INTEGER},2,new Object[]{INTEGER,INTEGER}),op(ICONST_0),worldDone,new FrameNode(F_FULL,3,new Object[]{c.name,CIR,INTEGER},3,new Object[]{INTEGER,INTEGER,INTEGER}),new FieldInsnNode(GETSTATIC,CLIENT,"CFG",r(CFG)),call(INVOKESTATIC,S,"limit","(IZZ"+r(CFG)+")I"),new VarInsnNode(ISTORE,3),new VarInsnNode(ILOAD,3),new VarInsnNode(ILOAD,2),new JumpInsnNode(IF_ICMPEQ,done),a(1),new VarInsnNode(ILOAD,3),call(INVOKESTATIC,"java/lang/Integer","valueOf","(I)Ljava/lang/Integer;"),call(INVOKEVIRTUAL,CIR,"setReturnValue","(Ljava/lang/Object;)V"),done,new FrameNode(F_FULL,4,new Object[]{c.name,CIR,INTEGER,INTEGER},0,null),op(RETURN));
  }
 }
 static void put(ZipOutputStream z,String n,byte[] b)throws Exception{z.putNextEntry(new ZipEntry(n));z.write(b);z.closeEntry();}
 public static void main(String[] args)throws Exception{
  v=args[0];loadGame();boolean hud=args[1].contains("CryonHUD");var in=Path.of(args[1]);var out=Path.of(args[2]);
  try(var z=new ZipFile(in.toFile());var o=new ZipOutputStream(Files.newOutputStream(out))){
   for(var e:z.stream().toList())if(!e.isDirectory()){String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
    if(hud&&(n.endsWith("/ExtremeFps.class")||n.endsWith("/FrameLimitMixin.class"))){var c=read(b,ClassReader.EXPAND_FRAMES);patchHud(c);b=write(c);}
    if(n.equals("fabric.mod.json"))b=new String(b).replace(hud?"\"0.4.0\"":"\"0.2.0\"",hud?"\"0.4.1\"":"\"0.2.1\"").getBytes();
    if(!hud&&n.equals("cryonmenu.mixins.json"))b=new String(b).replaceFirst("\"client\"\\s*:\\s*\\[","\"client\": [\"CryonSplashPalette\",\"CryonSplashLogo\",").getBytes();
    put(o,n,b);
   }
   if(hud)put(o,S+".class",Files.readAllBytes(Path.of("helperclasses",S+".class")));
   else{for(var c:List.of(splash(),logo()))put(o,c.name+".class",write(c));put(o,B+".class",Files.readAllBytes(Path.of("helperclasses",B+".class")));put(o,"cryon/branding/splash.png",Files.readAllBytes(Path.of("splash.png")));}
  }
  System.out.println("OK "+out);
 }
}
