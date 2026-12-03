from pathlib import Path
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor, Color, white
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageOps
from io import BytesIO
import pypdfium2 as pdfium
from pypdf import PdfReader

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'/'pdf'; OUT.mkdir(parents=True,exist_ok=True)
pdfmetrics.registerFont(TTFont('Regular','C:/Windows/Fonts/arial.ttf'))
pdfmetrics.registerFont(TTFont('Bold','C:/Windows/Fonts/arialbd.ttf'))
pdfmetrics.registerFont(TTFont('Logo','C:/Windows/Fonts/arialbi.ttf'))
W,H=148*mm,210*mm
CREAM=HexColor('#fffaf2'); RED=HexColor('#b92542'); INK=HexColor('#25232b'); MUTED=HexColor('#665d62'); LINE=HexColor('#dfd3c7')
pdf=OUT/'MangaMori-flyer-bold-A5.pdf'
c=canvas.Canvas(str(pdf),pagesize=(W,H))
c.setTitle('MangaMori - жоба флаері'); c.setAuthor('Жексенбаев Жанболат')
def rect(x,y,w,h,fill,stroke=None,r=0):
 c.setFillColor(fill);c.setStrokeColor(stroke or fill)
 if r:c.roundRect(x*mm,H-(y+h)*mm,w*mm,h*mm,r*mm,fill=1,stroke=bool(stroke))
 else:c.rect(x*mm,H-(y+h)*mm,w*mm,h*mm,fill=1,stroke=bool(stroke))
def text(x,y,s,size=10,font='Regular',color=INK):
 c.setFont(font,size);c.setFillColor(color);c.drawString(x*mm,H-y*mm,s)
def line(x1,y1,x2,y2,color=LINE,width=0.6):
 c.setStrokeColor(color);c.setLineWidth(width);c.line(x1*mm,H-y1*mm,x2*mm,H-y2*mm)
def poly(points,fill):
 c.setFillColor(fill);p=c.beginPath();p.moveTo(points[0][0]*mm,H-points[0][1]*mm)
 for x,y in points[1:]:p.lineTo(x*mm,H-y*mm)
 p.close();c.drawPath(p,fill=1,stroke=0)
def cat(x,y,s):
 # Small vector mascot echoes the app's original reading cat.
 def xy(a,b):return (x+a*s,y+b*s)
 poly([xy(.12,.4),xy(.1,.02),xy(.39,.22),xy(.68,.22),xy(.91,.02),xy(.88,.47)],INK)
 c.setFillColor(INK);c.ellipse((x+.1*s)*mm,H-(y+.74*s)*mm,(x+.9*s)*mm,H-(y+.15*s)*mm,fill=1,stroke=0)
 poly([xy(.16,.12),xy(.2,.29),xy(.32,.22)],HexColor('#e58a9c'))
 poly([xy(.84,.12),xy(.68,.22),xy(.8,.29)],HexColor('#e58a9c'))
 for a in [.32,.65]:
  line(x+a*s,y+.43*s,x+(a+.08)*s,y+.41*s,CREAM,2)
 poly([xy(.47,.51),xy(.55,.51),xy(.51,.55)],HexColor('#e58a9c'))
 poly([xy(.05,.64),xy(.48,.7),xy(.48,.96),xy(.05,.86)],CREAM)
 poly([xy(.52,.7),xy(.95,.64),xy(.95,.86),xy(.52,.96)],CREAM)
 line(x+.5*s,y+.7*s,x+.5*s,y+.96*s,RED,1)
 for a in [.74,.81]:
  line(x+.14*s,y+a*s,x+.39*s,y+(a+.04)*s,LINE,1)
  line(x+.61*s,y+(a+.04)*s,x+.86*s,y+a*s,LINE,1)
def cover(name,x,y,w,h):
 rect(x+1,y+1,w,h,HexColor('#cbbbaf'),r=1)
 im=Image.open(ROOT/'web'/'assets'/name).convert('RGB')
 im=ImageOps.fit(im,(round(w/25.4*300),round(h/25.4*300)),method=Image.Resampling.LANCZOS)
 encoded=BytesIO();im.save(encoded,format='JPEG',quality=94,subsampling=0);encoded.seek(0)
 c.drawImage(ImageReader(encoded),x*mm,H-(y+h)*mm,w*mm,h*mm,mask='auto')


# High contrast editorial manga-poster direction.
DARK=HexColor('#19181f'); CORAL=HexColor('#fa5368'); LEMON=HexColor('#f6e96a'); PAPER=HexColor('#fff8eb')
rect(0,0,148,210,DARK)
# Manga speed lines and restrained halftone texture.
import math
for angle in range(0,360,12):
 rad=math.radians(angle)
 line(83+28*math.cos(rad),113+20*math.sin(rad),83+105*math.cos(rad),113+85*math.sin(rad),HexColor('#34313b'),.55)
for px in range(98,147,3):
 for py in range(7,72,3):
  c.setFillColor(HexColor('#3c303a'));c.circle(px*mm,H-py*mm,.3*mm,fill=1,stroke=0)
rect(0,0,148,33,DARK)
text(9,21,'MangaMori',33,'Logo',PAPER)
ox=9+pdfmetrics.stringWidth('MangaM','Logo',33)/mm
ow=pdfmetrics.stringWidth('o','Logo',33)/mm
poly([(ox+.2,15),(ox+.5,12),(ox+2.3,14)],PAPER)
poly([(ox+ow-2.2,14),(ox+ow-.1,12),(ox+ow-.1,15)],PAPER)
text(10,29,'МАНГА. КІТАПХАНА. ЖАҢА ТӘЖІРИБЕ.',8,'Bold',CORAL)
text(9,45,'КЕЛЕСІ',31,'Bold',PAPER)
text(9,58,'СҮЙІКТІ',31,'Bold',PAPER)
text(9,71,'МАНГАҢДЫ ТАП.',26,'Bold',LEMON)
burst=[]
for k in range(24):
 a=math.pi*2*k/24;r=18 if k%2==0 else 15
 burst.append((117+r*math.cos(a),48+r*math.sin(a)))
poly(burst,LEMON)
cat(103,34,28)
rect(9,77,130,8,CORAL)
text(12,82.4,'ОҚЫРМАНҒА ТАҢДАУ. КІТАПХАНАҒА БАСҚАРУ.',8,'Bold',DARK)

def panel(name,x,y,w,h,angle=0):
 c.saveState()
 c.translate(x*mm,H-y*mm);c.rotate(angle)
 c.setFillColor(PAPER);c.rect(-1*mm,-(h+1)*mm,(w+2)*mm,(h+2)*mm,fill=1,stroke=0)
 im=Image.open(ROOT/'web'/'assets'/name).convert('RGB')
 im=ImageOps.fit(im,(round(w/25.4*300),round(h/25.4*300)),method=Image.Resampling.LANCZOS)
 bio=BytesIO();im.save(bio,format='JPEG',quality=94,subsampling=0);bio.seek(0)
 c.drawImage(ImageReader(bio),0,-h*mm,w*mm,h*mm)
 c.restoreState()
panel('one-piece-poster.png',10,93,39,48,5)
panel('solo-leveling.jpg',99,90,37,52,-4)
panel('naruto-poster.jpg',48,89,49,57,-2)

# A tilted callout breaks the grid like a manga speech panel.
c.saveState();c.translate(100*mm,H-130*mm);c.rotate(7)
c.setFillColor(LEMON)
p=c.beginPath();p.moveTo(-4*mm,5*mm);p.lineTo(36*mm,5*mm);p.lineTo(36*mm,-10*mm);p.lineTo(18*mm,-10*mm);p.lineTo(12*mm,-16*mm);p.lineTo(12*mm,-10*mm);p.lineTo(-4*mm,-10*mm);p.close();c.drawPath(p,fill=1,stroke=0)
c.setFont('Bold',9);c.setFillColor(DARK);c.drawString(0,0,'МОРИ-ТЯННАН')
c.drawString(0,-5*mm,'КЕҢЕС СҰРА!')
c.restoreState()

# Compact functional proof: library management stays central.
def proof(x,title,line1,line2):
 line(x,153,x+37,153,CORAL,2)
 text(x,160,title,8.5,'Bold',PAPER)
 text(x,166,line1,7.5,'Regular',HexColor('#d0c8cd'))
 text(x,171,line2,7.5,'Regular',HexColor('#d0c8cd'))
proof(10,'КАТАЛОГ','Жанрды таңда.','Өз кітабыңды тап.')
proof(55,'БЕРУ / ҚАЙТАРУ','Қор мен берілімді','бір жерден басқар.')
proof(100,'AI КӨМЕКШІ','Талғамыңды жаз.','Ұсыныс ал.')

rect(0,179,148,31,PAPER)
text(9,189,'СТЕНДКЕ КЕЛ.',18,'Bold',DARK)
text(9,196,'Жүйені өзің қолданып көр.',9,'Regular',DARK)
text(9,204,'Әзірлеуші: Жексенбаев Жанболат',7.6,'Bold',DARK)
qr=QrCodeWidget('https://github.com/Janbolat2212/Library-Management-System',barLevel='M')
bounds=qr.getBounds();size=24*mm;scale=size/(bounds[2]-bounds[0])
d=Drawing(size,size,transform=[scale,0,0,scale,0,0]);d.add(qr)
rect(113,182,26,25,white)
renderPDF.draw(d,c,114*mm,H-206*mm)
text(118,208,'GitHub',6.5,'Bold',DARK)
c.linkURL('https://github.com/Janbolat2212/Library-Management-System',(113*mm,H-207*mm,139*mm,H-182*mm),relative=0)
c.showPage();c.save()
doc=pdfium.PdfDocument(str(pdf));page=doc[0]
page.render(scale=300/72).to_pil().save(OUT/'MangaMori-flyer-bold-A5.png',dpi=(300,300))
page.render(scale=145/72).to_pil().save(OUT/'MangaMori-flyer-bold-preview.png')
reader=PdfReader(str(pdf));assert len(reader.pages)==1
for phrase in ['Жексенбаев','МАНГАҢДЫ ТАП.','БЕРУ / ҚАЙТАРУ']:
 assert phrase in reader.pages[0].extract_text(),phrase
print('Bold A5 flyer: PDF + 300 dpi PNG, embedded Kazakh fonts verified')
