package dev.cryon.menu;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;

final class HudComingSoonScreen extends Screen {
    private final Screen parent;
    HudComingSoonScreen(Screen parent){super(Text.literal("Cryon HUD"));this.parent=parent;}
    @Override protected void init(){
        addDrawableChild(new PillButton(width/2-55,height/2+24,110,22,Text.literal("Back"),false,this::close));
    }
    @Override public void renderBackground(DrawContext ctx,int mx,int my,float delta){}
    @Override public void render(DrawContext ctx,int mx,int my,float delta){
        renderPanoramaBackground(ctx,delta);
        int w=Math.min(260,width-12);
        ctx.fill(width/2-w/2,height/2-42,width/2+w/2,height/2+53,0xC8000000);
        ctx.drawCenteredTextWithShadow(textRenderer,"CRYON HUD",width/2,height/2-25,0xFF8DEBF8);
        ctx.drawCenteredTextWithShadow(textRenderer,"HUD editor will arrive in the next phase.",width/2,height/2-6,0xFFF0F4F6);
        super.render(ctx,mx,my,delta);
    }
    @Override public void close(){client.setScreen(parent);}
}
