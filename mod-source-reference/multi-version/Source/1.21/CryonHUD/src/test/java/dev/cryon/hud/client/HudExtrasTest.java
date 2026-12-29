package dev.cryon.hud.client;
import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import java.nio.file.*;
import java.util.*;
public class HudExtrasTest {
 public static class Player {
  public float getHealth(){return 17;}
  public float getMaxHealth(){return 20;}
  public float getYaw(){return 180;}
  public Food getHungerManager(){return new Food();}
  public Item getMainHandStack(){return new Item();}
 }
 public static class Food {public int getFoodLevel(){return 17;}}
 public static class Item {
  public boolean isEmpty(){return false;}
  public boolean isDamageable(){return true;}
  public int getMaxDamage(){return 100;}
  public int getDamage(){return 20;}
  public Txt getName(){return new Txt();}
 }
 public static class Txt {public String getString(){return "Test sword";}}
 public static class World {public long getTimeOfDay(){return 6000;}}
 public static class Client {public Player player=new Player();public World world=new World();public Object currentScreen;}
 static void eq(String a,String b){if(!a.equals(b))throw new AssertionError(a+" != "+b);}
 static String line(Module m,Client c,Config cfg){return HudExtras.lines(List.of("fallback"),m,c,false,cfg).getFirst();}
 public static void main(String[] args)throws Exception{
  Config cfg=new Config(Files.createTempDirectory("cryon-extra").resolve("config"));Client c=new Client();
  HudExtras.tick(c,cfg);
  eq(line(Module.HEALTH,c,cfg),"Health 17.0 / 20.0");
  eq(line(Module.FOOD,c,cfg),"Hunger 17 / 20");
  eq(line(Module.FACING,c,cfg),"Facing North");
  eq(line(Module.HELD_ITEM,c,cfg),"Test sword");
  eq(line(Module.ITEM_DURABILITY,c,cfg),"Durability 80 / 100");
  eq(line(Module.WORLD_TIME,c,cfg),"World 12:00");
  eq(line(Module.PLAY_TIME,c,cfg),"Play 00:00:00");
  cfg.customText="Test Cryon";eq(line(Module.CUSTOM_TEXT,c,cfg),"Test Cryon");
  eq(line(Module.FPS,c,cfg),"fallback");
  c.player=null;eq(line(Module.HEALTH,c,cfg),"Health  —");
  if(Arrays.stream(Module.values()).filter(m->m.available).count()!=46)throw new AssertionError("available count");
  System.out.println("PASS: 10 widget/legacy fallback checks and catalog count");
 }
}
