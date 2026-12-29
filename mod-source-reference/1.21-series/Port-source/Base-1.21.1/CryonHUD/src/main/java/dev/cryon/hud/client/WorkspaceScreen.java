package dev.cryon.hud.client;

import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.screen.Screen;
import net.minecraft.client.gui.widget.TextFieldWidget;
import net.minecraft.text.Text;
import org.lwjgl.glfw.GLFW;
import java.util.*;
import java.util.function.*;

public final class WorkspaceScreen extends Screen {
    static final int BASE=UiPaint.BASE, PANEL=UiPaint.PANEL, PANEL2=UiPaint.PANEL_HOVER, ACCENT=UiPaint.ACCENT, FG=UiPaint.FG, MUTED=UiPaint.MUTED, BORDER=UiPaint.BORDER;
    private final Screen parent;
    private String page="Modules",category="All",query="";
    private Module selected;
    private int scroll=0, maxScroll=0, left,top,pw,ph, content, bottom;
    private TextFieldWidget search;
    private int detailScroll;
    private boolean resizingMenu;
    private double resizeStartX,resizeStartY;
    private int resizeStartW,resizeStartH;
    private String boostMessage="";
    private boolean showPreview=true,fromEditorDetail=false;
    private final ArrayList<SliderHit> sliders=new ArrayList<>();
    private SliderHit draggingSlider;
    private record SliderHit(int x,int y,int w,DoubleConsumer value){
        boolean contains(double a,double b){return a>=x-3&&a<=x+w+3&&b>=y-5&&b<=y+8;}
        void update(double a){value.accept(Math.max(0,Math.min(1,(a-x)/w)));}
    }
    private final ArrayList<Hit> hits=new ArrayList<>();
    private record Hit(int x,int y,int w,int h,Runnable action){boolean contains(double a,double b){return a>=x&&a<x+w&&b>=y&&b<y+h;}}
    private final Config cfg=CryonHudClient.CFG;
    public WorkspaceScreen(Screen parent){super(Text.literal("Cryon Workspace"));this.parent=parent;}
    WorkspaceScreen(Screen parent,Module module){this(parent);selected=module;page="Module";fromEditorDetail=true;}
    @Override protected void init(){
        layout();rebuild();
    }
    private void layout(){
        pw=UiLayout.fitWidth(cfg.menuWidth,width);ph=UiLayout.fitHeight(cfg.menuHeight,height);
        left=(width-pw)/2;top=(height-ph)/2;content=top+53;bottom=top+ph-8;
        if(selected!=null&&selected.widget())detailScroll=UiLayout.clipScroll(detailScroll,Math.max(0,detailHeight(selected)-(detailBottom()-detailTop())));
    }
    private void resizeMenu(int requestedW,int requestedH,boolean save){
        int minW=Math.min(280,Math.max(1,width-10)),minH=Math.min(180,Math.max(1,height-10));
        cfg.menuWidth=Math.max(minW,Math.min(Math.min(1600,Math.max(1,width-10)),requestedW));
        cfg.menuHeight=Math.max(minH,Math.min(Math.min(1000,Math.max(1,height-10)),requestedH));
        layout();rebuild();if(save)CryonHudClient.save();
    }
    private void rebuild(){
        setFocused(null);clearChildren();search=null;
        if(page.equals("Modules")&&selected==null){
            search=new TextFieldWidget(textRenderer,left+10,content+4,pw>=600?(pw-28)*2/5:pw-20,20,Text.literal("Search modules"));
            search.setPlaceholder(Text.literal("Search modules…"));search.setMaxLength(70);search.setText(query);search.setChangedListener(s->{query=s;scroll=0;});
            addDrawableChild(search);
        }
        if(page.equals("Module")&&selected==Module.QUICK){
            for(int i=0;i<3;i++){int index=i;TextFieldWidget f=new TextFieldWidget(textRenderer,left+93,content+83+i*27,Math.max(45,pw-110),19,Text.literal("Message "+(i+1)));f.setMaxLength(256);f.setText(cfg.quick[i]);f.setChangedListener(s->{cfg.quick[index]=s;CryonHudClient.save();});addDrawableChild(f);}
        }
        if(page.equals("Module")&&selected!=null&&selected.widget()){
            Config.Style style=cfg.style(selected);
            int x=left+10,cw=controlsWidth(), base=detailTop()-detailScroll;
            for(int i=0;i<2;i++){
                int yy=base+(i==0?81:117);
                if(yy<detailTop()+1||yy+15>detailBottom())continue;
                boolean fg=i!=0;int fw=Math.min(54,Math.max(34,cw/3));
                TextFieldWidget f=new TextFieldWidget(textRenderer,x+cw-fw-9,yy,fw,15,Text.literal(fg?"Text hex":"Background hex"));
                f.setMaxLength(6);f.setText(String.format(Locale.ROOT,"%06X",fg?style.text:style.bg));f.setChangedListener(v->{if(v.matches("[0-9a-fA-F]{6}")){int n=Integer.parseInt(v,16);if(fg)style.text=n;else style.bg=n;CryonHudClient.save();}});addDrawableChild(f);
            }
        }
        if(page.equals("Chat")&&client!=null&&client.getNetworkHandler()!=null){
            TextFieldWidget f=new TextFieldWidget(textRenderer,left+10,bottom-24,Math.max(50,pw-72),20,Text.literal("Server chat"));f.setMaxLength(256);addDrawableChild(f);chatInput=f;
        }else chatInput=null;
    }
    private TextFieldWidget chatInput;
    private void nav(String name){fromEditorDetail=false;page=name;selected=null;scroll=0;detailScroll=0;rebuild();}
    private void detail(Module m){selected=m;page="Module";scroll=0;detailScroll=0;showPreview=true;rebuild();}
    private void back(){if(fromEditorDetail){close();return;}nav("Modules");}
    private void change(Runnable action){action.run();CryonHudClient.save();}
    private void button(DrawContext c,int x,int y,int w,int h,String title,boolean active,int mx,int my,Runnable fn){
        boolean hover=mx>=x&&mx<x+w&&my>=y&&my<y+h;
        UiPaint.panel(c,x,y,w,h,active?UiPaint.ACTIVE:hover?PANEL2:PANEL,active?ACCENT:BORDER);
        UiPaint.center(c,textRenderer,fit(title,w-4),x+w/2,y+(h-8)/2,FG);
        if(fn!=null)hits.add(new Hit(x,y,w,h,fn));
    }
    private void label(DrawContext c,String t,int x,int y,int color){c.drawText(textRenderer,t,x,y,color,false);}
    private String fit(String text,int width){return textRenderer.trimToWidth(text,Math.max(2,width));}
    private void row(DrawContext c,int x,int y,int w,String name,String value,int mx,int my,Runnable click){
        UiPaint.panel(c,x,y,w,19,PANEL,BORDER);label(c,fit(name,w/2),x+5,y+6,FG);
        button(c,x+w-Math.min(w/2,92)-3,y+2,Math.min(w/2,92),15,fit(value,Math.min(w/2,92)-5),false,mx,my,click);
    }
    @Override public void render(DrawContext c,int mx,int my,float delta){
        if(client==null)return;hits.clear();sliders.clear();maxScroll=0;
        if(client.world==null)c.fillGradient(0,0,width,height,0xff202b35,0xff0a0d11);else {if(cfg.blurMenu)renderBackground(c,mx,my,delta);c.fill(0,0,width,height,(int)(cfg.dim*2.55)<<24);}
        UiPaint.panel(c,left,top,pw,ph,BASE,BORDER);
        UiPaint.logo(c,left+12,top+7);
        c.fill(left+39,top+8,left+40,top+28,BORDER);
        String heading=page.equals("Module")&&selected!=null?selected.title:"CRYON HUD";
        c.getMatrices().push();c.getMatrices().translate(left+48,top+11,0);c.getMatrices().scale(1.4f,1.4f,1);label(c,fit(heading,Math.max(20,(int)((pw-123)/1.4))),0,0,FG);c.getMatrices().pop();
        button(c,left+pw-25,top+8,17,17,"×",false,mx,my,this::close);
        button(c,left+pw-68,top+8,17,17,"−",false,mx,my,()->resizeMenu(pw-60,ph-35,true));
        button(c,left+pw-46,top+8,17,17,"+",false,mx,my,()->resizeMenu(pw+60,ph+35,true));
        String[] tabs={"Modules","Presets","HUD","Boost","Chat","Cosmetics","Settings"};int tw=(pw-20)/tabs.length;
        for(int i=0;i<tabs.length;i++){String tab=tabs[i];boolean active=page.equals(tab)||(tab.equals("Modules")&&page.equals("Module"));
            String title=tab.equals("HUD")&&tw>=65?"HUD Editor":tab;
            button(c,left+10+i*tw,top+32,tw-3,17,title,active,mx,my,()->{
                if(tab.equals("HUD")){if(client.world!=null)client.setScreen(new HudEditor(this));else nav("HUD");}else nav(tab);
            });
        }
        c.fill(left+10,content-1,left+pw-10,content,BORDER);
        switch(page){
            case "Modules"->modules(c,mx,my);
            case "Module"->settingsModule(c,mx,my);
            case "Presets"->presets(c,mx,my);
            case "Settings"->settings(c,mx,my);
            case "Boost"->boost(c,mx,my);
            case "Chat"->chat(c,mx,my);
            case "HUD"->notice(c,"HUD layout editor","Join a world, then open the editor with H.");
            case "Cosmetics"->notice(c,"Cosmetic studio","Local skin, cape and outfit rendering is not connected in this alpha. Your Minecraft account remains unchanged.");
        }
        UiPaint.icon(c,"resize",left+pw-9,top+ph-9,8);
        super.render(c,mx,my,delta);
    }
    private void clippedHit(int x,int y,int w,int h,int minY,int maxY,Runnable fn){
        int t=Math.max(y,minY),b=Math.min(y+h,maxY);if(w>0&&b>t)hits.add(new Hit(x,t,w,b-t,fn));
    }
    private void modules(DrawContext c,int mx,int my){
        String[] filters={"All","HUD","Visual","Gameplay","Enabled"};boolean wide=pw>=600;
        int fx=wide?left+20+(pw-28)*2/5:left+10,fy=wide?content+4:content+28;
        int fw=(left+pw-10-fx)/filters.length;
        for(int i=0;i<filters.length;i++){String f=filters[i];button(c,fx+i*fw,fy,fw-3,20,f,category.equals(f),mx,my,()->{category=f;scroll=0;});}
        List<Module> ordered=new ArrayList<>(List.of(Module.FPS,Module.COORDINATES,Module.DIRECTION,Module.BLOCK,Module.KEYS,Module.ARMOR,Module.CPS,Module.PING,Module.POTIONS,Module.PLAY_TIME,Module.CLOCK,Module.MEMORY));
        for(Module m:Module.values())if(!ordered.contains(m))ordered.add(m);
        List<Module> modules=ordered.stream().filter(m->(category.equals("All")||category.equals(m.category)||(category.equals("Enabled")&&cfg.on(m)))&&m.title.toLowerCase(Locale.ROOT).contains(query.toLowerCase(Locale.ROOT))).toList();
        int listY=fy+25,listB=bottom-13;
        label(c,modules.size()+" modules",left+10,bottom-9,MUTED);
        int cols=UiLayout.columns(pw-20),gap=7,cw=UiLayout.cardWidth(pw-22,cols,gap),ch=69;
        maxScroll=UiLayout.maxScroll((modules.size()+cols-1)/cols,ch,gap,listB-listY);scroll=UiLayout.clipScroll(scroll,maxScroll);
        if(listY>=listB)return;
        c.enableScissor(left+10,listY,left+pw-10,listB);
        for(int i=0;i<modules.size();i++){
            Module m=modules.get(i);int x=left+10+(i%cols)*(cw+gap),y=listY+(i/cols)*(ch+gap)-scroll;
            if(y+ch<=listY||y>=listB)continue;
            boolean on=cfg.on(m),hot=mx>=x&&mx<x+cw&&my>=Math.max(y,listY)&&my<Math.min(y+ch,listB);
            UiPaint.panel(c,x,y,cw,ch,hot?PANEL2:PANEL,on?ACCENT:BORDER);
            UiPaint.moduleIcon(c,m,x+cw/2-11,y+7,m.available?FG:MUTED);
            int gx=x+cw-17,gy=y+5;
            UiPaint.gear(c,gx,gy,hot?ACCENT:MUTED);
            UiPaint.center(c,textRenderer,fit(m.title,cw-8),x+cw/2,y+33,FG);
            HudDraw.rounded(c,x+2,y+48,cw-4,19,on?UiPaint.ACTIVE:0xff0d171d,true);
            UiPaint.center(c,textRenderer,m.available?(on?"ENABLED":"DISABLED"):"PLANNED",x+cw/2,y+54,on?0xffffffff:MUTED);
            clippedHit(x,y,cw,48,listY,listB,()->detail(m));
            if(m.available)clippedHit(x,y+48,cw,21,listY,listB,()->CryonHudClient.toggle(m));
        }
        c.disableScissor();
        if(maxScroll>0){int h=listB-listY,thumb=Math.max(10,(int)((long)h*h/(h+maxScroll)));int ty=listY+(int)((long)(h-thumb)*scroll/maxScroll);c.fill(left+pw-4,ty,left+pw-2,ty+thumb,ACCENT);}
        if(modules.isEmpty())label(c,"No matching modules",left+15,listY+12,MUTED);
    }
    private int detailTop(){return content+48;}
    private int detailBottom(){return bottom-24;}
    private int controlsWidth(){return Math.min(pw-20,Math.max(118,(pw-29)*48/100));}
    private int detailHeight(Module m){return m==Module.DIRECTION||m==Module.FPS?239:184;}
    private void section(DrawContext c,String name,int x,int y,int w){c.fill(x,y,x+2,y+11,ACCENT);label(c,name,x+7,y+2,FG);c.fill(x,y+14,x+w,y+15,BORDER);}
    private void toggleRow(DrawContext c,String name,int x,int y,int w,boolean value,Runnable fn,int topLimit,int bottomLimit){
        label(c,fit(name,w-37),x+3,y+3,FG);UiPaint.toggle(c,x+w-29,y,value);
        if(y>=topLimit&&y+15<=bottomLimit)hits.add(new Hit(x,y,w,15,()->change(fn)));
    }
    private void sliderRow(DrawContext c,String name,String value,int x,int y,int w,double ratio,DoubleConsumer setter,int tl,int bl){
        label(c,fit(name,w-35),x+3,y,FG);label(c,value,x+w-3-textRenderer.getWidth(value),y,MUTED);
        int sx=x+5,sw=Math.max(8,w-10),sy=y+12;
        c.fill(sx,sy,sx+sw,sy+2,BORDER);c.fill(sx,sy,sx+(int)(sw*ratio),sy+2,ACCENT);
        HudDraw.rounded(c,sx+(int)(sw*ratio)-3,sy-3,7,8,FG,true);
        if(y>=tl&&sy+5<=bl)sliders.add(new SliderHit(sx,sy,sw,setter));
    }
    private void settingsModule(DrawContext c,int mx,int my){
        if(selected==null)return;Module m=selected;Config.Style s=cfg.style(m);
        button(c,left+10,content+4,43,19,"‹ Back",false,mx,my,this::back);
        if(m==Module.FPS&&pw>=260)button(c,left+pw-159,content+4,80,19,"Extreme FPS",ExtremeFps.active(cfg),mx,my,()->nav("Boost"));
        button(c,left+pw-72,content+4,62,19,m.available?(cfg.on(m)?"Enabled":"Disabled"):"Planned",cfg.on(m),mx,my,m.available?()->CryonHudClient.toggle(m):null);
        int x=left+10,y=content+28,w=pw-20;
        label(c,fit(m.description,w),x,y,MUTED);
        if(!m.available){label(c,"Not implemented in this build.",x,y+20,ACCENT);return;}
        if(m.widget()){
            int cw=controlsWidth(),rx=x+cw+7,rw=w-cw-7,t=detailTop(),b=detailBottom(),base=t-detailScroll;
            if(b>t){
                UiPaint.panel(c,x,t,cw,b-t,PANEL,BORDER);
                c.enableScissor(x+2,t+1,x+cw-2,b-1);
                int ix=x+6,iw=cw-12;
                section(c,"Layout",ix,base+3,iw);
                sliderRow(c,"Size",Math.round(s.scale*100)+"%",ix,base+22,iw,(s.scale-.5)/2.5,v->s.scale=(float)Math.round((.5+v*2.5)*10)/10,t,b);
                section(c,"Appearance",ix,base+45,iw);
                toggleRow(c,"Background",ix,base+63,iw,s.background,()->s.background=!s.background,t,b);
                label(c,fit("Background color",iw-55),ix+3,base+86,FG);
                sliderRow(c,"Opacity",s.opacity+"%",ix,base+101,iw,s.opacity/100d,v->s.opacity=(int)Math.round(v*100),t,b);
                label(c,"Text color",ix+3,base+122,FG);
                toggleRow(c,"Text shadow",ix,base+140,iw,s.shadow,()->s.shadow=!s.shadow,t,b);
                toggleRow(c,"Rounded corners",ix,base+159,iw,s.rounded,()->s.rounded=!s.rounded,t,b);
                if(m==Module.DIRECTION){
                    section(c,"Compass",ix,base+180,iw);
                    toggleRow(c,"Cardinal labels",ix,base+198,iw,s.cardinalLabels,()->s.cardinalLabels=!s.cardinalLabels,t,b);
                    toggleRow(c,"Degree markers",ix,base+216,iw,s.degreeMarkers,()->s.degreeMarkers=!s.degreeMarkers,t,b);
                }else if(m==Module.FPS){
                    section(c,"FPS",ix,base+177,iw);
                    toggleRow(c,"Average",ix,base+192,iw,s.average,()->s.average=!s.average,t,b);
                    toggleRow(c,"Minimum",ix,base+207,iw,s.minimum,()->s.minimum=!s.minimum,t,b);
                    toggleRow(c,"Dynamic color",ix,base+222,iw,s.dynamic,()->s.dynamic=!s.dynamic,t,b);
                }
                c.disableScissor();
                if(detailHeight(m)>b-t){int travel=b-t-4,thumb=Math.max(9,travel*(b-t)/detailHeight(m));int max=Math.max(1,detailHeight(m)-(b-t));int sy=t+2+(travel-thumb)*detailScroll/max;c.fill(x+cw-3,sy,x+cw-1,sy+thumb,ACCENT);}
                if(rw>=48){
                    UiPaint.panel(c,rx,t,rw,b-t,PANEL,BORDER);section(c,"Live preview",rx+6,t+5,rw-12);
                    int py=t+23,pb=b-22;
                    if(pb>py){
                        c.fillGradient(rx+5,py,rx+rw-5,pb,0xff375f78,0xff14252d);
                        if(showPreview){int[] ds=HudDraw.size(m,client,true);float scale=Math.min(s.scale,Math.min((rw-18)/(float)Math.max(1,ds[0]),(pb-py-8)/(float)Math.max(1,ds[1])));
                            if(scale>0)HudDraw.render(c,client,m,rx+(rw-Math.round(ds[0]*scale))/2,py+(pb-py-Math.round(ds[1]*scale))/2,scale,true);
                        }
                    }
                    if(b-t>35)toggleRow(c,"Show preview",rx+6,b-17,rw-12,showPreview,()->showPreview=!showPreview,t,b);
                }
            }
        }else if(m==Module.QUICK){
            label(c,fit("Numpad 1–3 (change keys in Minecraft Controls)",w),x,y+30,MUTED);
            for(int i=0;i<3;i++)label(c,"Message "+(i+1),x,content+89+i*27,FG);
        }else if(m==Module.ZOOM){row(c,x,y+27,w,"Zoom FOV",cfg.zoomFov+"°  +",mx,my,()->change(()->cfg.zoomFov=cfg.zoomFov>=70?10:cfg.zoomFov+5));}
        else if(m==Module.TIME){row(c,x,y+27,w,"Visual time",Integer.toString(cfg.visualTime),mx,my,()->change(()->cfg.visualTime=(cfg.visualTime+6000)%24000));}
        button(c,left+10,bottom-19,80,17,"Reset",false,mx,my,()->{change(()->cfg.reset(m));detailScroll=0;rebuild();});
        button(c,left+pw-74,bottom-19,64,17,"Done",true,mx,my,this::back);
    }
    private void boost(DrawContext c,int mx,int my){
        int x=left+10,y=content+7,w=pw-20,available=bottom-y;
        if(available<20)return;
        boolean on=ExtremeFps.active(cfg);
        UiPaint.panel(c,x,y,w,Math.min(43,available),PANEL,on?ACCENT:BORDER);
        UiPaint.icon(c,"boost",x+8,y+8,19);
        label(c,fit("Extreme FPS",Math.max(20,w-105)),x+32,y+7,FG);
        if(available>=35)label(c,fit(client.getCurrentFps()+" FPS  •  "+(on?"Enabled":"Disabled"),Math.max(20,w-105)),x+32,y+22,MUTED);
        int bw=Math.min(86,Math.max(43,w/3));
        button(c,x+w-bw-6,y+11,bw,20,on?"Restore":"Enable",on,mx,my,()->{boostMessage=ExtremeFps.toggle(client,cfg);});
        String[] lines={"Render distance: up to 6 chunks","Entity distance: up to 75%","Fast graphics; clouds, shadows and AO off","Minimal particles; biome blending off","VSync off and FPS cap lifted","Restore returns saved graphics; manual changes kept."};
        int yy=y+50;
        for(String line:lines){if(yy+10>=bottom-16)break;label(c,fit(line,w-9),x+5,yy,MUTED);yy+=13;}
        if(yy+11<bottom-12)label(c,fit("Lower visuals; results vary by hardware.",w-9),x+5,yy,MUTED);
        if(!boostMessage.isEmpty()&&bottom-9>y+42)label(c,fit(boostMessage,w),x,bottom-9,FG);
    }
    private void presets(DrawContext c,int mx,int my){
        int y=content+9;for(String n:new String[]{"Minimal","Exploration","Combat"}){
            UiPaint.panel(c,left+9,y,left+pw-18,41,PANEL,BORDER);label(c,n,left+16,y+8,FG);
            String d=switch(n){case "Exploration"->"Coordinates, compass, waypoint and day";case "Combat"->"Ping, armor, clicks, keys and effects";default->"FPS and zoom only";};
            label(c,fit(d,pw-92),left+16,y+22,MUTED);button(c,left+pw-73,y+11,56,19,"Apply",false,mx,my,()->change(()->cfg.preset(n)));y+=48;
        }
    }
    private void settings(DrawContext c,int mx,int my){
        int x=left+9,w=pw-18,y=content+8,col=(w-6)/2,r=x+col+6;
        row(c,x,y,col,"Menu dim",cfg.dim+"%",mx,my,()->change(()->cfg.dim=(cfg.dim+10)%91));
        row(c,x,y+22,col,"HUD in chat",cfg.showInChat?"On":"Off",mx,my,()->change(()->cfg.showInChat=!cfg.showInChat));
        row(c,x,y+44,col,"HUD in inventory",cfg.showInInventory?"On":"Off",mx,my,()->change(()->cfg.showInInventory=!cfg.showInInventory));
        row(c,x,y+66,col,"Editor grid",cfg.grid?"On":"Off",mx,my,()->change(()->cfg.grid=!cfg.grid));
        row(c,x,y+88,col,"Grid snapping",cfg.snap?"On":"Off",mx,my,()->change(()->cfg.snap=!cfg.snap));
        row(c,r,y,col,"Title shortcut",cfg.showTitleButton?"On":"Off",mx,my,()->change(()->cfg.showTitleButton=!cfg.showTitleButton));
        row(c,r,y+22,col,"UI sounds",cfg.uiSounds?"On":"Off",mx,my,()->change(()->cfg.uiSounds=!cfg.uiSounds));
        row(c,r,y+44,col,"Menu blur",cfg.blurMenu?"On":"Off",mx,my,()->change(()->cfg.blurMenu=!cfg.blurMenu));
        row(c,r,y+66,col,"Unfocused cap",cfg.limitUnfocused?"On":"Off",mx,my,()->change(()->cfg.limitUnfocused=!cfg.limitUnfocused));
        row(c,r,y+88,col,"Unfocused FPS",cfg.unfocusedFps+" FPS",mx,my,()->change(()->cfg.unfocusedFps=cfg.unfocusedFps>=120?10:cfg.unfocusedFps+10));
        label(c,fit("Keybinds: Minecraft Options > Controls > Cryon HUD",w),x,y+113,MUTED);
        button(c,x,bottom-20,108,18,"Reset all modules",false,mx,my,()->change(cfg::reset));
    }
    private void chat(DrawContext c,int mx,int my){
        label(c,"Current server chat",left+10,content+7,FG);
        label(c,"Cross-server friends and groups require a Cryon backend.",left+10,content+20,MUTED);
        if(chatInput==null){label(c,"Join a Minecraft world or server to use game chat.",left+10,content+43,MUTED);return;}
        int y=bottom-40;
        for(Iterator<String> it=CryonHudClient.CHAT.descendingIterator();it.hasNext()&&y>content+36;y-=12)label(c,fit(it.next(),pw-20),left+11,y,FG);
        button(c,left+pw-57,bottom-24,47,20,"Send",false,mx,my,()->{
            String msg=chatInput.getText().strip();if(!msg.isBlank()&&!msg.startsWith("/")&&client.getNetworkHandler()!=null){client.getNetworkHandler().sendChatMessage(msg);chatInput.setText("");}
        });
    }
    private void notice(DrawContext c,String heading,String desc){
        label(c,heading,left+15,content+17,ACCENT);c.drawTextWrapped(textRenderer,Text.literal(desc),left+15,content+34,pw-30,FG);
    }
    @Override public boolean mouseClicked(double x,double y,int button){
        if(button==0){
            if(x>=left+pw-10&&x<=left+pw+2&&y>=top+ph-10&&y<=top+ph+2){
                resizingMenu=true;resizeStartX=x;resizeStartY=y;resizeStartW=pw;resizeStartH=ph;return true;
            }
            for(SliderHit h:sliders)if(h.contains(x,y)){HudExtras.click(client,cfg);draggingSlider=h;h.update(x);CryonHudClient.save();return true;}
            for(int i=hits.size()-1;i>=0;i--){Hit h=hits.get(i);if(h.contains(x,y)){HudExtras.click(client,cfg);h.action.run();return true;}}
        }
        return super.mouseClicked(x,y,button);
    }
    @Override public boolean mouseDragged(double x,double y,int b,double dx,double dy){if(b==0&&resizingMenu){resizeMenu(resizeStartW+(int)Math.round(2*(x-resizeStartX)),resizeStartH+(int)Math.round(2*(y-resizeStartY)),false);return true;}if(b==0&&draggingSlider!=null){draggingSlider.update(x);return true;}return super.mouseDragged(x,y,b,dx,dy);}
    @Override public boolean mouseReleased(double x,double y,int b){if(b==0&&resizingMenu){resizingMenu=false;CryonHudClient.save();return true;}if(b==0&&draggingSlider!=null){draggingSlider.update(x);draggingSlider=null;CryonHudClient.save();return true;}return super.mouseReleased(x,y,b);}
    @Override public boolean mouseScrolled(double mx,double my,double dx,double dy){
        if(page.equals("Modules")){scroll=UiLayout.clipScroll(scroll-(int)(dy*36),maxScroll);return true;}
        if(page.equals("Module")&&selected!=null&&selected.widget()){
            int max=Math.max(0,detailHeight(selected)-(detailBottom()-detailTop()));
            detailScroll=UiLayout.clipScroll(detailScroll-(int)(dy*24),max);rebuild();return true;
        }
        return super.mouseScrolled(mx,my,dx,dy);
    }
    @Override public boolean keyPressed(int key,int scan,int mods){if(key==GLFW.GLFW_KEY_ESCAPE){if(page.equals("Module"))back();else close();return true;}if(key==GLFW.GLFW_KEY_RIGHT_SHIFT&&client!=null){close();return true;}return super.keyPressed(key,scan,mods);}
    @Override public boolean shouldPause(){return false;}
    @Override public void close(){HudExtras.click(client,cfg);CryonHudClient.save();if(client!=null)client.setScreen(parent);}
}
