package dev.cryon.menu;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.text.Text;
final class ScaledText {
    private ScaledText(){}
    static int width(TextRenderer font,Text text,float scale){return (int)Math.ceil(font.getWidth(text)*scale);}
    static int width(TextRenderer font,String text,float scale){return (int)Math.ceil(font.getWidth(text)*scale);}
    static void draw(DrawContext c,TextRenderer font,Text text,float x,float y,float scale,int color){
        c.getMatrices().push();
        c.getMatrices().translate(x,y,0);
        c.getMatrices().scale(scale,scale,1f);
        c.drawTextWithShadow(font,text,0,0,color);
        c.getMatrices().pop();
    }
    static void draw(DrawContext c,TextRenderer font,String text,float x,float y,float scale,int color){
        draw(c,font,Text.literal(text),x,y,scale,color);
    }
}
