import java.util.*;import org.objectweb.asm.tree.*;
class Inspect extends Audit {
 public static void main(String[] a)throws Exception{
  for(String v:a){read(v); boolean n=v.startsWith("26.");String p=n?"net/minecraft/client/gui/screens/PauseScreen":"net/minecraft/class_433",s=n?"net/minecraft/client/gui/screens/Screen":"net/minecraft/class_437",b=n?"net/minecraft/client/gui/components/Button":"net/minecraft/class_4185",w=n?"net/minecraft/client/gui/components/AbstractWidget":"net/minecraft/class_339";System.out.println("VERSION "+v);
  for(String t:List.of(p,s,b,w)){ClassNode c=game.get(t);System.out.println("CLASS "+t+" "+(c==null?"MISSING":c.superName));if(c==null)continue;for(var f:c.fields)if(f.desc.equals("Ljava/util/List;")||f.desc.equals("Z")||f.desc.equals("I")||f.name.contains("font")||f.name.equals("field_22793"))System.out.println("F "+f.name+" "+f.desc+" "+f.access);
  for(var m:c.methods)if((m.desc.endsWith(")V")||m.desc.endsWith(")Ljava/util/List;")||m.desc.contains("Component")||m.desc.contains("class_2561"))&& !m.name.startsWith("lambda") && !m.name.startsWith("method_6"))System.out.println("M "+m.name+" "+m.desc+" "+m.access);}
  }
 }
}
