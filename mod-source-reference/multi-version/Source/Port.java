import java.nio.file.*;
import java.util.*;
import java.util.zip.*;
import jdk.internal.org.objectweb.asm.*;
import jdk.internal.org.objectweb.asm.tree.*;
import jdk.internal.org.objectweb.asm.tree.analysis.*;
import static jdk.internal.org.objectweb.asm.Opcodes.*;
class Port {
 static final String T="Lnet/minecraft/class_9779;", TT="Lnet/minecraft/client/render/RenderTickCounter;";
 static String desc(String d){return d==null?null:d.replace(T,"F").replace(TT,"F");}
 static void require(boolean b,String s){if(!b)throw new AssertionError(s);}
 static void anns(List<AnnotationNode> data){if(data==null)return;for(var a:data)if(a.values!=null)for(int j=1;j<a.values.size();j+=2)a.values.set(j,value(a.values.get(j)));}
 static Object value(Object v){if(v instanceof String s)return desc(s);if(v instanceof AnnotationNode a){anns(List.of(a));return a;}if(v instanceof List<?> l){var a=new ArrayList<Object>();for(var x:l)a.add(value(x));return a;}return v;}
 static void frames(List<Object> l){if(l==null)return;for(int i=0;i<l.size();i++)if("net/minecraft/class_9779".equals(l.get(i)))l.set(i,FLOAT);}
 static byte[] adapt(byte[] buf,boolean legacy)throws Exception{
  var c=new ClassNode();new ClassReader(buf).accept(c,ClassReader.EXPAND_FRAMES);
  if(legacy){
   for(var m:c.methods){
    boolean old=m.desc.contains(T);m.desc=desc(m.desc);m.signature=desc(m.signature);
    anns(m.visibleAnnotations);anns(m.invisibleAnnotations);
    if(m.localVariables!=null)for(var l:m.localVariables){l.desc=desc(l.desc);l.signature=desc(l.signature);}
    for(var n:m.instructions){
     if(n instanceof FrameNode f){frames(f.local);frames(f.stack);}
     if(n instanceof MethodInsnNode x){
      if(x.owner.equals("net/minecraft/class_2960")&&x.name.equals("method_60655")){require(x.desc.equals("(Ljava/lang/String;Ljava/lang/String;)Lnet/minecraft/class_2960;"),"identifier descriptor");x.name="method_43902";}
      x.desc=desc(x.desc);
     }
     if(old&&n instanceof VarInsnNode v&&c.name.endsWith("/NativeHudHook")&&v.var==2&&v.getOpcode()==ALOAD)v.setOpcode(FLOAD);
    }
   }
  }
  for(var m:c.methods)if(m.instructions.size()>0)new Analyzer<BasicValue>(new BasicVerifier()).analyze(c.name,m);
  if(!legacy)return buf;
  var w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);var out=w.toByteArray();
  require(!new String(out,java.nio.charset.StandardCharsets.ISO_8859_1).contains("class_9779"),"old tick type");
  require(!new String(out,java.nio.charset.StandardCharsets.ISO_8859_1).contains("method_60655"),"old identifier remap");
  return out;
 }
 public static void main(String[] a)throws Exception{
  boolean legacy=a[0].startsWith("1.20.");int count=0;
  try(var z=new ZipFile(a[1]);var out=new ZipOutputStream(Files.newOutputStream(Path.of(a[2])))){
   for(var e:z.stream().toList()){
    if(e.isDirectory())continue;var n=e.getName();byte[] b=z.getInputStream(e).readAllBytes();
    if(n.endsWith(".class")){b=adapt(b,legacy);count++;}
    if(n.equals("fabric.mod.json"))b=new String(b).replace("\"minecraft\": \"1.21.1\"","\"minecraft\": \""+a[0]+"\"").getBytes();
    if(legacy&&n.endsWith("refmap.json"))b=desc(new String(b)).getBytes();
    out.putNextEntry(new ZipEntry(n));out.write(b);out.closeEntry();
   }
  }
  System.out.println(a[0]+": verified "+count+" classes in "+a[2]);
 }
}
