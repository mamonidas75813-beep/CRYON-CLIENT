package dev.cryon.hud.client;
import dev.cryon.hud.core.*;
import dev.cryon.hud.core.Module;
import java.nio.file.*;
class UiSmoke {
 static void ok(boolean b,String s){if(!b)throw new AssertionError(s);}
 public static void main(String[] a)throws Exception{
  for(int width=160;width<=1200;width++){
   int cols=UiLayout.columns(width),cw=UiLayout.cardWidth(width,cols,7);
   ok(cols>=2&&cols<=4,"cols");
   ok(cw*cols+7*(cols-1)<=width,"grid width");
   int bar=UiLayout.centeredToolbarWidth(width);
   ok(bar>0&&bar<=width-16,"toolbar");
   for(int rows=0;rows<=32;rows++){int max=UiLayout.maxScroll(rows,69,7,100);ok(max>=0,"max");ok(UiLayout.clipScroll(-1,max)==0&&UiLayout.clipScroll(max+10,max)==max,"clamp");}
  }
  Path f=Files.createTempDirectory("cryonui").resolve("config.properties");
  Config c=new Config(f);
  ok(c.style(Module.DIRECTION).cardinalLabels&&c.style(Module.DIRECTION).degreeMarkers,"new defaults");
  c.style(Module.DIRECTION).cardinalLabels=false;c.style(Module.DIRECTION).degreeMarkers=false;
  c.save();Config d=new Config(f);d.load();
  ok(!d.style(Module.DIRECTION).cardinalLabels&&!d.style(Module.DIRECTION).degreeMarkers,"roundtrip");
  var snapshot=d.snapshot();d.reset(Module.DIRECTION);ok(d.style(Module.DIRECTION).cardinalLabels,"reset");d.restore(snapshot);
  ok(!d.style(Module.DIRECTION).cardinalLabels,"undo");
  Files.writeString(f,"DIRECTION.enabled=true\nDIRECTION.scale=1.5\n");
  Config old=new Config(f);old.load();ok(old.on(Module.DIRECTION)&&old.style(Module.DIRECTION).scale==1.5f&&old.style(Module.DIRECTION).cardinalLabels,"0.3.1 migration");
  Files.delete(f);Files.delete(f.getParent());
  System.out.println("PASS: 1,041 grid/toolbar widths, scroll bounds, settings save/load, undo, reset and legacy config migration");
 }
}
