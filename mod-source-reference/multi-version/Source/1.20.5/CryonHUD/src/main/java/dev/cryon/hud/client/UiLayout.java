package dev.cryon.hud.client;
final class UiLayout {
 static int fitWidth(int preferred,int screen){return Math.max(1,Math.min(Math.max(160,preferred),screen-10));}
 static int fitHeight(int preferred,int screen){return Math.max(1,Math.min(Math.max(120,preferred),screen-10));}
 static int columns(int width){return width>=520?4:width>=390?3:2;}
 static int cardWidth(int width,int cols,int gap){return Math.max(1,(width-(cols-1)*gap)/cols);}
 static int centeredToolbarWidth(int screen){return Math.min(360,Math.max(60,screen-16));}
 static int maxScroll(int rows,int cardHeight,int gap,int viewport){return Math.max(0,rows*(cardHeight+gap)-gap-Math.max(0,viewport));}
 static int clipScroll(int s,int max){return Math.max(0,Math.min(s,max));}
}
