"""Derive rectilinear contact sheets and equirectangulars from one common origin.
Use a one-texel guard per side and ray-space sampling across cube boundaries.
No photographs or map data required at render time.
"""
from render import run,spec
from pathlib import Path
import math,sys,tempfile
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy.ndimage import map_coordinates
def font(px,bold=False):
    return ImageFont.truetype('DejaVuSans'+('-Bold' if bold else '')+'.ttf',px)
views=[((0,0,1),(0,1,0)),((-1,0,0),(0,1,0)),((0,0,-1),(0,1,0)),((1,0,0),(0,1,0)),((0,1,0),(0,0,-1)),((0,-1,0),(0,0,1))]
d=spec['dugout']
s=spec['stand']
size=1280
width=spec['lens']['pano']
def shots():
    for b,name in enumerate(['west','east']):
        eye=np.array([d['centres'][b],d['eye'],d['seatZ']+d['eyeForward']])
        for preset in ('summer','winter','cloud','night'):
            for i,(forward,up) in enumerate(views):
                yield f'{name}-{preset}-{i}',dict(eye=eye.tolist(),target=(eye+forward).tolist(),up=up,people=True,away=b==0,weather=preset,fov=math.degrees(2*math.atan((size+2)/size)),width=size+2,height=size+2,png=True)
def project(cube,rays):
    major=np.argmax(np.abs(rays),axis=2)
    out=np.empty(rays.shape,np.uint8)
    for (f,u),face in zip(views,cube):
        dim=np.argmax(np.abs(f))
        idx=(major==dim)&(rays[:,:,dim]*f[dim]>0)
        if not idx.any():continue
        v=rays[idx]
        v*=size*.5/np.abs(v[:,dim,None])
        coords=np.array([size*.5+.5-v@u,size*.5+.5+v@np.cross(f,u)])
        out[idx]=np.column_stack([map_coordinates(face[:,:,i],coords,order=1,mode='nearest') for i in range(3)])
    return out
def equirect(cube):
    dst=Image.new('RGB',(width,width//2))
    yaw=(np.arange(width)+.5)*math.tau/width-math.pi
    for row in range(0,width//2,128):
        elev=math.pi/2-(np.arange(row,row+128)+.5)*math.tau/width
        c=np.cos(elev[:,None]);t=np.sin(elev[:,None])
        rays=np.stack([-c*np.sin(yaw),np.broadcast_to(t,(128,width)),c*np.cos(yaw)],axis=2)
        dst.paste(Image.fromarray(project(cube,rays)),(0,row))
    return dst
def contact(cube,name):
    w,h=812,457
    angles=['0°    Across the pitch','45°    West corner','90°    West side','135°    Rear right','180°    Limestone wall','225°    Rear left','270°    East side','315°    East corner','Zenith    Canopy','Nadir    Seat and kit']
    frame=Image.new('RGB',(2*w+54,5*(h+51)+99),'#10202a')
    a=ImageDraw.Draw(frame)
    a.text((19,20),f'TA’ QALI     /     {name.upper()} DUGOUT     /     SUMMER',font=font(29,True),fill='white')
    a.text((2*w+35,28),'EYE  1.20 m     •     CENTRE SEAT',anchor='rt',font=font(18),fill='#a6d5dc')
    yy,xx=np.mgrid[0:h,0:w]
    for i,label in enumerate(angles):
        x=18+(w+18)*(i%2);y=82+(h+51)*(i//2)
        if i<8:
            f=np.array([-math.sin(i*math.pi/4),0,math.cos(i*math.pi/4)])
            u=np.array([0,1,0])
        else:
            f,u=map(np.array,views[i-4])
        k=2*math.tan(math.radians(30))/h
        rays=f+(xx[:,:,None]+.5-w/2)*k*np.cross(f,u)+(h/2-.5-yy[:,:,None])*k*u
        frame.paste(Image.fromarray(project(cube,rays)),(x,y))
        a.text((x+3,y+h+7),label,font=font(21),fill='#eaeff1')
    return frame
def plan(path,dest):
    # The orthographic matrix is north-up. Draw all labels in the same basis.
    im=Image.open(path).convert('RGB')
    a=ImageDraw.Draw(im,'RGBA')
    scale=im.height/(2*span)
    dx=math.sin(bearing);dz=math.cos(bearing)
    def pt(x,z):return (im.width/2+(x*dx+z*dz)*scale, im.height/2+(z*dx-x*dz)*scale)
    def label(x,y,t,size=23,color='#ffffff',bg='#112633',bold=True):
        style=font(size,bold)
        x1,y1,x2,y2=a.textbbox((x,y),t,anchor='mm',font=style)
        a.rounded_rectangle((x1-12,y1-9,x2+12,y2+9),radius=5,fill=bg)
        a.text((x,y),t,font=style,anchor='mm',fill=color)
    def measure(p,r,t):
        (x,y),(X,Y)=pt(*p),pt(*r)
        length=math.hypot(x-X,y-Y)
        nx,ny=9*(Y-y)/length,9*(X-x)/length
        for j,col in [(5,'#13252b'),(3,'#ffd46d')]:
            a.line([(x,y),(X,Y)],fill=col,width=j)
            for i,k in [(x,y),(X,Y)]:a.line([(i+nx,k-ny),(i-nx,k+ny)],fill=col,width=j)
        label((x+X)/2,(y+Y)/2,t,color='#ffe19e')
    def note(p,r,t):
        x,y=pt(*p)
        a.line([(x,y),r],fill='#0d2531',width=5)
        a.line([(x,y),r],fill='#eef5f8',width=2)
        a.ellipse((x-6,y-6,x+6,y+6),fill='#ffd46d',outline='#0d2531',width=2)
        label(*r,t,20)
    L=spec['pitch']['length']/2;W=spec['pitch']['width']/2
    measure((-L,13),(L,13),'100.00 m')
    measure((27,-W),(27,W),'65.00 m')
    measure((-s['length']/2,50),(s['length']/2,50),'109 m stand')
    measure((-s['roof'][0]/2,41),(s['roof'][0]/2,41),'53.4 m roof')
    measure((-9.15,0),(9.15,0),'Ø 18.30 m')
    note((d['centres'][0],d['seatZ']),(539,189),'West bench   −12.36 m')
    note((d['centres'][1],d['seatZ']),(1572,193),'East bench   +12.36 m')
    note((0,d['screen'][1]),(1052,122),'Scoreboard   39.46 m from centre')
    note((0,-35.33),(770,354),'Fourth official')
    note((-36,37.3),(255,1398),'Stand front   +37.30 m')
    label(140,116,'N',29)
    a.polygon([(140,146),(123,227),(140,208),(157,227)],fill='white',outline='black')
    a.rectangle((0,im.height-94,im.width,im.height),fill='#10202a')
    a.text((30,im.height-71),'CENTENARY STADIUM    /    TA’ QALI',font=font(25,True),fill='white')
    a.text((30,im.height-38),'Orthographic model   •   Bearing 104.458°   •   Estimated positions   •   © OpenStreetMap contributors',font=font(19),fill='#b6d2da')
    for i in range(4):
        x=im.width-430+i*5*scale
        a.rectangle((x,im.height-49,x+5*scale,im.height-38),fill='white' if i%2 else '#ffcc61')
        if i%2==0:a.text((x,im.height-78),str(i*5),font=font(17),fill='white')
    a.text((x+5*scale,im.height-78),'20 m',font=font(17),fill='white')
    im.save(dest/'plan.png')
bearing=math.radians(spec['origin']['bearing'])
span=69
def main(dest):
    dest=Path(dest)
    (dest/'panorama').mkdir(exist_ok=True,parents=True)
    with tempfile.TemporaryDirectory() as scratch:
        path=Path(scratch)
        args=dict(shots())
        args['plan']=dict(eye=[0,155,0],target=[0,0,0],up=[math.cos(bearing),0,-math.sin(bearing)],span=span,plan=True,fov=60,weather='summer',width=2140,height=1712,png=True)
        for sign,key in ((-1,'west-end'),(1,'east-end')):
            x=sign*(d['centres'][1]-8*d['seatPitch'])
            z=d['seatZ']+d['eyeForward']
            yaw=math.radians(100)*sign
            args[key]=dict(eye=[x,d['eye'],z],target=[x-math.sin(yaw),d['eye']+math.tan(math.radians(17)),z+math.cos(yaw)],people=True,away=sign<0,seat=16 if sign<0 else 0,fov=60,width=1152,height=648,weather="summer")
        run(path,args)
        for name in ('west-end.jpg','east-end.jpg'):(dest/name).write_bytes((path/name).read_bytes())
        plan(path/'plan.png',dest)
        for bench in ['west','east']:
            for preset in ('summer','winter','cloud','night'):
                name=f'{bench}-{preset}'
                cube=[np.array(Image.open(path/f'{name}-{i}.png').convert('RGB')) for i in range(6)]
                if preset=='summer':contact(cube,bench).save(dest/f'{bench}-contact.jpg',quality=93)
                equirect(cube).save(dest/'panorama'/f'{name}.jpg',quality=94,subsampling=0)
                print('Projected',name,flush=True)
if __name__=='__main__':main(sys.argv[1])
