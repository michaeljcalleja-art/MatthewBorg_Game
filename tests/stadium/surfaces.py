"""Build tileable packed material layers from a fixed seed. No image sources."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter,zoom
rng=np.random.default_rng(565)
dest=Path(__file__).resolve().parents[2]/"dist"
N=2048
def fbm(start,gain):
    t=np.zeros((N,N),np.float32)
    for i in range(start,12):
        n=2**i
        x=rng.standard_normal((n,n)).astype(np.float32)
        t+=zoom(x,N/n,grid_mode=True,mode='grid-wrap',order=2)*gain**(i-start)
    return t/t.std()
def generate():
    # RGB. Render variation, scuff and sand, infill and fibre flecks.
    grain=fbm(4,.78)
    scuff=fbm(7,1.15)
    row=rng.normal(0,1,(N,N)).astype(np.float32)
    pix=gaussian_filter(row,(1.8,.49),mode='wrap')
    pixels=np.stack([grain*38+128,scuff*37+127,(pix/pix.std())*42+132-84*(row<-1.69)],axis=2)
    Image.fromarray(pixels.clip(0,255).astype(np.uint8)).save(dest/'centenary-grain.webp',quality=72,method=6)
    sky=fbm(3,.59)
    Image.fromarray((sky*38+129).clip(0,255).astype(np.uint8)).convert('RGB').save(dest/'centenary-air.webp',quality=88,method=6)
def plants():
    out=Image.new('RGBA',(2048,1536))
    for j in range(12):
        im=Image.new('RGBA',(512,512));d=ImageDraw.Draw(im)
        slender=4<=j<8
        olive=j>=8
        x0=255+rng.uniform(-22,22)
        d.polygon([(241,512),(270,512),(x0+4,152),(x0-4,140)],fill='#574837')
        if slender:
            centers=[(256+rng.normal()*12,y,16+np.sin((y-3)/495*np.pi)*149,63) for y in range(437,34,-12)]
        else:
            centers=[]
            for k in range(39):
                theta=k*2.4
                r=np.sqrt(rng.uniform(.02,1))
                u,v=(np.cos(theta)*r,np.sin(theta)*r)
                centers.append((x0+u*173,202+(v*(138 if not olive else 156)+np.abs(u)*25),rng.uniform(40,75),rng.uniform(34,64)))
        for x,y,rx,ry in centers:
            d.line([(256,386),(x*.44+x0*.56,335),(x,y)],fill='#443d33',width=7)
        for x,y,rx,ry in centers:
            for k in range(98):
                a=rng.uniform(0,6.283);t=rng.random()**.47
                u=x+np.cos(a)*t*rx;v=y+np.sin(a)*t*ry
                brightness=rng.uniform(.68,1.1)*(.78+(y-v)/ry*.25+(310-v)*.0009)
                base=np.array([80,94,53] if not olive else [99,110,72])
                if slender:base=np.array([60,81,45])
                rr=rng.uniform(4,16)
                d.ellipse((u-rr,v-rr*.8,u+rr,v+rr*.7),fill=tuple((base*brightness).astype(int)))
                for m in range(5):
                    p,q=u+rng.uniform(-1,1)*rr,v+rng.uniform(-.94,0)*rr
                    d.ellipse((p-3,q-3,p+4,q+2),fill=tuple((base*brightness*rng.uniform(1,1.52)).astype(int)))
        out.paste(im,(j%4*512,j//4*512))
    out.save(dest/'centenary-trees.webp',quality=81,method=6)
generate();plants()
