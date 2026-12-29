package dev.cryon.menu;

import java.lang.reflect.*;
import java.util.*;
import java.io.*;

public final class PauseUi {
 private static final System.Logger LOG=System.getLogger("CryonPause");
 private static final Set<Object> styled=Collections.newSetFromMap(new WeakHashMap<>());
 private static Api api;
 private static boolean broken=false,brandBroken=false;
 private PauseUi(){}
 private static final class Api {
  final Class<?> screen,widget,button,plain,component,icon,mc;
  final Method add,remove,msg,text,trans,literal,press,enabled,draw,texture, setScreen;
  final Field children,sw,sh,font,minecraft,active,x,y,w,h,gui,logo;
  final Constructor<?> pill,workspace;
  final boolean old,textureStatic;
  Api() throws Exception {
   Properties p=new Properties();try(InputStream in=PauseUi.class.getResourceAsStream("/cryon/pause-api.properties")){p.load(Objects.requireNonNull(in));}
   old=p.getProperty("old").equals("true");
   screen=cl(p,"screen");widget=cl(p,"widget");button=cl(p,"button");plain=cl(p,"plain");component=cl(p,"component");mc=cl(p,"mc");icon=Class.forName("dev.cryon.menu.MenuIcon");
   Class<?> event=cl(p,"event"),graphics=cl(p,"graphics"),ft=cl(p,"fontClass"),id=cl(p,"identifier");
   children=field(screen,p.getProperty("children"));sw=field(screen,p.getProperty("width"));sh=field(screen,p.getProperty("height"));font=field(screen,p.getProperty("font"));minecraft=field(screen,p.getProperty("minecraft"));
   active=field(widget,p.getProperty("active"));x=field(widget,p.getProperty("x"));y=field(widget,p.getProperty("y"));w=field(widget,p.getProperty("w"));h=field(widget,p.getProperty("h"));
   add=method(screen,p.getProperty("add"),event);remove=method(screen,p.getProperty("remove"),event);msg=method(widget,p.getProperty("message"));text=component.getMethod("getString");trans=method(component,p.getProperty("trans"),String.class);literal=method(component,p.getProperty("literal"),String.class);
   String input=p.getProperty("input");press=input.equals("-")?method(button,p.getProperty("press")):method(button,p.getProperty("press"),Class.forName(input));
   enabled=method(Class.forName("dev.cryon.menu.CryonMenuClient"),"customMenuEnabled");
   pill=Class.forName("dev.cryon.menu.PillButton").getDeclaredConstructor(int.class,int.class,int.class,int.class,component,icon,float.class,Runnable.class);pill.setAccessible(true);
   Constructor<?> ws=null;try {ws=Class.forName("dev.cryon.hud.client.WorkspaceScreen").getDeclaredConstructor(screen);ws.setAccessible(true);}catch(ClassNotFoundException|NoSuchMethodException|LinkageError ignored){}workspace=ws;
   if(p.getProperty("gui").equals("-")){gui=null;setScreen=method(mc,p.getProperty("setScreen"),screen);}else{gui=field(mc,p.getProperty("gui"));setScreen=method(gui.getType(),p.getProperty("setScreen"),screen);}
   logo=field(Class.forName("dev.cryon.menu.CryonTitleScreen"),"BRAND_LOGO");
   draw=method(Class.forName("dev.cryon.menu.ScaledText"),"draw",graphics,ft,String.class,float.class,float.class,float.class,int.class);
   textureStatic=p.getProperty("textureStatic").equals("true");
   texture=textureStatic?method(Class.forName("dev.cryon.menu.port.Compat"),"texture",graphics,id,int.class,int.class,int.class,int.class,float.class,float.class,int.class,int.class,int.class,int.class):method(graphics,p.getProperty("textureMethod"),id,int.class,int.class,int.class,int.class,float.class,float.class,int.class,int.class,int.class,int.class);
  }
  static Class<?> cl(Properties p,String k)throws Exception{return Class.forName(p.getProperty(k));}
  static Field field(Class<?> c,String k)throws Exception{Field f=c.getDeclaredField(k);f.setAccessible(true);return f;}
  static Method method(Class<?> c,String k,Class<?>... sig)throws Exception{Method m=c.getDeclaredMethod(k,sig);m.setAccessible(true);return m;}
  String label(Object c)throws Exception{return (String)text.invoke(c);}
  Object tr(String k)throws Exception{return trans.invoke(null,k);}
  Object literal(String s)throws Exception{return literal.invoke(null,s);}
  String key(Object b)throws Exception{
   String label=label(msg.invoke(b));
   for(String k:new String[]{"menu.returnToGame","menu.options","menu.shareToLan","options.worldOptions.button","menu.disconnect","menu.returnToMenu","menu.saveAndQuit","menu.playerReporting","menu.other_players"})if(label.equals(label(tr(k))))return k;
   return "";
  }
  @SuppressWarnings({"rawtypes","unchecked"})Object icon(String name){return name==null?null:Enum.valueOf((Class)icon,name);}
  Object pill(Rect r,Object text,String icon,Runnable action)throws Exception{return pill.newInstance(r.x,r.y,r.w,r.h,text,icon(icon),0.85f,action);}
  void openWorkspace(Object parent){try{Object client=minecraft.get(parent);Object child=workspace.newInstance(parent);setScreen.invoke(gui==null?client:gui.get(client),child);}catch(ReflectiveOperationException|LinkageError e){LOG.log(System.Logger.Level.WARNING,"Unable to open Cryon settings",e);}}
  void press(Object nativeButton){try{if(active.getBoolean(nativeButton)){if(press.getParameterCount()==0)press.invoke(nativeButton);else press.invoke(nativeButton,new Object[]{null});}}catch(InvocationTargetException e){Throwable t=e.getCause();if(t instanceof RuntimeException r)throw r;if(t instanceof Error er)throw er;LOG.log(System.Logger.Level.WARNING,"Native pause action failed",t);}catch(ReflectiveOperationException e){LOG.log(System.Logger.Level.WARNING,"Native pause action unavailable",e);}}
  Rect rect(Object b)throws Exception{return new Rect(x.getInt(b),y.getInt(b),w.getInt(b),h.getInt(b));}
  void move(Object b,Rect r)throws Exception{x.setInt(b,r.x);y.setInt(b,r.y);w.setInt(b,r.w);h.setInt(b,r.h);}
 }
 record Rect(int x,int y,int w,int h){}
 record Entry(Object original,Object replacement,Rect before,Rect after){}
 static List<Rect> plan(int width,int height,int primary,int extra) {
  if(width<220||height<145||primary<2||extra>14)return List.of();
  int gap=4,cols=2,rows=(extra+cols-1)/cols,available=height-58;
  int row=Math.min(26,(available-gap*(primary+rows-1)-8)/Math.max(1,primary+rows));
  if(row<18){
   if(width<300)return List.of();
   int nr=Math.max(primary,(extra+1)/2),rh=Math.min(24,(height-55-(nr-1)*4)/nr);
   if(rh<16)return List.of();
   int left=Math.min(170,(width-30)/2),right=width-30-left,rx=left+20,half=(right-4)/2;
   List<Rect> compact=new ArrayList<>();
   for(int i=0;i<primary;i++)compact.add(new Rect(10,50+i*(rh+4),left,rh));
   for(int i=0;i<extra;i++)compact.add(new Rect(rx+(i%2)*(half+4),50+(i/2)*(rh+4),half,rh));
   return compact;
  }
  int bw=Math.min(238,width-24),x=(width-bw)/2,block=primary*(row+gap)+rows*(row+gap)+(rows>0?4:0)-gap;
  int top=Math.max(53,(height-block)/2);if(top+block>height-4)return List.of();
  List<Rect> result=new ArrayList<>();
  for(int i=0;i<primary;i++)result.add(new Rect(x,top+i*(row+gap),bw,row));
  int sy=top+primary*(row+gap)+4,half=(bw-gap)/2;
  for(int i=0;i<extra;i++)result.add(new Rect(x+(i%2)*(half+gap),sy+(i/2)*(row+gap),half,row));
  return result;
 }
 public static void install(Object screen) {
  styled.remove(screen);
  if(broken)return;
  List<Entry> entries=new ArrayList<>();List<Object> added=new ArrayList<>(),removed=new ArrayList<>();
  Object settings=null;
  try {
   if(api==null)api=new Api();Api a=api;
   if(!(boolean)a.enabled.invoke(null))return;
   List<?> children=List.copyOf((List<?>)a.children.get(screen));
   List<Object> primary=new ArrayList<>(),extra=new ArrayList<>();
   Map<String,Object> selected=new LinkedHashMap<>();
   for(Object b:children){
    if(!a.widget.isInstance(b))return; // leave third-party non-widget layouts untouched
    if(!a.button.isInstance(b)){extra.add(b);continue;}
    String k=a.key(b);if(!k.isEmpty()&&!selected.containsKey(k))selected.put(k,b);else extra.add(b);
   }
   Object resume=selected.remove("menu.returnToGame"),options=selected.remove("menu.options");
   if(resume==null||options==null)return;
   primary.add(resume);if(a.workspace!=null)primary.add(null);
   Object lan=selected.remove("menu.shareToLan");if(lan==null)lan=selected.remove("options.worldOptions.button");if(lan!=null)primary.add(lan);
   primary.add(options);
   Object exit=null;for(String key:new String[]{"menu.disconnect","menu.returnToMenu","menu.saveAndQuit"}){Object b=selected.remove(key);if(exit==null)exit=b;else if(b!=null)extra.add(b);}
   if(exit!=null)primary.add(exit);
   extra.addAll(selected.values());
   List<Rect> layout=plan(a.sw.getInt(screen),a.sh.getInt(screen),primary.size(),extra.size());if(layout.isEmpty())return;
   for(int i=0;i<primary.size();i++){
    Object b=primary.get(i);Rect r=layout.get(i);
    if(b==null){settings=a.pill(r,a.literal("Cryon Settings"),"HUD",()->a.openWorkspace(screen));continue;}
    String ic=b==resume?"SWITCH":b==options?"SETTINGS":b==exit?"QUIT":"MULTI";
    // Only replace ordinary vanilla Button: specialized report/friends/dialog widgets preserve their original behavior and presentation.
    Object replacement=null;
    if(b.getClass()==a.button||b.getClass()==a.plain){
     replacement=a.pill(r,a.msg.invoke(b),ic,()->a.press(b));
     a.active.setBoolean(replacement,a.active.getBoolean(b));
    }
    entries.add(new Entry(b,replacement,a.rect(b),r));
   }
   for(int i=0;i<extra.size();i++){
    Object b=extra.get(i);Rect r=layout.get(primary.size()+i),old=a.rect(b);
    if(old.w<=30)r=new Rect(r.x+(r.w-old.w)/2,r.y+(r.h-old.h)/2,old.w,old.h);
    entries.add(new Entry(b,null,old,r));
   }
   // Native children remain intact unless all components and positions were prepared successfully.
   for(Entry e:entries){
    a.move(e.original,e.after);
    if(e.replacement!=null){a.remove.invoke(screen,e.original);removed.add(e.original);a.add.invoke(screen,e.replacement);added.add(e.replacement);}
   }
   if(settings!=null){a.add.invoke(screen,settings);added.add(settings);}
   styled.add(screen);
  }catch(Exception|LinkageError e){
   LOG.log(System.Logger.Level.WARNING,"Cryon pause menu unavailable; retaining native menu",e);
   if(api!=null){
    for(Object o:added)try{api.remove.invoke(screen,o);}catch(Exception ignored){}
    for(Entry n:entries)try{api.move(n.original,n.before);}catch(Exception ignored){}
    for(Object o:removed)try{api.add.invoke(screen,o);}catch(Exception ignored){}
   }
   broken=true;styled.remove(screen);
  }
 }
 public static void brand(Object screen,Object graphics){
  if(brandBroken||!styled.contains(screen)||api==null)return;
  try{
   Api a=api;int w=a.sw.getInt(screen);if(w<220)return;
   Object font=a.font.get(screen);
   if(a.textureStatic)a.texture.invoke(null,graphics,a.logo.get(null),9,8,24,24,0f,0f,256,256,256,256);else a.texture.invoke(graphics,a.logo.get(null),9,8,24,24,0f,0f,256,256,256,256);
   a.draw.invoke(null,graphics,font,"CRYON CLIENT",38f,13f,0.95f,0xffffffff);
  }catch(Exception|LinkageError e){brandBroken=true;LOG.log(System.Logger.Level.WARNING,"Cryon pause brand unavailable",e);}
 }
}
