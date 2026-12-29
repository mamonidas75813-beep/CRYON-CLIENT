package dev.cryon.hud.core;
import java.io.*;
import java.nio.file.*;
import java.util.*;
/** Durable option snapshot. Save before modifying graphics; restore only options still at the boost value. */
public final class BoostProfile {
 public interface Setting {String key();String read();String target();void validate(String raw);void write(String value);}
 private final Path backup;
 public BoostProfile(Path path){backup=path;}
 public boolean active(){return Files.isRegularFile(backup);}
 private void save(Properties data)throws IOException{
  Files.createDirectories(backup.toAbsolutePath().getParent());
  Path t=Files.createTempFile(backup.toAbsolutePath().getParent(),"cryon-boost-",".tmp");
  try{
   try(OutputStream out=Files.newOutputStream(t)){data.store(out,"Cryon Extreme FPS reversible graphics backup");}
   try{Files.move(t,backup,StandardCopyOption.ATOMIC_MOVE);}catch(AtomicMoveNotSupportedException e){Files.move(t,backup);}
  }finally{Files.deleteIfExists(t);}
 }
 public void enable(List<Setting> settings,Runnable flush)throws IOException{
  if(active())throw new IOException("Boost backup already exists");
  Properties p=new Properties();p.setProperty("schema","1");
  for(Setting setting:settings){String before=setting.read(),after=setting.target();setting.validate(before);setting.validate(after);p.setProperty(setting.key()+".original",before);p.setProperty(setting.key()+".boost",after);}
  save(p);
  try{
   for(Setting setting:settings){String target=p.getProperty(setting.key()+".boost");if(!target.equals(setting.read()))setting.write(target);if(!target.equals(setting.read()))throw new IllegalStateException("Option rejected "+setting.key());}
   flush.run();
  }catch(RuntimeException ex){
   try{restore(settings,flush,false);}catch(Exception rollback){ex.addSuppressed(rollback);}
   throw new IOException("Unable to apply boost",ex);
  }
 }
 public void disable(List<Setting> settings,Runnable flush)throws IOException{restore(settings,flush,true);}
 private void restore(List<Setting> settings,Runnable flush,boolean preserveChanges)throws IOException{
  Properties p=new Properties();try(InputStream in=Files.newInputStream(backup)){p.load(in);}
  if(!"1".equals(p.getProperty("schema")))throw new IOException("Unknown boost backup version");
  // Validate the entire backup before modifying anything.
  for(Setting s:settings){String old=p.getProperty(s.key()+".original"),after=p.getProperty(s.key()+".boost");if(old==null||after==null)throw new IOException("Missing backup field");s.validate(old);s.validate(after);}
  for(Setting s:settings){String old=p.getProperty(s.key()+".original"),after=p.getProperty(s.key()+".boost"),now=s.read();
   if(!old.equals(now)&&(!preserveChanges||after.equals(now))){s.write(old);if(!old.equals(s.read()))throw new IOException("Option restore rejected: "+s.key());}}
  flush.run();Files.delete(backup);
 }
}
