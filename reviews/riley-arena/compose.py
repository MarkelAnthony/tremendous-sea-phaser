"""Offline review only. Does not alter generated sources or runtime imports."""
from PIL import Image, ImageDraw
from collections import deque
from pathlib import Path
OUT=Path('reviews/riley-arena')
deck=Image.open('assets/images/e087ee44-d53b-5be0-ad60-9f33da359288/image.png').convert('RGBA')
back=Image.open('assets/images/f5287dfe-924f-5a29-8742-5a9724b6c96a/image.png').convert('RGBA')
# Clear ONLY top-connected empty navy from the floor painting, keeping speaker silhouette.
p=deck.load(); seen=set(); q=deque((x,0) for x in range(640))
while q:
 x,y=q.popleft()
 if (x,y) in seen or not(0<=x<640 and 0<=y<160):continue
 seen.add((x,y));r,g,b,a=p[x,y]
 if not(r<45 and g<45 and b<85):continue
 p[x,y]=(r,g,b,0)
 q.extend(((x-1,y),(x+1,y),(x,y-1),(x,y+1)))
deck.save(OUT/'deck-layer.png');back.save(OUT/'backdrop-layer.png')
riley=Image.alpha_composite(back,deck).resize((1000,494),Image.Resampling.NEAREST)
branch=Image.open('website/public/previews/branch-fairy-ship/fairy-ship.png').convert('RGBA').resize((1000,494),Image.Resampling.NEAREST)
# Same runtime 1000x494 arena coordinate system, anchor (300,355).
# Riley uses unchanged origin (60/128,124/128) and scale 1.35.
actor=Image.open('website/public/art/riley-smooth-idle/0.png').convert('RGBA')
size=round(128*1.35);actor=actor.resize((size,size),Image.Resampling.NEAREST)
riley.alpha_composite(actor,(round(300-60*1.35),round(355-124*1.35)))
# Branch: approved idle, 176px visible model height, bottom-centre bounds anchor.
b=Image.open('website/public/previews/branch-redraw-movement/idle-0.png').convert('RGBA')
l,t,r,bot=b.getbbox();scale=176/(bot-t)
b=b.resize((round(b.width*scale),round(b.height*scale)),Image.Resampling.NEAREST)
branch.alpha_composite(b,(round(300-(l+r)/2*scale),round(355-bot*scale)))
riley.save(OUT/'riley-assembled.png');branch.save(OUT/'branch-reference.png')
sheet=Image.new('RGB',(1000,1060),'#141c30');d=ImageDraw.Draw(sheet)
d.text((16,10),'BRANCH / APPROVED KINDLEROOT — reference',fill='#f3d69a')
sheet.paste(branch,(0,30));d.text((16,540),'RILEY / STATIC ARENA PROPOSAL — same standing anchor; unchanged live character scale',fill='#f3d69a')
sheet.paste(riley,(0,566));sheet.save(OUT/'comparison.png')
