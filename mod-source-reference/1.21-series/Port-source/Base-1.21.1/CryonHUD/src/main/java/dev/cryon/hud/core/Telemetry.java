package dev.cryon.hud.core;
import java.util.*;
public final class Telemetry {
    private final ArrayDeque<Long> left=new ArrayDeque<>(),right=new ArrayDeque<>();
    private final ArrayDeque<Integer> fps=new ArrayDeque<>();
    private long lastPacket=0, lastAttack=0; private int combo=0;private double tps=Double.NaN;
    public void click(int button,long now){if(button!=0&&button!=1)return;ArrayDeque<Long> q=button==0?left:right;q.add(now);trim(q,now);}
    public int cps(int button,long now){ArrayDeque<Long> q=button==0?left:right;trim(q,now);return q.size();}
    private void trim(ArrayDeque<Long> q,long now){while(!q.isEmpty()&&now-q.peekFirst()>=1000)q.removeFirst();}
    public void sampleFps(int value){fps.add(Math.max(0,value));if(fps.size()>100)fps.removeFirst();}
    public int avg(){return (int)Math.round(fps.stream().mapToInt(Integer::intValue).average().orElse(0));}
    public int min(){return fps.stream().mapToInt(Integer::intValue).min().orElse(0);}
    public void timePacket(long now){if(lastPacket!=0&&now-lastPacket>=500&&now-lastPacket<10000){double estimate=Math.min(20,20000.0/(now-lastPacket));tps=Double.isNaN(tps)?estimate:tps*.8+estimate*.2;}lastPacket=now;}
    public double tps(long now){return now-lastPacket>5000?Double.NaN:tps;}
    public void attack(long now){combo=now-lastAttack<2000?combo+1:1;lastAttack=now;}
    public int combo(long now){return now-lastAttack<2000?combo:0;}
    public void clear(){left.clear();right.clear();lastPacket=lastAttack=0;tps=Double.NaN;combo=0;}
}
