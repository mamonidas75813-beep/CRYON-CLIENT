package dev.cryon.menu;
import com.mojang.blaze3d.systems.RenderSystem;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.util.Identifier;
enum MenuIcon {
    SWITCH("cryon-logo",256),HUD("hud",64),SETTINGS("settings",512),MORE("more",64),
    REALMS("realms",64),PACKS("packs",64),SINGLE("single",64),MULTI("multi",64),SKIN("skin",64),QUIT("quit",64);
    private final Identifier texture;
    private final int textureSize;
    MenuIcon(String file,int textureSize){this.texture=Identifier.of("cryonmenu","textures/gui/"+file+".png");this.textureSize=textureSize;}
    int size(){return 14;}
    void draw(DrawContext c,int x,int y,int color){draw(c,x,y,size(),color);}
    void draw(DrawContext c,int x,int y,int drawSize,int color){
        RenderSystem.enableBlend();RenderSystem.defaultBlendFunc();
        try{
            c.setShaderColor(1,1,1,((color>>>24)&255)/255f);
            c.drawTexture(texture,x,y,drawSize,drawSize,0f,0f,textureSize,textureSize,textureSize,textureSize);
        }finally{c.setShaderColor(1,1,1,1);RenderSystem.disableBlend();}
    }
}
