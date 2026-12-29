import java.nio.file.*;import java.util.*;import java.util.zip.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;
public class StartupPatch extends Audit implements Opcodes {
 static String P="dev/cryon/menu/", M=P+"mixin/StartupHook", CLIENT=P+"CryonMenuClient", PREF=P+"MenuPreference";
 static String R(String s){return "L"+s+";";}
 static void add(MethodNode m,AbstractInsnNode... x){for(var i:x)m.instructions.add(i);}
 static VarInsnNode a(int x){return new VarInsnNode(ALOAD,x);} static InsnNode op(int x){return new InsnNode(x);}
 static MethodInsnNode call(int x,String c,String n,String d){return new MethodInsnNode(x,c,n,d,false);}
 static FieldInsnNode field(int x,String c,String n,String d){return new FieldInsnNode(x,c,n,d);}
 static void require(boolean x,String msg){if(!x)throw new IllegalStateException(ver+": "+msg);}
 static void publicField(String c,String n,String d){var f=field(c,n,d,new HashSet<String>());require(f!=null&&(f.access&ACC_PUBLIC)!=0,"field "+c+"."+n+d);}
 static void publicMethod(String c,String n,String d){var f=method(c,n,d,new HashSet<String>());require(f!=null&&(f.method().access&ACC_PUBLIC)!=0,"method "+c+"."+n+d);}
 static byte[] write(ClassNode c)throws Exception{var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] b=w.toByteArray();var n=new ClassNode();new ClassReader(b).accept(n,ClassReader.EXPAND_FRAMES);for(var m:n.methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(n.name,m);return b;}
 static byte[] hook(String[] s)throws Exception{
  var c=new ClassNode();c.version=V21;c.access=ACC_PUBLIC|ACC_ABSTRACT;c.name=M;c.superName="java/lang/Object";
  var an=new AnnotationNode("Lorg/spongepowered/asm/mixin/Mixin;");an.values=new ArrayList<>(List.of("targets",List.of(s[0].replace('/','.')),"remap",false));c.invisibleAnnotations=new ArrayList<>(List.of(an));
  String callback="Lorg/spongepowered/asm/mixin/injection/callback/CallbackInfo;";
  var m=new MethodNode(ACC_PRIVATE,"cryonPrepareStartup","("+callback+")V",null,null);c.methods.add(m);
  var at=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/At;");at.values=new ArrayList<>(List.of("value","HEAD"));
  var inject=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/Inject;");inject.values=new ArrayList<>(List.of("method",List.of(s[1]+s[2]),"at",List.of(at),"remap",false,"require",1));m.visibleAnnotations=new ArrayList<>(List.of(inject));
  add(m,a(0),new TypeInsnNode(CHECKCAST,s[0]),call(INVOKESTATIC,CLIENT,"cryonPrepareStartup","("+R(s[0])+")V"),op(RETURN));
  return write(c);
 }
 static byte[] patch(byte[] b,String[] s)throws Exception{
  var c=new ClassNode();new ClassReader(b).accept(c,ClassReader.EXPAND_FRAMES);boolean changed=false;
  if(c.name.equals(PREF)){
   var m=new MethodNode(ACC_PUBLIC,"cryonStartCustom","()V",null,null);c.methods.add(m);add(m,a(0),op(ICONST_1),field(PUTFIELD,PREF,"custom","Z"),op(RETURN));changed=true;
  }
  if(c.name.equals(CLIENT)){
   var m=new MethodNode(ACC_PUBLIC|ACC_STATIC,"cryonPrepareStartup","("+R(s[0])+")V",null,null);c.methods.add(m);
   // Apply only on startup, using the game's own options. Preserve the native loading flow.
   add(m,field(GETSTATIC,CLIENT,"PREF",R(PREF)),call(INVOKEVIRTUAL,PREF,"cryonStartCustom","()V"),
      a(0),field(GETFIELD,s[0],s[4],R(s[3])),new VarInsnNode(ASTORE,1),
      a(1),call(INVOKEVIRTUAL,s[3],s[6],"()"+R(s[8])),field(GETSTATIC,s[10],s[11],R(s[10])),call(INVOKEVIRTUAL,s[8],s[9],"(Ljava/lang/Object;)V"),
      a(1),field(GETSTATIC,s[12],s[13],R(s[12])),call(INVOKEVIRTUAL,s[3],s[7],"("+R(s[12])+")"+R(s[8])),
      op(DCONST_0),call(INVOKESTATIC,"java/lang/Double","valueOf","(D)Ljava/lang/Double;"),call(INVOKEVIRTUAL,s[8],s[9],"(Ljava/lang/Object;)V"),
      a(1),op(ICONST_0),field(PUTFIELD,s[3],s[5],"Z"),a(1),call(INVOKEVIRTUAL,s[3],s[14],"()V"),op(RETURN));
   changed=true;
  }
  if(c.name.equals(P+"CryonTitleScreen")){
   int fixed=0;
   for(var m:c.methods)for(var i:m.instructions.toArray()){
    if(i instanceof FieldInsnNode f&&f.getOpcode()==PUTFIELD&&f.name.equals("visible")&&f.desc.equals("Z")&&f.owner.equals(P+"DropdownItem")){
     if(ver.startsWith("26.4")){
      publicMethod("net/minecraft/client/gui/components/AbstractWidget","setVisible","(Z)V");
      m.instructions.set(i,call(INVOKEVIRTUAL,f.owner,"setVisible","(Z)V"));fixed++;changed=true;
     }
    }
    if(i instanceof LdcInsnNode l&&"CryonMenu 0.2.3".equals(l.cst)){l.cst="CryonMenu 0.2.4";changed=true;}
   }
   if(ver.startsWith("26.4"))require(fixed==2,"dropdown setter count="+fixed);
  }
  return changed?write(c):b;
 }
 public static void main(String[] args)throws Exception{
  String v=args[0];read(v);String[] s=Files.readString(Path.of("deps",v,"startup.tsv")).strip().split("\t");
  require(method(s[0],s[1],s[2],new HashSet<String>())!=null,"native loading method");
  publicField(s[0],s[4],R(s[3]));publicField(s[3],s[5],"Z");publicMethod(s[3],s[6],"()"+R(s[8]));publicMethod(s[3],s[7],"("+R(s[12])+")"+R(s[8]));publicMethod(s[8],s[9],"(Ljava/lang/Object;)V");publicField(s[10],s[11],R(s[10]));publicField(s[12],s[13],R(s[12]));publicMethod(s[3],s[14],"()V");
  Path in=Path.of("base/Fabric",v),out=Path.of("startup-out/Fabric",v);Files.createDirectories(out);
  try(var files=Files.list(in)){for(Path p:files.filter(x->x.toString().endsWith(".jar")).toList()){
   boolean hud=p.getFileName().toString().startsWith("CryonHUD");String name=p.getFileName().toString().replace(hud?"0.4.3":"0.2.3",hud?"0.4.4":"0.2.4");
   try(var z=new ZipFile(p.toFile());var o=new ZipOutputStream(Files.newOutputStream(out.resolve(name)))){
    for(var e:Collections.list(z.entries())){
     String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
     if(!hud&&n.endsWith(".class")&&n.startsWith(P))b=patch(b,s);
     if(n.equals("fabric.mod.json"))b=new String(b,java.nio.charset.StandardCharsets.UTF_8).replace(hud?"\"0.4.3\"":"\"0.2.3\"",hud?"\"0.4.4\"":"\"0.2.4\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     if(!hud&&n.equals("cryonmenu.mixins.json"))b=new String(b,java.nio.charset.StandardCharsets.UTF_8).replace("\"CryonSplashPalette\"","\"StartupHook\",\"CryonSplashPalette\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     o.putNextEntry(new ZipEntry(n));o.write(b);o.closeEntry();
    }
    if(!hud){o.putNextEntry(new ZipEntry(M+".class"));o.write(hook(s));o.closeEntry();}
   }
  }}
  System.out.println(v+" startup hook and public API checks passed");
 }
}
