import static org.objectweb.asm.Opcodes.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.analysis.*;import org.objectweb.asm.commons.*;import org.objectweb.asm.tree.*;
import java.nio.file.*;import java.util.*;import java.util.zip.*;import java.io.*;
class Port26{
 static Map<String,String> cl=new HashMap<>(), exact=new HashMap<>(), global=new HashMap<>(), names=new HashMap<>(), ref=new HashMap<>();
 static Map<String,ClassNode> target=new HashMap<>(), mods=new HashMap<>();
 static String ver; static final String G="net/minecraft/client/gui/GuiGraphicsExtractor", GD="L"+G+";", RENDER="net/minecraft/client/renderer/RenderPipelines";
 static Set<String> missing=new TreeSet<>();
 static String key(String o,String n,String d){return o+" "+n+" "+d;}
 static Remapper rem=new Remapper(){
  public String map(String n){return cl.getOrDefault(n,n);}
  String member(String o,String n,String d){return exact.getOrDefault(key(o,n,d),global.getOrDefault(n+" "+d,names.getOrDefault(n,n)));}
  public String mapMethodName(String o,String n,String d){return member(o,n,d);}
  public String mapFieldName(String o,String n,String d){return member(o,n,d);}
  public String mapInvokeDynamicMethodName(String n,String d){return names.getOrDefault(n,n);}
 };
 static ClassNode read(byte[] b,int flags){var c=new ClassNode();new ClassReader(b).accept(c,flags);return c;}
 static void load(Path p,Map<String,ClassNode> m,int flags)throws Exception{try(var z=new ZipFile(p.toFile())){for(var e:z.stream().toList())if(e.getName().endsWith(".class")){var c=read(z.getInputStream(e).readAllBytes(),flags);m.put(c.name,c);}}}
 static ClassNode get(String o){return target.getOrDefault(o,mods.get(o));}
 static boolean has(String o,String n,String d,boolean method,Set<String> seen){
  if(!seen.add(o))return false;var c=get(o);if(c==null)return false;
  if(method){if(c.methods.stream().anyMatch(x->x.name.equals(n)&&x.desc.equals(d)))return true;if(n.equals("<init>"))return false;}
  else if(c.fields.stream().anyMatch(x->x.name.equals(n)&&x.desc.equals(d)))return true;
  if(c.superName!=null&&!c.superName.equals("java/lang/Object")&&has(c.superName,n,d,method,seen))return true;
  for(String i:c.interfaces)if(has(i,n,d,method,seen))return true;return false;
 }
 static String selector(String mix,String owner,String s){
  s=ref.getOrDefault(mix+" "+s,s);
  if(s.startsWith("L")&&s.contains(";")){int i=s.indexOf(';');owner=s.substring(1,i);s=s.substring(i+1);}
  int i=s.indexOf('(');
  if(i>=0){String n=s.substring(0,i),d=s.substring(i);return rem.mapMethodName(owner,n,d)+rem.mapMethodDesc(d);}
  return names.getOrDefault(s,s);
 }
 static void ann(AnnotationNode a,String mix,String owner){
  if(a.values==null)return;
  for(int k=0;k<a.values.size();k+=2){String n=(String)a.values.get(k);Object val=a.values.get(k+1);
   if(a.desc.startsWith("Lorg/spongepowered/asm/mixin/")&&(n.equals("method")||n.equals("target")||n.equals("value")&&(a.desc.contains("/Invoker;")||a.desc.contains("/Accessor;")))){
    if(val instanceof String s)a.values.set(k+1,selector(mix,owner,s));
    else if(val instanceof List<?> l){var ls=new ArrayList<Object>();for(Object x:l)ls.add(x instanceof String s?selector(mix,owner,s):x);a.values.set(k+1,ls);}
   }
   if(val instanceof AnnotationNode an)ann(an,mix,owner);
   if(val instanceof List<?> l)for(Object x:l)if(x instanceof AnnotationNode an)ann(an,mix,owner);
  }
 }
 static void anns(List<AnnotationNode> l,String c,String o){if(l!=null)for(var a:l)ann(a,c,o);}
 static void patchAnnotations(ClassNode c){String o=c.name; if(c.invisibleAnnotations!=null)for(var a:c.invisibleAnnotations)if(a.desc.equals("Lorg/spongepowered/asm/mixin/Mixin;"))for(int i=0;i<a.values.size();i+=2)if(a.values.get(i).equals("value"))o=((Type)((List<?>)a.values.get(i+1)).get(0)).getInternalName();for(var m:c.methods){anns(m.visibleAnnotations,c.name,o);anns(m.invisibleAnnotations,c.name,o);}for(var f:c.fields){anns(f.visibleAnnotations,c.name,o);anns(f.invisibleAnnotations,c.name,o);}}

 static boolean four(){return ver.startsWith("26.4");}
 static boolean later(){return !ver.startsWith("26.1");}
 static final String CB="Lorg/spongepowered/asm/mixin/injection/callback/CallbackInfo;", CR="Lorg/spongepowered/asm/mixin/injection/callback/CallbackInfoReturnable;", MHUD="dev/cryon/hud/client/CryonHudClient", MOD="dev/cryon/hud/core/Module";
 static void targetMixin(ClassNode c,String o){for(var a:c.invisibleAnnotations)if(a.desc.endsWith("/Mixin;"))a.values=new ArrayList<>(List.of("value",List.of(Type.getObjectType(o))));}
 static void setSelector(MethodNode m,String sel){for(var a:m.visibleAnnotations)if(a.desc.contains("/injection/"))for(int i=0;i<a.values.size();i+=2)if(a.values.get(i).equals("method"))a.values.set(i+1,List.of(sel));}
 static void reset(MethodNode m){m.instructions.clear();m.tryCatchBlocks.clear();m.localVariables=null;m.visibleLocalVariableAnnotations=null;m.invisibleLocalVariableAnnotations=null;m.signature=null;}
 static void patchMix(ClassNode c){
  if(c.name.endsWith("/NativeHudHook")||c.name.endsWith("/HudMixin")){
   if(later())targetMixin(c,"net/minecraft/client/gui/Hud");
   for(var m:c.methods)if(m.visibleAnnotations!=null){
    String n=c.name.endsWith("/NativeHudHook")?"extractRenderState":m.name.toLowerCase().contains("cross")?"extractCrosshair":"extractScoreboardSidebar";
    setSelector(m,n+"("+GD+(four()?"":"Lnet/minecraft/client/DeltaTracker;")+")V");
    if(four()&&c.name.endsWith("/NativeHudHook")){m.desc="("+GD+CB+")V";reset(m);m.instructions.add(new VarInsnNode(ALOAD,1));m.instructions.add(new VarInsnNode(ALOAD,1));m.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,G,"deltaTracker","()Lnet/minecraft/client/DeltaTracker;",false));m.instructions.add(new MethodInsnNode(INVOKESTATIC,MHUD,"renderHud","("+GD+"Lnet/minecraft/client/DeltaTracker;)V",false));m.instructions.add(new InsnNode(RETURN));}
    else if(four()){m.desc=m.desc.replace("Lnet/minecraft/client/DeltaTracker;","");m.localVariables=null;for(var i:m.instructions.toArray()){if(i instanceof VarInsnNode x&&x.var>=3)x.var--;else if(i instanceof IincInsnNode x&&x.var>=3)x.var--;if(i instanceof FrameNode f&&f.local!=null&&f.local.size()>2)f.local.remove(2);}}
   }
  }
  if(c.name.endsWith("/BossBarMixin"))for(var m:c.methods)if(m.visibleAnnotations!=null)setSelector(m,"extractRenderState("+GD+")V");
  if(c.name.endsWith("/ScreenBlurMixin"))for(var m:c.methods)if(m.visibleAnnotations!=null)setSelector(m,"extractBlurredBackground("+GD+")V");
  if(c.name.endsWith("/WorldHook")&&later())for(var m:c.methods)if(m.visibleAnnotations!=null)setSelector(m,"submitHitOutline(Lcom/mojang/blaze3d/vertex/PoseStack;Lnet/minecraft/client/renderer/SubmitNodeCollector;Lnet/minecraft/client/renderer/rendertype/RenderType;Lnet/minecraft/client/renderer/state/level/BlockOutlineRenderState;IFZ)V");
  if(c.name.endsWith("/GameRendererMixin"))for(var m:new ArrayList<>(c.methods))if(m.name.equals("cryonZoom"))c.methods.remove(m);else if(m.name.equals("cryonHurt")){
    setSelector(m,"bobHurt(Lnet/minecraft/client/renderer/state/level/CameraRenderState;Lcom/mojang/blaze3d/vertex/PoseStack;)V");m.desc="("+CB+")V";reset(m);
    var end=new LabelNode();m.instructions.add(new FieldInsnNode(GETSTATIC,MOD,"HURT","L"+MOD+";"));m.instructions.add(new MethodInsnNode(INVOKESTATIC,MHUD,"on","(L"+MOD+";)Z",false));m.instructions.add(new JumpInsnNode(IFEQ,end));m.instructions.add(new VarInsnNode(ALOAD,1));m.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,CB.substring(1,CB.length()-1),"cancel","()V",false));m.instructions.add(end);m.instructions.add(new FrameNode(F_SAME,0,null,0,null));m.instructions.add(new InsnNode(RETURN));
  }
 }
 static ClassNode zoomMixin(){
  var c=new ClassNode();c.version=V21;c.access=ACC_PUBLIC|ACC_ABSTRACT;c.name="dev/cryon/hud/mixin/CameraZoomMixin";c.superName="java/lang/Object";
  var a=new AnnotationNode("Lorg/spongepowered/asm/mixin/Mixin;");a.values=new ArrayList<>(List.of("value",List.of(Type.getObjectType("net/minecraft/client/Camera"))));c.invisibleAnnotations=new ArrayList<>(List.of(a));
  var m=new MethodNode(ACC_PRIVATE,"cryonZoom","("+CR+")V",null,null);c.methods.add(m);a=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/Inject;");var at=new AnnotationNode("Lorg/spongepowered/asm/mixin/injection/At;");at.values=new ArrayList<>(List.of("value","RETURN"));a.values=new ArrayList<>(List.of("method",List.of("calculateFov(F)F"),"at",List.of(at),"cancellable",true,"remap",false));m.visibleAnnotations=new ArrayList<>(List.of(a));
  var end=new LabelNode();String cr=CR.substring(1,CR.length()-1), cfg="dev/cryon/hud/core/Config";
  m.instructions.add(new MethodInsnNode(INVOKESTATIC,MHUD,"zooming","()Z",false));m.instructions.add(new JumpInsnNode(IFEQ,end));m.instructions.add(new VarInsnNode(ALOAD,1));m.instructions.add(new VarInsnNode(ALOAD,1));m.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,cr,"getReturnValueF","()F",false));m.instructions.add(new FieldInsnNode(GETSTATIC,MHUD,"CFG","L"+cfg+";"));m.instructions.add(new FieldInsnNode(GETFIELD,cfg,"zoomFov","I"));m.instructions.add(new InsnNode(I2F));m.instructions.add(new MethodInsnNode(INVOKESTATIC,"java/lang/Math","min","(FF)F",false));m.instructions.add(new MethodInsnNode(INVOKESTATIC,"java/lang/Float","valueOf","(F)Ljava/lang/Float;",false));m.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,cr,"setReturnValue","(Ljava/lang/Object;)V",false));m.instructions.add(end);m.instructions.add(new FrameNode(F_SAME,0,null,0,null));m.instructions.add(new InsnNode(RETURN));return c;
 }
 static void patchNew(ClassNode c){
  patchMix(c);
  if(c.name.endsWith("/Compat"))for(var m:c.methods)if(m.name.equals("time")){reset(m);m.instructions.add(new InsnNode(RETURN));}
  if(c.name.endsWith("/Module"))for(var m:c.methods)if(m.name.equals("<clinit>"))for(var n:m.instructions.toArray())if(n instanceof FieldInsnNode f&&f.getOpcode()==PUTSTATIC&&f.name.equals("TIME"))for(var q=n.getPrevious();q!=null;q=q.getPrevious())if(q.getOpcode()==ICONST_1){m.instructions.set(q,new InsnNode(ICONST_0));break;}
  for(var m:c.methods)for(var n:m.instructions.toArray())if(n instanceof LdcInsnNode l&&l.cst instanceof String st){
    if(st.equals("getTimeOfDay"))l.cst="getDefaultClockTime";
    else if(st.startsWith("method_")||st.startsWith("field_"))l.cst=names.getOrDefault(st,st);
    else if(st.startsWith("net.minecraft.class_"))l.cst=cl.getOrDefault(st.replace('.','/'),st.replace('.','/')).replace('/','.');
   }
  if(c.name.endsWith("/HudExtras")&&later())for(var m:c.methods)if(m.name.equals("tick"))for(var n:m.instructions.toArray())if(n instanceof MethodInsnNode x){
    if(x.name.equals("field")&&x.owner.equals(c.name)&&x.getPrevious() instanceof LdcInsnNode l&&"screen".equals(l.cst)){
      m.instructions.insertBefore(x,new InsnNode(POP));m.instructions.insertBefore(x,new InsnNode(POP));m.instructions.insertBefore(x,new TypeInsnNode(CHECKCAST,"net/minecraft/client/Minecraft"));m.instructions.insertBefore(x,new FieldInsnNode(GETFIELD,"net/minecraft/client/Minecraft","gui","Lnet/minecraft/client/gui/Gui;"));m.instructions.set(x,new MethodInsnNode(INVOKEVIRTUAL,"net/minecraft/client/gui/Gui","screen","()Lnet/minecraft/client/gui/screens/Screen;",false));
    }
    if(x.name.equals("getClass")&&x.owner.equals("java/lang/Object")&&x.getPrevious() instanceof VarInsnNode a&&a.var==0){m.instructions.insertBefore(x,new TypeInsnNode(CHECKCAST,"net/minecraft/client/Minecraft"));m.instructions.insertBefore(x,new FieldInsnNode(GETFIELD,"net/minecraft/client/Minecraft","gui","Lnet/minecraft/client/gui/Gui;"));}
    if(x.name.equals("invoke")&&x.owner.equals("java/lang/reflect/Method")){
     // Stack: method, receiver, args. Change receiver from Minecraft to Gui.
     int l=m.maxLocals++;m.instructions.insertBefore(x,new VarInsnNode(ASTORE,l));m.instructions.insertBefore(x,new TypeInsnNode(CHECKCAST,"net/minecraft/client/Minecraft"));m.instructions.insertBefore(x,new FieldInsnNode(GETFIELD,"net/minecraft/client/Minecraft","gui","Lnet/minecraft/client/gui/Gui;"));m.instructions.insertBefore(x,new VarInsnNode(ALOAD,l));
    }
  }

  for(var m:new ArrayList<>(c.methods)){
   if(m.desc.startsWith("("+GD)){
    if(m.name.equals("render")&&m.desc.endsWith("IIF)V"))m.name="extractRenderState";
    if(m.name.equals("renderWidget"))m.name=c.superName.equals("net/minecraft/client/gui/components/AbstractButton")?"extractContents":"extractWidgetRenderState";
    if(m.name.equals("renderBackground"))m.name="extractBackground";
    if(four()&&m.desc.equals("("+GD+"IIF)V")&&List.of("extractRenderState","extractWidgetRenderState","extractContents","extractBackground").contains(m.name)){
     var bridge=new MethodNode(ACC_PUBLIC,m.name,"("+GD+")V",null,null);bridge.instructions.add(new VarInsnNode(ALOAD,0));bridge.instructions.add(new VarInsnNode(ALOAD,1));
     for(String mn:List.of("mouseX","mouseY","partialTicks")){bridge.instructions.add(new VarInsnNode(ALOAD,1));bridge.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,G,mn,mn.equals("partialTicks")?"()F":"()I",false));}
     bridge.instructions.add(new MethodInsnNode(INVOKEVIRTUAL,c.name,m.name,m.desc,false));bridge.instructions.add(new InsnNode(RETURN));c.methods.add(bridge);
    }
   }
   for(var n:m.instructions.toArray()){
    if(n instanceof FieldInsnNode f&&later()&&f.owner.equals("net/minecraft/client/Minecraft")&&f.name.equals("screen")){
     m.instructions.insertBefore(f,new FieldInsnNode(GETFIELD,f.owner,"gui","Lnet/minecraft/client/gui/Gui;"));m.instructions.set(f,new MethodInsnNode(INVOKEVIRTUAL,"net/minecraft/client/gui/Gui","screen", "()"+f.desc,false));
    }else if(n instanceof FieldInsnNode f&&later()&&f.owner.equals("net/minecraft/client/Options")&&f.name.equals("hideGui")){
     m.instructions.insertBefore(f,new InsnNode(POP));m.instructions.insertBefore(f,new MethodInsnNode(INVOKESTATIC,"net/minecraft/client/Minecraft","getInstance","()Lnet/minecraft/client/Minecraft;",false));m.instructions.insertBefore(f,new FieldInsnNode(GETFIELD,"net/minecraft/client/Minecraft","gui","Lnet/minecraft/client/gui/Gui;"));m.instructions.insertBefore(f,new FieldInsnNode(GETFIELD,"net/minecraft/client/gui/Gui","hud","Lnet/minecraft/client/gui/Hud;"));m.instructions.set(f,new MethodInsnNode(INVOKEVIRTUAL,"net/minecraft/client/gui/Hud","isHidden","()Z",false));
    }
    if(n instanceof FieldInsnNode f&&f.owner.equals(RENDER)&&f.name.equals("field_56883")){
     f.name="GUI_TEXTURED";if(ver.startsWith("26.4")){f.owner="net/minecraft/client/gui/GuiPipeline";f.name="TEXTURED";}
    }
    if(n instanceof MethodInsnNode x){
     if(later()&&x.owner.equals("net/minecraft/client/Minecraft")&&x.name.equals("setScreen")){
      int l=m.maxLocals++;m.instructions.insertBefore(x,new VarInsnNode(ASTORE,l));m.instructions.insertBefore(x,new FieldInsnNode(GETFIELD,x.owner,"gui","Lnet/minecraft/client/gui/Gui;"));m.instructions.insertBefore(x,new VarInsnNode(ALOAD,l));x.owner="net/minecraft/client/gui/Gui";
     }
     if((ver.startsWith("26.3")||four())&&x.owner.endsWith("/KeyEvent")&&x.name.equals("scancode"))x.name="keycode";
     if(four()&&x.owner.endsWith("/KeyEvent")&&x.name.equals("<init>")&&x.desc.equals("(III)V")){m.instructions.insertBefore(x,new InsnNode(ICONST_0));x.desc="(IIIZ)V";}
     if((ver.startsWith("26.3")||four())&&x.owner.equals(G)&&x.name.equals("drawWordWrap")){x.desc=x.desc.replace(")V",")I");m.instructions.insert(x,new InsnNode(POP));}
     if(x.owner.endsWith("/ClientLevel")&&x.name.equals("getDayTime"))x.name="getDefaultClockTime";
     if(x.owner.equals(G)){
      x.name=switch(x.name){case "drawString"->"text";case "drawCenteredString"->"centeredText";case "drawWordWrap"->"textWithWordWrap";case "renderItem"->"item";case "method_25293"->"blit";default->x.name;};
     }
     if(x.desc.startsWith("("+GD)&&x.desc.endsWith("IIF)V"))x.name=switch(x.name){case "render"->"extractRenderState";case "renderWidget"->"extractWidgetRenderState";case "renderBackground"->"extractBackground";default->x.name;};
     if(four()&&x.owner.startsWith("net/minecraft/")&&x.desc.equals("("+GD+"IIF)V")&&List.of("extractRenderState","extractWidgetRenderState","extractBackground").contains(x.name)){for(int i=0;i<3;i++)m.instructions.insertBefore(x,new InsnNode(POP));x.desc="("+GD+")V";}
     if(x.owner.endsWith("/PlayerFaceExtractor")&&x.name.equals("draw"))x.name="extractRenderState";
     if(!ver.startsWith("26.3")&&!four()&&x.owner.endsWith("/OptionsScreen")&&x.name.equals("<init>")&&x.desc.endsWith("Lnet/minecraft/client/Options;)V")){m.instructions.insertBefore(x,new InsnNode(Opcodes.ICONST_0));x.desc=x.desc.replace(";)V",";Z)V");}
     if(x.owner.endsWith("/LocalPlayer")&&x.name.equals("displayClientMessage")){m.instructions.insertBefore(x,new InsnNode(Opcodes.POP));x.name="sendOverlayMessage";x.desc=x.desc.replace(";Z)V",";)V");}
    }
   }
  }
 }
 static Object memberOf(String o,String n,String d,boolean method,Set<String> seen){
  if(!seen.add(o))return null;var c=target.get(o);if(c==null)return null;
  if(method){for(var x:c.methods)if(x.name.equals(n)&&x.desc.equals(d))return x;if(n.equals("<init>"))return null;}
  else for(var x:c.fields)if(x.name.equals(n)&&x.desc.equals(d))return x;
  if(c.superName!=null){var r=memberOf(c.superName,n,d,method,seen);if(r!=null)return r;}
  for(String i:c.interfaces){var r=memberOf(i,n,d,method,seen);if(r!=null)return r;}return null;
 }
 static void types(String context,String desc){if(desc==null)return;var m=java.util.regex.Pattern.compile("L(net/minecraft/[^;<]+);").matcher(desc);while(m.find())if(!target.containsKey(m.group(1)))missing.add("TYPE "+context+" "+m.group(1));}
 static void check(ClassNode c){
  if(c.superName.startsWith("net/minecraft/")&&!target.containsKey(c.superName))missing.add("SUPER "+c.name+" "+c.superName);
  for(var f:c.fields)types(c.name+" "+f.name,f.desc);
  for(var m:c.methods){types(c.name+" "+m.name,m.desc);if(c.superName.startsWith("net/minecraft/")){var sup=target.get(c.superName);if(sup!=null)for(var sm:sup.methods)if(sm.name.equals(m.name)&&sm.desc.equals(m.desc)&&(sm.access&ACC_FINAL)!=0)missing.add("FINAL OVERRIDE "+c.name+" "+m.name);}
   for(var n:m.instructions){if(n instanceof MethodInsnNode x)types(c.name+" "+m.name,x.desc);if(n instanceof FieldInsnNode x)types(c.name+" "+m.name,x.desc);if(n instanceof InvokeDynamicInsnNode x){types(c.name+" "+m.name,x.desc);for(Object a:x.bsmArgs)if(a instanceof Handle h&&h.getOwner().startsWith("net/minecraft/")&&!has(h.getOwner(),h.getName(),h.getDesc(),h.getTag()>4,new HashSet<>()))missing.add("HANDLE "+c.name+" "+m.name+" "+h);}}
  }

  String mixOwner=null;if(c.invisibleAnnotations!=null)for(var an:c.invisibleAnnotations)if(an.desc.endsWith("/Mixin;"))mixOwner=((Type)((List<?>)an.values.get(1)).get(0)).getInternalName();
  if(mixOwner!=null){ClassNode t=target.get(mixOwner);if(t==null)missing.add("MIXIN OWNER "+mixOwner);else for(var m:c.methods)if(m.visibleAnnotations!=null)for(var an:m.visibleAnnotations)if(an.desc.contains("/injection/"))for(int i=0;i<an.values.size();i+=2)if(an.values.get(i).equals("method"))for(Object sel:(List<?>)an.values.get(i+1)){String st=(String)sel;int k=st.indexOf('(');if(k>=0&&!has(mixOwner,st.substring(0,k),st.substring(k),true,new HashSet<>()))missing.add("MIXIN "+c.name+" "+st);}}
for(var m:c.methods)for(var n:m.instructions){
  if(n instanceof MethodInsnNode x&&x.owner.startsWith("net/minecraft/")){var found=memberOf(x.owner,x.name,x.desc,true,new HashSet<>());if(found instanceof MethodNode mn){if((mn.access&ACC_PRIVATE)!=0)missing.add("PRIVATE METHOD "+c.name+" "+m.name+" "+x.owner+" "+x.name);if(((mn.access&ACC_STATIC)!=0)!=(x.getOpcode()==INVOKESTATIC))missing.add("STATIC METHOD "+c.name+" "+x.owner+" "+x.name);}var ow=target.get(x.owner);if(ow!=null&&((ow.access&ACC_INTERFACE)!=0)!=x.itf)missing.add("INTERFACE "+c.name+" "+x.owner+" "+x.name);}
  if(n instanceof FieldInsnNode x&&x.owner.startsWith("net/minecraft/")){var found=memberOf(x.owner,x.name,x.desc,false,new HashSet<>());if(found instanceof FieldNode fn){if((fn.access&ACC_PRIVATE)!=0)missing.add("PRIVATE FIELD "+c.name+" "+m.name+" "+x.owner+" "+x.name);if(((fn.access&ACC_STATIC)!=0)!=(x.getOpcode()==GETSTATIC||x.getOpcode()==PUTSTATIC))missing.add("STATIC FIELD "+c.name+" "+x.owner+" "+x.name);}}
  if(n instanceof MethodInsnNode x&&x.owner.startsWith("net/minecraft/")&&!has(x.owner,x.name,x.desc,true,new HashSet<>()))missing.add(c.name+" "+m.name+" METHOD "+x.owner+" "+x.name+" "+x.desc);
  if(n instanceof FieldInsnNode x&&x.owner.startsWith("net/minecraft/")&&!has(x.owner,x.name,x.desc,false,new HashSet<>()))missing.add(c.name+" "+m.name+" FIELD "+x.owner+" "+x.name+" "+x.desc);
  if(n instanceof TypeInsnNode x&&x.desc.startsWith("net/minecraft/")&&!target.containsKey(x.desc))missing.add(c.name+" "+m.name+" TYPE "+x.desc);
 }}
 public static void main(String[] a)throws Exception{
  for(String s:Files.readAllLines(Path.of("mapping.tsv"))){String[] p=s.split("\t");if(p[0].equals("c"))cl.put(p[1],p[2]);else{exact.put(key(p[1],p[2],p[3]),p[4]);global.put(p[2]+" "+p[3],p[4]);names.put(p[2],p[4]);}}
  for(String s:Files.readAllLines(Path.of("refmaps.tsv"))){String[] p=s.split("\t");ref.put(p[0]+" "+p[1],p[2]);}
  String v=ver=a[0];cl.put("net/minecraft/class_332",G);cl.put("net/minecraft/class_12074","net/minecraft/client/renderer/state/level/BlockOutlineRenderState");cl.put("net/minecraft/class_310","net/minecraft/client/Minecraft");cl.replaceAll((k,val)->val.equals("net/minecraft/client/gui/components/PlayerFaceRenderer")?"net/minecraft/client/gui/components/PlayerFaceExtractor":val);if(v.startsWith("26.3"))cl.put("com/mojang/blaze3d/pipeline/RenderPipeline","com/mojang/renderpearl/api/pipeline/RenderPipeline");if(v.startsWith("26.4"))cl.put("com/mojang/blaze3d/pipeline/RenderPipeline","net/minecraft/client/gui/GuiPipeline");load(Path.of(v,"client.jar"),target,ClassReader.SKIP_CODE|ClassReader.SKIP_DEBUG|ClassReader.SKIP_FRAMES);
  var p=Path.of(a[1]);try(var z=new ZipFile(p.toFile());var out=new ZipOutputStream(Files.newOutputStream(Path.of(a[2])))){
   for(var e:z.stream().toList())if(!e.isDirectory()){String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
    if(n.endsWith(".class")){var c=read(b,ClassReader.EXPAND_FRAMES);patchAnnotations(c);var dest=new ClassNode();c.accept(new ClassRemapper(dest,rem));patchNew(dest);check(dest);var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);dest.accept(w);b=w.toByteArray();for(var mm:read(b,ClassReader.EXPAND_FRAMES).methods)if(mm.instructions.size()>0)try{new Analyzer<BasicValue>(new BasicVerifier()).analyze(dest.name,mm);}catch(Exception e2){missing.add("VERIFY "+dest.name+" "+mm.name+" "+e2);}}
    if(n.endsWith("refmap.json"))continue;
    if(n.equals("cryonhud.mixins.json"))b=new String(b).replace("\"GameRendererMixin\"","\"GameRendererMixin\",\"CameraZoomMixin\"").getBytes();
    if(n.endsWith(".mixins.json"))b=new String(b).replaceAll(",\\s*\"refmap\"\\s*:\\s*\"[^\"]+\"","").getBytes();
    if(n.equals("fabric.mod.json"))b=new String(b).replace("1.21.11",v).replace(">=21",">=25").replace(">=0.18.0",">=0.20.1").getBytes();
    out.putNextEntry(new ZipEntry(n));out.write(b);out.closeEntry();
   }
   if(p.toString().contains("CryonHUD")){var c=zoomMixin();check(c);var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);out.putNextEntry(new ZipEntry(c.name+".class"));out.write(w.toByteArray());out.closeEntry();}
  }
  for(String s:missing)System.out.println(s);
 }
}
