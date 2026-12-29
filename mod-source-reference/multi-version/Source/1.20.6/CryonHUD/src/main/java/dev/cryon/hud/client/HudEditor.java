package dev.cryon.hud.client;
import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;
import java.util.*;
public final class HudEditor extends Screen {
    private final Screen parent;
    private final Config cfg=CryonHudClient.CFG;
    private final LinkedHashSet<Module> selected=new LinkedHashSet<>();
    private final ArrayDeque<Map<Module,Config.Style>> undo=new ArrayDeque<>(),redo=new ArrayDeque<>();
    private boolean dragging=false,boxing=false,help=false;
    private double startX,startY,endX,endY;
    private int gridSize=8;
    private boolean palette=false;
    private int paletteScroll,paletteMax;
    private String query="";
    private TextFieldWidget search;
    private final ArrayList<PaletteHit> paletteHits=new ArrayList<>();
    private record PaletteHit(Module module,int x,int y,int w,int h,boolean settings){
        boolean has(double px,double py){return px>=x&&px<x+w&&py>=y&&py<y+h;}
    }
    private int toolWidth(){return UiLayout.centeredToolbarWidth(width);}
    private int toolX(){return (width-toolWidth())/2;}
    private int toolStep(){return toolWidth()/6;}
    private int toolY(){return height-38;}
    private int paletteW(){return Math.min(192,Math.max(118,width/2));}
    private int paletteX(){return width-paletteW()-7;}
    private int paletteTop(){return 8;}
    private int paletteBottom(){return toolY()-6;}
    @Override protected void init(){rebuildPalette();}
    private void rebuildPalette(){
        setFocused(null);clearChildren();search=null;
        if(palette){
            search=new TextFieldWidget(textRenderer,paletteX()+6,paletteTop()+23,paletteW()-12,18,Text.literal("Search HUDs"));
            search.setPlaceholder(Text.literal("Search HUDs…"));search.setMaxLength(70);search.setText(query);search.setChangedListener(v->{query=v;paletteScroll=0;});addDrawableChild(search);
        }
    }
    private void togglePalette(){palette=!palette;paletteScroll=0;rebuildPalette();}

    private final EnumMap<Module,HudDraw.Bounds> origins=new EnumMap<>(Module.class);
    public HudEditor(Screen parent){super(Text.literal("Cryon HUD editor"));this.parent=parent;}
    private List<Module> widgets(){return Arrays.stream(Module.values()).filter(m->cfg.on(m)&&m.widget()).toList();}
    private HudDraw.Bounds box(Module m){return HudDraw.bounds(m,client,width,height,true);}
    private void checkpoint(){undo.push(cfg.snapshot());if(undo.size()>80)undo.removeLast();redo.clear();}
    private void undo(){if(!undo.isEmpty()){redo.push(cfg.snapshot());cfg.restore(undo.pop());CryonHudClient.save();}}
    private void redo(){if(!redo.isEmpty()){undo.push(cfg.snapshot());cfg.restore(redo.pop());CryonHudClient.save();}}
    private static float clip(double v){return (float)Math.max(0,Math.min(1,v));}
    private void move(Module m,double x,double y,boolean snapping){
        HudDraw.Bounds b=box(m);Config.Style s=cfg.style(m);
        if(snapping){x=Math.round(x/gridSize)*gridSize;y=Math.round(y/gridSize)*gridSize;}
        s.x=clip(x/Math.max(1,width-b.w()));s.y=clip(y/Math.max(1,height-b.h()));
    }
    private void toolbar(DrawContext c,int i,String text,boolean active,int mx,int my){
        int step=toolStep(),x=toolX()+i*step,y=toolY(),w=step;
        boolean hover=mx>=x&&mx<x+w&&my>=y&&my<y+32;
        if(active||hover)HudDraw.rounded(c,x+2,y+2,w-4,28,active?UiPaint.ACTIVE:0xff293a43,true);
        String glyph=switch(i){case 0->"plus";case 1->"undo";case 2->"redo";case 3->"grid";case 4->"snap";default->"done";};
        UiPaint.icon(c,glyph,x+w/2-6,y+3,12);
        UiPaint.center(c,textRenderer,textRenderer.trimToWidth(text,w-5),x+w/2,y+18,UiPaint.FG);
        if(i<5)c.fill(x+w-1,y+6,x+w,y+26,UiPaint.BORDER);
    }
    private void palette(DrawContext c,int mx,int my){
        paletteHits.clear();
        int x=paletteX(),y=paletteTop(),w=paletteW(),bottom=paletteBottom();
        if(bottom-y<62)return;
        UiPaint.panel(c,x,y,w,bottom-y,UiPaint.BASE,UiPaint.BORDER);
        c.drawText(textRenderer,"+  Add HUD",x+8,y+8,UiPaint.FG,false);
        UiPaint.icon(c,"close",x+w-18,y+5,12);
        int top=y+46,listB=bottom-5,gap=5,cw=UiLayout.cardWidth(w-13,2,gap),ch=49;
        List<Module> order=new ArrayList<>(List.of(Module.FPS,Module.DIRECTION,Module.BLOCK,Module.COORDINATES,Module.KEYS,Module.ARMOR,Module.PING,Module.CPS));
        for(Module m:Module.values())if(m.available&&m.widget()&&!order.contains(m))order.add(m);
        List<Module> modules=order.stream().filter(m->m.title.toLowerCase(Locale.ROOT).contains(query.toLowerCase(Locale.ROOT))).toList();
        paletteMax=UiLayout.maxScroll((modules.size()+1)/2,ch,gap,listB-top);paletteScroll=UiLayout.clipScroll(paletteScroll,paletteMax);
        if(listB<=top)return;
        c.enableScissor(x+4,top,x+w-4,listB);
        for(int i=0;i<modules.size();i++){
            Module m=modules.get(i);int cx=x+5+(i%2)*(cw+gap),cy=top+(i/2)*(ch+gap)-paletteScroll;
            if(cy+ch<=top||cy>=listB)continue;
            boolean on=cfg.on(m),hover=mx>=cx&&mx<cx+cw&&my>=Math.max(cy,top)&&my<Math.min(cy+ch,listB);
            UiPaint.panel(c,cx,cy,cw,ch,hover?UiPaint.PANEL_HOVER:UiPaint.PANEL,on?UiPaint.ACCENT:UiPaint.BORDER);
            UiPaint.moduleIcon(c,m,cx+cw/2-11,cy+4,on?UiPaint.ACCENT:UiPaint.FG);
            UiPaint.gear(c,cx+cw-15,cy+3,UiPaint.MUTED);
            UiPaint.center(c,textRenderer,textRenderer.trimToWidth(m.title,cw-5),cx+cw/2,cy+29,UiPaint.FG);
            c.fill(cx+3,cy+ch-5,cx+cw-3,cy+ch-3,on?UiPaint.ACCENT:UiPaint.BORDER);
            int clippedY=Math.max(top,cy),clippedB=Math.min(listB,cy+ch);
            if(clippedB>clippedY)paletteHits.add(new PaletteHit(m,cx,clippedY,cw,clippedB-clippedY,false));
            int gearY=Math.max(top,cy+1),gearBottom=Math.min(listB,cy+17);
            if(gearBottom>gearY)paletteHits.add(new PaletteHit(m,cx+cw-18,gearY,18,gearBottom-gearY,true));
        }
        c.disableScissor();
        if(modules.isEmpty())c.drawText(textRenderer,"No matching HUDs",x+7,top+5,UiPaint.MUTED,false);
    }
    @Override public void render(DrawContext c,int mx,int my,float delta){
        if(client==null)return;
        if(cfg.grid){for(int x=0;x<width;x+=gridSize)c.fill(x,0,x+1,height,0x3064e4f5);for(int y=0;y<height;y+=gridSize)c.fill(0,y,width,y+1,0x3064e4f5);}
        if(cfg.snap){c.fill(width/2,0,width/2+1,height,0x5752e5e9);c.fill(0,height/2,width,height/2+1,0x5752e5e9);}
        HudDraw.renderAll(c,client,true);
        for(Module m:widgets()){
            HudDraw.Bounds b=box(m);if(!selected.contains(m))continue;
            c.drawBorder(b.x()-1,b.y()-1,b.w()+2,b.h()+2,0xff65e8ff);
            for(int x:new int[]{b.x()-1,b.x()+b.w()-3})for(int y:new int[]{b.y()-1,b.y()+b.h()-3})c.fill(x,y,x+4,y+4,0xff65e8ff);
            int ty=Math.max(0,b.y()-12);
            c.drawTextWithShadow(textRenderer,m.title+"  "+Math.round(cfg.style(m).scale*100)+"%",b.x(),ty,0xffeffcff);
        }
        if(boxing){int x=(int)Math.min(startX,endX),y=(int)Math.min(startY,endY),w=(int)Math.abs(endX-startX),h=(int)Math.abs(endY-startY);c.fill(x,y,x+w,y+h,0x3064e4f5);c.drawBorder(x,y,w,h,0xff65e8ff);}
        UiPaint.panel(c,toolX()-3,toolY()-3,toolWidth()+6,35,UiPaint.BASE,UiPaint.BORDER);
        String[] tools={"Add HUD","Undo","Redo","Grid","Snap","Done"};for(int i=0;i<tools.length;i++)toolbar(c,i,tools[i],(i==0&&palette)||(i==3&&cfg.grid)||(i==4&&cfg.snap)||i==5,mx,my);
        if(width>=310){UiPaint.panel(c,7,7,20,22,UiPaint.PANEL,UiPaint.BORDER);UiPaint.icon(c,"help",10,10,15);}
        if(palette)palette(c,mx,my);
        if(help&&!palette){
            int x=Math.max(5,width-180),y=Math.max(5,height-150);c.fill(x,y,width-5,height-34,0xee102033);
            String[] shortcuts={"Drag  •  Move","Shift-click  •  Multi-select","Right-drag  •  Box select","Scroll / +/-  •  Resize","Space  •  Reset size","Arrows  •  Nudge","Tab  •  Next item","S / A  •  Grid / Snap","Ctrl+Z/Y  •  Undo/Redo","Right Shift  •  Workspace"};
            for(int i=0;i<shortcuts.length&&y+5+i*10<height-34;i++)c.drawText(textRenderer,shortcuts[i],x+5,y+5+i*10,0xffd8f5ff,false);
        }
        super.render(c,mx,my,delta);
    }
    private Module at(double x,double y){List<Module> all=widgets();for(int i=all.size()-1;i>=0;i--)if(box(all.get(i)).has(x,y))return all.get(i);return null;}
    @Override public boolean mouseClicked(double x,double y,int btn){
        if(btn==0&&y>=toolY()-3&&y<toolY()+33){
            int index=x>=toolX()&&x<toolX()+toolStep()*6?(int)((x-toolX())/toolStep()):-1;
            if(index>=0&&index<6){HudExtras.click(client,cfg);switch(index){
                case 0->togglePalette();case 1->undo();case 2->redo();case 3->{cfg.grid=!cfg.grid;CryonHudClient.save();}
                case 4->{cfg.snap=!cfg.snap;CryonHudClient.save();}case 5->close();}return true;}

        }
        if(btn==0&&width>=310&&x>=7&&x<27&&y>=7&&y<29){HudExtras.click(client,cfg);help=!help;return true;}
        if(palette&&x>=paletteX()&&x<paletteX()+paletteW()&&y>=paletteTop()&&y<paletteBottom()){
            if(btn==0){
                if(y<paletteTop()+20&&x>=paletteX()+paletteW()-23){togglePalette();return true;}
                for(int i=paletteHits.size()-1;i>=0;i--){PaletteHit hit=paletteHits.get(i);if(hit.has(x,y)){
                    HudExtras.click(client,cfg);
                    if(hit.settings){client.setScreen(new WorkspaceScreen(this,hit.module));return true;}
                    checkpoint();CryonHudClient.toggle(hit.module);if(!cfg.on(hit.module))selected.remove(hit.module);else {selected.clear();selected.add(hit.module);}return true;
                }}
                if(super.mouseClicked(x,y,btn))return true;
            }
            return true;
        }
        if(search!=null)setFocused(null);
        if(btn==0){
            Module m=at(x,y);boolean shift=hasShiftDown();
            if(m==null){if(!shift)selected.clear();return true;}
            if(shift){if(selected.contains(m)){selected.remove(m);return true;}selected.add(m);}else if(!selected.contains(m)){selected.clear();selected.add(m);}
            checkpoint();origins.clear();selected.forEach(n->origins.put(n,box(n)));dragging=true;startX=x;startY=y;return true;
        }
        if(btn==1){boxing=true;startX=endX=x;startY=endY=y;if(!hasShiftDown())selected.clear();return true;}
        return super.mouseClicked(x,y,btn);
    }
    @Override public boolean mouseDragged(double x,double y,int button,double dx,double dy){
        if(button==0&&dragging){for(Module m:selected){var b=origins.get(m);if(b!=null)move(m,b.x()+x-startX,b.y()+y-startY,cfg.snap&&!hasShiftDown());}return true;}
        if(button==1&&boxing){endX=x;endY=y;return true;}return super.mouseDragged(x,y,button,dx,dy);
    }
    @Override public boolean mouseReleased(double x,double y,int btn){
        if(btn==0&&dragging){HudExtras.click(client,cfg);dragging=false;CryonHudClient.save();return true;}
        if(btn==1&&boxing){boxing=false;double l=Math.min(startX,x),r=Math.max(startX,x),t=Math.min(startY,y),b=Math.max(startY,y);
            for(Module m:widgets()){var d=box(m);if(d.x()<r&&d.x()+d.w()>l&&d.y()<b&&d.y()+d.h()>t)selected.add(m);}return true;}
        return super.mouseReleased(x,y,btn);
    }
    private void resize(float delta){if(selected.isEmpty())return;HudExtras.click(client,cfg);checkpoint();for(Module m:selected){var s=cfg.style(m);s.scale=Math.max(.5f,Math.min(3f,s.scale+delta));}CryonHudClient.save();}
    @Override public boolean mouseScrolled(double x,double y,double dx,double dy){if(palette&&x>=paletteX()&&y>=paletteTop()&&y<paletteBottom()){paletteScroll=UiLayout.clipScroll(paletteScroll-(int)(dy*30),paletteMax);return true;}if(hasShiftDown()){gridSize=Math.max(4,Math.min(32,gridSize+(int)Math.signum(dy)*2));return true;}resize((float)dy*.1f);return true;}
    @Override public boolean keyPressed(int key,int scancode,int mods){
        if(key==GLFW.GLFW_KEY_RIGHT_SHIFT){client.setScreen(parent==null?new WorkspaceScreen(null):parent);CryonHudClient.save();return true;}
        if(key==GLFW.GLFW_KEY_ESCAPE){if(palette)togglePalette();else close();return true;}
        if(search!=null&&search.isFocused())return super.keyPressed(key,scancode,mods);
        if(hasControlDown()&&key==GLFW.GLFW_KEY_Z){undo();return true;}
        if(hasControlDown()&&key==GLFW.GLFW_KEY_Y){redo();return true;}
        if(key==GLFW.GLFW_KEY_S){cfg.grid=!cfg.grid;CryonHudClient.save();return true;}
        if(key==GLFW.GLFW_KEY_A){cfg.snap=!cfg.snap;CryonHudClient.save();return true;}
        if(key==GLFW.GLFW_KEY_EQUAL||key==GLFW.GLFW_KEY_KP_ADD){resize(.1f);return true;}
        if(key==GLFW.GLFW_KEY_MINUS||key==GLFW.GLFW_KEY_KP_SUBTRACT){resize(-.1f);return true;}
        if(key==GLFW.GLFW_KEY_SPACE||key==GLFW.GLFW_KEY_0){if(!selected.isEmpty()){checkpoint();selected.forEach(m->cfg.style(m).scale=1f);CryonHudClient.save();}return true;}
        if(key==GLFW.GLFW_KEY_TAB){List<Module> w=widgets();if(!w.isEmpty()){int i=selected.isEmpty()?-1:w.indexOf(selected.iterator().next());selected.clear();selected.add(w.get((i+1)%w.size()));}return true;}
        if(key>=GLFW.GLFW_KEY_RIGHT&&key<=GLFW.GLFW_KEY_UP&&!selected.isEmpty()){
            int step=hasControlDown()?10:hasShiftDown()?1:gridSize;int dx=key==GLFW.GLFW_KEY_LEFT?-step:key==GLFW.GLFW_KEY_RIGHT?step:0;int dy=key==GLFW.GLFW_KEY_UP?-step:key==GLFW.GLFW_KEY_DOWN?step:0;
            checkpoint();for(Module m:selected){var b=box(m);move(m,b.x()+dx,b.y()+dy,false);}CryonHudClient.save();return true;}
        return super.keyPressed(key,scancode,mods);
    }
    @Override public boolean shouldPause(){return false;}
    @Override public void close(){HudExtras.click(client,cfg);CryonHudClient.save();if(client!=null)client.setScreen(null);}
}
