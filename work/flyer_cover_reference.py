from pathlib import Path
from PIL import Image,ImageOps,ImageDraw
root=Path(__file__).resolve().parents[1]
names=['naruto-poster.jpg','one-piece-poster.png','chainsaw-man-poster.png','demon-slayer-poster.png','solo-leveling.jpg','jujutsu-kaisen.jpg','omniscient-reader-hq.png','villains-destined-to-die-hq.jpg','roxana.jpg','greatest-estate-developer.jpg','get-schooled.jpg','sweet-home.jpg','all-hail-sect-leader.jpg','fated-villain.jpg','dao-bizarre-immortal.jpg','eternal-club.jpg','be-the-actor-hq.jpg']
sheet=Image.new('RGB',(1000,1120),'#15141c');draw=ImageDraw.Draw(sheet)
for n,name in enumerate(names):
 im=Image.open(root/'web'/'assets'/name).convert('RGB')
 im=ImageOps.fit(im,(180,242),method=Image.Resampling.LANCZOS)
 x=10+(n%5)*200;y=10+(n//5)*280
 sheet.paste(im,(x,y));draw.text((x,y+247),str(n+1)+' '+name[:22],fill='white')
sheet.save(root/'work'/'flyer-all-covers-reference.jpg',quality=95)
