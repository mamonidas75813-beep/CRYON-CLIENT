package dev.cryon.hud.mixin;
import dev.cryon.hud.client.CryonHudClient;
import dev.cryon.hud.core.Module;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.gui.hud.InGameHud;
import net.minecraft.client.render.RenderTickCounter;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
@Mixin(InGameHud.class)
public class HudMixin {
    @Inject(method="renderCrosshair",at=@At("HEAD"),cancellable=true)
    private void cryonCross(DrawContext ctx,RenderTickCounter delta,CallbackInfo ci){
        MinecraftClient mc=MinecraftClient.getInstance();
        if(!CryonHudClient.on(Module.CROSSHAIR)||!mc.options.getPerspective().isFirstPerson()||mc.player==null||mc.player.isSpectator())return;
        int x=mc.getWindow().getScaledWidth()/2,y=mc.getWindow().getScaledHeight()/2,c=0xff000000|CryonHudClient.CFG.style(Module.CROSSHAIR).text;
        ctx.fill(x-7,y,x-2,y+1,c);ctx.fill(x+3,y,x+8,y+1,c);ctx.fill(x,y-7,x+1,y-2,c);ctx.fill(x,y+3,x+1,y+8,c);ctx.fill(x,y,x+1,y+1,c);ci.cancel();
    }
    @Inject(method="renderScoreboardSidebar(Lnet/minecraft/client/gui/DrawContext;Lnet/minecraft/client/render/RenderTickCounter;)V",at=@At("HEAD"),cancellable=true)
    private void cryonScoreboard(DrawContext ctx,RenderTickCounter delta,CallbackInfo ci){if(CryonHudClient.on(Module.SCOREBOARD))ci.cancel();}
}
