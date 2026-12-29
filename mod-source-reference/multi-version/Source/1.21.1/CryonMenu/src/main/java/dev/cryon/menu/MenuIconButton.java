package dev.cryon.menu;

import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.narration.NarrationMessageBuilder;
import net.minecraft.client.gui.tooltip.Tooltip;
import net.minecraft.client.gui.widget.PressableWidget;
import net.minecraft.text.Text;

final class MenuIconButton extends PressableWidget {
    private final MenuIcon icon;
    private final Runnable action;
    private final int glyphSize;
    MenuIconButton(int x,int y,int size,MenuIcon icon,Text label,Runnable action){
        this(x,y,size,Math.max(1,Math.round(size*14f/22f)),icon,label,action);
    }
    MenuIconButton(int x,int y,int size,int glyphSize,MenuIcon icon,Text label,Runnable action){
        super(x,y,size,size,label);
        this.icon=icon;this.action=action;this.glyphSize=glyphSize;
        setTooltip(Tooltip.of(label));
    }
    @Override public void onPress(){if(active)action.run();}
    @Override protected void renderWidget(DrawContext c,int mx,int my,float delta){
        boolean hover=isHovered()||isFocused();
        PillButton.pill(c,getX(),getY(),getWidth(),getHeight(),hover&&active?0xB0000000:0xD0000000);
        int size=Math.min(glyphSize,getHeight());
        icon.draw(c,getX()+(getWidth()-size)/2,getY()+(getHeight()-size)/2,size,active?0xFFFFFFFF:0x80FFFFFF);
    }
    @Override protected void appendClickableNarrations(NarrationMessageBuilder b){appendDefaultNarrations(b);}
}
