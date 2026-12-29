package dev.cryon.menu;
import java.nio.file.Files;
import java.nio.file.Path;

public final class MenuSmokeTest {
    public static void main(String[] args) throws Exception {
        Path dir=Files.createTempDirectory("cryonmenu-test");
        try {
            Path config=dir.resolve("menu.properties");
            MenuPreference p=new MenuPreference(config);
            p.load();
            if (!p.custom()) throw new AssertionError("Fresh config should use custom menu");
            p.set(false);
            MenuPreference reload=new MenuPreference(config);
            reload.load();
            if (reload.custom()) throw new AssertionError("Vanilla preference was not saved");
            reload.set(true);
            p.load();
            if (!p.custom()) throw new AssertionError("Custom preference was not restored");
            Files.writeString(config,"customMenu=not_a_boolean\n");
            p.load();
            if (!p.custom()) throw new AssertionError("Malformed value should default to custom");
            // The capsule row offsets are symmetric, bounded and narrow at the ends.
            for(int h=16;h<=32;h++){
                for(int row=0;row<h;row++){
                    int inset=PillButton.insetAt(row,h);
                    if(inset<0 || inset>h/2 || inset!=PillButton.insetAt(h-1-row,h)) throw new AssertionError("Invalid pill row");
                }
                if(PillButton.insetAt(0,h)<=PillButton.insetAt(h/2,h)) throw new AssertionError("Ends must be rounded");
            }
            for(int[] size:new int[][]{{240,160},{320,240},{427,240},{480,270},{640,360},{960,540},{1280,720},{1920,1080},{2560,1080}}){
                TitleLayout l=TitleLayout.of(size[0],size[1]);
                int last=l.menuY()+3*l.rowHeight()+2*l.rowGap();
                if(l.menuWidth()<=0||l.menuWidth()>size[0]||l.brandY()<l.top()+l.icon()
                    ||last>l.quitY()||l.quitY()+l.quitHeight()>size[1]
                    ||l.dropX()<0||l.dropX()+l.dropWidth()>size[0]||l.dropY()+l.dropHeight()>size[1])
                    throw new AssertionError("Title layout overflow at "+size[0]+"x"+size[1]+": "+l);
            }
            TitleLayout reference=TitleLayout.of(960,540);
            if(reference.menuWidth()!=250||reference.rowHeight()!=30||reference.icon()!=26
                ||reference.iconContent()!=14||reference.quitWidth()!=136||reference.quitHeight()!=22||reference.scale()!=1f)
                throw new AssertionError("Button background/content size regression");
            System.out.println("PASS: menu preference, capsule geometry, 9 responsive viewport layouts, and unchanged icon/text scale");
        } finally {
            try(var files=Files.list(dir)){ for(Path f:files.toList()) Files.deleteIfExists(f); }
            Files.deleteIfExists(dir);
        }
    }
}
