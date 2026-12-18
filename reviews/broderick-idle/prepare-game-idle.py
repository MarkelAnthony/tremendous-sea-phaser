"""Polish the review poses into a lossless, native-canvas game sheet."""
from pathlib import Path
import hashlib, json
from PIL import Image, ImageFilter
root=Path(__file__).parent
master_path=Path('website/public/art/broderick/normal-master.png')
assert hashlib.sha256(master_path.read_bytes()).hexdigest()=='9e26cc152246ebb3a199454cd0701a16fed35379fbfe007ccfcb95b395aee570'
master=Image.open(master_path).convert('RGBA')
cloth=Image.new('L',master.size)
for y in range(42,72):
    for x in range(16,51):
        r,g,b,a=master.getpixel((x,y))
        if a==255 and b>r*1.35 and b>g*1.08: cloth.putpixel((x,y),255)
safe=cloth.filter(ImageFilter.MinFilter(3))
phases=[0,0,1,1,2,2,3,3,3,3,2,2,1,1,0,0,0,0,0,0]
frames=[]
for i,phase in enumerate(phases):
    # Retain the reviewed ear twitch, replace speckled cloth sampling with
    # contiguous bands: highlights move together instead of checkerboard noise.
    frame=Image.open(root/'complete-idle-frames'/f'{i:02}.png').convert('RGBA')
    frame.paste(master.crop((16,42,51,72)),(16,42))
    for y in range(42,72):
        for x in range(16,51):
            if phase and safe.getpixel((x,y)) and cloth.getpixel((x,y+1)) and y<48+phase*8:
                frame.putpixel((x,y),master.getpixel((x,y+1)))
    # Visible breathing, not merely moving coat highlights: lift the head
    # and shoulders by up to two native pixels, easing into a fixed waist.
    # Nearest-pixel sampling preserves the palette; weapon/hands stay locked.
    lift = [0, 1, 2, 2][phase]
    source = frame.copy()
    for y in range(12,60):
        offset = lift if y < 44 else round(lift * (60-y)/16)
        right = 65 if y < 42 else 51
        for x in range(12,right):
            frame.putpixel((x,y),source.getpixel((x,y+offset)))
    assert frame.size==(128,128)
    assert frame.crop((0,80,128,128)).tobytes()==master.crop((0,80,128,128)).tobytes()
    assert frame.getchannel('A').getbbox()[3]==122
    assert frame.crop((65,0,128,128)).tobytes()==master.crop((65,0,128,128)).tobytes()
    frames.append(frame)
assert frames[0].tobytes()==frames[-1].tobytes()==master.tobytes()
sheet=Image.new('RGBA',(128*20,128))
for i,f in enumerate(frames): sheet.paste(f,(128*i,0))
sheet.save('website/public/art/broderick/normal-idle.png')
frames[0].save(root/'game-idle-preview.gif',save_all=True,append_images=frames[1:],duration=90,loop=0,disposal=2)
(root/'game-idle-checks.json').write_text(json.dumps({'frames':20,'canvas':[128,128],'frame_ms':90,'duration_ms':1800,'unique_poses':len({f.tobytes() for f in frames}),'master_hash':hashlib.sha256(master_path.read_bytes()).hexdigest(),'matching_loop_seam':True,'feet_fixed':True,'resized':False},indent=2))
print((root/'game-idle-checks.json').read_text())
