package dev.cryon.menu;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.widget.PressableWidget;
import net.minecraft.text.Text;

final class DropdownItem extends PressableWidget {
    private final MenuIcon icon;
    private final Runnable action;
    private final float scale;
    DropdownItem(int x,int y,int w,int h,MenuIcon icon,Text text,float scale,Runnable action){
        super(x,y,w,h,text);this.icon=icon;this.action=action;this.scale=scale;
    }
    @Override public void onPress(){if(active)action.run();}
    @Override protected void renderWidget(DrawContext c,int mx,int my,float delta){
        if(active&&(isHovered()||isFocused()))PillButton.pill(c,getX(),getY(),getWidth(),getHeight(),0x40FFFFFF);
        int color=active?0xFFF4F8FA:0xFF7D888B;
        int size=Math.max(1,Math.round(14*scale));
        icon.draw(c,getX()+Math.max(2,Math.round(6*scale)),getY()+(getHeight()-size)/2,size,active?0xFFFFFFFF:0x80FFFFFF);
        ScaledText.draw(c,MinecraftClient.getInstance().textRenderer,getMessage(),getX()+Math.round(24*scale),getY()+(getHeight()-8*scale)/2,scale,color);
    }
    @Override protected void appendClickableNarrations(NarrationMessageBuilder b){appendDefaultNarrations(b);}
}
