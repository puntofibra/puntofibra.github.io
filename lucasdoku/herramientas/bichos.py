"""Separa las tiras de 4 caras (traviesa, risa, golpe, feliz) en bichos/<nombre>/*.webp, alineadas por los pies.
Uso: python3 bichos.py salida nombre=tira.png ..."""
import sys,os
import numpy as np
from PIL import Image
from scipy import ndimage as N
sal=sys.argv[1]
for x in sys.argv[2:]:
    n,f=x.split('=');a=np.array(Image.open(f).convert('RGBA'));l,k=N.label(a[...,3]>100);s=N.sum(a[...,3]>0,l,range(1,k+1));L=[]
    for i in np.argsort(-s)[:4]:
        m=N.binary_dilation(l==i+1,iterations=6);b=a.copy();b[~m]=0;y,z=np.where(l==i+1);p=z[y>y.max()-(y.max()-y.min())*.2]
        L.append((z.min(),z.max(),y.min(),y.max(),(p.min()+p.max())/2,b))
    L.sort(key=lambda q:q[0]);A=max(max(q[4]-q[0],q[1]-q[4])for q in L);H=max(q[3]-q[2]for q in L);T=int(max(2*A,H)+16)
    os.makedirs(f'{sal}/{n}',exist_ok=True)
    for nom,(x0,x1,y0,y1,c,b) in zip(['normal','rie','golpe','feliz'],L):
        im=Image.new('RGBA',(T,T));ox=int(round(c-T/2));oy=y1+8-T
        im.paste(Image.fromarray(b).crop((ox,oy,ox+T,oy+T)),(0,0))
        g=im.resize((380,380),Image.LANCZOS);g.save(f'{sal}/{n}/{nom}.webp',quality=86,method=6)
        if nom in('normal','feliz'):im.resize((132,132),Image.LANCZOS).save(f'{sal}/{n}/{nom}_p.webp',quality=84,method=6)
