package dev.cryon.menu;
/** Logical GUI coordinates derived from one reference layout. */
record TitleLayout(int width,int height,float scale,int margin,int top,int icon,int gap,
                   int menuWidth,int rowHeight,int rowGap,int menuY,int brandSize,int brandY,
                   int quitWidth,int quitHeight,int quitY,int dropWidth,int dropHeight,int dropX,int dropY){
    static TitleLayout of(int width,int height){
        // Preserve proportions as GUI scale or window dimensions change. A modest readability
        // floor keeps controls usable in small windows; extreme sizes may shrink further.
        float s=Math.max(.65f,Math.min(width/960f,height/540f));
        s=Math.min(s,Math.min(width/265f,height/175f));
        int margin=px(8,s),top=margin,icon=px(26,s),gap=px(5,s);
        int w=Math.min(width-margin*2,px(250,s)),h=px(30,s),rg=px(6,s);
        int brand=px(24,s), brandGap=px(13,s);
        int menuH=3*h+2*rg;
        int quitH=px(22,s),quitY=height-margin-quitH;
        int minY=top+icon+px(7,s)+brand+brandGap;
        int maxY=quitY-menuH-px(7,s);
        int y=Math.max(minY,Math.min(maxY,(height-menuH)/2+px(17,s)));
        int dw=Math.min(width-margin*2,px(142,s)),dh=px(46,s),dx=width-margin-dw,dy=top+icon+gap;
        return new TitleLayout(width,height,s,margin,top,icon,gap,w,h,rg,y,brand,y-brand-brandGap,
            Math.min(w,px(136,s)),quitH,quitY,dw,dh,dx,dy);
    }
    int iconContent(){return Math.max(1,Math.round(px(22,scale)*14f/22f));}
    int p(int base){return px(base,scale);}
    private static int px(int base,float scale){return Math.max(1,Math.round(base*scale));}
}
