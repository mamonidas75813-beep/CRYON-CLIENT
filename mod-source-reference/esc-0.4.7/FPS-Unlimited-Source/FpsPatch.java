import java.nio.file.*;import java.util.*;import java.util.zip.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;
public class FpsPatch extends Audit implements Opcodes {
 static final String HUD="dev/cryon/hud/",P=HUD+"mixin/",S=HUD+"core/FpsState",CFG=HUD+"core/Config",CLIENT=HUD+"client/CryonHudClient",CI="org/spongepowered/asm/mixin/injection/callback/CallbackInfo",CIR=CI+"Returnable";
 static String R(String n){return "L"+n+";";}
 static void require(boolean b,String s){if(!b)throw new AssertionError(ver+": "+s);}
 static void add(MethodNode m,AbstractInsnNode... i){for(var x:i)m.instructions.add(x);}
 static VarInsnNode a(int n){return new VarInsnNode(ALOAD,n);}
 static VarInsnNode i(int n){return new VarInsnNode(ILOAD,n);}
 static InsnNode op(int n){return new InsnNode(n);}
 static MethodInsnNode call(int x,String c,String n,String d){return new MethodInsnNode(x,c,n,d,false);}
 static FieldInsnNode field(int x,String c,String n,String d){return new FieldInsnNode(x,c,n,d);}
 static void pub(String c,String n,String d){var f=method(c,n,d,new HashSet<>());require(f!=null&&(f.method().access&ACC_PUBLIC)!=0,"missing public method "+c+"."+n+d);}
 static void pubField(String c,String n,String d){var f=Audit.field(c,n,d,new HashSet<>());require(f!=null&&(f.access&ACC_PUBLIC)!=0,"missing public field "+c+"."+n+d);}
 static void ann(ClassNode c,String owner){var a=new AnnotationNode("Lorg/spongepowered/asm/mixin/Mixin;");a.values=new ArrayList<>(List.of("targets",List.of(owner.replace('/','.')),"remap",false));c.invisibleAnnotations=new ArrayList<>(List.of(a));}
 static ClassNode mix(String name,String owner){var c=new ClassNode();c.version=V21;c.access=ACC_PUBLIC|ACC_ABSTRACT;c.name=P+name;c.superName="java/lang/Object";ann(c,owner);return c;}
 static void inject(MethodNode m,String target,String point,boolean cancel){
  var at=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/At;");at.values=new ArrayList<>(List.of("value",point));
  var a=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/Inject;");a.values=new ArrayList<>(List.of("method",List.of(target),"at",List.of(at),"remap",false,"require",1));if(cancel)a.values.addAll(List.of("cancellable",true));m.visibleAnnotations=new ArrayList<>(List.of(a));
 }
 static byte[] bytes(ClassNode c)throws Exception{var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] b=w.toByteArray();var n=new ClassNode();new ClassReader(b).accept(n,ClassReader.EXPAND_FRAMES);for(var m:n.methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(n.name,m);return b;}
 static byte[] startup(String[] s)throws Exception{
  var c=mix("FpsStartupHook",s[0]);var m=new MethodNode(ACC_PRIVATE,"cryonUnlimitedStartup","("+R(CI)+")V",null,null);c.methods.add(m);inject(m,s[1]+s[2],"HEAD",false);
  add(m,a(0),new TypeInsnNode(CHECKCAST,s[0]),new VarInsnNode(ASTORE,2),a(2),field(GETFIELD,s[0],s[4],R(s[3])),new VarInsnNode(ASTORE,3),
    a(3),call(INVOKEVIRTUAL,s[3],s[5],"()"+R(s[7])),new IntInsnNode(SIPUSH,260),call(INVOKESTATIC,"java/lang/Integer","valueOf","(I)Ljava/lang/Integer;"),call(INVOKEVIRTUAL,s[7],s[8],"(Ljava/lang/Object;)V"),
    a(3),call(INVOKEVIRTUAL,s[3],s[6],"()"+R(s[7])),field(GETSTATIC,"java/lang/Boolean","FALSE","Ljava/lang/Boolean;"),call(INVOKEVIRTUAL,s[7],s[8],"(Ljava/lang/Object;)V"),
    a(2),call(INVOKEVIRTUAL,s[0],s[17],"()"+R(s[16])),new IntInsnNode(SIPUSH,260),call(INVOKEVIRTUAL,s[16],s[18],"(I)V"));
  // On older OpenGL/Window implementations explicitly apply VSync state even if option was already false.
  // New render backends read the option directly and select the supported no-VSync presentation mode.
  if(!s[21].equals("-"))add(m,a(2),call(INVOKEVIRTUAL,s[0],s[14],"()"+R(s[13])),op(ICONST_0),call(INVOKEVIRTUAL,s[13],s[21],"(Z)V"));
  add(m,a(3),call(INVOKEVIRTUAL,s[3],s[10],"()V"),op(RETURN));
  return bytes(c);
 }
 static byte[] limiter(String[] s)throws Exception{
  var c=mix("FrameLimitMixin",s[19]);var m=new MethodNode(ACC_PRIVATE,"cryonBackgroundCap","("+R(CIR)+")V",null,null);c.methods.add(m);inject(m,s[20]+"()I","RETURN",true);
  add(m,call(INVOKESTATIC,s[0],s[11],"()"+R(s[0])),new VarInsnNode(ASTORE,2),a(1),call(INVOKEVIRTUAL,CIR,"getReturnValueI","()I"),new VarInsnNode(ISTORE,3),
   i(3),a(2),call(INVOKEVIRTUAL,s[0],s[12],"()Z"));
  if(s[15].equals("-"))add(m,op(ICONST_0));else add(m,a(2),call(INVOKEVIRTUAL,s[0],s[14],"()"+R(s[13])),call(INVOKEVIRTUAL,s[13],s[15],"()Z"));
  add(m,a(2),field(GETFIELD,s[0],s[4],R(s[3])),call(INVOKEVIRTUAL,s[3],s[5],"()"+R(s[7])),call(INVOKEVIRTUAL,s[7],s[9],"()Ljava/lang/Object;"),new TypeInsnNode(CHECKCAST,"java/lang/Integer"),call(INVOKEVIRTUAL,"java/lang/Integer","intValue","()I"),
   field(GETSTATIC,CLIENT,"CFG",R(CFG)),call(INVOKESTATIC,S,"limit","(IZZ I".replace(" ","")+R(CFG)+")I"),new VarInsnNode(ISTORE,4));
  var done=new LabelNode();add(m,i(4),i(3),new JumpInsnNode(IF_ICMPEQ,done),a(1),i(4),call(INVOKESTATIC,"java/lang/Integer","valueOf","(I)Ljava/lang/Integer;"),call(INVOKEVIRTUAL,CIR,"setReturnValue","(Ljava/lang/Object;)V"),done,new FrameNode(F_FULL,5,new Object[]{c.name,CIR,s[0],INTEGER,INTEGER},0,null),op(RETURN));return bytes(c);
 }
 static void checkNativeSentinel(String[] s)throws Exception {
  String raw=s[0];if(!ver.startsWith("26.")){for(var e:names.entrySet())if(e.getValue().equals(raw)){raw=e.getKey();break;}}
  try(var z=new ZipFile("deps/"+ver+"/client.jar")){var c=new ClassNode();new ClassReader(z.getInputStream(z.getEntry(raw+".class"))).accept(c,ClassReader.SKIP_DEBUG|ClassReader.SKIP_FRAMES);
   boolean verified=false;for(var m:c.methods)for(var n:m.instructions)if(n instanceof MethodInsnNode x&&x.name.equals("limitDisplayFPS")&&x.desc.equals("(I)V")){
     int count=0;for(var prev=n.getPrevious();prev!=null&&count++<12;prev=prev.getPrevious())if(prev instanceof IntInsnNode q&&q.operand==260)verified=true;
   }require(verified,"native 260 no-limit threshold not found");
  }
 }
 public static void main(String[] a)throws Exception{
  String v=a[0];read(v);String[] s=Files.readString(Path.of("deps",v,"fps.tsv")).strip().split("\t");
  require(method(s[0],s[1],s[2],new HashSet<>())!=null,"startup hook target");require(method(s[19],s[20],"()I",new HashSet<>())!=null,"limiter hook target");
  pubField(s[0],s[4],R(s[3]));pub(s[3],s[5],"()"+R(s[7]));pub(s[3],s[6],"()"+R(s[7]));pub(s[7],s[8],"(Ljava/lang/Object;)V");pub(s[7],s[9],"()Ljava/lang/Object;");pub(s[3],s[10],"()V");pub(s[0],s[11],"()"+R(s[0]));pub(s[0],s[12],"()Z");pub(s[0],s[14],"()"+R(s[13]));if(!s[15].equals("-"))pub(s[13],s[15],"()Z");pub(s[0],s[17],"()"+R(s[16]));pub(s[16],s[18],"(I)V");if(!s[21].equals("-"))pub(s[13],s[21],"(Z)V");
  checkNativeSentinel(s);
  Path in=Path.of("base/Fabric",v),out=Path.of("fps-out/Fabric",v);Files.createDirectories(out);
  try(var paths=Files.list(in)){for(var p:paths.filter(x->x.toString().endsWith(".jar")).toList()){
   boolean hud=p.getFileName().toString().startsWith("CryonHUD");String old=hud?"0.4.4":"0.2.4",next=hud?"0.4.5":"0.2.5";
   try(var z=new ZipFile(p.toFile());var o=new ZipOutputStream(Files.newOutputStream(out.resolve(p.getFileName().toString().replace(old,next))))){
    for(var e:Collections.list(z.entries())){String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
     if(hud&&n.equals(S+".class"))b=Files.readAllBytes(Path.of("fps-classes",S+".class"));
     if(hud&&n.equals(P+"FrameLimitMixin.class"))b=limiter(s);
     if(n.equals("fabric.mod.json"))b=new String(b,java.nio.charset.StandardCharsets.UTF_8).replace("\""+old+"\"","\""+next+"\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     if(hud&&n.equals("cryonhud.mixins.json"))b=new String(b,java.nio.charset.StandardCharsets.UTF_8).replace("\"FrameLimitMixin\"","\"FpsStartupHook\",\"FrameLimitMixin\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     if(!hud&&n.equals("dev/cryon/menu/CryonTitleScreen.class")){var c=new ClassNode();new ClassReader(b).accept(c,ClassReader.EXPAND_FRAMES);for(var m:c.methods)for(var i:m.instructions)if(i instanceof LdcInsnNode l&&"CryonMenu 0.2.4".equals(l.cst))l.cst="CryonMenu 0.2.5";b=bytes(c);}
     o.putNextEntry(new ZipEntry(n));o.write(b);o.closeEntry();
    }
    if(hud){o.putNextEntry(new ZipEntry(P+"FpsStartupHook.class"));o.write(startup(s));o.closeEntry();}
   }
  }}
  System.out.println(v+" native startup, limiter, API, sentinel verified");
 }
}
