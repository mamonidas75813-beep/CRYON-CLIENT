package dev.cryon.hud.client;
import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.entity.LivingEntity;
import net.minecraft.entity.TntEntity;
import net.minecraft.entity.effect.StatusEffectInstance;
import net.minecraft.item.ItemStack;
import net.minecraft.util.hit.BlockHitResult;
import net.minecraft.util.hit.EntityHitResult;
import net.minecraft.util.hit.HitResult;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
public final class HudDraw {
    private static final Config CFG=CryonHudClient.CFG;
    public record Bounds(int x,int y,int w,int h){boolean has(double px,double py){return px>=x&&py>=y&&px<x+w&&py<y+h;}}
    public static int rgb(int col){return 0xff000000|(col&0xffffff);}
    public static void rounded(DrawContext c,int x,int y,int w,int h,int color,boolean rounded){
        if(w<=0||h<=0)return;
        if(!rounded||w<6||h<6){c.fill(x,y,x+w,y+h,color);return;}
        c.fill(x+2,y,x+w-2,y+h,color);c.fill(x,y+2,x+2,y+h-2,color);c.fill(x+w-2,y+2,x+w,y+h-2,color);
        c.fill(x+1,y+1,x+2,y+2,color);c.fill(x+w-2,y+1,x+w-1,y+2,color);c.fill(x+1,y+h-2,x+2,y+h-1,color);c.fill(x+w-2,y+h-2,x+w-1,y+h-1,color);
    }
    static String shortText(String s,int max){return s.length()>max?s.substring(0,max-1)+"…":s;}
    static String fmt(double d){return String.format(Locale.ROOT,"%.1f",d);}
    static String sample(Module m){return switch(m){case FPS->"FPS 144";case COORDINATES->"XYZ  128  64  -72";case CLOCK->"13:07";case SPEED->"Speed 4.3 b/s";case PING->"Ping 38 ms";case BLOCK->"Grass Block";case TPS->"TPS ~20";case DAMAGE->"Target  16 / 20 HP";case TNT->"TNT  2.5s";case ARMOR->"Armor  100%";case POTIONS->"Speed II  1:24";case CPS->"CPS  0 | 0";case WAYPOINTS->"Waypoint  24m";default->m.title;};}
    static List<String> lines(Module m,MinecraftClient mc,boolean preview){
        if(HudExtras.isExtra(m))return HudExtras.lines(List.of(sample(m)), m,mc,preview,CFG);
        var p=mc.player;var w=mc.world;long now=System.currentTimeMillis();var stats=CryonHudClient.STATS;
        if(p==null||w==null)return List.of(sample(m));
        return switch(m){
            case FPS->{Config.Style s=CFG.style(m);String v="FPS "+mc.getCurrentFps();if(s.average)v+="  avg "+stats.avg();if(s.minimum)v+="  min "+stats.min();yield List.of(v);}
            case COORDINATES->List.of("XYZ  "+p.getBlockX()+"  "+p.getBlockY()+"  "+p.getBlockZ());
            case CLOCK->List.of(LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss")));
            case MEMORY->{Runtime r=Runtime.getRuntime();yield List.of("RAM  "+((r.totalMemory()-r.freeMemory())/1048576)+" / "+(r.maxMemory()/1048576)+" MB");}
            case PACKS->List.of("Resource packs  "+mc.getResourcePackManager().getEnabledIds().size());
            case SERVER->List.of(mc.getCurrentServerEntry()==null?"Local world":shortText(mc.getCurrentServerEntry().address,35));
            case PING->{var e=mc.getNetworkHandler()==null?null:mc.getNetworkHandler().getPlayerListEntry(p.getUuid());yield List.of("Ping  "+(e==null?"—":e.getLatency()+" ms"));}
            case TPS->{double t=stats.tps(now);yield List.of("TPS  "+(Double.isNaN(t)?"—":"~"+fmt(t)));}
            case DAY->List.of("Day  "+(w.getTimeOfDay()/24000L+1));
            case SPEED->List.of("Speed  "+fmt(Math.hypot(p.getVelocity().x,p.getVelocity().z)*20)+" b/s");
            case SATURATION->List.of("Saturation  "+fmt(p.getHungerManager().getSaturationLevel()));
            case ARMOR->{List<String> out=new ArrayList<>();for(ItemStack item:p.getArmorItems())if(!item.isEmpty()){
                int pct=item.isDamageable()?Math.round(100f*(item.getMaxDamage()-item.getDamage())/item.getMaxDamage()):100;
                out.add(shortText(item.getName().getString(),20)+"  "+pct+"%");}
                yield out.isEmpty()?List.of("Armor  —"):out;}
            case POTIONS->{List<String> out=new ArrayList<>();for(StatusEffectInstance effect:p.getStatusEffects()){
                int seconds=effect.getDuration()/20;out.add(shortText(effect.getEffectType().value().getName().getString(),20)+" "+(effect.getAmplifier()+1)+"  "+(effect.isInfinite()?"∞":String.format(Locale.ROOT,"%d:%02d",seconds/60,seconds%60)));
            }yield out.isEmpty()?List.of("Effects  —"):out;}
            case CPS->List.of("CPS  "+stats.cps(0,now)+" | "+stats.cps(1,now));
            case ACTIVE->{List<String> out=new ArrayList<>();for(Module n:Module.values())if(CFG.on(n)&&n!=Module.ACTIVE)out.add(n.title);yield out.isEmpty()?List.of("No modules"):out;}
            case COMBO->List.of("Attack chain  "+stats.combo(now));
            case CHAT->List.of(CryonHudClient.CHAT.isEmpty()?"Chat  —":shortText(CryonHudClient.CHAT.peekLast(),48));
            case BLOCK->{if(mc.crosshairTarget instanceof BlockHitResult hit&&hit.getType()==HitResult.Type.BLOCK)yield List.of(w.getBlockState(hit.getBlockPos()).getBlock().getName().getString());yield preview?List.of(sample(m)):List.of();}
            case DAMAGE->{if(mc.crosshairTarget instanceof EntityHitResult hit&&hit.getEntity() instanceof LivingEntity target)yield List.of(shortText(target.getName().getString(),20)+"  "+fmt(target.getHealth())+"/"+fmt(target.getMaxHealth())+" HP");yield preview?List.of(sample(m)):List.of();}
            case TNT->{if(mc.crosshairTarget instanceof EntityHitResult hit&&hit.getEntity() instanceof TntEntity tnt)yield List.of("TNT  "+fmt(tnt.getFuse()/20.0)+"s");yield preview?List.of(sample(m)):List.of();}
            case WAYPOINTS->{if(!CFG.waypointDimension.equals(w.getRegistryKey().getValue().toString()))yield List.of("Waypoint  —  [N]");double d=Math.sqrt(p.squaredDistanceTo(CFG.waypointX+.5,CFG.waypointY+.5,CFG.waypointZ+.5));yield List.of("Waypoint  "+Math.round(d)+"m  ("+CFG.waypointX+", "+CFG.waypointY+", "+CFG.waypointZ+")");}
            default->List.of(sample(m));
        };
    }
    static int[] size(Module m,MinecraftClient mc,boolean preview){
        if(SpecialHud.handles(m))return SpecialHud.size(m,mc,preview);
        if(m==Module.KEYS)return new int[]{76,63};
        List<String> lines=lines(m,mc,preview);if(lines.isEmpty())return new int[]{0,0};int w=0;
        for(String line:lines)w=Math.max(w,mc.textRenderer.getWidth(line));
        return new int[]{w+12,lines.size()*12+7};
    }
    public static Bounds bounds(Module m,MinecraftClient mc,int sw,int sh,boolean preview){
        var s=CFG.style(m);int[] d=size(m,mc,preview);int w=Math.round(d[0]*s.scale),h=Math.round(d[1]*s.scale);
        return new Bounds(Math.round(s.x*Math.max(0,sw-w)),Math.round(s.y*Math.max(0,sh-h)),w,h);
    }
    public static void renderAll(DrawContext c,MinecraftClient mc,boolean preview){
        int sw=mc.getWindow().getScaledWidth(),sh=mc.getWindow().getScaledHeight();
        for(Module m:Module.values())if(CFG.on(m)&&m.widget()){
            Bounds b=bounds(m,mc,sw,sh,preview);if(b.w>0)render(c,mc,m,b.x,b.y,CFG.style(m).scale,preview);
        }
    }
    public static void render(DrawContext c,MinecraftClient mc,Module m,int x,int y,float scale,boolean preview){
        Config.Style s=CFG.style(m);if(SpecialHud.render(c,mc,m,x,y,scale,preview,s))return;int[] d=size(m,mc,preview);if(d[0]==0)return;
        var mat=c.getMatrices();mat.push();mat.translate(x,y,0);mat.scale(scale,scale,1);
        int bg=(Math.round(255*s.opacity/100f)<<24)|(s.bg&0xffffff);int fg=rgb(s.text);
        if(m==Module.FPS&&s.dynamic&&mc.world!=null){int f=mc.getCurrentFps();fg=f>=120?0xff79f2b5:f>=60?0xffffdf7e:0xffff7685;}
        if(s.background)rounded(c,0,0,d[0],d[1],bg,s.rounded);
        if(m==Module.KEYS){
            key(c,mc,"W",27,4,22,17,mc.options.forwardKey.isPressed(),fg);key(c,mc,"A",4,23,22,17,mc.options.leftKey.isPressed(),fg);key(c,mc,"S",27,23,22,17,mc.options.backKey.isPressed(),fg);key(c,mc,"D",50,23,22,17,mc.options.rightKey.isPressed(),fg);
            key(c,mc,"LMB",4,42,33,17,mc.options.attackKey.isPressed(),fg);key(c,mc,"RMB",39,42,33,17,mc.options.useKey.isPressed(),fg);
        } else {
            int yy=5;for(String line:lines(m,mc,preview)){c.drawText(mc.textRenderer,line,6,yy,fg,s.shadow);yy+=12;}
        }
        mat.pop();
    }
    static void key(DrawContext c,MinecraftClient mc,String name,int x,int y,int w,int h,boolean pressed,int fg){
        rounded(c,x,y,w,h,pressed?0xff246b87:0xff203247,true);
        c.drawCenteredTextWithShadow(mc.textRenderer,name,x+w/2,y+(h-8)/2,fg);
    }
}
