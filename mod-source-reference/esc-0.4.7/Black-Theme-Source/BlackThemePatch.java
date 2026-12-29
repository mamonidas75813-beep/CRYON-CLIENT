import java.nio.file.*;
import java.util.*;
import java.util.zip.*;
import org.objectweb.asm.*;
import org.objectweb.asm.tree.*;
import org.objectweb.asm.tree.analysis.*;

public class BlackThemePatch implements Opcodes {
    static Map<Integer,Integer> colors=new HashMap<>();
    static {
        String palette="""
        ee101b24 ee000000
        ee17252e ee0b0b0b
        ff243c49 ff202020
        ff3d525e ff303030
        ff17515d ff262626
        ffa3b8c5 ffb0b0b0
        ff465964 ff404040
        ff202b35 ff000000
        ff0a0d11 ff050505
        ff0d171d ff090909
        ff375f78 ff282828
        ff14252d ff0f0f0f
        ff293a43 ff242424
        ee102033 ee050505
        ffeffcff ffffffff
        ffd8f5ff ffe6e6e6
        ff246b87 ff303030
        ff203247 ff0b0b0b
        ff8aabc2 ffa0a0a0
        008198ad 00353535
        ff91a8bb ffa0a0a0
        ff7b9eb1 ffb0b0b0
        ff0b1a2b ff000000
        ff173b55 ff0c0c0c
        ff21475d ff252525
        ffb3cbd8 ffc8c8c8
        ffe3f8ff ffffffff
        ff9fbbce ffa0a0a0
        ff102033 ff000000
        ff1b334b ff121212
        ffe6f5ff ffffffff
        ff9bb5cb ffa0a0a0
        00101c2a 00000000
        00f3f8ff 00f5f5f5
        """;
        for(String row:palette.strip().split("\\R")){String[] p=row.trim().split(" ");colors.put(Integer.parseUnsignedInt(p[0],16),Integer.parseUnsignedInt(p[1],16));}
    }
    static int changes, migrations, splashes;
    static byte[] patch(byte[] bytes,boolean hud) throws Exception {
        ClassNode c=new ClassNode();new ClassReader(bytes).accept(c,ClassReader.EXPAND_FRAMES);
        boolean changed=false;
        for(FieldNode f:c.fields)if(hud && f.value instanceof Integer n && colors.containsKey(n)){f.value=colors.get(n);changed=true;changes++;}
        for(MethodNode m:c.methods)for(AbstractInsnNode i:m.instructions.toArray()){
            if(i instanceof LdcInsnNode l && l.cst instanceof Integer n){
                Integer color=hud?colors.get(n):m.name.equals("cryonBackground") && n==0xff0b1323 ? Integer.valueOf(0xff000000):null;
                if(color!=null){l.cst=color;changed=true;changes++;if(!hud)splashes++;}
            }
            if(hud && c.name.equals("dev/cryon/hud/core/Config") && m.name.equals("load") && i instanceof FieldInsnNode f && f.getOpcode()==PUTFIELD && f.owner.equals("dev/cryon/hud/core/Config$Style") && f.name.equals("bg") && f.desc.equals("I")){
                m.instructions.insertBefore(i,new MethodInsnNode(INVOKESTATIC,"dev/cryon/hud/core/ThemeBlack","migrateBackground","(I)I",false));
                migrations++;changed=true;
            }
        }
        if(!changed)return bytes;
        for(MethodNode m:c.methods)if((m.access&(ACC_NATIVE|ACC_ABSTRACT))==0)new Analyzer<>(new BasicVerifier()).analyze(c.name,m);
        ClassWriter w=new ClassWriter(ClassWriter.COMPUTE_MAXS);c.accept(w);return w.toByteArray();
    }
    public static void main(String[] args)throws Exception{
        Path root=Path.of(args[0]),out=Path.of(args[1]);byte[] helper=Files.readAllBytes(Path.of(args[2]));
        try(var paths=Files.walk(root)){for(Path jar:paths.filter(p->p.toString().endsWith(".jar")).sorted().toList()){
            boolean hud=jar.getFileName().toString().startsWith("CryonHUD");String old=hud?"0.4.1":"0.2.1",next=hud?"0.4.2":"0.2.2";
            Path dest=out.resolve(root.relativize(jar).toString().replace(old,next));Files.createDirectories(dest.getParent());
            changes=migrations=splashes=0;
            try(ZipFile z=new ZipFile(jar.toFile());ZipOutputStream o=new ZipOutputStream(Files.newOutputStream(dest))){
                for(ZipEntry e:Collections.list(z.entries())){
                    byte[] b=z.getInputStream(e).readAllBytes();String name=e.getName();
                    if(name.endsWith(".class") && (hud && name.startsWith("dev/cryon/hud/")||!hud&&name.equals("dev/cryon/menu/mixin/CryonSplashPalette.class")))b=patch(b,hud);
                    if(name.equals("fabric.mod.json")){String s=new String(b,java.nio.charset.StandardCharsets.UTF_8);if(!s.contains("\""+old+"\""))throw new IllegalStateException("version missing "+jar);b=s.replace("\""+old+"\"","\""+next+"\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);}
                    o.putNextEntry(new ZipEntry(name));o.write(b);o.closeEntry();
                }
                if(hud){o.putNextEntry(new ZipEntry("dev/cryon/hud/core/ThemeBlack.class"));o.write(helper);o.closeEntry();}
            }
            if(hud?(changes<30||migrations!=1):(splashes!=1))throw new IllegalStateException("unexpected patch count "+jar+" "+changes+"/"+migrations+"/"+splashes);
            System.out.println(dest+" colors="+changes+" migration="+migrations+" splash="+splashes);
        }}
    }
}
