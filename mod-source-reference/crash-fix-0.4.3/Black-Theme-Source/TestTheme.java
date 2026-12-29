package dev.cryon.hud.core;
import java.nio.file.*;
public class TestTheme {
 public static void main(String[] args)throws Exception {
  Path p=Files.createTempFile("cryon-theme",".properties");
  try{
   Config c=new Config(p);
   if(c.style(Module.FPS).bg!=0)throw new AssertionError("default not black");
   Files.writeString(p,"FPS.bg=1055786\nPING.bg=1193046\nZOOM.bg=0\nFPS.opacity=51\n");
   c.load();
   if(c.style(Module.FPS).bg!=0 || c.style(Module.PING).bg!=1193046 || c.style(Module.ZOOM).bg!=0 || c.style(Module.FPS).opacity!=51)throw new AssertionError("migration");
   c.save(); c.load();
   if(c.style(Module.FPS).bg!=0 || c.style(Module.PING).bg!=1193046)throw new AssertionError("persistence");
  }finally{Files.deleteIfExists(p);}
 }
}
