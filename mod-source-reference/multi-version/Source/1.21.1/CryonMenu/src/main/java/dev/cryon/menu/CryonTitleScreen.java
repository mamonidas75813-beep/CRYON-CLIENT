package dev.cryon.menu;

import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.PlayerSkinDrawer;
import net.minecraft.client.util.SkinTextures;
import java.util.function.Supplier;
import net.minecraft.client.gui.screen.pack.PackScreen;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerScreen;
import net.minecraft.client.gui.screen.multiplayer.MultiplayerWarningScreen;
import net.minecraft.client.gui.screen.option.OptionsScreen;
import net.minecraft.client.gui.screen.option.SkinOptionsScreen;
import net.minecraft.client.gui.screen.world.SelectWorldScreen;
import net.minecraft.client.gui.tooltip.Tooltip;
import net.minecraft.client.realms.gui.screen.RealmsMainScreen;
import net.minecraft.text.Text;
import net.minecraft.sound.MusicSound;
import net.minecraft.sound.MusicType;
import net.minecraft.util.Identifier;
import org.lwjgl.glfw.GLFW;

public final class CryonTitleScreen extends Screen {
    private static final Identifier BRAND_LOGO=Identifier.of("cryonmenu","textures/gui/cryon-logo.png");
    private TitleLayout l;
    private boolean dropdownOpen;
    private MenuIconButton more;
    private DropdownItem realms,resourcePacks;
    private Supplier<SkinTextures> skinSupplier;
    public CryonTitleScreen(){super(Text.literal("Cryon Client"));}

    @Override protected void init(){
        dropdownOpen=false;
        skinSupplier=client.getSkinProvider().getSkinTexturesSupplier(client.getGameProfile());
        l=TitleLayout.of(width,height);
        int m=l.margin(),t=l.top(),icon=l.icon(),gap=l.gap();
        int x=(width-l.menuWidth())/2;
        int step=l.rowHeight()+l.rowGap();
        addDrawableChild(new MenuIconButton(m,t,icon,l.iconContent(),MenuIcon.SWITCH,Text.literal("Switch to vanilla menu"),()->CryonMenuClient.switchTo(client,false)));
        int right=width-m-icon;
        addDrawableChild(new MenuIconButton(right-2*(icon+gap),t,icon,l.iconContent(),MenuIcon.HUD,Text.literal("HUD (Right Shift)"),this::openHud));
        addDrawableChild(new MenuIconButton(right-(icon+gap),t,icon,l.iconContent(),MenuIcon.SETTINGS,Text.translatable("menu.options"),()->client.setScreen(new OptionsScreen(this,client.options))));
        more=addDrawableChild(new MenuIconButton(right,t,icon,l.iconContent(),MenuIcon.MORE,Text.literal("More options"),()->setDropdown(!dropdownOpen)));

        addDrawableChild(new PillButton(x,l.menuY(),l.menuWidth(),l.rowHeight(),Text.translatable("menu.singleplayer"),MenuIcon.SINGLE,l.scale(),()->client.setScreen(new SelectWorldScreen(this))));
        PillButton multiplayer=new PillButton(x,l.menuY()+step,l.menuWidth(),l.rowHeight(),Text.translatable("menu.multiplayer"),MenuIcon.MULTI,l.scale(),
            ()->client.setScreen(client.options.skipMultiplayerWarning?new MultiplayerScreen(this):new MultiplayerWarningScreen(this)));
        multiplayer.active=client.isMultiplayerEnabled();
        if(!multiplayer.active)multiplayer.setTooltip(Tooltip.of(Text.translatable("title.multiplayer.disabled")));
        addDrawableChild(multiplayer);
        addDrawableChild(new PillButton(x,l.menuY()+2*step,l.menuWidth(),l.rowHeight(),Text.literal("Skin options"),MenuIcon.SKIN,l.scale(),()->client.setScreen(new SkinOptionsScreen(this,client.options))));
        addDrawableChild(new PillButton((width-l.quitWidth())/2,l.quitY(),l.quitWidth(),l.quitHeight(),Text.translatable("menu.quit"),MenuIcon.QUIT,l.scale(),()->client.scheduleStop()));

        int inset=l.p(3),row=l.p(19);
        // Selectable children are rendered as an overlay after base widgets so resizing never
        // allows a main menu button to cover the open dropdown.
        realms=addSelectableChild(new DropdownItem(l.dropX()+inset,l.dropY()+inset,l.dropWidth()-2*inset,row,MenuIcon.REALMS,Text.literal("Minecraft Realms"),l.scale(),
            ()->{setDropdown(false);client.setScreen(new RealmsMainScreen(this));}));
        resourcePacks=addSelectableChild(new DropdownItem(l.dropX()+inset,l.dropY()+l.p(24),l.dropWidth()-2*inset,row,MenuIcon.PACKS,Text.literal("Resource Packs"),l.scale(),this::openResourcePacks));
        setDropdown(false);
    }
    private void openResourcePacks(){
        setDropdown(false);
        client.setScreen(new PackScreen(client.getResourcePackManager(),manager->{
            client.options.refreshResourcePacks(manager);
            client.setScreen(this);
        },client.getResourcePackDir(),Text.translatable("resourcePack.title")));
    }
    private void openHud(){setDropdown(false);client.setScreen(new HudComingSoonScreen(this));}
    private void setDropdown(boolean open){
        dropdownOpen=open;
        if(realms==null||resourcePacks==null)return;
        realms.visible=open;realms.active=open&&client.isMultiplayerEnabled();
        resourcePacks.visible=open;resourcePacks.active=open;
        if(!open&&(getFocused()==realms||getFocused()==resourcePacks))setFocused(more);
    }
    @Override public boolean mouseClicked(double x,double y,int button){
        if(dropdownOpen){
            boolean inside=x>=l.dropX()&&x<l.dropX()+l.dropWidth()&&y>=l.dropY()&&y<l.dropY()+l.dropHeight();
            if(inside){
                if(realms.mouseClicked(x,y,button)||resourcePacks.mouseClicked(x,y,button))return true;
                return true;
            }
            if(!more.isMouseOver(x,y))setDropdown(false);
        }
        return super.mouseClicked(x,y,button);
    }
    @Override public boolean keyPressed(int key,int scan,int mods){
        if(key==GLFW.GLFW_KEY_RIGHT_SHIFT){openHud();return true;}
        if(key==GLFW.GLFW_KEY_ESCAPE&&dropdownOpen){setDropdown(false);return true;}
        return super.keyPressed(key,scan,mods);
    }
    // Avoid Screen's default second panorama/blur pass.
    @Override public void renderBackground(DrawContext ctx,int mouseX,int mouseY,float delta){}

    private void drawBrand(DrawContext c){
        String label="CRYON CLIENT";
        float textScale=1.35f*l.scale();
        int brand=l.brandSize(),gap=l.p(8);
        int tw=ScaledText.width(textRenderer,label,textScale),total=brand+gap+tw;
        int x=(width-total)/2,y=l.brandY();
        RenderSystem.enableBlend();RenderSystem.defaultBlendFunc();
        try{
            c.setShaderColor(1,1,1,1);
            c.drawTexture(BRAND_LOGO,x,y,brand,brand,0f,0f,256,256,256,256);
        }finally{c.setShaderColor(1,1,1,1);RenderSystem.disableBlend();}
        ScaledText.draw(c,textRenderer,label,x+brand+gap,y+(brand-8*textScale)/2,textScale,0xFFFFFFFF);
    }
    private void drawAccount(DrawContext c){
        float s=l.scale();
        int right=width-l.margin()-3*l.icon()-3*l.gap();
        int available=right-(l.margin()+l.icon()+l.gap());
        int skinSize=l.p(14),textOffset=l.p(24),endPad=l.p(9);
        if(available<textOffset+endPad+l.p(12))return;
        String user=client.getSession().getUsername();
        int maxText=Math.min(l.p(112),available-textOffset-endPad);
        if(ScaledText.width(textRenderer,user,s)>maxText)
            user=textRenderer.trimToWidth(user,Math.max(0,(int)(maxText/s)-textRenderer.getWidth("...")))+"...";
        int chipW=ScaledText.width(textRenderer,user,s)+textOffset+endPad,chipX=right-chipW;
        PillButton.pill(c,chipX,l.top(),chipW,l.icon(),0xC4000000);
        PlayerSkinDrawer.draw(c,skinSupplier.get(),chipX+l.p(5),l.top()+(l.icon()-skinSize)/2,skinSize);
        ScaledText.draw(c,textRenderer,user,chipX+textOffset,l.top()+(l.icon()-8*s)/2,s,0xFFF2F6F8);
    }
    private void drawFooter(DrawContext c){
        float s=l.scale();
        String version="Minecraft "+client.getGameVersion()+" / Fabric",rev="CryonMenu 0.1.4";
        int v=ScaledText.width(textRenderer,version,s),r=ScaledText.width(textRenderer,rev,s);
        int free=(width-l.quitWidth())/2-l.margin()-l.gap();
        int y=height-l.margin()-l.p(8);
        if(v<free)ScaledText.draw(c,textRenderer,version,l.margin(),y,s,0xFFD9E6EA);
        if(r<free)ScaledText.draw(c,textRenderer,rev,width-l.margin()-r,y,s,0xFFD9E6EA);
    }
    @Override public void render(DrawContext c,int mx,int my,float delta){
        renderPanoramaBackground(c,delta);
        drawBrand(c);drawAccount(c);drawFooter(c);
        super.render(c,mx,my,delta);
        if(dropdownOpen){
            int radius=l.p(5);
            for(int row=0;row<l.dropHeight();row++){
                int edge=Math.min(row,l.dropHeight()-1-row);
                int inset=edge>=radius?0:Math.max(0,(int)Math.ceil(radius-Math.sqrt(Math.max(0,radius*radius-Math.pow(radius-edge-.5,2)))));
                c.fill(l.dropX()+inset,l.dropY()+row,l.dropX()+l.dropWidth()-inset,l.dropY()+row+1,0xED080C0E);
            }
            realms.render(c,mx,my,delta);resourcePacks.render(c,mx,my,delta);
        }
    }
    @Override public boolean shouldPause(){return false;}
    @Override public boolean shouldCloseOnEsc(){return false;}
    @Override public MusicSound getMusic(){return MusicType.MENU;}
}
