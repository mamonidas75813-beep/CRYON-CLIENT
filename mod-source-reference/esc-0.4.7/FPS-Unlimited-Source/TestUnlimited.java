import dev.cryon.hud.core.*;import java.nio.file.*;
public class TestUnlimited {
 static int n;
 static void check(int actual,int expected){n++;if(actual!=expected)throw new AssertionError("Expected "+expected+" got "+actual);}
 public static void main(String[] args)throws Exception {
  Path t=Files.createTempDirectory("cryon-unlimited-test");
  try {
   Config c=new Config(t.resolve("config.properties"));
   FpsState.set(false);
   check(FpsState.limit(180,true,false,260,c),260);
   check(FpsState.limit(60,true,false,260,c),260);
   check(FpsState.limit(260,true,false,260,c),260);
   check(FpsState.limit(360,true,false,260,c),360);
   check(FpsState.limit(30,true,false,260,c),30);
   check(FpsState.limit(10,true,false,260,c),10);
   check(FpsState.limit(180,true,true,260,c),180);
   check(FpsState.limit(180,false,false,260,c),180);
   check(FpsState.limit(180,true,false,180,c),180);
   check(FpsState.limit(60,true,false,120,c),60);
   c.limitUnfocused=true;
   check(FpsState.limit(180,false,false,260,c),c.unfocusedFps);
   check(FpsState.limit(10,false,false,260,c),10);
   FpsState.set(true);
   check(FpsState.limit(180,true,false,260,c),260);
   check(FpsState.limit(180,true,false,180,c),180);
   System.out.println(n+" assertions passed");
  }finally{Files.deleteIfExists(t);}
 }
}
