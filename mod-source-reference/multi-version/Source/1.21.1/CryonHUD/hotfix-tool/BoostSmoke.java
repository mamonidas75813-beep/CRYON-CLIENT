package dev.cryon.hud.client;
import dev.cryon.hud.core.*;
import java.nio.file.*;
import java.io.*;
import java.util.*;
class BoostSmoke {
 static class Setting implements BoostProfile.Setting{
  String key,cur,target;boolean fail;
  Setting(String k,String a,String b){key=k;cur=a;target=b;}
  public String key(){return key;}public String read(){return cur;}public String target(){return target;}
  public void validate(String v){if(v==null||!v.matches("[0-9]+"))throw new IllegalArgumentException("bad value");}
  public void write(String v){if(fail&&v.equals(target))throw new IllegalStateException("failed option");cur=v;}
 }
 static void ok(boolean b,String s){if(!b)throw new AssertionError(s);}
 public static void main(String[] args)throws Exception{
  Path dir=Files.createTempDirectory("cryon-boost-test-"),backup=dir.resolve("backup.properties");
  BoostProfile p=new BoostProfile(backup);
  Setting a=new Setting("render","12","6"),b=new Setting("graphics","2","1");List<BoostProfile.Setting> opts=List.of(a,b);
  int[] flushed={0};
  p.enable(opts,()->{ok(Files.isRegularFile(backup),"snapshot before write");flushed[0]++;});
  ok(a.cur.equals("6")&&b.cur.equals("1")&&p.active(),"apply");
  // Simulate leaving and reopening Minecraft, with one manually changed option.
  p=new BoostProfile(backup);b.cur="3";p.disable(opts,()->flushed[0]++);
  ok(a.cur.equals("12")&&b.cur.equals("3")&&!p.active(),"restore, preserve manual changes");
  // A rejected setting must undo those already applied.
  b.cur="2";b.fail=true;
  try{p.enable(opts,()->{});throw new AssertionError("expected apply failure");}catch(IOException expected){}
  ok(a.cur.equals("12")&&b.cur.equals("2")&&!p.active(),"transaction rollback");
  b.fail=false;p.enable(opts,()->{});
  Files.writeString(backup,"schema=1\nrender.original=12\nrender.boost=6\n");
  try{p.disable(opts,()->{});throw new AssertionError("expected corrupt backup rejection");}catch(IOException expected){}
  ok(a.cur.equals("6")&&b.cur.equals("1")&&p.active(),"corrupt snapshot leaves settings untouched");
  Files.delete(backup);
  Config cfg=new Config(dir.resolve("config.properties"));cfg.menuWidth=394;cfg.menuHeight=222;cfg.save();
  Config loaded=new Config(dir.resolve("config.properties"));loaded.load();
  ok(loaded.menuWidth==394&&loaded.menuHeight==222,"menu size persists");
  ok(UiLayout.fitWidth(loaded.menuWidth,330)==320&&loaded.menuWidth==394&&UiLayout.fitWidth(loaded.menuWidth,1000)==394,"resize clamp preserves preferred");
  ok(UiLayout.fitHeight(loaded.menuHeight,190)==180&&UiLayout.fitHeight(loaded.menuHeight,800)==222,"height clamp preserves preference");
  ok(flushed[0]==2,"flush count");
  Files.delete(dir.resolve("config.properties"));Files.delete(dir);
  System.out.println("PASS: apply/restore persist across reload, manual edits preserved, failed apply rollback, corrupt backup rejected, menu-size persistence and window clamping");
 }
}
