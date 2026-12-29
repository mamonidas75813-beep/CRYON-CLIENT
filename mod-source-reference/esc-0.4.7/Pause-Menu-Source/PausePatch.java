import java.nio.file.*;import java.util.*;import java.util.zip.*;import java.io.*;
import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;
class PausePatch extends Audit implements Opcodes {
 static final String M="dev/cryon/menu/",H="dev/cryon/hud/client/",HOOK=M+"mixin/PauseHook",SUP=M+"PauseUi",CI="org/spongepowered/asm/mixin/injection/callback/CallbackInfo";
 static void req(boolean ok,String s){if(!ok)throw new AssertionError(ver+": "+s);}
 static String R(String n){return "L"+n+";";}
 static String dot(String s){return s.replace('/','.');}
 static String nameField(ClassNode c,String n,String desc){req(field(c.name,n,desc,new HashSet<>())!=null,"field "+c.name+"."+n+desc);return n;}
 static MethodNode getMethod(String o,String n,String d){Found f=method(o,n,d,new HashSet<>());req(f!=null,"method "+o+"."+n+d);return f.method();}
 static String getNamed(boolean old,String named,String inter){return old?inter:named;}
 static String type(boolean old,String named,String inter){return old?"net/minecraft/"+inter:"net/minecraft/"+named;}
 static void prop(Properties p,String k,String v){p.setProperty(k,v);}
 static byte[] write(ClassNode c)throws Exception{ClassWriter w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] b=w.toByteArray();ClassNode n=new ClassNode();new ClassReader(b).accept(n,ClassReader.EXPAND_FRAMES);for(var m:n.methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(n.name,m);return b;}
 static void inject(MethodNode m,String target){var at=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/At;");at.values=new ArrayList<>(List.of("value","RETURN"));var a=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/Inject;");a.values=new ArrayList<>(List.of("method",List.of(target),"at",List.of(at),"remap",false,"require",1));m.visibleAnnotations=new ArrayList<>(List.of(a));}
 static byte[] hook(String pause,String init,String render,String rd)throws Exception{
  ClassNode c=new ClassNode();c.version=V21;c.access=ACC_PUBLIC|ACC_ABSTRACT;c.name=HOOK;c.superName="java/lang/Object";
  var a=new AnnotationNode("Lorg/spongepowered/asm/mixin/Mixin;");a.values=new ArrayList<>(List.of("targets",List.of(dot(pause)),"remap",false));c.invisibleAnnotations=new ArrayList<>(List.of(a));
  var i=new MethodNode(ACC_PRIVATE,"cryonPauseLayout","("+R(CI)+")V",null,null);inject(i,init+"()V");i.instructions.add(new VarInsnNode(ALOAD,0));i.instructions.add(new MethodInsnNode(INVOKESTATIC,SUP,"install","(Ljava/lang/Object;)V",false));i.instructions.add(new InsnNode(RETURN));c.methods.add(i);
  var r=new MethodNode(ACC_PRIVATE,"cryonPauseBrand",rd.substring(0,rd.indexOf(')'))+R(CI)+")V",null,null);inject(r,render+rd);r.instructions.add(new VarInsnNode(ALOAD,0));r.instructions.add(new VarInsnNode(ALOAD,1));r.instructions.add(new MethodInsnNode(INVOKESTATIC,SUP,"brand","(Ljava/lang/Object;Ljava/lang/Object;)V",false));r.instructions.add(new InsnNode(RETURN));c.methods.add(r);return write(c);
 }
 static byte[] parentPause(byte[] b,String screen,String pauseName)throws Exception{
  ClassNode c=new ClassNode();new ClassReader(b).accept(c,ClassReader.EXPAND_FRAMES);int count=0;for(MethodNode m:c.methods)if(m.name.equals(pauseName)&&m.desc.equals("()Z")){
   req(c.fields.stream().anyMatch(f->f.name.equals("parent")&&f.desc.equals(R(screen))),"parent field");m.instructions.clear();m.tryCatchBlocks.clear();m.localVariables=null;
   LabelNode no=new LabelNode();m.instructions.add(new VarInsnNode(ALOAD,0));m.instructions.add(new FieldInsnNode(GETFIELD,c.name,"parent",R(screen)));m.instructions.add(new JumpInsnNode(IFNULL,no));m.instructions.add(new VarInsnNode(ALOAD,0));m.instructions.add(new FieldInsnNode(GETFIELD,c.name,"parent",R(screen)));m.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,screen,pauseName,"()Z",false));m.instructions.add(new InsnNode(IRETURN));m.instructions.add(no);m.instructions.add(new FrameNode(F_SAME,0,null,0,null));m.instructions.add(new InsnNode(ICONST_0));m.instructions.add(new InsnNode(IRETURN));count++;
  }req(count==1,"pause method "+c.name);return write(c);
 }
 static String exactPlain(String b,boolean old)throws Exception{
  if(!old)return game.containsKey(b+"$Plain")?b+"$Plain":b;
  for(String l:Files.readAllLines(Path.of("deps",ver,"mapping.txt")))if(l.startsWith("net.minecraft.client.gui.components.Button$Plain -> ")){
   String raw=l.split(" -> ")[1].replace(":","").replace('.','/');return names.getOrDefault(raw,b);
  }return b;
 }
 static void verifyPress(String b,String pressName,String pressDesc,boolean old)throws Exception{
  if(Type.getArgumentTypes(pressDesc).length==0)return;
  String raw=b; if(old)for(var e:names.entrySet())if(e.getValue().equals(b)){raw=e.getKey();break;}
  try(ZipFile z=new ZipFile("deps/"+ver+"/client.jar")){
   ClassNode c=new ClassNode();new ClassReader(z.getInputStream(z.getEntry(raw+".class"))).accept(c,0);boolean found=false;
   for(var m:c.methods){String nn=old?methods.getOrDefault(raw+" "+m.name+" "+m.desc,pressName):m.name; if(nn.equals(pressName)&&desc(m.desc).equals(pressDesc)){
    found=true;for(var in:m.instructions)if(in instanceof VarInsnNode v)req(v.var!=1,"native Button press consumes input argument");
   }}
   req(found,"native Button press bytecode");
  }
 }
 static void apply(String v)throws Exception{
  read(v);Path base=Path.of("out/Fabric",v);try(var files=Files.list(base)){for(Path p:files.toList())mod(p);}
  boolean o=!v.startsWith("26.");String screen=type(o,"client/gui/screens/Screen","class_437"),pause=type(o,"client/gui/screens/PauseScreen","class_433"),widget=type(o,"client/gui/components/AbstractWidget","class_339"),button=type(o,"client/gui/components/Button","class_4185"),component=type(o,"network/chat/Component","class_2561"),event=type(o,"client/gui/components/events/GuiEventListener","class_364"),mc=type(o,"client/Minecraft","class_310");
  ClassNode s=game.get(screen),w=game.get(widget),p=game.get(pause);req(s!=null&&w!=null&&p!=null,"screen types");
  String init=getNamed(o,"createPauseMenu","method_20543");getMethod(pause,init,"()V");String render=getNamed(o,"extractRenderState","method_25394");
  MethodNode rm=p.methods.stream().filter(m->m.name.equals(render)&&m.desc.endsWith(")V")).findFirst().orElseThrow();String graphics=Type.getArgumentTypes(rm.desc)[0].getInternalName();
  req(Type.getArgumentTypes(rm.desc).length==1||Type.getArgumentTypes(rm.desc).length==4,"render descriptor");
  String fontN=getNamed(o,"font","field_22793"),font=Type.getType(s.fields.stream().filter(f->f.name.equals(fontN)).findFirst().orElseThrow().desc).getInternalName();
  ClassNode compat=mods.get(M+"port/Compat");ClassNode title=mods.get(M+"CryonTitleScreen");
  String id=Type.getType(title.fields.stream().filter(f->f.name.equals("BRAND_LOGO")).findFirst().orElseThrow().desc).getInternalName();
  String textureMethod="-";if(compat!=null){getMethod(compat.name,"texture","("+R(graphics)+R(id)+"IIIIFFIIII)V");}else{textureMethod="method_25293";getMethod(graphics,textureMethod,"("+R(id)+"IIIIFFIIII)V");}

  String press=getNamed(o,"onPress","method_25306");MethodNode pm=game.get(button).methods.stream().filter(m->m.name.equals(press)&&m.desc.endsWith(")V")).findFirst().orElseThrow();verifyPress(button,press,pm.desc,o);
  String plain=exactPlain(button,o);req(game.containsKey(plain),"plain native button");
  Properties props=new Properties();prop(props,"old",Boolean.toString(o));prop(props,"textureStatic",Boolean.toString(compat!=null));prop(props,"textureMethod",textureMethod);
  for(String[] pair:new String[][]{{"screen",screen},{"widget",widget},{"button",button},{"plain",plain},{"component",component},{"mc",mc},{"event",event},{"graphics",graphics},{"fontClass",font},{"identifier",id}})prop(props,pair[0],dot(pair[1]));
  for(String[] f:new String[][]{{"children","children","field_22786","Ljava/util/List;"},{"width","width","field_22789","I"},{"height","height","field_22790","I"},{"font",fontN,fontN,R(font)},{"minecraft","minecraft","field_22787",R(mc)}})prop(props,f[0],nameField(s,getNamed(o,f[1],f[2]),f[3]));
  for(String[] f:new String[][]{{"active","active","field_22763","Z"},{"x","x","field_22760","I"},{"y","y","field_22761","I"},{"w","width","field_22758","I"},{"h","height","field_22759","I"}})prop(props,f[0],nameField(w,getNamed(o,f[1],f[2]),f[3]));
  for(String[] m:new String[][]{{"add","addRenderableWidget","method_37063","("+R(event)+")"+R(event)},{"remove","removeWidget","method_37066","("+R(event)+")V"}}){String n=getNamed(o,m[1],m[2]);getMethod(screen,n,m[3]);prop(props,m[0],n);}
  String message=getNamed(o,"getMessage","method_25369");getMethod(widget,message,"()"+R(component));prop(props,"message",message);
  for(String[] m:new String[][]{{"trans","translatable","method_43471"},{"literal","literal","method_43470"}}){String n=getNamed(o,m[1],m[2]);req(game.get(component).methods.stream().anyMatch(x->x.name.equals(n)&&x.desc.startsWith("(Ljava/lang/String;)")),"component "+n);prop(props,m[0],n);}
  prop(props,"press",press);prop(props,"input",Type.getArgumentTypes(pm.desc).length==0?"-":dot(Type.getArgumentTypes(pm.desc)[0].getInternalName()));
  MethodNode open=title.methods.stream().filter(m->m.name.equals("openHud")).findFirst().orElseThrow();
  MethodInsnNode set=null;FieldInsnNode gui=null;for(var i:open.instructions){if(i instanceof MethodInsnNode m&&m.desc.equals("("+R(screen)+")V")&&(m.name.equals("setScreen")||m.name.equals("method_1507")))set=m;if(i instanceof FieldInsnNode f&&f.owner.equals(mc)&&f.name.equals("gui"))gui=f;}
  req(set!=null,"setScreen");getMethod(set.owner,set.name,set.desc);prop(props,"setScreen",set.name);prop(props,"gui",set.owner.equals(mc)?"-":gui.name);
  req(set.owner.equals(mc)||field(mc,gui.name,gui.desc,new HashSet<>())!=null,"gui field");
  req(mods.get(M+"PillButton").methods.stream().anyMatch(m->m.name.equals("<init>")&&m.desc.equals("(IIII"+R(component)+R(M+"MenuIcon")+"FLjava/lang/Runnable;)V")),"Pill ctor");
  req(mods.get(M+"ScaledText").methods.stream().anyMatch(m->m.name.equals("draw")&&m.desc.equals("("+R(graphics)+R(font)+"Ljava/lang/String;FFFI)V")),"brand text API");
  String pauseName=getNamed(o,"isPauseScreen","method_25421");getMethod(screen,pauseName,"()Z");
  byte[] hook=hook(pause,init,render,rm.desc);ByteArrayOutputStream propsBytes=new ByteArrayOutputStream();props.store(propsBytes,"Exact version verified against native bytecode");
  Path dst=Path.of("pause-out/Fabric",v);Files.createDirectories(dst);
  try(var files=Files.list(base)){for(Path old:files.toList()){
   boolean hud=old.getFileName().toString().startsWith("CryonHUD");String prev=hud?"0.4.6":"0.2.5",next=hud?"0.4.7":"0.2.6";
   Path dest=dst.resolve(old.getFileName().toString().replace(prev,next));
   try(ZipFile z=new ZipFile(old.toFile());ZipOutputStream out=new ZipOutputStream(Files.newOutputStream(dest))){
    for(var e:Collections.list(z.entries())){String n=e.getName();byte[] bytes=z.getInputStream(e).readAllBytes();
     if(n.equals("fabric.mod.json"))bytes=new String(bytes,java.nio.charset.StandardCharsets.UTF_8).replace("\""+prev+"\"","\""+next+"\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     if(!hud&&n.equals("cryonmenu.mixins.json"))bytes=new String(bytes,java.nio.charset.StandardCharsets.UTF_8).replace("\"StartupHook\"","\"PauseHook\",\"StartupHook\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     if(hud&&(n.equals(H+"WorkspaceScreen.class")||n.equals(H+"HudEditor.class")))bytes=parentPause(bytes,screen,pauseName);
     if(!hud&&n.equals(M+"CryonTitleScreen.class")){ClassNode c=new ClassNode();new ClassReader(bytes).accept(c,ClassReader.EXPAND_FRAMES);for(var m:c.methods)for(var i:m.instructions)if(i instanceof LdcInsnNode l&&"CryonMenu 0.2.5".equals(l.cst))l.cst="CryonMenu 0.2.6";bytes=write(c);}
     out.putNextEntry(new ZipEntry(n));out.write(bytes);out.closeEntry();
    }
    if(!hud){
     out.putNextEntry(new ZipEntry(HOOK+".class"));out.write(hook);out.closeEntry();
     out.putNextEntry(new ZipEntry("cryon/pause-api.properties"));out.write(propsBytes.toByteArray());out.closeEntry();
     try(var files2=Files.list(Path.of("pc",M))){for(Path x:files2.filter(f->f.getFileName().toString().startsWith("PauseUi")&&f.toString().endsWith(".class")).toList()){out.putNextEntry(new ZipEntry(M+x.getFileName()));out.write(Files.readAllBytes(x));out.closeEntry();}}
    }
   }
  }}
  System.out.println(v+" native pause creation/render, widget fields, screen setter, rendering API, native press and parent pause validated.");
 }
 public static void main(String[] args)throws Exception{for(String v:args)apply(v);}
}
