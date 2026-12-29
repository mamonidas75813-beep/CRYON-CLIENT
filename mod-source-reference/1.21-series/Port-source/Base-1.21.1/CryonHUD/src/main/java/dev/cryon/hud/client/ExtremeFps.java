package dev.cryon.hud.client;
import dev.cryon.hud.core.*;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.option.*;
import java.util.*;
import java.util.function.*;
/** Uses native Minecraft options, not game-process memory tricks, registry changes or fabricated FPS. */
final class ExtremeFps {
 private static final System.Logger LOG=System.getLogger("CryonHUD");
 private static <T> BoostProfile.Setting setting(String key,SimpleOption<T> option,T boost,Function<T,String> encode,Function<String,T> decode){
  return new BoostProfile.Setting(){
   public String key(){return key;}
   public String read(){return encode.apply(option.getValue());}
   public String target(){return encode.apply(boost);}
   public void validate(String raw){decode.apply(raw);}
   public void write(String raw){option.setValue(decode.apply(raw));}
  };
 }
 private static BoostProfile.Setting bool(String key,SimpleOption<Boolean> option,boolean value){
  return setting(key,option,value,String::valueOf,s->{if(!s.equals("true")&&!s.equals("false"))throw new IllegalArgumentException("Invalid boolean");return Boolean.parseBoolean(s);});
 }
 private static BoostProfile.Setting integer(String key,SimpleOption<Integer> option,int value,int min,int max){
  return setting(key,option,value,String::valueOf,s->{int v=Integer.parseInt(s);if(v<min||v>max)throw new IllegalArgumentException("Invalid option");return v;});
 }
 private static BoostProfile.Setting decimal(String key,SimpleOption<Double> option,double value){
  return setting(key,option,value,String::valueOf,s->{double v=Double.parseDouble(s);if(!Double.isFinite(v)||v<0.1||v>10)throw new IllegalArgumentException("Invalid scale");return v;});
 }
 private static <E extends Enum<E>> BoostProfile.Setting enumeration(String key,SimpleOption<E> option,E value){
  E[] constants=value.getDeclaringClass().getEnumConstants();
  return setting(key,option,value,e->Integer.toString(e.ordinal()),s->{int i=Integer.parseInt(s);if(i<0||i>=constants.length)throw new IllegalArgumentException("Invalid enum");return constants[i];});
 }
 private static List<BoostProfile.Setting> settings(GameOptions o){
  return List.of(
   integer("viewDistance",o.getViewDistance(),Math.min(o.getViewDistance().getValue(),6),2,64),
   decimal("entityDistance",o.getEntityDistanceScaling(),Math.min(o.getEntityDistanceScaling().getValue(),0.75)),
   enumeration("graphics",o.getGraphicsMode(),GraphicsMode.FAST),
   enumeration("clouds",o.getCloudRenderMode(),CloudRenderMode.OFF),
   enumeration("particles",o.getParticles(),ParticlesMode.MINIMAL),
   bool("entityShadows",o.getEntityShadows(),false),
   bool("ambientOcclusion",o.getAo(),false),
   integer("biomeBlend",o.getBiomeBlendRadius(),0,0,7),
   bool("vsync",o.getEnableVsync(),false),
   integer("maxFps",o.getMaxFps(),260,10,260)
  );
 }
 static boolean active(Config cfg){return new BoostProfile(cfg.boostBackupPath()).active();}
 static String toggle(MinecraftClient mc,Config cfg){
  BoostProfile profile=new BoostProfile(cfg.boostBackupPath());
  try{
   if(profile.active()){profile.disable(settings(mc.options),mc.options::write);return "Previous graphics restored";}
   profile.enable(settings(mc.options),mc.options::write);return "Extreme FPS active";
  }catch(Exception|LinkageError e){LOG.log(System.Logger.Level.WARNING,"Extreme FPS adjustment failed; preserved backup if present",e);return "Boost error — backup kept if present";}
 }
}
