package dev.cryon.hud.core;
import java.io.*;
import java.nio.file.*;
import java.util.*;
public final class Config {
    public static final class Style {
        public boolean enabled=false, background=true, shadow=true, rounded=true, average=false, minimum=false, dynamic=false;
        public boolean cardinalLabels=true, degreeMarkers=true;
        public float x, y, scale=1f;
        public int opacity=70, text=0xF3F8FF, bg=0x101C2A;
        public Style copy() {
            Style s=new Style(); s.enabled=enabled;s.background=background;s.shadow=shadow;s.rounded=rounded;s.average=average;s.minimum=minimum;s.dynamic=dynamic;
            s.cardinalLabels=cardinalLabels;s.degreeMarkers=degreeMarkers;s.x=x;s.y=y;s.scale=scale;s.opacity=opacity;s.text=text;s.bg=bg; return s;
        }
    }
    public final EnumMap<Module,Style> styles = new EnumMap<>(Module.class);
    public int menuWidth=740,menuHeight=440;
    public int dim=42, zoomFov=25, visualTime=6000, unfocusedFps=30;
    public boolean grid=false,snap=true,showInChat=true,showInInventory=true,showTitleButton=true,animateTitle=true,limitUnfocused=false,blurMenu=false;
    public boolean uiSounds=true;
    public String customText="Cryon Client";
    public String[] quick={"GG!", "Good luck!", "Nice shot!"};
    public String waypointDimension="";
    public int waypointX,waypointY,waypointZ;
    private final Path file;
    public Config(Path file){this.file=file;reset();}
    public Path boostBackupPath(){return file.resolveSibling("cryonhud-extreme-fps.properties");}
    public Style style(Module m){return styles.get(m);}
    public boolean on(Module m){return m.available && style(m).enabled;}
    public void toggle(Module m){if(m.available) style(m).enabled=!style(m).enabled;}
    public void reset(Module m){Style s=new Style();int i=m.ordinal();s.x=0.025f+((i/12)%3)*0.29f;s.y=0.035f+(i%12)*0.06f;
        if(m==Module.DIRECTION){s.x=.34f;s.y=.035f;} if(m==Module.BLOCK){s.x=.025f;s.y=.68f;}
        s.enabled=m==Module.FPS||m==Module.ZOOM||m==Module.NOTIFICATIONS; styles.put(m,s);}
    public void reset(){for(Module m:Module.values())reset(m);}
    public Map<Module,Style> snapshot(){EnumMap<Module,Style> out=new EnumMap<>(Module.class);styles.forEach((m,s)->out.put(m,s.copy()));return out;}
    public void restore(Map<Module,Style> copy){copy.forEach((m,s)->styles.put(m,s.copy()));}
    public void preset(String name){for(Module m:Module.values())style(m).enabled=false;for(Module m:new Module[]{Module.FPS,Module.ZOOM,Module.NOTIFICATIONS})style(m).enabled=true;
     if(name.equals("Exploration"))for(Module m:new Module[]{Module.COORDINATES,Module.DIRECTION,Module.CLOCK,Module.BLOCK,Module.WAYPOINTS,Module.DAY})style(m).enabled=true;
     if(name.equals("Combat"))for(Module m:new Module[]{Module.PING,Module.CPS,Module.KEYS,Module.ARMOR,Module.POTIONS,Module.DURABILITY,Module.SATURATION})style(m).enabled=true;}
    public void load() throws IOException {
        if(!Files.exists(file))return;Properties p=new Properties();try(InputStream in=Files.newInputStream(file)){p.load(in);}
        for(Module m:Module.values()){Style s=style(m);String k=m.name()+".";
            s.enabled=m.available && b(p,k+"enabled",s.enabled);s.background=b(p,k+"background",s.background);s.shadow=b(p,k+"shadow",s.shadow);s.rounded=b(p,k+"rounded",s.rounded);s.average=b(p,k+"average",s.average);s.minimum=b(p,k+"minimum",s.minimum);s.dynamic=b(p,k+"dynamic",s.dynamic);
            s.cardinalLabels=b(p,k+"cardinalLabels",s.cardinalLabels);s.degreeMarkers=b(p,k+"degreeMarkers",s.degreeMarkers);
            s.x=f(p,k+"x",s.x,0,1);s.y=f(p,k+"y",s.y,0,1);s.scale=f(p,k+"scale",s.scale,.5f,3);s.opacity=i(p,k+"opacity",s.opacity,0,100);
            s.text=i(p,k+"text",s.text,0,0xffffff);s.bg=i(p,k+"bg",s.bg,0,0xffffff);}
        uiSounds=b(p,"uiSounds",uiSounds);customText=p.getProperty("customText",customText);if(customText.length()>80)customText=customText.substring(0,80);
        menuWidth=i(p,"menuWidth",menuWidth,160,1600);menuHeight=i(p,"menuHeight",menuHeight,120,1000);dim=i(p,"dim",dim,0,90);zoomFov=i(p,"zoomFov",zoomFov,10,70);visualTime=i(p,"visualTime",visualTime,0,23999);
        animateTitle=b(p,"animateTitle",animateTitle);limitUnfocused=b(p,"limitUnfocused",limitUnfocused);blurMenu=b(p,"blurMenu",blurMenu);unfocusedFps=i(p,"unfocusedFps",unfocusedFps,10,120);grid=b(p,"grid",grid);snap=b(p,"snap",snap);showInChat=b(p,"showInChat",showInChat);showInInventory=b(p,"showInInventory",showInInventory);showTitleButton=b(p,"showTitleButton",showTitleButton);
        for(int j=0;j<quick.length;j++)quick[j]=p.getProperty("quick"+j,quick[j]);
        waypointDimension=p.getProperty("waypointDimension","");waypointX=i(p,"waypointX",0,Integer.MIN_VALUE,Integer.MAX_VALUE);waypointY=i(p,"waypointY",0,Integer.MIN_VALUE,Integer.MAX_VALUE);waypointZ=i(p,"waypointZ",0,Integer.MIN_VALUE,Integer.MAX_VALUE);
    }
    public void save() throws IOException {
        Properties p=new Properties();for(Module m:Module.values()){Style s=style(m);String k=m.name()+".";
            put(p,k+"enabled",s.enabled);put(p,k+"background",s.background);put(p,k+"shadow",s.shadow);put(p,k+"rounded",s.rounded);put(p,k+"average",s.average);put(p,k+"minimum",s.minimum);put(p,k+"dynamic",s.dynamic);
            put(p,k+"cardinalLabels",s.cardinalLabels);put(p,k+"degreeMarkers",s.degreeMarkers);put(p,k+"x",s.x);put(p,k+"y",s.y);put(p,k+"scale",s.scale);put(p,k+"opacity",s.opacity);put(p,k+"text",s.text);put(p,k+"bg",s.bg);}
        put(p,"uiSounds",uiSounds);put(p,"customText",customText);put(p,"menuWidth",menuWidth);put(p,"menuHeight",menuHeight);put(p,"dim",dim);put(p,"zoomFov",zoomFov);put(p,"visualTime",visualTime);put(p,"animateTitle",animateTitle);put(p,"limitUnfocused",limitUnfocused);put(p,"blurMenu",blurMenu);put(p,"unfocusedFps",unfocusedFps);put(p,"grid",grid);put(p,"snap",snap);put(p,"showInChat",showInChat);put(p,"showInInventory",showInInventory);put(p,"showTitleButton",showTitleButton);
        for(int j=0;j<quick.length;j++)put(p,"quick"+j,quick[j]);put(p,"waypointDimension",waypointDimension);put(p,"waypointX",waypointX);put(p,"waypointY",waypointY);put(p,"waypointZ",waypointZ);
        Files.createDirectories(file.toAbsolutePath().getParent());Path tmp=file.resolveSibling(file.getFileName()+".tmp");try(OutputStream out=Files.newOutputStream(tmp)){p.store(out,"Cryon HUD config");}
        try{Files.move(tmp,file,StandardCopyOption.ATOMIC_MOVE,StandardCopyOption.REPLACE_EXISTING);}catch(AtomicMoveNotSupportedException e){Files.move(tmp,file,StandardCopyOption.REPLACE_EXISTING);}
    }
    static void put(Properties p,String k,Object v){p.setProperty(k,String.valueOf(v));}
    static boolean b(Properties p,String k,boolean d){return Boolean.parseBoolean(p.getProperty(k,String.valueOf(d)));}
    static int i(Properties p,String k,int d,int min,int max){try{return Math.max(min,Math.min(max,Integer.parseInt(p.getProperty(k))));}catch(Exception e){return d;}}
    static float f(Properties p,String k,float d,float min,float max){try{float n=Float.parseFloat(p.getProperty(k));return Float.isFinite(n)?Math.max(min,Math.min(max,n)):d;}catch(Exception e){return d;}}
}
