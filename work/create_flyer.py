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
pdf=OUT/'MangaMori-flyer-A5.pdf'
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

rect(0,0,148,210,CREAM)
rect(0,0,148,9,RED)
text(10,6,'MANGAMORI  /  КІТАПХАНА ЖҮЙЕСІ',8,'Bold',white)
text(10,28,'MangaMori',35,'Logo')
# Cat ears over the o in Mori.
ox=10+pdfmetrics.stringWidth('MangaM','Logo',35)/mm
ow=pdfmetrics.stringWidth('o','Logo',35)/mm
poly([(ox+.3,21.8),(ox+.7,18.7),(ox+2.5,20.8)],INK)
poly([(ox+ow-2.3,20.8),(ox+ow-.2,18.7),(ox+ow-.2,21.8)],INK)
text(10,38,'Әр бет - жаңа әлем.',15,'Bold',RED)
text(10,45,'Манга мен манхваға арналған кітапхана жүйесі',9.2)

rect(10,52,128,58,HexColor('#f0e7dc'),r=3)
for px in range(14,138,5):
 for py in range(56,108,5):
  c.setFillColor(HexColor('#e1d4c8'));c.circle(px*mm,H-py*mm,.25*mm,fill=1,stroke=0)
cover('one-piece-poster.png',17,62,25,39)
cover('solo-leveling.jpg',71,62,25,39)
cover('naruto-poster.jpg',42,57,29,47)
rect(101,57,32,13,CREAM,LINE,2)
text(104,62,'Қандай оқиға',7.5,'Bold')
text(104,66,'іздеп жүрсің?',7.5,'Bold')
cat(102,73,30)
text(104,106,'МОРИ-ТЯН',7.3,'Bold',RED)

text(10,120,'КІТАПХАНАҢ БІР ЖЕРДЕ',11,'Bold')
def feature(x,y,title,body):
 rect(x,y,62,18,white,LINE,2)
 rect(x+3,y+4,1,10,RED)
 text(x+7,y+7,title,9,'Bold')
 text(x+7,y+13,body,7.6,'Regular',MUTED)
feature(10,125,'Каталог және іздеу','Кітапты жанрымен таңда.')
feature(76,125,'Беру және қайтару','Қолжетімділікті бақыла.')
feature(10,147,'Оқырман және кітапханашы','Әр рөлге өз әрекеттері.')
feature(76,147,'Мори-тян көмекшісі','Талғамыңа сай кітап тап.')

line(10,172,138,172)
text(10,181,'КЕЛ, ӨЗІҢ БАЙҚАП КӨР!',11,'Bold',RED)
text(10,187,'Каталогты аш. Кітабыңды тап.',9)
text(10,192,'Мори-тяннан кеңес сұра.',9)
text(10,201,'Әзірлеуші: Жексенбаев Жанболат',8,'Bold')
text(10,206,'Студенттік жоба  /  2026',7,'Regular',MUTED)

qr=QrCodeWidget('https://github.com/Janbolat2212/Library-Management-System',barLevel='M')
bounds=qr.getBounds();size=25*mm;scale=size/(bounds[2]-bounds[0]);d=Drawing(size,size,transform=[scale,0,0,scale,0,0]);d.add(qr)
rect(111,175,27,27,white,r=1)
renderPDF.draw(d,c,112*mm,H-201*mm)
text(116,206,'GitHub',7.5,'Bold')
c.linkURL('https://github.com/Janbolat2212/Library-Management-System',(111*mm,H-202*mm,138*mm,H-175*mm),relative=0)
c.showPage();c.save()
doc=pdfium.PdfDocument(str(pdf));page=doc[0]
page.render(scale=300/72).to_pil().save(OUT/'MangaMori-flyer-A5.png',dpi=(300,300))
page.render(scale=130/72).to_pil().save(OUT/'MangaMori-flyer-preview.png')
reader=PdfReader(str(pdf));assert len(reader.pages)==1
assert abs(float(reader.pages[0].mediabox.width)-W)<1
for phrase in ['Жексенбаев','кітапхана','Мори-тян']:
 assert phrase in reader.pages[0].extract_text(),phrase
print('A5 PDF + 300 DPI PNG ready; fonts and text verified')
