package dev.cryon.hud.core;
import java.nio.file.Files;
/** Focused in-world uncapping is opt-in through the reversible Extreme FPS profile. */
public final class FpsState {
 private static volatile int state=-1;
 private FpsState(){}
 public static void set(boolean active){state=active?1:0;}
 public static boolean active(Config cfg){
  int s=state;if(s<0){set(cfg!=null&&Files.isRegularFile(cfg.boostBackupPath()));s=state;}return s==1;
 }
 public static int limit(int original, boolean focused, boolean inWorld, Config cfg){
  if(cfg==null)return original;
  if(!focused)return cfg.limitUnfocused?Math.min(original,cfg.unfocusedFps):original;
  // Preserve vanilla AFK/minimized limits; 260 denotes Unlimited in supported Minecraft options.
  return inWorld&&original>=60&&active(cfg)?Math.max(original,260):original;
 }
}
