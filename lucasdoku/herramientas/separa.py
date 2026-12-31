"""python3 herramientas/separa.py tira.png skins/<id> · separa las 5 poses de una tira transparente, sin retocarlas"""
import sys
from PIL import Image
import numpy as np
P=['quieto','saltando','celebrando','golpeado','serio'];im=Image.open(sys.argv[1]).convert('RGBA');a=np.array(im)[:,:,3]
col=(a>40).sum(0)>2;tr=[];ini=None
for x,v in enumerate(list(col)+[False]):
    if v and ini is None: ini=x
    if not v and ini is not None:
        if x-ini>60: tr.append((ini,x))
        ini=None
assert len(tr)==5,('no veo 5 poses separadas',tr)
for n,(x0,x1) in zip(P,tr):
    r=np.where((a[:,x0:x1]>40).sum(1)>2)[0];c=im.crop((max(0,x0-3),max(0,r[0]-3),x1+3,min(im.height,r[-1]+4)));c.save(f'{sys.argv[2]}/{n}.webp',quality=90)
    xs=np.where((np.array(c)[-25:,:,3]>40).any(0))[0];print(n,c.size,'pies',round(xs.min()/c.width,2),round(xs.max()/c.width,2));c.thumbnail((400,190));c.save(f'{sys.argv[2]}/{n}_p.webp',quality=90)
