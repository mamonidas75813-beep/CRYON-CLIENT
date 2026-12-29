package dev.cryon.hud.client;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.text.Text;
public final class CryonHome extends Screen {
    private final Screen parent;
    public CryonHome(Screen parent){super(Text.literal("Cryon Client"));this.parent=parent;}
    @Override protected void init(){
        int w=Math.min(178,width-28),x=20,y=Math.max(52,height/2-72);
        addDrawableChild(ButtonWidget.builder(Text.literal("Singleplayer"),b->client.setScreen(new SelectWorldScreen(this))).dimensions(x,y,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Multiplayer / servers"),b->client.setScreen(new MultiplayerScreen(this))).dimensions(x,y+25,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Client workspace"),b->client.setScreen(new WorkspaceScreen(this))).dimensions(x,y+50,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Minecraft options"),b->client.setScreen(new OptionsScreen(this,client.options))).dimensions(x,y+75,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Vanilla title"),b->close()).dimensions(x,y+100,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Installed mods"),b->client.setScreen(new InstalledModsScreen(this))).dimensions(x,y+125,w,20).build());
        addDrawableChild(ButtonWidget.builder(Text.literal("Quit"),b->client.scheduleStop()).dimensions(width-62,height-27,54,20).build());
    }
    @Override public void render(DrawContext c,int mx,int my,float delta){
        c.fillGradient(0,0,width,height,0xff0b1a2b,0xff173b55);
        int cx=width*3/4,cy=height/2;for(int i=0;i<7;i++){int size=15+i*12+(CryonHudClient.CFG.animateTitle?(int)(Math.sin(System.currentTimeMillis()/1200.0+i*.6)*4):0);c.drawBorder(cx-size,cy-size,size*2,size*2,0xff21475d);}
        c.getMatrices().push();c.getMatrices().translate(20,18,0);c.getMatrices().scale(2f,2f,1);c.drawTextWithShadow(textRenderer,"CRYON",0,0,0xff65eafd);c.getMatrices().pop();
        c.drawTextWithShadow(textRenderer,"Fabric 1.21.1 • Client HUD",20,38,0xffb3cbd8);
        if(width>270){c.drawCenteredTextWithShadow(textRenderer,client.getSession().getUsername(),cx,cy,0xffe3f8ff);c.drawCenteredTextWithShadow(textRenderer,"Current Minecraft session",cx,cy+13,0xff9fbbce);}
        super.render(c,mx,my,delta);
    }
    @Override public void close(){if(client!=null)client.setScreen(parent);}
}
