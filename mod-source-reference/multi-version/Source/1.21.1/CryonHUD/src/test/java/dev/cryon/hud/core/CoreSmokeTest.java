package dev.cryon.hud.core;
import java.nio.file.*;
public class CoreSmokeTest {
    static void check(boolean ok,String msg){if(!ok)throw new AssertionError(msg);}
    public static void main(String[] args)throws Exception{
        check(Module.values().length==60,"catalog count");
        check(java.util.Arrays.stream(Module.values()).map(m->m.title).distinct().count()==60,"unique names");
        Path dir=Files.createTempDirectory("cryon-core-test");Path f=dir.resolve("config.properties");
        Config c=new Config(f);check(c.on(Module.FPS),"default FPS");check(!c.on(Module.COSMETICS),"no fake toggle");
        c.toggle(Module.COSMETICS);check(!c.on(Module.COSMETICS),"unsupported cannot enable");
        c.preset("Combat");check(c.on(Module.ARMOR)&&c.on(Module.CPS)&&!c.on(Module.COORDINATES),"combat preset");
        c.preset("Exploration");check(c.on(Module.COORDINATES)&&!c.on(Module.ARMOR),"exploration preset");
        c.style(Module.FPS).scale=1.7f;c.style(Module.BLOCK).text=0x12cdef;c.quick[1]="Hello";c.waypointX=-123;c.waypointDimension="minecraft:overworld";c.uiSounds=false;c.customText="Test text";c.save();
        Config d=new Config(f);d.load();check(d.style(Module.FPS).scale==1.7f&&d.style(Module.BLOCK).text==0x12cdef,"style save/load");
        check(!d.uiSounds&&d.customText.equals("Test text"),"sound and text persistence");
        check(d.quick[1].equals("Hello")&&d.waypointX==-123,"content save/load");
        var snap=d.snapshot();d.style(Module.FPS).scale=.5f;d.restore(snap);check(d.style(Module.FPS).scale==1.7f,"snapshot restore");
        Files.writeString(f,"FPS.scale=NaN\nFPS.opacity=999\nCOSMETICS.enabled=true\n");d.load();
        check(Float.isFinite(d.style(Module.FPS).scale)&&d.style(Module.FPS).opacity==100&&!d.on(Module.COSMETICS),"corrupt/range handling");
        Telemetry s=new Telemetry();s.click(0,1000);s.click(0,1500);s.click(1,1800);check(s.cps(0,1900)==2&&s.cps(1,1900)==1,"CPS");
        check(s.cps(0,2200)==1,"expired click");s.sampleFps(100);s.sampleFps(140);check(s.avg()==120&&s.min()==100,"FPS statistics");
        s.attack(1000);s.attack(1300);check(s.combo(1500)==2&&s.combo(3500)==0,"attack timeout");
        s.timePacket(1000);s.timePacket(2000);check(s.tps(2000)==20&&Double.isNaN(s.tps(8000)),"TPS estimate and stale suppression");
        System.out.println("PASS: core assertions; catalog, preset states, persistence, bounds, telemetry and expiry.");
    }
}
