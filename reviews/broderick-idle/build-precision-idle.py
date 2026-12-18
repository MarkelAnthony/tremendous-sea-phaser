"""Review-only pixel-preserving idle. Never edits a locked master or runtime art."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import hashlib, json

ROOT = Path(__file__).parent
MASTER = Path('website/public/art/broderick/normal-master.png')
assert hashlib.sha256(MASTER.read_bytes()).hexdigest() == '9e26cc152246ebb3a199454cd0701a16fed35379fbfe007ccfcb95b395aee570'
master = Image.open(MASTER).convert('RGBA')
# Only interior blue cloth pixels may move. All outlines and accessories are frozen.
cloth = Image.new('L', master.size)
for y in range(40, 69):
    for x in range(23, 51):
        r,g,b,a = master.getpixel((x,y))
        if a == 255 and b > r * 1.35 and b > g * 1.08:
            cloth.putpixel((x,y),255)
safe = cloth.filter(ImageFilter.MinFilter(3))
frames=[]
# A slow inhale/hold/exhale, including an exact master hold across the seam.
phases=[0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0,0,0]
for phase in phases:
    frame=master.copy()
    if phase:
        for y in range(1,128):
            for x in range(128):
                if safe.getpixel((x,y)) and cloth.getpixel((x,y+1 if y<127 else y)):
                    frame.putpixel((x,y),master.getpixel((x,y+1)))
    frames.append(frame)
out=ROOT/'precision-idle-frames';out.mkdir(exist_ok=True)
checks=[]
for i,frame in enumerate(frames):
    frame.save(out/f'{i:02}.png')
    assert frame.getchannel('A').tobytes()==master.getchannel('A').tobytes()
    changed=[(x,y) for y in range(128) for x in range(128) if frame.getpixel((x,y))!=master.getpixel((x,y))]
    assert all(safe.getpixel(p) for p in changed)
    checks.append({'frame':i,'changed_pixels':len(changed),'bounds':frame.getbbox(),'duration_ms':100})
frames[0].save(ROOT/'precision-idle.gif',save_all=True,append_images=frames[1:],duration=100,loop=0,disposal=2)
sheet=Image.new('RGB',(6*264,3*280),(28,33,44));draw=ImageDraw.Draw(sheet)
for i,frame in enumerate(frames):
    x=i%6*264+4;y=i//6*280+20
    big=frame.resize((256,256),Image.Resampling.NEAREST)
    sheet.paste(big,(x,y),big);draw.text((x,y-16),f'{i:02} / {checks[i]["changed_pixels"]} moving pixels',fill='white')
sheet.save(ROOT/'precision-idle-sheet.png')
(ROOT/'precision-idle-checks.json').write_text(json.dumps({'duration_ms':1800,'method':'manual cloth-only pixel translation, not an approved animation; no ear twitch','checks':checks},indent=2))
print(json.dumps(checks))
