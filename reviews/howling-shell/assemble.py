from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import json
P=Path('reviews/howling-shell'); P.mkdir(exist_ok=True)
source=Image.open('assets/images/a1b17832-0504-56ea-ade5-8c0369642ea8/image.png').convert('RGBA')
# Preserve generated scenery. Clear the foreground with existing central wood pixels only.
clean=source.copy()
for y in range(166,247):
 for x in range(500):
  clean.putpixel((x,y),source.getpixel((100+(x%300),y)))
clean=clean.resize((1000,494),Image.Resampling.NEAREST)
back=clean.copy();back.paste((0,0,0,0),(0,332,1000,494))
deck=Image.new('RGBA',(1000,494));deck.paste(clean.crop((0,332,1000,494)),(0,332))
back.save(P/'backdrop.png');deck.save(P/'deck.png');clean.save(P/'composite.png')
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
small=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
def fighter(im,path,height,x):
 s=Image.open(path).convert('RGBA'); alpha=s.getchannel('A').point(lambda a:255 if a>100 else 0);box=alpha.getbbox();s=s.crop(box);s=s.resize((round(s.width*height/s.height),height),Image.Resampling.NEAREST);im.alpha_composite(s,(x-s.width//2,355-height))
def label(im,text):
 d=ImageDraw.Draw(im);d.rectangle((8,8,990,39),fill=(10,17,30,235));d.text((18,12),text,font=small,fill='#e6edf7')
normal='website/public/art/broderick/normal-master.png'
full='website/public/art/broderick/fullmoon-master.png'
comparison=Image.new('RGBA',(1000,1590),(14,20,32,255))
branch=Image.open('website/public/previews/branch-fairy-ship/fairy-ship.png').convert('RGBA').resize((1000,494),Image.Resampling.NEAREST)
riley=Image.open('website/public/art/riley-arena/backdrop.png').convert('RGBA').resize((1000,494),Image.Resampling.NEAREST)
riley.alpha_composite(Image.open('website/public/art/riley-arena/deck.png').convert('RGBA').resize((1000,494),Image.Resampling.NEAREST))
for i,(im,title) in enumerate([(clean.copy(),'HOWLING SHELL — DRAFT | Normal 130 px / Full Moon 220 px | feet y=355'),(branch,'KINDLEROOT — existing arena, unchanged | same Broderick stills for scale only'),(riley,'RILEY ARENA — existing layers, unchanged | same Broderick stills for scale only')]):
 fighter(im,normal,130,285);fighter(im,full,220,700);label(im,title)
 d=ImageDraw.Draw(im);d.line((185,355,385,355),fill='#8edcd8',width=1);d.line((600,355,800,355),fill='#8edcd8',width=1)
 comparison.alpha_composite(im,(0,36+i*518))
ImageDraw.Draw(comparison).text((15,7),'ARENA COMPARISON — approved captain pixels; no gameplay or release changes',font=small,fill='#e6edf7')
comparison.convert('RGB').save(P/'comparison.png')
sheet=Image.new('RGBA',(1000,1080),(16,23,36,255));d=ImageDraw.Draw(sheet)
for y in range(0,1080,16):
 for x in range(0,1000,16):
  if (x//16+y//16)%2:d.rectangle((x,y,x+15,y+15),fill=(28,37,53,255))
sheet.alpha_composite(back,(0,42));sheet.alpha_composite(deck,(0,578));d=ImageDraw.Draw(sheet);d.rectangle((0,0,1000,41),fill='#101724');d.text((15,10),'BACKDROP — 1000 × 494 | scenery behind the fighting floor',font=font,fill='#e6edf7');d.rectangle((0,536,1000,577),fill='#101724');d.text((15,546),'DECK — 1000 × 494 | transparent above y=332; feet at y=355',font=font,fill='#e6edf7');sheet.convert('RGB').save(P/'layers.png')
(P/'review.json').write_text(json.dumps({'status':'DRAFT ONLY — awaiting user approval; not integrated or published','source_asset_id':'a1b17832-0504-56ea-ade5-8c0369642ea8','generation_cost':25,'approved_budget':'20–50 plus chat usage','layer_size':[1000,494],'native_art_size':[500,247],'presentation_scale':'2x nearest-neighbor, no interpolation','combat_feet_y':355,'floor_split_y':332,'cleanup':'Existing central wood pixels replace foreground prop intrusion from native y166 down. No new generated pixels.','comparisons':'Existing Branch/Riley arena images untouched; approved Broderick stills composited for scale only.','limitations':['Cabin nameplate lettering needs visual approval; small generated text may not spell the ship name correctly.','Review scenery backplate contains wood behind cannons above floor split.'],'runtime_modified':False,'deployed':False},indent=2))
