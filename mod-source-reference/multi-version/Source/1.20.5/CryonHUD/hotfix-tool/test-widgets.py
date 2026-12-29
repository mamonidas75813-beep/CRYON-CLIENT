#!/usr/bin/env python3
"""Exercise the new renderers with recording GUI stubs (no Minecraft required)."""
from pathlib import Path
import tempfile, subprocess
root=Path(__file__).resolve().parents[1]
sources={
'net/minecraft/client/MinecraftClient.java':'''package net.minecraft.client;
import net.minecraft.client.font.TextRenderer;import net.minecraft.client.network.ClientPlayerEntity;import net.minecraft.client.world.ClientWorld;import net.minecraft.util.hit.HitResult;
public class MinecraftClient {public ClientWorld world;public ClientPlayerEntity player;public HitResult crosshairTarget;public TextRenderer textRenderer=new TextRenderer();}''',
'net/minecraft/client/font/TextRenderer.java':'''package net.minecraft.client.font;public class TextRenderer {public int getWidth(String s){return s.codePointCount(0,s.length())*6;}}''',
'net/minecraft/client/network/ClientPlayerEntity.java':'''package net.minecraft.client.network;public class ClientPlayerEntity {public float yaw;public float getYaw(){return yaw;}}''',
'net/minecraft/client/world/ClientWorld.java':'''package net.minecraft.client.world;import net.minecraft.block.*;public class ClientWorld {public Block block=Blocks.GRASS_BLOCK;public BlockState getBlockState(Object p){return new BlockState(block);}}''',
'net/minecraft/block/Block.java':'''package net.minecraft.block;import net.minecraft.item.*;public class Block {public final String name;public final boolean empty;public Block(String n,boolean e){name=n;empty=e;}public Name getName(){return new Name(name);}public Item asItem(){return new Item(empty);}public record Name(String getString){}}''',
'net/minecraft/block/Blocks.java':'''package net.minecraft.block;public class Blocks {public static final Block GRASS_BLOCK=new Block("Grass Block",false);}''',
'net/minecraft/block/BlockState.java':'''package net.minecraft.block;public record BlockState(Block getBlock){}''',
'net/minecraft/item/Item.java':'''package net.minecraft.item;public record Item(boolean empty){public ItemStack getDefaultStack(){return new ItemStack(empty);}}''',
'net/minecraft/item/ItemStack.java':'''package net.minecraft.item;public record ItemStack(boolean isEmpty){}''',
'net/minecraft/util/hit/HitResult.java':'''package net.minecraft.util.hit;public class HitResult {public enum Type {BLOCK,MISS}; public Type getType(){return Type.MISS;}}''',
'net/minecraft/util/hit/BlockHitResult.java':'''package net.minecraft.util.hit;public class BlockHitResult extends HitResult {public Type getType(){return Type.BLOCK;}public Object getBlockPos(){return new Object();}}''',
'net/minecraft/client/util/math/MatrixStack.java':'''package net.minecraft.client.util.math; public class MatrixStack {public int depth; public void push(){depth++;} public void pop(){depth--;}public void translate(float a,float b,float c){} public void scale(float a,float b,float c){}}''',
'net/minecraft/client/gui/DrawContext.java':'''package net.minecraft.client.gui;import java.util.*;import net.minecraft.client.font.TextRenderer;import net.minecraft.item.ItemStack;import net.minecraft.client.util.math.MatrixStack;
public class DrawContext {public int w,h,icons,draws;public List<String> texts=new ArrayList<>();public Set<Integer> colors=new HashSet<>();public boolean shadow;public MatrixStack matrices=new MatrixStack();public DrawContext(int w,int h){this.w=w;this.h=h;}public MatrixStack getMatrices(){return matrices;}public void fill(int x,int y,int a,int b,int color){if(x<0||y<0||a>w||b>h||a<x||b<y)throw new AssertionError("out of bounds");draws++;colors.add(color);}public int drawText(TextRenderer t,String s,int x,int y,int color,boolean shadow){if(x<0||y<0||x+t.getWidth(s)>w||y+9>h)throw new AssertionError("text outside bounds "+s);texts.add(s);this.shadow=shadow;return 0;}public void drawItem(ItemStack stack,int x,int y){if(x+16>w||y+16>h)throw new AssertionError("item outside bounds");icons++;}}''',
'dev/cryon/hud/client/WidgetSmoke.java':'''package dev.cryon.hud.client;import dev.cryon.hud.core.Config;import dev.cryon.hud.core.Module;import net.minecraft.client.MinecraftClient;import net.minecraft.client.gui.DrawContext;import net.minecraft.client.network.ClientPlayerEntity;import net.minecraft.client.world.ClientWorld;import net.minecraft.util.hit.BlockHitResult;import net.minecraft.block.Block;
class WidgetSmoke{
 static void ok(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] args){
  MinecraftClient mc=new MinecraftClient();Config.Style s=new Config.Style();mc.player=new ClientPlayerEntity();
  for(int heading=-720;heading<=720;heading++){mc.player.yaw=heading;int[] size=SpecialHud.size(Module.DIRECTION,mc,false);DrawContext c=new DrawContext(size[0],size[1]);ok(SpecialHud.render(c,mc,Module.DIRECTION,0,0,1,false,s));ok(c.matrices.depth==0&&c.texts.size()>5);for(String t:c.texts)if(t.endsWith("°")){int v=Integer.parseInt(t.substring(0,t.length()-1));ok(v>=0&&v<360);}}
  ok(SpecialHud.normalizedYaw(-90)==270&&SpecialHud.normalizedYaw(360)==0);
  ok(SpecialHud.size(Module.BLOCK,mc,false)[0]==0);
  DrawContext empty=new DrawContext(0,0);ok(SpecialHud.render(empty,mc,Module.BLOCK,0,0,1,false,s)&&empty.draws==0);
  int[] d=SpecialHud.size(Module.BLOCK,mc,true);DrawContext c=new DrawContext(d[0],d[1]);SpecialHud.render(c,mc,Module.BLOCK,0,0,1,true,s);ok(c.icons==1&&c.texts.contains("Grass Block")&&c.colors.size()==1&&!c.colors.contains(0xff617687));
  mc.world=new ClientWorld();mc.crosshairTarget=new BlockHitResult();mc.world.block=new Block("Example Long Localised Block Name With Many Extra Characters",false);s.shadow=false;s.background=false;
  d=SpecialHud.size(Module.BLOCK,mc,false);c=new DrawContext(d[0],d[1]);SpecialHud.render(c,mc,Module.BLOCK,0,0,1,false,s);ok(c.icons==1&&c.texts.getFirst().endsWith("…")&&!c.shadow);
  mc.world.block=new Block("Water",true);d=SpecialHud.size(Module.BLOCK,mc,false);c=new DrawContext(d[0],d[1]);SpecialHud.render(c,mc,Module.BLOCK,0,0,1,false,s);ok(c.icons==0&&c.texts.contains("Water"));
  DrawContext f=new DrawContext(0,0);ok(!SpecialHud.render(f,mc,Module.FPS,0,0,1,false,s)&&f.draws==0);
  System.out.println("PASS: 1,441 compass angles, bounds, no target, borderless preview, live block, long names, fallback icon, shadow, and unchanged FPS path.");
 }
}'''
}
with tempfile.TemporaryDirectory() as temp:
 p=Path(temp);out=p/'classes';out.mkdir()
 for name,body in sources.items():
  f=p/name;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(body)
 main=root/'src/main/java/dev/cryon/hud'
 files=[str(p/name) for name in sources]+[str(main/'core/Module.java'),str(main/'core/Config.java'),str(main/'client/SpecialHud.java')]
 subprocess.run(['java','-m','jdk.compiler/com.sun.tools.javac.Main','-encoding','UTF-8','-d',str(out),*files],check=True)
 subprocess.run(['java','-cp',str(out),'dev.cryon.hud.client.WidgetSmoke'],check=True)
