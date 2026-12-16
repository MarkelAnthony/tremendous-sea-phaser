from PIL import Image,ImageDraw
from pathlib import Path
import json
p=Path('review/riley-transitions/continued');old=json.loads((p/'review.json').read_text())[0]['sources']
sources=[old[i] for i in [0,1,2,3,5]]+['assets/images/4a39f41a-99e1-5157-9387-bb80d27b5d78/frames/2.png']+[old[i] for i in [6,7,8]]+['assets/images/7053149e-aa5e-5b55-a499-f1dec7b0c4d3/frames/2.png']+[old[i] for i in [10,11]]
records=[]
for name,src in [('to-fist',sources),('to-four',sources[::-1])]:
 folder=p/(name+'-final');folder.mkdir(exist_ok=True);ims=[];sheet=Image.new('RGB',(1536,560),(27,33,44));d=ImageDraw.Draw(sheet)
 for i,s in enumerate(src):
  im=Image.open(s).convert('RGBA');assert im.size==(128,128);im.save(folder/f'{i}.png');ims.append(im)
  large=im.resize((256,256),Image.Resampling.NEAREST);x=i%6*256;y=i//6*280;sheet.paste(large,(x,y+20),large);d.text((x+4,y+2),str(i+1),fill='white')
 durations=[60]+[40]*10+[60];sheet.save(p/f'{name}-final-frames.png');rgb=[]
 for im in ims:
  bg=Image.new('RGB',im.size,(27,33,44));bg.paste(im,mask=im.getchannel('A'));rgb.append(bg)
 rgb[0].save(p/f'{name}-final.gif',save_all=True,append_images=rgb[1:],duration=durations,loop=0,disposal=2)
 records.append(dict(name=name,sources=src,frames=[f'{name}-final/{i}.png' for i in range(12)],durationsMs=durations,totalMs=sum(durations),nativeSize=[128,128],bounds=[im.getbbox() for im in ims],status='PENDING USER APPROVAL',note='Return direction deliberately reverses the same release choreography: empty hands reach to released hilts then draw to low guard.'))
assert Image.open(p/'to-fist-final/0.png').convert('RGBA').tobytes()==Image.open('review/riley-transitions/1/0.png').convert('RGBA').tobytes()
assert Image.open(p/'to-fist-final/11.png').convert('RGBA').tobytes()==Image.open('review/riley-transitions/1/8.png').convert('RGBA').tobytes()
(p/'final-review.json').write_text(json.dumps(records,indent=2));print('Two native 128x128 sequences, exact endpoint RGBA, 12 frames, 520ms, minimum hold 40ms.');print('Feet alpha bounds bottom:',[[b[3] for b in r['bounds']] for r in records])
