package dev.cryon.hud.core;
import java.util.List;
public final class HudVisibility {
 private HudVisibility(){}
 public static List<String> placeholder(String label, boolean preview) {
  return preview ? List.of(label) : List.of();
 }
 public static List<String> noWorld(String label, Enum<?> module, boolean preview) {
  return !preview && (module.name().equals("ARMOR") || module.name().equals("POTIONS")) ? List.of() : List.of(label);
 }
}
