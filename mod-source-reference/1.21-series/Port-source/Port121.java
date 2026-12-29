import java.nio.file.*;import java.util.*;import java.util.zip.*;
import jdk.internal.org.objectweb.asm.*;import jdk.internal.org.objectweb.asm.tree.*;import jdk.internal.org.objectweb.asm.tree.analysis.*;
import static jdk.internal.org.objectweb.asm.Opcodes.*;
class Port121 {
 static String N="net/minecraft/", DC=N+"class_332", ID=N+"class_2960", MAT=N+"class_4587", STACK="org/joml/Matrix3x2fStack", MC=N+"class_310", WORLD=N+"class_638", PL=N+"class_746", SLOT=N+"class_1304", ITEM=N+"class_1799", CLICK=N+"class_11909", KEY=N+"class_11908", MI=N+"class_11910";
 static String HUD="dev/cryon/hud/", MENU="dev/cryon/menu/", CLIENT=HUD+"client/CryonHudClient", CFG=HUD+"core/Config", MOD=HUD+"core/Module", CI="Lorg/spongepowered/asm/mixin/injection/callback/CallbackInfo;", CIR="org/spongepowered/asm/mixin/injection/callback/CallbackInfoReturnable", A="Lorg/spongepowered/asm/mixin/";
 static String R(String n){return "L"+n+";";} static String texture="("+R(DC)+R(ID)+"IIIIFFIIII)V";
 static String helper, matrix;static int v;static boolean hud;
 static void ok(boolean b,String s){if(!b)throw new AssertionError(s);}
 static ClassNode read(byte[] b){var c=new ClassNode();new ClassReader(b).accept(c,ClassReader.EXPAND_FRAMES);return c;}
 static byte[] write(ClassNode c)throws Exception{var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] b=w.toByteArray();for(var m:read(b).methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(c.name,m);return b;}
 static ClassNode cls(String name){var c=new ClassNode();c.version=V21;c.access=ACC_PUBLIC|ACC_SUPER;c.name=name;c.superName="java/lang/Object";return c;}
 static MethodNode meth(ClassNode c,int acc,String n,String d){var m=new MethodNode(acc,n,d,null,null);c.methods.add(m);return m;}
 static void add(MethodNode m,AbstractInsnNode...ns){for(var n:ns)m.instructions.add(n);}
 static InsnNode op(int n){return new InsnNode(n);} static VarInsnNode a(int n){return new VarInsnNode(ALOAD,n);}static VarInsnNode i(int n){return new VarInsnNode(ILOAD,n);}static VarInsnNode f(int n){return new VarInsnNode(FLOAD,n);}static VarInsnNode d(int n){return new VarInsnNode(DLOAD,n);}
 static MethodInsnNode call(int o,String c,String n,String d){return new MethodInsnNode(o,c,n,d,o==INVOKEINTERFACE);}
 static FieldInsnNode field(int o,String c,String n,String d){return new FieldInsnNode(o,c,n,d);}
 static void stat(MethodNode m,String c,String n,String d){add(m,call(INVOKESTATIC,c,n,d));}
 static void virt(MethodNode m,String c,String n,String d){add(m,call(INVOKEVIRTUAL,c,n,d));}
 static void ret(MethodNode m,int r){add(m,op(r));}
 static void reset(MethodNode m){m.instructions.clear();m.tryCatchBlocks.clear();m.localVariables=null;m.visibleLocalVariableAnnotations=null;m.invisibleLocalVariableAnnotations=null;m.maxLocals=Type.getArgumentsAndReturnSizes(m.desc)>>2;m.maxStack=32;}
 static void inject(MethodNode m,String type,String target,String at,boolean cancel,boolean argsOnly){
  var x=new AnnotationNode(A+"injection/"+type+";");var y=new AnnotationNode(A+"injection/At;");y.values=new ArrayList<>(List.of("value",at));
  x.values=new ArrayList<>(List.of("method",List.of(target),"at",List.of(y),"remap",false));
  if(cancel)x.values.addAll(List.of("cancellable",true));if(argsOnly)x.values.addAll(List.of("argsOnly",true,"ordinal",0));
  m.visibleAnnotations=new ArrayList<>(List.of(x));
 }
 static void target(ClassNode c,String owner){var ann=new AnnotationNode(A+"Mixin;");ann.values=new ArrayList<>(List.of("value",List.of(Type.getObjectType(owner))));c.invisibleAnnotations=new ArrayList<>(List.of(ann));}
 static void frame(MethodNode m,LabelNode l){add(m,l,new FrameNode(F_SAME,0,null,0,null));}
 static void replace(MethodInsnNode x,String o,String n,String d,int opcode){x.owner=o;x.name=n;x.desc=d;x.setOpcode(opcode);x.itf=opcode==INVOKEINTERFACE;}
 static void helperCall(MethodInsnNode x,String n){replace(x,helper,n,"("+R(x.owner)+x.desc.substring(1),INVOKESTATIC);}
 static ClassNode genHelper(){
  var c=cls(helper);c.fields.add(new FieldNode(ACC_PRIVATE|ACC_STATIC,"tint","I",null,null));
  var init=meth(c,ACC_STATIC,"<clinit>","()V");add(init,op(ICONST_M1),field(PUTSTATIC,helper,"tint","I"),op(RETURN));
  var t=meth(c,ACC_PUBLIC|ACC_STATIC,"tint","("+R(DC)+"FFFF)V");
  int[] idx={4,1,2,3},shift={24,16,8,0};for(int j=0;j<4;j++){add(t,f(idx[j]),new LdcInsnNode(255f),op(FMUL),call(INVOKESTATIC,"java/lang/Math","round","(F)I"));if(shift[j]!=0)add(t,new IntInsnNode(BIPUSH,shift[j]),op(ISHL));if(j>0)add(t,op(IOR));}add(t,field(PUTSTATIC,helper,"tint","I"),op(RETURN));
  var m=meth(c,ACC_PUBLIC|ACC_STATIC,"texture",texture);add(m,a(0));
  String pipe;
  if(v<6){
   pipe="Ljava/util/function/Function;";
   var bootstrap=new Handle(H_INVOKESTATIC,"java/lang/invoke/LambdaMetafactory","metafactory","(Ljava/lang/invoke/MethodHandles$Lookup;Ljava/lang/String;Ljava/lang/invoke/MethodType;Ljava/lang/invoke/MethodType;Ljava/lang/invoke/MethodHandle;Ljava/lang/invoke/MethodType;)Ljava/lang/invoke/CallSite;",false);
   add(m,new InvokeDynamicInsnNode("apply","()"+pipe,bootstrap,Type.getMethodType("(Ljava/lang/Object;)Ljava/lang/Object;"),new Handle(H_INVOKESTATIC,N+"class_1921","method_62277","("+R(ID)+")"+R(N+"class_1921"),false),Type.getMethodType("("+R(ID)+")"+R(N+"class_1921"))));
  }else{pipe="Lcom/mojang/blaze3d/pipeline/RenderPipeline;";add(m,field(GETSTATIC,N+"class_10799","field_56883",pipe));}
  add(m,a(1),i(2),i(3),f(6),f(7),i(4),i(5),i(8),i(9),i(10),i(11),field(GETSTATIC,helper,"tint","I"));virt(m,DC,"method_25293","("+pipe+R(ID)+"IIFFIIIIIII)V");ret(m,RETURN);
  if(hud){
   var time=meth(c,ACC_PUBLIC|ACC_STATIC,"time","("+R(WORLD)+"J)V");add(time,a(0));virt(time,WORLD,"method_28104","()"+R(WORLD+"$class_5271"));add(time,new VarInsnNode(LLOAD,1));virt(time,WORLD+"$class_5271","method_165","(J)V");ret(time,RETURN);
   if(v>=5){var armor=meth(c,ACC_PUBLIC|ACC_STATIC,"armor","("+R(PL)+")Ljava/lang/Iterable;");add(armor,op(ICONST_4),new TypeInsnNode(ANEWARRAY,ITEM));String[] slots={"field_6166","field_6172","field_6174","field_6169"};for(int j=0;j<4;j++){add(armor,op(DUP),new IntInsnNode(BIPUSH,j),a(0),field(GETSTATIC,SLOT,slots[j],R(SLOT)));virt(armor,PL,"method_6118","("+R(SLOT)+")"+R(ITEM));add(armor,op(AASTORE));}stat(armor,"java/util/Arrays","asList","([Ljava/lang/Object;)Ljava/util/List;");ret(armor,ARETURN);}
   if(v>=9){
    var border=meth(c,ACC_PUBLIC|ACC_STATIC,"border","("+R(DC)+"IIIII)V");
    // Preserve selection frame: four one-pixel rectangles.
    for(int k=0;k<4;k++){add(border,a(0));if(k==0){add(border,i(1),i(2),i(1),i(3),op(IADD),i(2),op(ICONST_1),op(IADD));}else if(k==1){add(border,i(1),i(2),i(4),op(IADD),op(ICONST_1),op(ISUB),i(1),i(3),op(IADD),i(2),i(4),op(IADD));}else if(k==2){add(border,i(1),i(2),i(1),op(ICONST_1),op(IADD),i(2),i(4),op(IADD));}else{add(border,i(1),i(3),op(IADD),op(ICONST_1),op(ISUB),i(2),i(1),i(3),op(IADD),i(2),i(4),op(IADD));}add(border,i(5));virt(border,DC,"method_25294","(IIIII)V");}
    ret(border,RETURN);
    var get=meth(c,ACC_PUBLIC|ACC_STATIC,"noHitboxes","("+R(N+"class_898")+")Z");add(get,op(ICONST_0),op(IRETURN));
    var set=meth(c,ACC_PUBLIC|ACC_STATIC,"noHitboxes","("+R(N+"class_898")+"Z)V");ret(set,RETURN);
   }
  }
  if(v>=6){
   var g=meth(c,ACC_PUBLIC|ACC_STATIC,"matrices","("+R(DC)+")"+R(matrix));add(g,new TypeInsnNode(NEW,matrix),op(DUP),a(0));virt(g,DC,"method_51448","()"+R(STACK));add(g,call(INVOKESPECIAL,matrix,"<init>","("+R(STACK)+")V"));ret(g,ARETURN);
  }
  if(v>=9){
   var make=meth(c,ACC_PUBLIC|ACC_STATIC,"click","(DDI)"+R(CLICK));add(make,new TypeInsnNode(NEW,CLICK),op(DUP),d(0),d(2),new TypeInsnNode(NEW,MI),op(DUP),i(4),op(ICONST_0),call(INVOKESPECIAL,MI,"<init>","(II)V"),call(INVOKESPECIAL,CLICK,"<init>","(DD"+R(MI)+")V"));ret(make,ARETURN);
   var key=meth(c,ACC_PUBLIC|ACC_STATIC,"key","(III)"+R(KEY));add(key,new TypeInsnNode(NEW,KEY),op(DUP),i(0),i(1),i(2),call(INVOKESPECIAL,KEY,"<init>","(III)V"));ret(key,ARETURN);
  }
  return c;
 }
 static ClassNode genMatrix(){var c=cls(matrix);c.fields.add(new FieldNode(ACC_PRIVATE|ACC_FINAL,"stack",R(STACK),null,null));
  var init=meth(c,ACC_PUBLIC,"<init>","("+R(STACK)+")V");add(init,a(0),call(INVOKESPECIAL,"java/lang/Object","<init>","()V"),a(0),a(1),field(PUTFIELD,matrix,"stack",R(STACK)),op(RETURN));
  for(String[] x:new String[][]{{"method_22903","pushMatrix","()V"},{"method_22909","popMatrix","()V"},{"method_46416","translate","(FFF)V"},{"method_22905","scale","(FFF)V"}}){
   var m=meth(c,ACC_PUBLIC,x[0],x[2]);add(m,a(0),field(GETFIELD,matrix,"stack",R(STACK)));if(x[2].contains("F"))add(m,f(1),f(2));virt(m,STACK,x[1],x[2].contains("F")?"(FF)Lorg/joml/Matrix3x2f;":"()"+R(STACK));add(m,op(POP),op(RETURN));
  }return c;
 }
 static void fixFrames(MethodNode m){if(m.localVariables!=null)for(var l:m.localVariables)if(l.desc.equals(R(MAT)))l.desc=R(matrix);for(var n:m.instructions)if(n instanceof FrameNode f){if(f.local!=null)Collections.replaceAll(f.local,MAT,matrix);if(f.stack!=null)Collections.replaceAll(f.stack,MAT,matrix);}}
 static void hooks(ClassNode c){
  if(c.name.endsWith("/FrameLimitMixin")){target(c,N+"class_9919");for(var m:c.methods)if(m.name.contains("cryon"))inject(m,"Inject","method_61937()I","RETURN",true,false);}
  if(c.name.endsWith("/GameRendererMixin"))for(var m:c.methods)if(m.name.equals("cryonZoom")){
    reset(m);m.signature=null;inject(m,"Inject","method_3196("+R(N+"class_4184")+"FZ)F","RETURN",true,false);var end=new LabelNode();
    add(m,i(3),new JumpInsnNode(IFEQ,end),call(INVOKESTATIC,CLIENT,"zooming","()Z"),new JumpInsnNode(IFEQ,end),a(4),a(4));virt(m,CIR,"getReturnValueF","()F");add(m,field(GETSTATIC,CLIENT,"CFG",R(CFG)),field(GETFIELD,CFG,"zoomFov","I"),op(I2F));stat(m,"java/lang/Math","min","(FF)F");stat(m,"java/lang/Float","valueOf","(F)Ljava/lang/Float;");virt(m,CIR,"setReturnValue","(Ljava/lang/Object;)V");frame(m,end);ret(m,RETURN);
  }
  if(c.name.endsWith("/WorldHook")){
   c.methods.removeIf(m->!m.name.equals("<init>"));var m=meth(c,ACC_PRIVATE,"cryonBlockColor","(I)I");
   String block=v>=11?"("+R(MAT)+R(N+"class_4588")+"DDD"+R(N+"class_12074")+"IF)V":v>=9?"("+R(MAT)+R(N+"class_4588")+"DDD"+R(N+"class_12074")+"I)V":"("+R(MAT)+R(N+"class_4588")+R(N+"class_1297")+"DDD"+R(N+"class_2338")+R(N+"class_2680")+"I)V";
   inject(m,"ModifyVariable","method_22712"+block,"HEAD",false,true);var off=new LabelNode();
   add(m,field(GETSTATIC,MOD,"BLOCK",R(MOD)));stat(m,CLIENT,"on","("+R(MOD)+")Z");add(m,new JumpInsnNode(IFEQ,off),field(GETSTATIC,CLIENT,"CFG",R(CFG)),field(GETSTATIC,MOD,"BLOCK",R(MOD)));virt(m,CFG,"style","("+R(MOD)+")"+R(CFG+"$Style"));add(m,field(GETFIELD,CFG+"$Style","text","I"),new LdcInsnNode(0xff000000),op(IOR),op(IRETURN));frame(m,off);add(m,i(1),op(IRETURN));
  }
  if(c.name.endsWith("/ScreenBlurMixin"))for(var m:c.methods)if(m.name.contains("skipMenuBlur")){
    m.desc="("+CI+")V";m.localVariables=null;for(var n:m.instructions.toArray())if(n instanceof VarInsnNode x&&x.var==2)x.var=1;else if(n instanceof FrameNode x&&x.local!=null&&x.local.size()>1)x.local.remove(1);
    inject(m,"Inject","method_57734"+(v>=6?"("+R(DC)+")V":"()V"),"HEAD",true,false);
  }
  if(v>=9&&c.name.endsWith("/MouseMixin"))for(var m:c.methods)if(m.name.equals("cryonClick")){
   m.desc="(J"+R(MI)+"I"+CI+")V";reset(m);inject(m,"Inject","method_1601(J"+R(MI)+"I)V","HEAD",false,false);var end=new LabelNode();
   add(m,i(4),op(ICONST_1),new JumpInsnNode(IF_ICMPNE,end));stat(m,MC,"method_1551","()"+R(MC));add(m,field(GETFIELD,MC,"field_1755",R(N+"class_437")),new JumpInsnNode(IFNONNULL,end),field(GETSTATIC,CLIENT,"STATS",R(HUD+"core/Telemetry")),a(3));virt(m,MI,"comp_4801","()I");stat(m,"java/lang/System","currentTimeMillis","()J");virt(m,HUD+"core/Telemetry","click","(IJ)V");frame(m,end);ret(m,RETURN);
  }
 }
 static void bridgeInput(ClassNode c,MethodNode old){
  String name=old.name,oldDesc=old.desc,newDesc=switch(name){case "method_25402"->"("+R(CLICK)+"Z)Z";case "method_25403"->"("+R(CLICK)+"DD)Z";case "method_25406"->"("+R(CLICK)+")Z";case "method_25404"->"("+R(KEY)+")Z";default->null;};
  if(newDesc==null)return;
  old.name="cryonLegacy"+name;var m=meth(c,ACC_PUBLIC,name,newDesc);add(m,a(0));
  if(name.equals("method_25404")){for(String method:List.of("comp_4795","comp_4796","comp_4797")){add(m,a(1));virt(m,KEY,method,"()I");}}
  else {for(String method:List.of("comp_4798","comp_4799","method_74245")){add(m,a(1));virt(m,CLICK,method,method.equals("method_74245")?"()I":"()D");}if(name.equals("method_25403"))add(m,d(2),d(4));}
  virt(m,c.name,old.name,oldDesc);ret(m,IRETURN);
 }
 static void inputCall(MethodNode m,MethodInsnNode x){
  String n=x.name,d=x.desc;if(!List.of("method_25402","method_25403","method_25404","method_25406").contains(n))return;
  InsnList ins=new InsnList();if(n.equals("method_25404")){ins.add(call(INVOKESTATIC,helper,"key","(III)"+R(KEY)));x.desc="("+R(KEY)+")Z";}
  else if(n.equals("method_25403")){
   int k=m.maxLocals;m.maxLocals+=4;ins.add(new VarInsnNode(DSTORE,k+2));ins.add(new VarInsnNode(DSTORE,k));ins.add(call(INVOKESTATIC,helper,"click","(DDI)"+R(CLICK)));ins.add(new VarInsnNode(DLOAD,k));ins.add(new VarInsnNode(DLOAD,k+2));x.desc="("+R(CLICK)+"DD)Z";
  }else{ins.add(call(INVOKESTATIC,helper,"click","(DDI)"+R(CLICK)));if(n.equals("method_25402"))ins.add(op(ICONST_0));x.desc="("+R(CLICK)+(n.equals("method_25402")?"Z":"")+")Z";}
  m.instructions.insertBefore(x,ins);
 }
 static void patch(ClassNode c){
  hooks(c);
  if(v>=9&&c.name.endsWith("/OptionsHook"))for(var m:c.methods)for(var n:m.instructions.toArray())if(n instanceof MethodInsnNode x&&x.name.equals("cryonCategories")){var q=n;for(int j=0;j<6;){var next=q.getNext();if(q.getOpcode()>=0){m.instructions.remove(q);j++;}q=next;}}
  if(v>=9)for(var m:c.methods)if(m.name.equals("method_25306")&&m.desc.equals("()V")){m.desc="("+R(N+"class_11907")+")V";m.maxLocals=Math.max(m.maxLocals,2);}
  if(v>=11&&c.name.endsWith("/ExtremeFps"))for(var m:c.methods)if(m.name.equals("settings"))for(var n:m.instructions.toArray()){
    if(n instanceof LdcInsnNode l&&"graphics".equals(l.cst)){var q=n;for(int j=0;j<5;){var next=q.getNext();if(q.getOpcode()>=0){m.instructions.remove(q);j++;}q=next;}}
    if(n instanceof MethodInsnNode x&&x.owner.equals("java/util/List")&&x.name.equals("of"))x.desc=x.desc.replaceFirst("Ljava/lang/Object;","");
  }
  if(c.name.equals(CLIENT))c.methods.removeIf(m->m.name.equals("renderWorld"));
  for(var m:new ArrayList<>(c.methods)){
   boolean gui=false;
   for(var n:m.instructions.toArray())if(n instanceof MethodInsnNode x){
    if(x.owner.equals("com/mojang/blaze3d/systems/RenderSystem")&&List.of("enableBlend","disableBlend","defaultBlendFunc").contains(x.name)){m.instructions.remove(x);continue;}
    if(x.owner.equals(DC)){
     switch(x.name){
      case "method_25293"->helperCall(x,"texture");
      case "method_51422"->helperCall(x,"tint");
      case "method_51440"->{if(v>=4){m.instructions.insertBefore(x,op(ICONST_0));x.desc=x.desc.replace("IIII)V","IIIIZ)V");}}
      case "method_51448"->{if(v>=6){replace(x,helper,"matrices","("+R(DC)+")"+R(matrix),INVOKESTATIC);gui=true;}}
      case "method_25303","method_27535","method_51433"->{if(v>=6&&x.desc.endsWith(")I")){x.desc=x.desc.substring(0,x.desc.length()-1)+"V";var next=x.getNext();while(next!=null&&next.getOpcode()<0)next=next.getNext();ok(next!=null&&next.getOpcode()==POP,"text return used by "+c.name+" "+m.name);m.instructions.remove(next);}}
      case "method_49601"->{if(v>=9)helperCall(x,"border");}
     }
    }
    if(v>=6&&x.owner.equals(MAT)&&List.of("method_22903","method_22905","method_22909","method_46416").contains(x.name)&&!c.name.contains("/mixin/")){x.owner=matrix;gui=true;}
    if(x.name.equals("method_8435")&&x.owner.equals(WORLD))helperCall(x,"time");
    if(v>=5&&x.name.equals("method_5661"))helperCall(x,"armor");
    if(v>=9&&x.name.equals("method_3955")||v>=9&&x.name.equals("method_3958"))helperCall(x,"noHitboxes");
    if(v>=9&&x.owner.equals(N+"class_304")&&x.name.equals("<init>")&&x.desc.endsWith("Ljava/lang/String;)V")){
      var cat=N+"class_304$class_11900";m.instructions.insertBefore(x,op(POP));m.instructions.insertBefore(x,field(GETSTATIC,cat,"field_62556",R(cat)));x.desc=x.desc.substring(0,x.desc.length()-"Ljava/lang/String;)V".length())+R(cat)+(v>=11?"I":"")+")V";if(v>=11)m.instructions.insertBefore(x,op(ICONST_0));
    }
    if(v>=9&&x.name.equals("method_52858")){m.instructions.insertBefore(x,op(ICONST_1));x.name="method_73544";x.desc=x.desc.replace("GameProfile;)","GameProfile;Z)");}
    if(v>=9&&x.desc.matches("\\((DDI|DDIDD|III)\\)Z"))inputCall(m,x);
   }
   if(gui)fixFrames(m);
   if(v>=9&&List.of("method_25402","method_25403","method_25404","method_25406").contains(m.name))bridgeInput(c,m);
  }
  if(v>=9&&c.name.equals(MOD)){
   for(var m:c.methods)if(m.name.equals("<clinit>"))for(var n:m.instructions.toArray())if(n instanceof FieldInsnNode x&&x.getOpcode()==PUTSTATIC&&x.name.equals("HITBOX")){
    for(var q=x.getPrevious();q!=null;q=q.getPrevious())if(q.getOpcode()==ICONST_1){m.instructions.set(q,op(ICONST_0));break;}
   }
  }
 }
 public static void main(String[] a)throws Exception{
  v=Integer.parseInt(a[0]);hud=a[1].contains("CryonHUD");helper=(hud?HUD:MENU)+"port/Compat";matrix=(hud?HUD:MENU)+"port/GuiMatrix";
  try(var z=new ZipFile(a[1]);var out=new ZipOutputStream(Files.newOutputStream(Path.of(a[2])))){
   int count=0;
   for(var e:z.stream().toList()){
    if(e.isDirectory())continue;String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
    if(n.endsWith(".class")){var c=read(b);patch(c);b=write(c);count++;}
    if(v>=9&&n.equals("cryonhud.mixins.json"))b=new String(b).replace("\"KeyCategoryAccess\",","").getBytes();
    if(n.equals("fabric.mod.json"))b=new String(b).replace("\"minecraft\": \"1.21.1\"","\"minecraft\": \"1.21."+v+"\"").replace(">=0.16.10",">=0.18.0").getBytes();
    out.putNextEntry(new ZipEntry(n));out.write(b);out.closeEntry();
   }
   for(var c:List.of(genHelper(),genMatrix())){if(c.name.equals(matrix)&&v<6)continue;out.putNextEntry(new ZipEntry(c.name+".class"));out.write(write(c));out.closeEntry();count++;}
   System.out.println("VERIFIED "+a[2]+" "+count);
  }
 }
}
