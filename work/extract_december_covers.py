from pathlib import Path
from PIL import Image,ImageOps,ImageDraw,ImageFont
root=Path(__file__).resolve().parents[1]
screens=Path('C:/Users/LAPTOP/Pictures/Screenshots')
entries=[
('infinite-mage','181024',(14,20,314,471)),
('medical-return','181035',(2,9,301,460)),
('monster-pet-evolution','181059',(14,11,312,460)),
('skeleton-soldier','181111',(12,21,310,471)),
('evolution-begins-tree','181125',(5,7,303,458)),
('i-am-monster','181138',(13,9,310,459)),
('not-that-kind-talent','181223',(13,30,310,479)),
('reincarnated-slime','181237',(12,11,310,460)),
('myst-might-mayhem','181306',(15,31,311,431)),
('last-human','181328',(20,19,317,469)),
('to-not-die','181407',(1,9,299,459)),
('girls-of-wilds','181428',(10,11,307,461)),
('beware-villainess','181508',(12,14,311,464)),
('ashtarte','181556',(17,9,315,454)),
('the-boxer','181643',(7,11,305,461)),
('devil-returns-school','181751',(8,4,306,454))]
sheet=Image.new('RGB',(960,4*360),'#0b1627');d=ImageDraw.Draw(sheet)
for n,(name,stamp,box) in enumerate(entries):
    src=screens/f'Снимок экрана 2026-12-03 {stamp}.png'
    im=Image.open(src).convert('RGB').crop(box)
    im.save(root/'web/assets'/f'{name}.jpg',quality=96,subsampling=0)
    pic=ImageOps.contain(im,(218,320));x=n%4*240+10;y=n//4*360+5
    sheet.paste(pic,(x,y));d.text((x,y+325),name,fill='white',font=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',14))
sheet.save(root/'work/december-covers-preview.jpg',quality=93)
print('Extracted 16 covers from supplied screenshots; no upscaling')
