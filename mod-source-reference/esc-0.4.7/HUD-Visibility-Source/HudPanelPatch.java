import java.nio.file.*;import java.util.*;import java.util.zip.*;
import jdk.internal.org.objectweb.asm.*;
import jdk.internal.org.objectweb.asm.tree.*;
import jdk.internal.org.objectweb.asm.tree.analysis.*;
public class HudPanelPatch implements Opcodes {
 static final String DRAW="dev/cryon/hud/client/HudDraw", MODULE="dev/cryon/hud/core/Module", STYLE="dev/cryon/hud/core/Config$Style", HELPER="dev/cryon/hud/core/HudVisibility";
 static void req(boolean ok,String desc){if(!ok)throw new AssertionError(desc);}
 static AbstractInsnNode next(AbstractInsnNode i){do{i=i.getNext();}while(i!=null&&i.getOpcode()<0);return i;}
 static AbstractInsnNode prev(AbstractInsnNode i){do{i=i.getPrevious();}while(i!=null&&i.getOpcode()<0);return i;}
 static int constant(AbstractInsnNode i){if(i instanceof IntInsnNode x)return x.operand;if(i instanceof LdcInsnNode x&&x.cst instanceof Integer n)return n;return i.getOpcode()-ICONST_0;}
 static AbstractInsnNode number(int v){return v>=-1&&v<=5?new InsnNode(ICONST_0+v):new IntInsnNode(BIPUSH,v);}
 static MethodInsnNode helper(String n,String d){return new MethodInsnNode(INVOKESTATIC,HELPER,n,d,false);}
 static byte[] patch(byte[] b,String version)throws Exception{
  ClassNode c=new ClassNode();new ClassReader(b).accept(c,ClassReader.EXPAND_FRAMES);
  int placeholders=0,noWorld=0,resize=0,bg=0,space=0,colors=0;
  for(MethodNode m:c.methods){
   if(m.name.equals("lines")){
    for(AbstractInsnNode i:m.instructions.toArray()){
     if(i instanceof LdcInsnNode l&&(l.cst.equals("Armor  —")||l.cst.equals("Effects  —"))){
      var n=next(i);req(n instanceof MethodInsnNode x&&x.owner.equals("java/util/List")&&x.name.equals("of"),"placeholder signature");
      m.instructions.insertBefore(n,new VarInsnNode(ILOAD,2));
      m.instructions.set(n,helper("placeholder","(Ljava/lang/String;Z)Ljava/util/List;"));placeholders++;
     }
     if(noWorld==0&&i instanceof MethodInsnNode x&&x.owner.equals(DRAW)&&x.name.equals("sample")){
      var n=next(i);req(n instanceof MethodInsnNode y&&y.owner.equals("java/util/List")&&y.name.equals("of"),"no-world signature");
      InsnList a=new InsnList();a.add(new VarInsnNode(ALOAD,0));a.add(new VarInsnNode(ILOAD,2));m.instructions.insertBefore(n,a);
      m.instructions.set(n,helper("noWorld","(Ljava/lang/String;Ljava/lang/Enum;Z)Ljava/util/List;"));noWorld++;
     }
    }
   }
   if(m.name.equals("size")){
    for(var i:m.instructions.toArray())if(i instanceof FieldInsnNode f&&f.owner.equals(MODULE)&&f.name.equals("KEYS")){
     var branch=next(i);req(branch instanceof JumpInsnNode&&branch.getOpcode()==IF_ACMPNE,"keys size branch");
     for(var j=next(branch);j!=((JumpInsnNode)branch).label&&j!=null;j=j.getNext())if(j instanceof IntInsnNode n&&n.operand==63){n.operand=78;resize++;}
    }
   }
   if(m.name.equals("render")){
    for(var i:m.instructions.toArray()){
     if(i instanceof FieldInsnNode f&&f.owner.equals(STYLE)&&f.name.equals("background")){
      var jump=next(i);req(jump instanceof JumpInsnNode j&&j.getOpcode()==IFEQ,"background branch");
      var start=prev(i);req(start instanceof VarInsnNode v&&v.getOpcode()==ALOAD&&v.var==7,"style local");
      InsnList a=new InsnList();a.add(new VarInsnNode(ALOAD,2));a.add(new FieldInsnNode(GETSTATIC,MODULE,"KEYS","L"+MODULE+";"));a.add(new JumpInsnNode(IF_ACMPEQ,((JumpInsnNode)jump).label));m.instructions.insertBefore(start,a);bg++;
     }
     if(i instanceof LdcInsnNode l&&l.cst.equals("RMB")){
      // Reuse existing game options/key state call shape, only select the native jump binding.
      var p=next(i);req(constant(p)==39,"RMB x");p=next(p);req(constant(p)==42,"RMB y");p=next(p);req(constant(p)==33,"RMB w");p=next(p);req(constant(p)==17,"RMB h");
      p=next(p);req(p instanceof VarInsnNode v&&v.var==1,"MC local");p=next(p);req(p instanceof FieldInsnNode,"options");var options=(FieldInsnNode)p;p=next(p);req(p instanceof FieldInsnNode,"use key");var binding=(FieldInsnNode)p;p=next(p);req(p instanceof MethodInsnNode k&&k.desc.equals("()Z"),"pressed API");var down=(MethodInsnNode)p;p=next(p);req(p instanceof VarInsnNode v&&v.var==11,"text local");p=next(p);req(p instanceof MethodInsnNode k&&k.owner.equals(DRAW)&&k.name.equals("key"),"key draw");var draw=(MethodInsnNode)p;
      InsnList a=new InsnList();a.add(new VarInsnNode(ALOAD,0));a.add(new VarInsnNode(ALOAD,1));a.add(new LdcInsnNode("—"));for(int n:new int[]{4,61,68,13})a.add(number(n));
      a.add(new VarInsnNode(ALOAD,1));a.add(new FieldInsnNode(GETFIELD,options.owner,options.name,options.desc));
      String jump=version.startsWith("26.")?"keyJump":"field_1903";
      req(binding.name.equals(version.startsWith("26.")?"keyUse":"field_1904"),"key namespace");
      a.add(new FieldInsnNode(GETFIELD,binding.owner,jump,binding.desc));a.add(new MethodInsnNode(down.getOpcode(),down.owner,down.name,down.desc,down.itf));a.add(new VarInsnNode(ILOAD,11));a.add(new MethodInsnNode(draw.getOpcode(),draw.owner,draw.name,draw.desc,draw.itf));m.instructions.insert(p,a);space++;
     }
    }
   }
   if(m.name.equals("key"))for(var i:m.instructions.toArray())if(i instanceof LdcInsnNode l&&l.cst instanceof Integer n){
    if(n==-13619152){l.cst=0xA0505050;colors++;}
    if(n==-16053493){l.cst=0x78000000;colors++;}
   }
  }
  req(placeholders==2&&noWorld==1&&resize==1&&bg==1&&space==1&&colors==2,version+" changes "+placeholders+"/"+noWorld+"/"+resize+"/"+bg+"/"+space+"/"+colors);
  ClassWriter w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] result=w.toByteArray();ClassNode check=new ClassNode();new ClassReader(result).accept(check,ClassReader.EXPAND_FRAMES);
  for(var m:check.methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(check.name,m);
  System.out.println(version+": 2 empty panels, 1 no-world guard, bounds, outer-bg skip, 7th key, 2 tile colors; BasicVerifier PASS");return result;
 }
 public static void main(String[] args)throws Exception{
  byte[] helper=Files.readAllBytes(Path.of("classes",HELPER+".class"));
  Path base=Path.of("base/Fabric"),out=Path.of("out/Fabric");
  try(var paths=Files.walk(base)){for(var src:paths.filter(p->p.toString().endsWith(".jar")).sorted().toList()){
   boolean hud=src.getFileName().toString().startsWith("CryonHUD");String v=src.getParent().getFileName().toString();Path dst=out.resolve(v).resolve(src.getFileName().toString().replace("0.4.5","0.4.6"));Files.createDirectories(dst.getParent());
   if(!hud){Files.copy(src,dst,StandardCopyOption.REPLACE_EXISTING);continue;}
   try(var z=new ZipFile(src.toFile());var o=new ZipOutputStream(Files.newOutputStream(dst))){
    for(var entry:Collections.list(z.entries())){
     String name=entry.getName();byte[] b=z.getInputStream(entry).readAllBytes();if(name.equals(DRAW+".class"))b=patch(b,v);
     if(name.equals("fabric.mod.json"))b=new String(b,java.nio.charset.StandardCharsets.UTF_8).replace("\"0.4.5\"","\"0.4.6\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);
     o.putNextEntry(new ZipEntry(name));o.write(b);o.closeEntry();
    }
    o.putNextEntry(new ZipEntry(HELPER+".class"));o.write(helper);o.closeEntry();
   }
  }}
 }
}
