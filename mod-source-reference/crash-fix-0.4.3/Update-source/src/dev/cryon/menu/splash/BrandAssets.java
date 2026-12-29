package dev.cryon.menu.splash;
import java.io.*;
public final class BrandAssets {
 private BrandAssets(){}
 public static InputStream stream(InputStream fallback){
  try(InputStream in=BrandAssets.class.getResourceAsStream("/cryon/branding/splash.png")){
   if(in!=null)return new ByteArrayInputStream(in.readAllBytes());
  }catch(IOException e){System.getLogger("CryonMenu").log(System.Logger.Level.WARNING,"Unable to load Cryon splash texture",e);}
  return fallback;
 }
}
