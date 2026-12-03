from PIL import Image,ImageOps,ImageDraw
from pathlib import Path
root=Path(__file__).resolve().parents[1]
screens=Path('C:/Users/LAPTOP/Pictures/Screenshots')
entries=[
 ('omniscient-reader','200040 — копия',(0,0,239,303)),
 ('villains-destined-to-die','200525 — копия',(551,14,785,330)),
 ('roxana','200556 — копия',(2,15,302,466)),
 ('greatest-estate-developer','200629 — копия',(0,11,293,468)),
 ('get-schooled','200739',(0,0,238,309)),
 ('sweet-home','200835',(22,28,322,474)),
 ('all-hail-sect-leader','201247',(28,19,327,470)),
 ('fated-villain','201304',(14,25,311,463)),
 ('dao-bizarre-immortal','201352',(8,20,305,472)),
 ('eternal-club','201408',(20,17,314,467)),
 ('be-the-actor',None,(0,0,234,313))]
sheet=Image.new('RGB',(660,4*245),'#f4efe7');draw=ImageDraw.Draw(sheet)
for n,(name,stamp,box) in enumerate(entries):
 src=screens/('Снимок экрана 2026-12-02 '+stamp+'.png') if stamp else Path('C:/Users/LAPTOP/AppData/Local/Temp/codex-clipboard-08ba29e9-35c4-402b-b241-90f36314b93d.png')
 image=Image.open(src).convert('RGB').crop(box)
 image.save(root/'web'/'assets'/(name+'.jpg'),quality=94,subsampling=0)
 thumb=ImageOps.contain(image,(155,211));x=(n%4)*165;y=(n//4)*245
 sheet.paste(thumb,(x,y));draw.text((x+3,y+214),name[:23],fill='#16151b')
(root/'work').mkdir(exist_ok=True)
sheet.save(root/'work'/'new-covers-preview.jpg')
print('11 supplied covers extracted; rating overlays excluded')
