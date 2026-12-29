import java.util.*;import java.nio.file.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.*;import org.objectweb.asm.tree.analysis.*;
class PostAudit extends AuditDeep implements Opcodes{
 public static void main(String[] a)throws Exception{
  read(a[0]);try(var p=Files.list(Path.of("pause-out/Fabric",a[0]))){for(var f:p.toList())if(f.toString().endsWith(".jar"))mod(f);}
  for(var c:mods.values()){abstractCheck(c);for(var m:c.methods){if(!m.name.startsWith("<")&&(m.access&ACC_STATIC)==0){var f=method(c.superName,m.name,m.desc,new HashSet<>());if(f!=null&&(f.method().access&ACC_FINAL)!=0)System.out.println("FINAL "+c.name+" "+m.name+m.desc);}
   if(m.instructions.size()>0&&!c.name.contains("/mixin/")&&a[0].startsWith("26."))try{new Analyzer<BasicValue>(new VerifyTypes.V(c)).analyze(c.name,m);}catch(Exception e){System.out.println("TYPE "+c.name+" "+m.name+" "+e.getMessage());}
  }}
  scanLoaded();
  var hook=mods.get("dev/cryon/menu/mixin/StartupHook");if(hook==null||mods.get("dev/cryon/hud/mixin/FpsStartupHook")==null)throw new AssertionError("Missing startup hook");
 }
}
