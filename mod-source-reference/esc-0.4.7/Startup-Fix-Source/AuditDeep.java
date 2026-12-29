import java.util.*;import java.nio.file.*;import org.objectweb.asm.*;import org.objectweb.asm.tree.*;
public class AuditDeep extends Audit implements Opcodes{
 static String pkg(String s){return s.substring(0,s.lastIndexOf('/')+1);}
 static boolean child(String c,String o){if(c==null)return false;if(c.equals(o))return true;var n=get(c);if(n==null)return false;if(child(n.superName,o))return true;for(String p:n.interfaces)if(child(p,o))return true;return false;}
 static String nest(String c){var n=get(c);return n!=null&&n.nestHostClass!=null?n.nestHostClass:c;}
 static boolean access(String c,String o,int a){return (a&ACC_PUBLIC)!=0||c.equals(o)||(get(c)!=null&&get(o)!=null&&nest(c).equals(nest(o)))||((a&ACC_PRIVATE)!=0?false:pkg(c).equals(pkg(o))||((a&ACC_PROTECTED)!=0&&child(c,o)));}
 static record F(String owner,FieldNode node){}
 static F ff(String o,String n,String d,Set<String> seen){if(o==null||!seen.add(o))return null;var c=get(o);if(c==null)return null;for(var f:c.fields)if(f.name.equals(n)&&f.desc.equals(d))return new F(o,f);for(String x:c.interfaces){var f=ff(x,n,d,seen);if(f!=null)return f;}return ff(c.superName,n,d,seen);}
 static boolean isMixin(ClassNode c){return c.name.contains("/mixin/");}
 static String site;
 static void checkM(ClassNode c,String o,String name,String desc,int op,boolean itf){var owner=get(o);if(owner==null)return;var f=method(o,name,desc,new HashSet<>());if(f==null){if(!Set.of("getClass","hashCode","equals","toString","clone","ordinal","name").contains(name))System.out.println(site+" MISSING "+o+"."+name+desc);return;}if(!access(c.name,f.owner(),f.method().access)&&!isMixin(c))System.out.println(site+" ACCESS METHOD "+f.owner()+"."+name+desc+" "+f.method().access);
 if(((f.method().access&ACC_STATIC)!=0)!=(op==INVOKESTATIC))System.out.println(site+" STATIC METHOD "+o+"."+name+desc);
 if(((owner.access&ACC_INTERFACE)!=0)!=itf)System.out.println(site+" INTERFACE METHOD "+o+"."+name+desc+" interface="+itf);
 }
 static void checkF(ClassNode c,String o,String n,String d,int op){var f=ff(o,n,d,new HashSet<>());if(f==null)return;if(!access(c.name,f.owner(),f.node().access)&&!isMixin(c))System.out.println(site+" ACCESS FIELD "+f.owner()+"."+n+d+" "+f.node().access);
 if(((f.node().access&ACC_STATIC)!=0)!=(op==GETSTATIC||op==PUTSTATIC))System.out.println(site+" STATIC FIELD "+o+"."+n+d);}
 static void handle(ClassNode c,Handle h){switch(h.getTag()){case H_GETFIELD->checkF(c,h.getOwner(),h.getName(),h.getDesc(),GETFIELD);case H_GETSTATIC->checkF(c,h.getOwner(),h.getName(),h.getDesc(),GETSTATIC);case H_PUTFIELD->checkF(c,h.getOwner(),h.getName(),h.getDesc(),PUTFIELD);case H_PUTSTATIC->checkF(c,h.getOwner(),h.getName(),h.getDesc(),PUTSTATIC);case H_INVOKEVIRTUAL,H_INVOKESTATIC,H_INVOKESPECIAL,H_NEWINVOKESPECIAL,H_INVOKEINTERFACE->checkM(c,h.getOwner(),h.getName(),h.getDesc(),switch(h.getTag()){case H_INVOKESTATIC->INVOKESTATIC;case H_INVOKEVIRTUAL->INVOKEVIRTUAL;case H_INVOKEINTERFACE->INVOKEINTERFACE;default->INVOKESPECIAL;},h.isInterface());}}
 public static void main(String[] a)throws Exception{read(a[0]);try(var p=Files.list(Path.of(System.getProperty("cryon.audit.root","base/Fabric"),a[0]))){for(var f:p.toList())if(f.toString().endsWith(".jar"))mod(f);}scanLoaded();}
 static void scanLoaded(){for(var c:mods.values())for(var m:c.methods){site=c.name+" "+m.name;for(var i:m.instructions){if(i instanceof MethodInsnNode x)checkM(c,x.owner,x.name,x.desc,x.getOpcode(),x.itf);if(i instanceof FieldInsnNode x)checkF(c,x.owner,x.name,x.desc,x.getOpcode());if(i instanceof InvokeDynamicInsnNode x){handle(c,x.bsm);for(var arg:x.bsmArgs)if(arg instanceof Handle h)handle(c,h);}}}}
}
