package dev.cryon.hud.client;

import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import java.lang.reflect.*;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Original widgets, UI sound, and optional Cryon Menu compatibility.
 * Reflection accepts Yarn development and intermediary production names for exactly Minecraft 1.21.1. */
public final class HudExtras {
    private static final System.Logger LOG = System.getLogger("CryonHUD");
    private static final Map<String,Method> METHODS = new ConcurrentHashMap<>();
    private static final Map<String,Field> FIELDS = new ConcurrentHashMap<>();
    private static Object lastWorld, failedMenu;
    private static long joinedAt;
    private static boolean soundFailed;
    private static long lastSound;
    private static Object field(Object o,String named,String mapped)throws ReflectiveOperationException {
        Class<?> type=o.getClass();String key=type.getName()+"#"+named;
        Field f=FIELDS.get(key);
        if(f==null){try{f=type.getField(named);}catch(NoSuchFieldException e){f=type.getField(mapped);}FIELDS.put(key,f);}
        return f.get(o);
    }
    private static Object call(Object o,String named,String mapped)throws ReflectiveOperationException {
        Class<?> type=o.getClass();String key=type.getName()+"#"+named;
        Method m=METHODS.get(key);
        if(m==null){try{m=type.getMethod(named);}catch(NoSuchMethodException e){m=type.getMethod(mapped);}METHODS.put(key,m);}
        return m.invoke(o);
    }
    private static Class<?> type(String named,String mapped)throws ClassNotFoundException{
        try{return Class.forName(named);}catch(ClassNotFoundException e){return Class.forName(mapped);}
    }
    private static Method method(Class<?> type,String named,String mapped,Class<?>...args)throws NoSuchMethodException{
        try{return type.getMethod(named,args);}catch(NoSuchMethodException e){return type.getMethod(mapped,args);}
    }
    public static boolean isExtra(Module m){return m.ordinal()>=Module.HEALTH.ordinal();}
    public static List<String> lines(List<String> fallback, Module m,Object mc,boolean preview,Config cfg){
        if(!isExtra(m))return fallback;
        try {
            if(m==Module.CUSTOM_TEXT)return List.of(cfg.customText.isBlank()?"Cryon Client":cfg.customText);
            if(m==Module.DATE)return List.of(LocalDate.now().toString());
            if(m==Module.MEMORY_PERCENT){Runtime r=Runtime.getRuntime();return List.of("RAM "+Math.round(100d*(r.totalMemory()-r.freeMemory())/r.maxMemory())+"%");}
            Object p=field(mc,"player","field_1724"),world=field(mc,"world","field_1687");
            if(p==null||world==null)return List.of(m.title+"  —");
            return switch(m){
                case HEALTH->List.of("Health "+fmt(number(p,"getHealth","method_6032"))+" / "+fmt(number(p,"getMaxHealth","method_6063")));
                case FOOD->List.of("Hunger "+(int)number(call(p,"getHungerManager","method_7344"),"getFoodLevel","method_7586")+" / 20");
                case FACING->{String[] dirs={"South","West","North","East"};int i=Math.floorMod((int)Math.floor((number(p,"getYaw","method_36454")+45)/90),4);yield List.of("Facing "+dirs[i]);}
                case HELD_ITEM,ITEM_DURABILITY->{Object item=call(p,"getMainHandStack","method_6047");if((Boolean)call(item,"isEmpty","method_7960"))yield List.of(m.title+"  —");if(m==Module.HELD_ITEM){Object name=call(item,"getName","method_7964");String text=(String)call(name,"getString","getString");yield List.of(text.length()>36?text.substring(0,35)+"…":text);}
                    if(!(Boolean)call(item,"isDamageable","method_7963"))yield List.of("Durability  —");int max=(int)number(item,"getMaxDamage","method_7936"),damage=(int)number(item,"getDamage","method_7919");yield List.of("Durability "+(max-damage)+" / "+max);}
                case WORLD_TIME->{long t=((Number)call(world,"getTimeOfDay","method_8532")).longValue();int minutes=(int)Math.floorMod(t+6000,24000)*1440/24000;yield List.of(String.format(Locale.ROOT,"World %02d:%02d",minutes/60,minutes%60));}
                case PLAY_TIME->{long s=Math.max(0,(System.nanoTime()-joinedAt)/1_000_000_000L);yield List.of(String.format(Locale.ROOT,"Play %02d:%02d:%02d",s/3600,(s/60)%60,s%60));}
                default->fallback;
            };
        }catch(ReflectiveOperationException|RuntimeException|LinkageError e){return List.of(m.title+"  —");}
    }
    private static double number(Object o,String n,String i)throws ReflectiveOperationException{return ((Number)call(o,n,i)).doubleValue();}
    private static String fmt(double d){return String.format(Locale.ROOT,"%.1f",d);}
    public static void tick(Object mc,Config cfg){
        try{
            Object w=field(mc,"world","field_1687");
            if(w!=lastWorld){lastWorld=w;joinedAt=System.nanoTime();}
            Object s=field(mc,"currentScreen","field_1755");
            if(s==null||!s.getClass().getName().equals("dev.cryon.menu.HudComingSoonScreen")||s==failedMenu)return;
            try{
                Field p=s.getClass().getDeclaredField("parent");p.setAccessible(true);
                Class<?> screen=type("net.minecraft.client.gui.screen.Screen","net.minecraft.class_437");
                Object next=Class.forName("dev.cryon.hud.client.WorkspaceScreen").getConstructor(screen).newInstance(p.get(s));
                method(mc.getClass(),"setScreen","method_1507",screen).invoke(mc,next);
            }catch(ReflectiveOperationException|RuntimeException|LinkageError e){failedMenu=s;LOG.log(System.Logger.Level.WARNING,"Could not connect Cryon Menu HUD shortcut",e);}
        }catch(ReflectiveOperationException|RuntimeException|LinkageError ignored){}
    }
    public static void click(Object mc,Config cfg){
        if(mc==null||!cfg.uiSounds||soundFailed)return;
        long now=System.nanoTime();if(now-lastSound<45_000_000L)return;lastSound=now;
        try {
            Object manager=call(mc,"getSoundManager","method_1483");
            Class<?> events=type("net.minecraft.sound.SoundEvents","net.minecraft.class_3417");
            Field click;try{click=events.getField("UI_BUTTON_CLICK");}catch(NoSuchFieldException e){click=events.getField("field_15015");}
            Class<?> instance=type("net.minecraft.client.sound.PositionedSoundInstance","net.minecraft.class_1109");
            Class<?> entry=type("net.minecraft.registry.entry.RegistryEntry","net.minecraft.class_6880");
            Object sound=method(instance,"master","method_47978",entry,float.class).invoke(null,click.get(null),1f);
            method(manager.getClass(),"play","method_4873",type("net.minecraft.client.sound.SoundInstance","net.minecraft.class_1113")).invoke(manager,sound);
        }catch(ReflectiveOperationException|RuntimeException|LinkageError e){soundFailed=true;LOG.log(System.Logger.Level.WARNING,"Cryon UI sound unavailable",e);}
    }
}
