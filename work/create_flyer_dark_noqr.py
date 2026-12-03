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
pdf=OUT/'MangaMori-flyer-dark-noQR-A5.pdf'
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
text(9,71,'МАНГАҢДЫ ТАП.',26,'Bold',CORAL)
c.setFillColor(PAPER);c.circle(119*mm,H-50*mm,17*mm,fill=1,stroke=0)
cat(104,35,30)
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
panel('one-piece-poster.png',10,92,39,54,5)
panel('solo-leveling.jpg',99,89,37,57,-4)
panel('naruto-poster.jpg',48,88,49,64,-2)

# Compact functional proof: library management stays central.
def proof(x,title,line1,line2):
 line(x,158,x+37,158,CORAL,2)
 text(x,165,title,8.5,'Bold',PAPER)
 text(x,171,line1,7.5,'Regular',HexColor('#d0c8cd'))
 text(x,176,line2,7.5,'Regular',HexColor('#d0c8cd'))
proof(10,'КАТАЛОГ','Жанрды таңда.','Өз кітабыңды тап.')
proof(55,'БЕРУ / ҚАЙТАРУ','Қор мен берілімді','бір жерден басқар.')
proof(100,'AI КӨМЕКШІ','Талғамыңды жаз.','Ұсыныс ал.')

rect(0,184,148,26,CORAL)
text(9,194,'СТЕНДКЕ КЕЛ.',20,'Bold',DARK)
text(9,201,'Жүйені өзің қолданып көр.',9,'Bold',DARK)
text(9,207,'Әзірлеуші: Жексенбаев Жанболат',7.5,'Regular',DARK)
c.showPage();c.save()
doc=pdfium.PdfDocument(str(pdf));page=doc[0]
page.render(scale=300/72).to_pil().save(OUT/'MangaMori-flyer-dark-noQR-A5.png',dpi=(300,300))
page.render(scale=145/72).to_pil().save(OUT/'MangaMori-flyer-dark-noQR-preview.png')
reader=PdfReader(str(pdf));assert len(reader.pages)==1
for phrase in ['Жексенбаев','МАНГАҢДЫ ТАП.','БЕРУ / ҚАЙТАРУ']:
 assert phrase in reader.pages[0].extract_text(),phrase
assert not reader.pages[0].get('/Annots')
assert 'github' not in reader.pages[0].extract_text().lower()
print('Dark no-QR A5: PDF + 300 dpi PNG verified')
