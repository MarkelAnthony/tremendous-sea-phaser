"""Review-only idle poses derived directly from the locked normal master."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import hashlib, json

ROOT = Path(__file__).parent
SOURCE = Path('website/public/art/broderick/normal-master.png')
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == '9e26cc152246ebb3a199454cd0701a16fed35379fbfe007ccfcb95b395aee570'
master = Image.open(SOURCE).convert('RGBA')
# Move only blue cloth interiors: never belts, gold trim, hands or equipment.
cloth = Image.new('L', master.size)
for y in range(42, 72):
    for x in range(16, 51):
        r,g,b,a = master.getpixel((x,y))
        if a == 255 and b > r*1.35 and b > g*1.08:
            cloth.putpixel((x,y),255)
safe = cloth.filter(ImageFilter.MinFilter(3))
# A tiny upper-ear mask, above the head. Move existing pixels only, no redraw.
ear = Image.new('L', master.size)
for y in range(15, 23):
    for x in range(34, 40):
        if master.getpixel((x,y))[3]:
            ear.putpixel((x,y),255)
frames=[]
# 20 x 90ms: relaxed, inhale, crest, exhale, relaxed. Ear flick only once.
phases=[0,0,1,1,2,2,3,3,3,3,2,2,1,1,0,0,0,0,0,0]
twitches={14:1,15:2,16:1}
for index,phase in enumerate(phases):
    frame=master.copy()
    for y in range(42,72):
        for x in range(16,51):
            if not safe.getpixel((x,y)):
                continue
            # Sequential one-pixel fabric displacement spreads the inhale.
            threshold=(x+y)%3
            if phase > threshold and cloth.getpixel((x,y+1)):
                frame.putpixel((x,y),master.getpixel((x,y+1)))
    amount=twitches.get(index,0)
    if amount:
        # Shear the tip towards the rear, tapering to a stationary ear base.
        moving=[]
        for y in range(15,23):
            for x in range(34,40):
                if ear.getpixel((x,y)):
                    dx=-1 if (y<19 or (amount==2 and y<22)) else 0
                    moving.append((x,y,dx,master.getpixel((x,y))))
        for x,y,dx,pixel in moving:
            if dx:
                frame.putpixel((x,y),(0,0,0,0))
        for x,y,dx,pixel in moving:
            frame.putpixel((x+dx,y),pixel)
    frames.append(frame)
out=ROOT/'complete-idle-frames'
out.mkdir(exist_ok=True)
checks=[]
for i,frame in enumerate(frames):
    frame.save(out/f'{i:02}.png')
    changed=[(x,y) for y in range(128) for x in range(128) if frame.getpixel((x,y))!=master.getpixel((x,y))]
    assert frame.size==(128,128)
    assert frame.crop((0,80,128,128)).tobytes()==master.crop((0,80,128,128)).tobytes()
    assert all(safe.getpixel((x,y)) or (33<=x<40 and 15<=y<23) for x,y in changed)
    assert frame.getchannel('A').getbbox()==master.getchannel('A').getbbox()
    checks.append({'frame':i,'breathing_phase':phases[i],'ear_twitch':twitches.get(i,0),'changed_pixels':len(changed),'duration_ms':90})
assert frames[0].tobytes()==frames[-1].tobytes()==master.tobytes()
assert len({f.tobytes() for f in frames})>=5
# APNG preserves exact RGBA pixels; GIF is a convenient viewing copy.
frames[0].save(ROOT/'complete-idle.png',save_all=True,append_images=frames[1:],duration=90,loop=0,disposal=0,blend=0)
frames[0].save(ROOT/'complete-idle.gif',save_all=True,append_images=frames[1:],duration=90,loop=0,disposal=2)
sheet=Image.new('RGB',(5*264,4*280),(28,33,44));draw=ImageDraw.Draw(sheet)
for i,frame in enumerate(frames):
    x=i%5*264+4;y=i//5*280+20
    big=frame.resize((256,256),Image.Resampling.NEAREST)
    sheet.paste(big,(x,y),big)
    draw.text((x,y-16),f'{i:02} breathe {phases[i]} / ear {twitches.get(i,0)}',fill='white')
sheet.save(ROOT/'complete-idle-sheet.png')
report={'status':'review-only, not approved or integrated','duration_ms':1800,'unique_poses':len({f.tobytes() for f in frames}),'master_unchanged':True,'canvas':[128,128],'feet_bottom':122,'no_resizing':True,'checks':checks}
(ROOT/'complete-idle-checks.json').write_text(json.dumps(report,indent=2))
print(json.dumps(report,indent=2))
