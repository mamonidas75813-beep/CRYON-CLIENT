import java.util.*;import java.util.zip.*;import java.nio.file.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;
public class CrashFix implements Opcodes {
 static final String MENU="dev/cryon/menu/",HUD="dev/cryon/hud/",G="Lnet/minecraft/client/gui/GuiGraphicsExtractor;";
 static int changed;
 static void removeArgs(MethodNode m,MethodInsnNode i,int n){for(int j=0;j<n;j++)m.instructions.insertBefore(i,new InsnNode(POP));}
 static byte[] patch(byte[] bytes,String v)throws Exception{
  ClassNode c=new ClassNode();new ClassReader(bytes).accept(c,ClassReader.EXPAND_FRAMES);
  boolean modern=v.startsWith("26."),late=modern&&v.startsWith("26.4"),changedClass=false;
  for(MethodNode m:c.methods){
   if(v.equals("1.21.11")&&Set.of(MENU+"MenuIconButton",MENU+"PillButton",MENU+"DropdownItem").contains(c.name)&&m.name.equals("method_48579")&&m.desc.equals("(Lnet/minecraft/class_332;IIF)V")){
      m.name="method_75752";changed++;changedClass=true;
   }
   for(AbstractInsnNode ins:m.instructions.toArray()){
    if(ins instanceof MethodInsnNode i){
      if(c.name.equals(HUD+"client/HudEditor")&&i.getOpcode()==INVOKESTATIC&&i.desc.equals("()Z")&&Set.of("method_25441","method_25442").contains(i.name)&&(modern||Set.of("1.21.9","1.21.10","1.21.11").contains(v))){
        String mc=modern?"net/minecraft/client/Minecraft":"net/minecraft/class_310";
        m.instructions.insertBefore(i,new MethodInsnNode(INVOKESTATIC,mc,modern?"getInstance":"method_1551","()L"+mc+";",false));
        i.owner=mc;i.name=i.name.equals("method_25441")?(modern?"hasControlDown":"method_74188"):(modern?"hasShiftDown":"method_74187");i.setOpcode(INVOKEVIRTUAL);i.itf=false;
        changed++;changedClass=true;
      }
      if(modern&&c.name.startsWith(MENU)&&i.name.equals("renderPanorama")&&i.desc.equals("("+G+"F)V")){
        i.name="extractPanorama";
        if(late){removeArgs(m,i,1);i.desc="("+G+")V";}
        changed++;changedClass=true;
      }
      if(late&&c.name.equals(MENU+"CryonTitleScreen")&&i.owner.equals(MENU+"DropdownItem")&&i.name.equals("extractRenderState")&&i.desc.equals("("+G+"IIF)V")){
        removeArgs(m,i,3);i.desc="("+G+")V";changed++;changedClass=true;
      }
      if(late&&c.name.equals(HUD+"client/WorkspaceScreen")&&i.name.equals("extractBackground")&&i.desc.equals("("+G+"IIF)V")){
        removeArgs(m,i,3);i.desc="("+G+")V";changed++;changedClass=true;
      }
    }else if(ins instanceof FieldInsnNode f&&c.name.equals(HUD+"client/CryonHudClient")&&modern&&(v.equals("26.3")||late)&&f.owner.equals("com/mojang/blaze3d/platform/InputConstants$Type")&&f.name.equals("KEYSYM")){
        f.name="KEYBOARD";changed++;changedClass=true;
    }else if(ins instanceof LdcInsnNode l&&c.name.equals(MENU+"CryonTitleScreen")&&l.cst instanceof String s&&s.matches("CryonMenu 0\\.\\d+\\.\\d+")){
        l.cst="CryonMenu 0.2.3";changed++;changedClass=true;
    }
   }
  }
  if(!changedClass)return bytes;
  ClassWriter w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);byte[] out=w.toByteArray();
  ClassNode check=new ClassNode();new ClassReader(out).accept(check,ClassReader.EXPAND_FRAMES);
  for(var m:check.methods)if(m.instructions.size()>0)new Analyzer<>(new BasicVerifier()).analyze(check.name,m);
  return out;
 }
 public static void main(String[] a)throws Exception{
  Path root=Path.of(a[0]),out=Path.of(a[1]);try(var files=Files.walk(root)){for(Path p:files.filter(x->x.toString().endsWith(".jar")).sorted().toList()){
    String v=p.getParent().getFileName().toString();boolean hud=p.getFileName().toString().startsWith("CryonHUD");String ov=hud?"0.4.2":"0.2.2",nv=hud?"0.4.3":"0.2.3";
    Path dest=out.resolve(v).resolve(p.getFileName().toString().replace(ov,nv));Files.createDirectories(dest.getParent());changed=0;
    try(var z=new ZipFile(p.toFile());var o=new ZipOutputStream(Files.newOutputStream(dest))){
      for(var e:Collections.list(z.entries())){String n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
        if(n.endsWith(".class")&&n.startsWith("dev/cryon/"))b=patch(b,v);
        if(n.equals("fabric.mod.json")){String s=new String(b,java.nio.charset.StandardCharsets.UTF_8);if(!s.contains("\""+ov+"\""))throw new IllegalStateException("missing old version "+p);b=s.replace("\""+ov+"\"","\""+nv+"\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);}
        o.putNextEntry(new ZipEntry(n));o.write(b);o.closeEntry();
      }
    }
    System.out.println(v+" "+(hud?"HUD":"Menu")+" patched instructions="+changed);
  }}
 }
}
