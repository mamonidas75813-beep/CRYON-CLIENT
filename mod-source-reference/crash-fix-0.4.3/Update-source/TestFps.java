import dev.cryon.hud.core.*;import java.nio.file.*;
class TestFps{
 static void eq(int a,int b){if(a!=b)throw new AssertionError(a+" != "+b);}
 public static void main(String[] a)throws Exception{Path t=Files.createTempDirectory("cryon-test");Config c=new Config(t.resolve("config.properties"));
  FpsState.set(false);eq(FpsState.limit(180,true,true,c),180);
  FpsState.set(true);eq(FpsState.limit(180,true,true,c),260);
  eq(FpsState.limit(30,true,true,c),30);eq(FpsState.limit(180,true,false,c),180);
  eq(FpsState.limit(180,false,true,c),180);c.limitUnfocused=true;eq(FpsState.limit(180,false,true,c),30);
  FpsState.set(false);eq(FpsState.limit(180,true,true,c),180);System.out.println("FPS state 7 assertions passed");
 }
}
