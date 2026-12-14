import math, random, cairosvg
from PIL import Image
W,H=200,100; S=3
cx,cy=100,50
L='#C9C6A8'; D='#8C8A74'
el=[]
random.seed(7)
for i in range(72):
    a=i*5*math.pi/180
    r1=31; r2=31+(14 if i%3==0 else 9 if i%2==0 else 6)+random.uniform(-1,1)
    el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="0.35" opacity="%.2f"/>'%(cx+r1*math.cos(a),cy+r1*math.sin(a),cx+r2*math.cos(a),cy+r2*math.sin(a),D,0.55 if i%3 else 0.8))
el.append('<circle cx="%d" cy="%d" r="28" fill="none" stroke="%s" stroke-width="0.6"/>'%(cx,cy,D))
el.append('<circle cx="%d" cy="%d" r="24" fill="none" stroke="%s" stroke-width="0.9"/>'%(cx,cy,L))
el.append('<circle cx="%d" cy="%d" r="26" fill="none" stroke="%s" stroke-width="0.4" stroke-dasharray="0.6 1.6"/>'%(cx,cy,D))
for k in range(6):
    a=k*math.pi/3
    el.append('<path d="M %.2f %.2f Q %.2f %.2f %.2f %.2f Q %.2f %.2f %.2f %.2f" fill="none" stroke="%s" stroke-width="0.8"/>'%(
        cx,cy, cx+14*math.cos(a+0.5),cy+14*math.sin(a+0.5), cx+24*math.cos(a),cy+24*math.sin(a),
        cx+14*math.cos(a-0.5),cy+14*math.sin(a-0.5), cx,cy, L))
for (x,y) in [(cx,cy-24),(cx,cy+24)]:
    el.append('<path d="M %d %.1f l 2 2.5 l -2 2.5 l -2 -2.5 z" fill="#141310" stroke="%s" stroke-width="0.6" transform="translate(0,-2.5)"/>'%(x,y,L))
for sgn in (-1,1):
    x0=cx+sgn*38; x1=cx+sgn*78
    el.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="0.5"/>'%(x0,cy,x1,cy,D))
    el.append('<path d="M %d %d l 3 3 l -3 3 l -3 -3 z" fill="#141310" stroke="%s" stroke-width="0.6" transform="translate(0,-3)"/>'%(x1+sgn*4,cy,L))
    el.append('<circle cx="%d" cy="%d" r="0.9" fill="%s"/>'%(x0,cy,L))
    for t in range(6):
        x=x0+sgn*(6+t*6)
        el.append('<line x1="%d" y1="%.1f" x2="%d" y2="%.1f" stroke="%s" stroke-width="0.35" opacity="0.6"/>'%(x,cy-1.6,x,cy+1.6,D))
el.append('<rect x="5.5" y="5.5" width="189" height="89" fill="none" stroke="%s" stroke-width="0.6"/>'%D)
el.append('<rect x="8.5" y="8.5" width="183" height="83" fill="none" stroke="%s" stroke-width="0.35" opacity="0.7"/>'%D)
for (x,y) in [(5.5,5.5),(194.5,5.5),(5.5,94.5),(194.5,94.5)]:
    el.append('<path d="M %.1f %.1f l 1.8 1.8 l -1.8 1.8 l -1.8 -1.8 z" fill="#141310" stroke="%s" stroke-width="0.5" transform="translate(0,-1.8)"/>'%(x,y,L))
svg=('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 200 100">'%(W*S,H*S)
 +'<defs><radialGradient id="g" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#26241D"/><stop offset="1" stop-color="#0F0E0B"/></radialGradient>'
 +'<radialGradient id="h" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#C9C6A8" stop-opacity="0.13"/><stop offset="1" stop-color="#C9C6A8" stop-opacity="0"/></radialGradient></defs>'
 +'<rect width="200" height="100" fill="url(#g)"/><circle cx="100" cy="50" r="46" fill="url(#h)"/>'+''.join(el)+'</svg>')
cairosvg.svg2png(bytestring=svg.encode(),write_to='base.png')
im=Image.open('base.png').convert('RGB').resize((W,H),Image.LANCZOS)
random.seed(3); px=im.load()
for y in range(H):
    for x in range(W):
        n=random.gauss(0,7); r,g,b=px[x,y]
        px[x,y]=tuple(max(0,min(255,int(c+n))) for c in (r,g,b))
im.save('ancien-visuel-200x100.png')
im.resize((800,400),Image.LANCZOS).save('apercu.png')
print('ok')
