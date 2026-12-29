package dev.cryon.hud.client;
import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;
import java.util.*;
public final class InstalledModsScreen extends Screen {
    private final Screen parent;private int scroll=0;private TextFieldWidget search;
    public InstalledModsScreen(Screen parent){super(Text.literal("Installed mods"));this.parent=parent;}
    @Override protected void init(){search=new TextFieldWidget(textRenderer,12,25,width-24,20,Text.literal("Search installed mods"));search.setChangedListener(s->scroll=0);addDrawableChild(search);
        addDrawableChild(ButtonWidget.builder(Text.literal("Back"),b->close()).dimensions(width/2-40,height-25,80,20).build());}
    private List<ModContainer> list(){String q=search.getText().toLowerCase(Locale.ROOT);return FabricLoader.getInstance().getAllMods().stream().filter(m->(m.getMetadata().getName()+" "+m.getMetadata().getId()).toLowerCase(Locale.ROOT).contains(q)).sorted(Comparator.comparing(m->m.getMetadata().getName())).toList();}
    @Override public void render(DrawContext c,int mx,int my,float delta){
        c.fill(0,0,width,height,0xff102033);c.drawTextWithShadow(textRenderer,"Installed Fabric mods",12,11,0xff5ce9ee);var list=list();
        int bottom=height-31;scroll=Math.max(0,Math.min(scroll,Math.max(0,list.size()*25-(bottom-49))));
        c.enableScissor(10,49,width-10,bottom);
        for(int i=0;i<list.size();i++){int y=49+i*25-scroll;if(y+25<49||y>bottom)continue;var m=list.get(i).getMetadata();c.fill(12,y,width-12,y+22,0xff1b334b);c.drawText(textRenderer,textRenderer.trimToWidth(m.getName(),width-28),16,y+3,0xffe6f5ff,false);c.drawText(textRenderer,textRenderer.trimToWidth(m.getId()+"  ·  "+m.getVersion().getFriendlyString(),width-28),16,y+13,0xff9bb5cb,false);}
        c.disableScissor();super.render(c,mx,my,delta);
    }
    @Override public boolean mouseScrolled(double x,double y,double dx,double dy){scroll=Math.max(0,scroll-(int)(dy*35));return true;}
    @Override public void close(){if(client!=null)client.setScreen(parent);}
}
