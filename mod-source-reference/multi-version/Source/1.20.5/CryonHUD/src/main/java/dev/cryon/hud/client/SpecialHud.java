package dev.cryon.hud.client;

import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import net.minecraft.block.Block;
import net.minecraft.block.Blocks;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.font.TextRenderer;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.item.ItemStack;
import net.minecraft.util.hit.BlockHitResult;
import net.minecraft.util.hit.HitResult;

/** Rendering for the two redesigned widgets. All coordinates are HUD-local. */
final class SpecialHud {
    private static final int ACCENT=0xff5ce9ee;
    private static final int COMPASS_W=220, COMPASS_H=35;
    private static final String[] DIRECTIONS={"S","SW","W","NW","N","NE","E","SE"};

    static boolean handles(Module m){return m==Module.DIRECTION||m==Module.BLOCK;}
    private static Block target(MinecraftClient mc,boolean preview){
        if(!preview && mc.world!=null && mc.crosshairTarget instanceof BlockHitResult hit
                && hit.getType()==HitResult.Type.BLOCK)
            return mc.world.getBlockState(hit.getBlockPos()).getBlock();
        return preview?Blocks.GRASS_BLOCK:null;
    }
    private static String name(Block block,TextRenderer font){
        String text=block.getName().getString();
        if(font.getWidth(text)<=156)return text;
        while(!text.isEmpty()&&font.getWidth(text+"…")>156)
            text=text.substring(0,text.offsetByCodePoints(text.length(),-1));
        return text+"…";
    }
    static int[] size(Module m,MinecraftClient mc,boolean preview){
        if(m==Module.DIRECTION)return new int[]{COMPASS_W,COMPASS_H};
        Block block=target(mc,preview);
        if(block==null)return new int[]{0,0};
        return new int[]{Math.max(68,38+mc.textRenderer.getWidth(name(block,mc.textRenderer))),30};
    }
    static boolean render(DrawContext c,MinecraftClient mc,Module m,int x,int y,float scale,boolean preview,Config.Style s){
        if(!handles(m))return false;
        Block block=m==Module.BLOCK?target(mc,preview):null;
        if(m==Module.BLOCK&&block==null)return true;
        int[] d=size(m,mc,preview);
        var mat=c.getMatrices();mat.push();
        try{
            mat.translate(x,y,0);mat.scale(scale,scale,1);
            int fg=0xff000000|(s.text&0xffffff);
            if(s.background){
                int bg=(Math.round(s.opacity*255/100f)<<24)|(s.bg&0xffffff);
                int rim=(Math.round(s.opacity*110/100f)<<24)|0x8198ad;
                pill(c,d[0],d[1],bg,m==Module.BLOCK?bg:rim,s.rounded);
            }
            if(m==Module.DIRECTION)compass(c,mc,fg,s);
            else blockCard(c,mc,block,fg,s.shadow);
        }finally{mat.pop();}
        return true;
    }
    private static void pill(DrawContext c,int w,int h,int color,int rim,boolean rounded){
        int[] inset={5,3,2,1,1};
        for(int row=0;row<h;row++){
            int edge=Math.min(row,h-1-row);
            int i=rounded&&edge<5?inset[edge]:0;
            if(edge==0)c.fill(i,row,w-i,row+1,rim);
            else{
                c.fill(i,row,i+1,row+1,rim);
                c.fill(w-i-1,row,w-i,row+1,rim);
                c.fill(i+1,row,w-i-1,row+1,color);
            }
        }
    }
    static double normalizedYaw(double yaw){return ((yaw%360)+360)%360;}
    private static void compass(DrawContext c,MinecraftClient mc,int fg,Config.Style style){
        boolean shadow=style.shadow;
        double yaw=normalizedYaw(mc.player==null?45:mc.player.getYaw());
        TextRenderer tr=mc.textRenderer;
        int center=COMPASS_W/2, first=(int)Math.floor(yaw/15)*15;
        for(int a=first-60;a<=first+75;a+=15){
            int px=center+(int)Math.round((a-yaw)*2.15);
            int deg=Math.floorMod(a,360);
            String degrees=deg+"°";
            if(px-tr.getWidth(degrees)/2<5||px+(tr.getWidth(degrees)+1)/2>COMPASS_W-5)continue;
            boolean major=deg%45==0;
            int tick=Math.abs(a-yaw)<7.5?ACCENT:0xff91a8bb;
            if(major&&style.cardinalLabels)centerText(c,tr,DIRECTIONS[deg/45],px,8,fg,shadow);
            c.fill(px,major?18:16,px+1,22,tick);
            if(style.degreeMarkers)centerText(c,tr,degrees,px,24,fg,shadow);
        }
        // Tapered marker points to the exact center heading.
        for(int i=0;i<5;i++)c.fill(center-5+i,2+i,center+6-i,3+i,ACCENT);
    }
    private static void centerText(DrawContext c,TextRenderer tr,String text,int x,int y,int color,boolean shadow){
        c.drawText(tr,text,x-tr.getWidth(text)/2,y,color,shadow);
    }
    private static void blockCard(DrawContext c,MinecraftClient mc,Block block,int fg,boolean shadow){
        ItemStack icon=block.asItem().getDefaultStack();
        if(!icon.isEmpty()){
            // The native item model uses the current resource pack.
            c.drawItem(icon,5,7);
        }else{
            // Blocks with no inventory item still have a visible generic glyph.
            c.fill(6,8,20,9,ACCENT);c.fill(6,21,20,22,ACCENT);
            c.fill(6,9,7,21,ACCENT);c.fill(19,9,20,21,ACCENT);
            c.fill(8,11,18,12,0xff7b9eb1);c.fill(9,13,10,19,0xff7b9eb1);
        }
        c.drawText(mc.textRenderer,name(block,mc.textRenderer),32,11,fg,shadow);
    }
}
