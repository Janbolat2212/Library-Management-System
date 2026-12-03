from pathlib import Path
import shutil
from docx import Document
from docx.shared import Mm, Pt
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
import pypdfium2 as pdfium

root = Path(__file__).resolve().parents[1]
out = root / 'output' / 'flyer'
out.mkdir(parents=True, exist_ok=True)
src = Path(r'C:\Users\LAPTOP\.codex\generated_images\01a1eaa6-3d11-7560-97d7-9b0164f9157e\exec-8e5e81bb-9dda-45c3-88cf-6860d69bd776.png')
art = out / 'MangaMori-flyer-A4.png'
shutil.copy2(src, art)

doc = Document()
s = doc.sections[0]
s.page_width, s.page_height = Mm(210), Mm(297)
s.top_margin = s.bottom_margin = s.left_margin = s.right_margin = Mm(0)
s.header_distance = s.footer_distance = Mm(0)
p = doc.add_paragraph()
p.paragraph_format.space_before = p.paragraph_format.space_after = Pt(0)
p.paragraph_format.line_spacing = Pt(1)
r = p.add_run()
r.font.size = Pt(1)
pic = r.add_picture(str(art), width=Mm(210), height=Mm(297))
inline = pic._inline
anchor = OxmlElement('wp:anchor')
for k,v in {'distT':'0','distB':'0','distL':'0','distR':'0','simplePos':'0','relativeHeight':'0','behindDoc':'1','locked':'0','layoutInCell':'1','allowOverlap':'1'}.items():
    anchor.set(k,v)
simple = OxmlElement('wp:simplePos'); simple.set('x','0'); simple.set('y','0'); anchor.append(simple)
for axis in ('H','V'):
    pos = OxmlElement('wp:position'+axis); pos.set('relativeFrom','page')
    off = OxmlElement('wp:posOffset'); off.text='0'; pos.append(off); anchor.append(pos)
for name in ('extent','effectExtent'):
    el = inline.find(qn('wp:'+name))
    if el is not None: anchor.append(el)
anchor.append(OxmlElement('wp:wrapNone'))
for name in ('docPr','cNvGraphicFramePr'):
    el = inline.find(qn('wp:'+name))
    if el is not None: anchor.append(el)
anchor.append(inline.find(qn('a:graphic')))
inline.getparent().replace(inline,anchor)
doc.core_properties.title='MangaMori — жоба флаері'
doc.core_properties.author='Жексенбаев Жанболат'
doc.core_properties.subject='A4 баспа макеті'
doc.save(out/'MangaMori-flyer-A4.docx')

pdf = out/'MangaMori-flyer-A4.pdf'
c = canvas.Canvas(str(pdf), pagesize=A4)
c.setTitle('MangaMori — жоба флаері')
c.setAuthor('Жексенбаев Жанболат')
c.drawImage(str(art),0,0,width=A4[0],height=A4[1])
c.showPage(); c.save()
d = pdfium.PdfDocument(str(pdf))
assert len(d)==1
d[0].render(scale=1.5).to_pil().save(out/'MangaMori-flyer-A4-preview.png')
print(out)
