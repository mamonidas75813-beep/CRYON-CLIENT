package dev.cryon.menu;

import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.text.Text;
import java.util.Comparator;
import java.util.List;

final class InstalledModsScreen extends Screen {
    private final Screen parent;
    private List<String> mods = List.of();
    private int offset;
    InstalledModsScreen(Screen parent) { super(Text.literal("Installed Mods")); this.parent=parent; }
    @Override protected void init() {
        mods=FabricLoader.getInstance().getAllMods().stream().map(m->m.getMetadata())
            .sorted(Comparator.comparing(m->m.getName().toLowerCase(java.util.Locale.ROOT)))
            .map(m->m.getName()+"  "+m.getVersion().getFriendlyString()).toList();
        addDrawableChild(new PillButton(width/2-56,height-28,112,20,Text.literal("Back"),false,this::close));
    }
    private int rows() { return Math.max(1,(height-68)/15); }
    @Override public boolean mouseScrolled(double mx,double my,double horizontal,double vertical) {
        offset=Math.max(0,Math.min(Math.max(0,mods.size()-rows()),offset-(int)Math.signum(vertical)*3)); return true;
    }
    @Override public void renderBackground(DrawContext ctx,int mx,int my,float delta) {}
    @Override public void render(DrawContext ctx,int mx,int my,float delta) {
        renderPanoramaBackground(ctx,delta);
        ctx.fill(0,0,width,height,0xAA000000);
        ctx.drawCenteredTextWithShadow(textRenderer,"Installed Mods ("+mods.size()+")",width/2,12,0xFF91E9F5);
        int x=Math.max(10,width/2-150);
        int w=Math.min(300,width-20);
        for(int i=0;i<rows()&&offset+i<mods.size();i++){
            int y=32+i*15;
            ctx.fill(x,y,x+w,y+13,0xA0000000);
            ctx.drawTextWithShadow(textRenderer,textRenderer.trimToWidth(mods.get(offset+i),w-10),x+5,y+3,0xFFF1F4F6);
        }
        super.render(ctx,mx,my,delta);
    }
    @Override public void close(){client.setScreen(parent);}
}
