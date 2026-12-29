package dev.cryon.hud.core;
import java.nio.file.Files;
/** Native 260 is a sentinel, not a 260 fps target. Respect explicit later caps and idle throttles. */
public final class FpsState {
 public static final int UNLIMITED=260;
 private static volatile int state=-1;
 private FpsState(){}
 public static void set(boolean active){state=active?1:0;}
 public static boolean active(Config cfg){
  int s=state;
  if(s<0){set(cfg!=null&&Files.isRegularFile(cfg.boostBackupPath()));s=state;}
  return s==1;
 }
 public static int limit(int original, boolean focused, boolean iconified, int configured, Config cfg){
  if(iconified)return original;
  if(!focused)return cfg!=null&&cfg.limitUnfocused?Math.min(original,cfg.unfocusedFps):original;
  // Native short/long AFK generally returns 30/10; don't defeat these power-saving modes.
  if(configured>=UNLIMITED&&original>=60)return Math.max(original,UNLIMITED);
  return original;
 }
}
