import java.awt.*;import java.awt.image.*;import javax.imageio.ImageIO;import java.io.*;
class MakeBrand{
 public static void main(String[] args)throws Exception{
  BufferedImage logo=ImageIO.read(new File(args[0]));
  BufferedImage canvas=new BufferedImage(1024,256,BufferedImage.TYPE_INT_ARGB);
  Graphics2D g=canvas.createGraphics();g.setRenderingHint(RenderingHints.KEY_ANTIALIASING,RenderingHints.VALUE_ANTIALIAS_ON);g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BICUBIC);
  g.drawImage(logo,221,38,176,176,null);
  Font font=new Font("SansSerif",Font.BOLD,106);g.setFont(font);g.setColor(new Color(242,249,255));g.drawString("CRYON",436,140);
  g.setFont(new Font("SansSerif",Font.PLAIN,47));g.setColor(new Color(112,235,255));g.drawString("C L I E N T",443,199);
  g.dispose();
  BufferedImage packed=new BufferedImage(512,512,BufferedImage.TYPE_INT_ARGB);g=packed.createGraphics();g.drawImage(canvas,0,0,512,256,0,0,512,256,null);g.drawImage(canvas,0,256,512,512,512,0,1024,256,null);g.dispose();
  ImageIO.write(packed,"png",new File(args[1]));ImageIO.write(canvas,"png",new File(args[2]));
 }
}
