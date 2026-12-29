package dev.cryon.hud.client;
import net.minecraft.client.gui.DrawContext;
import dev.cryon.hud.core.Module;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.util.Identifier;
import java.util.*;

/** Low-cost GUI primitives and pre-rasterized Lucide vector textures. */
final class UiPaint {
 static final int BASE=0xee101b24,PANEL=0xee17252e,PANEL_HOVER=0xff243c49, BORDER=0xff3d525e,ACCENT=0xff43e8f2,ACTIVE=0xff17515d,FG=0xffffffff,MUTED=0xffa3b8c5;
 static void panel(DrawContext c,int x,int y,int w,int h,int bg,int edge){
  if(w<7||h<7){if(w>0&&h>0)c.fill(x,y,x+w,y+h,bg);return;}
  HudDraw.rounded(c,x+1,y+1,w-2,h-2,bg,true);
  c.fill(x+3,y,x+w-3,y+1,edge);c.fill(x+3,y+h-1,x+w-3,y+h,edge);
  c.fill(x,y+3,x+1,y+h-3,edge);c.fill(x+w-1,y+3,x+w,y+h-3,edge);
  c.fill(x+1,y+1,x+3,y+2,edge);c.fill(x+w-3,y+1,x+w-1,y+2,edge);
  c.fill(x+1,y+h-2,x+3,y+h-1,edge);c.fill(x+w-3,y+h-2,x+w-1,y+h-1,edge);
 }
 private static final Map<String,Identifier> TEXTURES=new HashMap<>();
 private static final Identifier LOGO=Identifier.of("cryonhud","textures/gui/cryon-logo.png");
 static void center(DrawContext c,TextRenderer tr,String text,int x,int y,int col){
  c.drawText(tr,text,x-tr.getWidth(text)/2,y,col,false);
 }
 static void icon(DrawContext c,String key,int x,int y,int size){
  Identifier id=TEXTURES.computeIfAbsent(key,k->Identifier.of("cryonhud","textures/gui/modules/"+k+".png"));
  c.drawTexture(id,x,y,size,size,0f,0f,96,96,96,96);
 }
 static void logo(DrawContext c,int x,int y){c.drawTexture(LOGO,x,y,25,25,0f,0f,256,256,256,256);}
 static void toggle(DrawContext c,int x,int y,boolean on){
  HudDraw.rounded(c,x,y,26,12,on?ACTIVE:0xff465964,true);
  HudDraw.rounded(c,x+(on?15:2),y+2,9,8,FG,true);
 }
 static void gear(DrawContext c,int x,int y,int col){icon(c,"gear",x,y,12);}
 static void moduleIcon(DrawContext c,Module m,int x,int y,int col){icon(c,m.name().toLowerCase(Locale.ROOT),x,y,22);}
}
