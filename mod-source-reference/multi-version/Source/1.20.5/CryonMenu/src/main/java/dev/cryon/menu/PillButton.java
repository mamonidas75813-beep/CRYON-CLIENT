package dev.cryon.menu;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.widget.PressableWidget;
import net.minecraft.text.Text;
import net.minecraft.util.Identifier;
final class PillButton extends PressableWidget {
    private static final Identifier CAPSULE=Identifier.of("cryonmenu","textures/gui/capsule.png");
    private final Runnable action;
    private final MenuIcon icon;
    private final float contentScale;
    private float hoverAmount;
    PillButton(int x,int y,int w,int h,Text text,boolean primary,Runnable action){this(x,y,w,h,text,null,action);}
    PillButton(int x,int y,int w,int h,Text text,MenuIcon icon,Runnable action){this(x,y,w,h,text,icon,1f,action);}
    PillButton(int x,int y,int w,int h,Text text,MenuIcon icon,float contentScale,Runnable action){super(x,y,w,h,text);this.action=action;this.icon=icon;this.contentScale=contentScale;}
    @Override public void onPress(){if(active)action.run();}
    static int insetAt(int row,int height){double r=height/2.0,dy=Math.abs(row+0.5-r);return (int)Math.ceil(r-Math.sqrt(Math.max(0,r*r-dy*dy)));}
    static int radius(int w,int h){return Math.min(w,h)/2;}
    static void pill(DrawContext c,int x,int y,int w,int h,int color){
        if(w<=0||h<=0)return;
        int r=radius(w,h);
        if(r<1){c.fill(x,y,x+w,y+h,color);return;}
        if(w-2*r>0)c.fill(x+r,y,x+w-r,y+h,color);
        RenderSystem.enableBlend();RenderSystem.defaultBlendFunc();
        try{
            c.setShaderColor(((color>>>16)&255)/255f,((color>>>8)&255)/255f,(color&255)/255f,((color>>>24)&255)/255f);
            c.drawTexture(CAPSULE,x,y,r,h,0f,0f,64,128,128,128);
            c.drawTexture(CAPSULE,x+w-r,y,r,h,64f,0f,64,128,128,128);
        }finally{c.setShaderColor(1,1,1,1);RenderSystem.disableBlend();}
    }
    @Override protected void renderWidget(DrawContext c,int mx,int my,float delta){
        boolean selected=active&&(isHovered()||isFocused());
        hoverAmount+=((selected?1f:0f)-hoverAmount)*Math.min(1f,Math.max(.05f,delta*.22f));
        int base=active?((0xD0-Math.round(hoverAmount*28))<<24):0x80000000;
        pill(c,getX(),getY(),getWidth(),getHeight(),base);
        int color=active?0xFFF4F7FA:0xFF969C9E;
        var font=MinecraftClient.getInstance().textRenderer;
        int iw=icon==null?0:Math.max(1,Math.round(icon.size()*contentScale));
        // Keep a consistent relationship between icon, text, and capsule at any GUI scale.
        int gap=icon==null?0:Math.max(2,Math.round(7*contentScale));
        int pad=Math.max(3,Math.round(6*contentScale));
        int available=Math.max(1,getWidth()-2*pad-iw-gap);
        Text label=getMessage();
        if(ScaledText.width(font,label,contentScale)>available)
            label=Text.literal(font.trimToWidth(label.getString(),Math.max(1,(int)(available/contentScale))));
        int tw=ScaledText.width(font,label,contentScale), group=iw+gap+tw;
        int gx=getX()+(getWidth()-group)/2;
        if(icon!=null)icon.draw(c,gx,getY()+(getHeight()-iw)/2,iw,active?0xFFFFFFFF:0x80FFFFFF);
        ScaledText.draw(c,font,label,gx+iw+gap,getY()+(getHeight()-8*contentScale)/2,contentScale,color);
    }
    @Override protected void appendClickableNarrations(NarrationMessageBuilder b){appendDefaultNarrations(b);}
}
