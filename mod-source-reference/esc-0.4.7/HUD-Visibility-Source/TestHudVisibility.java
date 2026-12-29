import dev.cryon.hud.core.HudVisibility;
import java.util.List;
public class TestHudVisibility {
 enum Widget { ARMOR,POTIONS,FPS }
 static int count;
 static void check(List<String> got,List<String> expected){count++;if(!got.equals(expected))throw new AssertionError(got);}
 public static void main(String[] args){
  check(HudVisibility.placeholder("Armor  —",false),List.of());
  check(HudVisibility.placeholder("Effects  —",false),List.of());
  check(HudVisibility.placeholder("Armor  —",true),List.of("Armor  —"));
  check(HudVisibility.placeholder("Effects  —",true),List.of("Effects  —"));
  check(HudVisibility.noWorld("armor sample",Widget.ARMOR,false),List.of());
  check(HudVisibility.noWorld("potion sample",Widget.POTIONS,false),List.of());
  check(HudVisibility.noWorld("armor sample",Widget.ARMOR,true),List.of("armor sample"));
  check(HudVisibility.noWorld("potion sample",Widget.POTIONS,true),List.of("potion sample"));
  check(HudVisibility.noWorld("FPS",Widget.FPS,false),List.of("FPS"));
  System.out.println(count+" visibility assertions passed");
 }
}
