package dev.cryon.menu;
import java.util.*;
public class TestPauseLayout{
 static int count=0;
 static void check(int w,int h,int p,int e){
  var list=PauseUi.plan(w,h,p,e);
  if(list.size()!=p+e)throw new AssertionError("layout absent "+w+" "+h+" "+p+" "+e);
  for(int i=0;i<list.size();i++){var a=list.get(i);if(a.x()<0||a.y()<0||a.x()+a.w()>w||a.y()+a.h()>h||a.w()<=0||a.h()<=0)throw new AssertionError("bounds "+a);count++;
   for(int j=i+1;j<list.size();j++){var b=list.get(j);if(a.x()<b.x()+b.w()&&b.x()<a.x()+a.w()&&a.y()<b.y()+b.h()&&b.y()<a.y()+a.h())throw new AssertionError("overlap "+a+" "+b);count++;}
  }
 }
 public static void main(String[] args){for(int[] v:new int[][]{{640,360,5,6},{480,270,5,6},{426,240,5,6},{320,180,5,6},{320,180,4,8},{800,450,4,12},{854,480,3,0},{300,160,4,6}})check(v[0],v[1],v[2],v[3]);if(!PauseUi.plan(180,120,5,7).isEmpty())throw new AssertionError("small-window fallback");System.out.println(count+1+" layout/fallback assertions passed");}
}
