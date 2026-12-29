package dev.cryon.hud.client;
import dev.cryon.hud.core.Config;
import dev.cryon.hud.core.Module;
import dev.cryon.hud.core.Telemetry;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.gui.screen.TitleScreen;
import net.minecraft.client.gui.screen.ChatScreen;
import net.minecraft.client.gui.screen.ingame.HandledScreen;
import net.minecraft.client.gui.widget.ButtonWidget;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import net.minecraft.client.render.RenderLayer;
import net.minecraft.client.render.WorldRenderer;
import net.minecraft.entity.Entity;
import net.minecraft.item.ItemStack;
import net.minecraft.text.Text;
import net.minecraft.util.ActionResult;
import net.minecraft.util.hit.BlockHitResult;
import net.minecraft.util.math.Box;
import org.lwjgl.glfw.GLFW;
import org.slf4j.LoggerFactory;
import java.io.IOException;
import java.util.ArrayDeque;

public final class CryonHudClient implements ClientModInitializer {
    public static final Config CFG=new Config(FabricLoader.getInstance().getConfigDir().resolve("cryonhud.properties"));
    public static final Telemetry STATS=new Telemetry();
    public static final ArrayDeque<String> CHAT=new ArrayDeque<>();
    public static KeyBinding menu, editor, zoom, fps, bright, waypoint;
    private static final KeyBinding[] quick=new KeyBinding[3];
    private static Double priorGamma;
    private static Boolean priorSneak, priorHitboxes;
    private static long lastWarn=0,lastSent=0;
    private static Object lastWorld;
    private static int ticks=0;
    public static void save(){try{CFG.save();}catch(IOException e){LoggerFactory.getLogger("CryonHUD").warn("Could not save config",e);}}
    public static boolean on(Module m){return CFG.on(m);}
    public static boolean zooming(){return on(Module.ZOOM)&&zoom!=null&&zoom.isPressed()&&MinecraftClient.getInstance().currentScreen==null;}
    private static KeyBinding bind(String id,int code){return new KeyBinding("key.cryonhud."+id,InputUtil.Type.KEYSYM,code,"key.categories.cryonhud");}
    @Override public void onInitializeClient(){
        try{CFG.load();}catch(IOException|IllegalArgumentException e){LoggerFactory.getLogger("CryonHUD").warn("Could not read config; using defaults",e);}
        menu=bind("menu",GLFW.GLFW_KEY_RIGHT_SHIFT);editor=bind("editor",GLFW.GLFW_KEY_H);zoom=bind("zoom",GLFW.GLFW_KEY_C);fps=bind("fps",GLFW.GLFW_KEY_F6);bright=bind("bright",GLFW.GLFW_KEY_B);waypoint=bind("waypoint",GLFW.GLFW_KEY_N);
        for(int i=0;i<3;i++)quick[i]=bind("quick"+(i+1),GLFW.GLFW_KEY_KP_1+i);
    }
    public static KeyBinding[] keys(){return new KeyBinding[]{menu,editor,zoom,fps,bright,waypoint,quick[0],quick[1],quick[2]};}
    public static void renderHud(net.minecraft.client.gui.DrawContext ctx,net.minecraft.client.render.RenderTickCounter delta){
        MinecraftClient mc=MinecraftClient.getInstance();
        if(mc.world==null||mc.options.hudHidden||mc.currentScreen instanceof HudEditor)return;
        if(mc.currentScreen instanceof ChatScreen&&!CFG.showInChat)return;
        if(mc.currentScreen instanceof HandledScreen<?> && !CFG.showInInventory)return;
        HudDraw.renderAll(ctx,mc,false);
    }
    public static void onTitle(MinecraftClient mc,net.minecraft.client.gui.screen.Screen screen,int w,int h){
        if(screen instanceof TitleScreen&&CFG.showTitleButton)
            ((dev.cryon.hud.mixin.ScreenAccess)screen).cryonHudAdd(ButtonWidget.builder(Text.literal("Cryon"),b->mc.setScreen(new CryonHome(screen))).dimensions(w-76,8,68,20).build());
    }
    public static void renderWorld(net.minecraft.client.util.math.MatrixStack matrices,net.minecraft.client.render.VertexConsumerProvider consumers,net.minecraft.client.render.Camera camera){
        MinecraftClient mc=MinecraftClient.getInstance();
        if(!on(Module.BLOCK)||mc.world==null||!(mc.crosshairTarget instanceof BlockHitResult hit)||hit.getType()!=net.minecraft.util.hit.HitResult.Type.BLOCK||consumers==null||matrices==null)return;
        var pos=hit.getBlockPos();var shape=mc.world.getBlockState(pos).getOutlineShape(mc.world,pos);
        if(shape.isEmpty())return;var cam=camera.getPos();int c=CFG.style(Module.BLOCK).text;
        Box box=shape.getBoundingBox().offset(pos.getX()-cam.x,pos.getY()-cam.y,pos.getZ()-cam.z).expand(.002);
        WorldRenderer.drawBox(matrices,consumers.getBuffer(RenderLayer.getLines()),box,((c>>16)&255)/255f,((c>>8)&255)/255f,(c&255)/255f,1f);
    }
    public static void incoming(String line){CHAT.addLast(line);while(CHAT.size()>80)CHAT.removeFirst();}
    public static void tick(MinecraftClient mc){
        HudExtras.tick(mc,CFG);
        if(mc.world!=lastWorld){STATS.clear();CHAT.clear();lastWorld=mc.world;lastWarn=0;}
        if(++ticks%10==0)STATS.sampleFps(mc.getCurrentFps());
        while(menu.wasPressed()){if(mc.currentScreen==null||mc.currentScreen instanceof TitleScreen){HudExtras.click(mc,CFG);mc.setScreen(new WorkspaceScreen(mc.currentScreen));}}
        while(editor.wasPressed()){if(mc.world!=null&&mc.currentScreen==null){HudExtras.click(mc,CFG);mc.setScreen(new HudEditor(null));}}
        while(fps.wasPressed()){if(mc.currentScreen==null)toggle(Module.FPS);}
        while(bright.wasPressed()){if(mc.currentScreen==null)toggle(Module.FULLBRIGHT);}
        if(on(Module.FULLBRIGHT)){if(priorGamma==null)priorGamma=mc.options.getGamma().getValue();mc.options.getGamma().setValue(1d);}
        else if(priorGamma!=null){mc.options.getGamma().setValue(priorGamma);priorGamma=null;}
        if(on(Module.SNEAK)){if(priorSneak==null)priorSneak=mc.options.getSneakToggled().getValue();mc.options.getSneakToggled().setValue(true);}
        else if(priorSneak!=null){mc.options.getSneakToggled().setValue(priorSneak);priorSneak=null;mc.options.sneakKey.setPressed(false);}
        var dispatcher=mc.getEntityRenderDispatcher();
        if(on(Module.HITBOX)){if(priorHitboxes==null)priorHitboxes=dispatcher.shouldRenderHitboxes();dispatcher.setRenderHitboxes(true);}
        else if(priorHitboxes!=null){dispatcher.setRenderHitboxes(priorHitboxes);priorHitboxes=null;}
        if(mc.world!=null && on(Module.TIME))mc.world.setTimeOfDay((mc.world.getTimeOfDay()/24000L)*24000L+CFG.visualTime);
        if(mc.player==null||mc.world==null){for(KeyBinding key:quick)while(key.wasPressed()){}while(waypoint.wasPressed()){}return;}
        if(mc.currentScreen==null&&on(Module.SPRINT)&&mc.options.forwardKey.isPressed()&&!mc.player.isSneaking()&&!mc.player.horizontalCollision&&!mc.player.isUsingItem()&&(mc.player.getHungerManager().getFoodLevel()>6||mc.player.getAbilities().allowFlying))mc.player.setSprinting(true);
        long now=System.currentTimeMillis();
        for(int i=0;i<3;i++)while(quick[i].wasPressed()){
            String msg=CFG.quick[i].strip();
            if(on(Module.QUICK)&&mc.currentScreen==null&&mc.getNetworkHandler()!=null&&now-lastSent>=1200&&!msg.isBlank()&&!msg.startsWith("/")){mc.getNetworkHandler().sendChatMessage(msg.substring(0,Math.min(256,msg.length())));lastSent=now;}
        }
        while(waypoint.wasPressed()){if(mc.currentScreen==null&&on(Module.WAYPOINTS)){
            CFG.waypointX=mc.player.getBlockX();CFG.waypointY=mc.player.getBlockY();CFG.waypointZ=mc.player.getBlockZ();CFG.waypointDimension=mc.world.getRegistryKey().getValue().toString();save();notice("Waypoint saved");
        }}
        if(on(Module.DURABILITY)&&now-lastWarn>8000){ItemStack stack=mc.player.getMainHandStack();if(stack.isDamageable()&&stack.getMaxDamage()-stack.getDamage()<=Math.max(3,stack.getMaxDamage()/10)){mc.player.sendMessage(Text.literal("Cryon: "+stack.getName().getString()+" durability low"),true);lastWarn=now;}}
    }
    public static void toggle(Module m){if(!m.available)return;CFG.toggle(m);save();notice(m.title+(on(m)?" enabled":" disabled"));}
    public static void notice(String message){if(on(Module.NOTIFICATIONS)&&MinecraftClient.getInstance().player!=null)MinecraftClient.getInstance().player.sendMessage(Text.literal("Cryon | "+message),true);}
}
