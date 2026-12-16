from PIL import Image,ImageDraw
from pathlib import Path
import json
b=Path('review/riley-transitions/quality'); a=Path('assets/images/d73a46e1-6c88-57b9-a934-84a008ee85c0/frames');c=Path('assets/images/dd4b4512-4ff2-5eaa-a5f4-8fa9ec1fa693/frames')
paths=[Path('review/riley-transitions/1/0.png'),c/'1.png',c/'2.png']+[a/f'{i}.png' for i in range(3,11)]+[Path('review/riley-transitions/1/8.png')]
frames=[Image.open(p).convert('RGBA') for p in paths]; out=[]
for name,seq,src in [('to-fist',frames,paths),('to-four',frames[::-1],paths[::-1])]:
 folder=b/name;folder.mkdir(exist_ok=True);s=Image.new('RGB',(864,304),'#202637');d=ImageDraw.Draw(s);gif=[]
 for i,im in enumerate(seq):
  assert im.size==(128,128)
  im.save(folder/f'{i}.png');x=i%6*144;y=i//6*152;s.paste(im,(x,y+20),im);d.text((x+4,y+3),str(i+1),fill='white')
  bg=Image.new('RGBA',(128,128),'#202637');bg.alpha_composite(im);gif.append(bg.convert('RGB'))
 durations=[60]+[40]*10+[60]
 s.save(b/f'{name}-review.png');gif[0].save(b/f'{name}-review.gif',save_all=True,append_images=gif[1:],duration=durations,loop=0,disposal=2)
 out.append({'name':name,'frames':[f'{name}/{i}.png' for i in range(12)],'sources':[str(p) for p in src],'durationsMs':durations,'totalMs':sum(durations),'bounds':[im.getbbox() for im in seq],'status':'UNAPPROVED REVIEW ONLY'})
(b/'review.json').write_text(json.dumps(out,indent=2)); print('Two 520 ms candidates; all holds >=40ms; no scaling. Exact RGBA endpoints:',frames[0].tobytes()==Image.open(paths[0]).convert('RGBA').tobytes(),frames[-1].tobytes()==Image.open(paths[-1]).convert('RGBA').tobytes())
