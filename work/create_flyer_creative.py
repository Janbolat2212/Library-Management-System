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
pdf=OUT/'MangaMori-flyer-creative-noQR-A5.pdf'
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



import math
PAPER=HexColor('#fff8e9'); BLACK=HexColor('#202025'); VERMILION=HexColor('#e53e49'); ACID=HexColor('#eaf66c')
rect(0,0,148,210,PAPER)
# Print-native comic halftone and an irregular ink frame.
for px in range(5,148,3):
 for py in range(5,210,3):
  c.setFillColor(HexColor('#e7dccc'));c.circle(px*mm,H-py*mm,.17*mm,fill=1,stroke=0)
c.setStrokeColor(BLACK);c.setLineWidth(1.4);c.rect(4*mm,4*mm,140*mm,202*mm,fill=0,stroke=1)
rect(7,7,134,27,PAPER)
text(9,23,'MangaMori',39,'Logo',BLACK)
ox=9+pdfmetrics.stringWidth('MangaM','Logo',39)/mm;ow=pdfmetrics.stringWidth('o','Logo',39)/mm
poly([(ox+.3,16),(ox+.6,12.8),(ox+2.7,15)],BLACK)
poly([(ox+ow-2.5,15),(ox+ow-.1,12.8),(ox+ow-.1,16)],BLACK)
text(10,31,'МАНГА  /  МАНХВА  /  МАНЬХУА  /  КІТАПХАНА',7.7,'Bold',BLACK)
line(8,35,140,35,BLACK,1.1)

text(9,49,'БІР КІТАП.',29,'Bold',BLACK)
# An offset colour plate recalls hand-printed manga magazines.
poly([(8,54),(101,52),(104,69),(9,72)],VERMILION)
text(11,66,'МЫҢ ӘЛЕМ.',29,'Bold',PAPER)
# Original vector reading-cat badge.
burst=[]
for k in range(24):
 a=math.pi*2*k/24;radius=17 if k%2==0 else 14
 burst.append((122+radius*math.cos(a),54+radius*math.sin(a)))
poly(burst,ACID);cat(109,40,26)
text(10,79,'СЕНІҢ КЕЛЕСІ ОҚИҒАҢ ОСЫНДА.',8.5,'Bold',BLACK)

# Fan-shaped rays under the picture panels.
c.saveState()
clip=c.beginPath();clip.rect(5*mm,H-143*mm,138*mm,62*mm);c.clipPath(clip,stroke=0,fill=0)
for angle in range(0,360,15):
 a=math.radians(angle)
 line(75+25*math.cos(a),113+15*math.sin(a),75+90*math.cos(a),113+55*math.sin(a),HexColor('#b9a89d'),.55)
c.restoreState()

def comic_panel(name,x,y,w,h,angle):
 c.saveState();c.translate(x*mm,H-y*mm);c.rotate(angle)
 c.setFillColor(BLACK);c.rect(1*mm,-(h+2)*mm,(w+1)*mm,(h+2)*mm,fill=1,stroke=0)
 c.setFillColor(PAPER);c.setStrokeColor(BLACK);c.setLineWidth(1.1);c.rect(-.8*mm,-(h+.8)*mm,(w+1.6)*mm,(h+1.6)*mm,fill=1,stroke=1)
 im=Image.open(ROOT/'web'/'assets'/name).convert('RGB')
 im=ImageOps.fit(im,(round(w/25.4*300),round(h/25.4*300)),method=Image.Resampling.LANCZOS)
 bio=BytesIO();im.save(bio,format='JPEG',quality=94,subsampling=0);bio.seek(0)
 c.drawImage(ImageReader(bio),0,-h*mm,w*mm,h*mm);c.restoreState()
comic_panel('naruto-poster.jpg',10,87,34,48,5)
comic_panel('solo-leveling.jpg',112,94,25,43,-4)
comic_panel('villains-destined-to-die-hq.jpg',82,87,32,50,-2)
comic_panel('omniscient-reader-hq.png',43,83,40,57,-2)

# A die-cut sticker instead of a conventional caption.
c.saveState();c.translate(96*mm,H-124*mm);c.rotate(7)
c.setFillColor(ACID);c.setStrokeColor(BLACK);c.setLineWidth(1)
p=c.beginPath()
for i,(a,b) in enumerate([(-4,5),(40,5),(40,-9),(21,-9),(15,-15),(15,-9),(-4,-9)]):
 if i==0:p.moveTo(a*mm,b*mm)
 else:p.lineTo(a*mm,b*mm)
p.close();c.drawPath(p,fill=1,stroke=1)
c.setFillColor(BLACK);c.setFont('Bold',10);c.drawString(0,0,'ҚАЙ ЖАНРДЫ')
c.drawString(0,-5*mm,'ҰНАТАСЫҢ?');c.restoreState()

# Two compact comic panels convey the product.
rect(8,145,82,33,VERMILION,BLACK)
text(12,155,'ТАП. АЛ. ҚАЙТАР.',16,'Bold',PAPER)
text(12,163,'Жанрмен ізде. Берілімді бақыла.',8.5,'Regular',PAPER)
text(12,170,'Кітапханаңды бір жерден басқар.',8.5,'Regular',PAPER)
rect(94,145,46,33,ACID,BLACK)
text(98,154,'МОРИ-ТЯН',10.5,'Bold',BLACK)
text(98,162,'Талғамыңды айт,',8.6,'Regular',BLACK)
text(98,168,'кітап ұсынамын!',8.6,'Bold',BLACK)
text(98,175,'AI КӨМЕКШІ',6.7,'Bold',BLACK)

rect(8,183,132,20,BLACK)
text(12,192,'КЕЛ, ӨЗІҢ БАЙҚАП КӨР!',15,'Bold',PAPER)
text(12,199,'Әзірлеуші: Жексенбаев Жанболат',8,'Regular',PAPER)
c.showPage();c.save()
doc=pdfium.PdfDocument(str(pdf));page=doc[0]
page.render(scale=300/72).to_pil().save(OUT/'MangaMori-flyer-creative-noQR-A5.png',dpi=(300,300))
page.render(scale=145/72).to_pil().save(OUT/'MangaMori-flyer-creative-noQR-preview.png')
reader=PdfReader(str(pdf));assert len(reader.pages)==1
content=reader.pages[0].extract_text()
for phrase in ['Жексенбаев','МЫҢ ӘЛЕМ.','ТАП. АЛ. ҚАЙТАР.']:assert phrase in content,phrase
assert 'github' not in content.lower()
assert not reader.pages[0].get('/Annots')
print('Creative A5 flyer: print PDF + 300 dpi PNG; no QR or links; Kazakh text verified')
