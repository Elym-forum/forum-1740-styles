import math, random, cairosvg
from PIL import Image, ImageFilter
L='#D2CFB2'; M='#A3A08A'; D='#6F6C5C'; F='#12110E'
def branche(x0,y0,ang,long,courbe,k,el,feuilles=6):
    # tige qui monte en s'incurvant, feuilles alternées de part et d'autre
    pts=[]
    for i in range(31):
        t=i/30; a=ang+courbe*t
        if i==0: x,y=x0,y0
        else:
            x+= (long/30)*math.cos(a); y-= (long/30)*math.sin(a)
        pts.append((x,y,a))
    el.append('<path d="M '+' L '.join('%.2f %.2f'%(p[0],p[1]) for p in pts)+'" fill="none" stroke="%s" stroke-width="%.2f" stroke-linecap="round"/>'%(L,0.85*k))
    for j in range(feuilles):
        t=0.22+j*(0.74/feuilles)
        x,y,a=pts[int(t*30)]
        side=1 if j%2==0 else -1
        taille=(12-j*0.9)*k
        la=a+side*0.75
        lx=x+taille*math.cos(la); ly=y-taille*math.sin(la)
        nx,ny=-math.sin(la),-math.cos(la)
        c1=((x+lx)/2+3.4*k*nx,(y+ly)/2+3.4*k*ny); c2=((x+lx)/2-3.4*k*nx,(y+ly)/2-3.4*k*ny)
        el.append('<path d="M %.2f %.2f Q %.2f %.2f %.2f %.2f Q %.2f %.2f %.2f %.2f Z" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(x,y,c1[0],c1[1],lx,ly,c2[0],c2[1],x,y,F,M,0.6*k))
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f" opacity="0.7"/>'%(x,y,(x+lx*2)/3,(y+ly*2)/3,D,0.35*k))
    tx,ty,_=pts[-1]
    el.append('<circle cx="%.2f" cy="%.2f" r="%.2f" fill="%s"/>'%(tx,ty,1.1*k,L))
def flacon(cx,cy,k,el):
    # flacon d'apothicaire : bouchon, col, épaules, panse, étiquette losange
    w=22*k; h=34*k; top=cy-h/2
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(cx-4.5*k,top-15*k,9*k,6*k,F,L,0.9*k))
    for i in range(3):
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx-4.5*k,top-13.5*k+i*1.6*k,cx+4.5*k,top-13.5*k+i*1.6*k,D,0.4*k))
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(cx-6*k,top-9*k,12*k,2.6*k,F,L,0.8*k))
    d=('M %.2f %.2f L %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f L %.2f %.2f Q %.2f %.2f %.2f %.2f L %.2f %.2f Q %.2f %.2f %.2f %.2f L %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f L %.2f %.2f Z'%(
        cx-4*k,top-6.4*k, cx-4*k,top+2*k, cx-4*k,top+6*k, cx-w,top+6*k, cx-w,top+14*k,
        cx-w,cy+h/2-3*k, cx-w,cy+h/2, cx-w+3*k,cy+h/2, cx+w-3*k,cy+h/2, cx+w,cy+h/2, cx+w,cy+h/2-3*k,
        cx+w,top+14*k, cx+w,top+6*k, cx+4*k,top+6*k, cx+4*k,top+2*k, cx+4*k,top-6.4*k))
    el.append('<path d="%s" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(d,F,L,1.1*k))
    # niveau du liquide et hachures
    ly=cy+2*k
    el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx-w+1.2*k,ly,cx+w-1.2*k,ly,M,0.6*k))
    for i in range(14):
        x=cx-w+2.5*k+i*3.2*k
        if x>cx+w-2*k: break
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f" opacity="0.55"/>'%(x,ly+1.2*k,x-3*k,cy+h/2-1.2*k,D,0.45*k))
    # reflet
    el.append('<path d="M %.2f %.2f Q %.2f %.2f %.2f %.2f" fill="none" stroke="%s" stroke-width="%.2f" opacity="0.8"/>'%(cx-w+4*k,top+12*k,cx-w+3*k,cy,cx-w+4*k,cy+8*k,L,0.7*k))
    # étiquette
    ey=cy+9*k
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(cx-12*k,ey-6*k,24*k,12*k,F,L,0.8*k))
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="none" stroke="%s" stroke-width="%.2f"/>'%(cx-10.4*k,ey-4.4*k,20.8*k,8.8*k,D,0.4*k))
    el.append('<path d="M %.2f %.2f l %.2f %.2f l %.2f %.2f l %.2f %.2f z" fill="%s"/>'%(cx,ey-2.8*k,2.8*k,2.8*k,-2.8*k,2.8*k,-2.8*k,-2.8*k,L))
    for s in (-1,1):
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx+s*4.5*k,ey,cx+s*8.5*k,ey,M,0.5*k))
def fond(cx,cy,r,n,longs,el):
    random.seed(4)
    for i in range(n):
        a=i*2*math.pi/n
        r2=r+(longs if i%4==0 else longs*0.62 if i%2==0 else longs*0.4)+random.uniform(-0.6,0.6)
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="0.4" opacity="%.2f"/>'%(cx+r*math.cos(a),cy+r*math.sin(a),cx+r2*math.cos(a),cy+r2*math.sin(a),M,0.85 if i%4==0 else 0.5))
def cadre(w,h,el):
    el.append('<rect x="7.5" y="7.5" width="%d" height="%d" fill="none" stroke="%s" stroke-width="0.8"/>'%(w-15,h-15,M))
    el.append('<rect x="11.5" y="11.5" width="%d" height="%d" fill="none" stroke="%s" stroke-width="0.45" opacity="0.75"/>'%(w-23,h-23,D))
    for (x,y) in [(7.5,7.5),(w-7.5,7.5),(7.5,h-7.5),(w-7.5,h-7.5)]:
        el.append('<path d="M %.1f %.1f l 2.4 2.4 l -2.4 2.4 l -2.4 -2.4 z" fill="%s" stroke="%s" stroke-width="0.6" transform="translate(0,-2.4)"/>'%(x,y,F,L))
def rendu(w,h,el,nom,glow,brume=False):
    S=4
    extra=''
    if brume:
        extra='<rect x="0" y="%d" width="%d" height="%d" fill="url(#b)"/>'%(h*0.72,w,h*0.28)
    svg=('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">'%(w*S,h*S,w,h)
     +'<defs><radialGradient id="g" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="#262420"/><stop offset="1" stop-color="#0D0C0A"/></radialGradient>'
     +'<radialGradient id="h" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#D8CFA8" stop-opacity="0.16"/><stop offset="1" stop-color="#D8CFA8" stop-opacity="0"/></radialGradient>'
     +'<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8C8A74" stop-opacity="0"/><stop offset="1" stop-color="#8C8A74" stop-opacity="0.16"/></linearGradient></defs>'
     +'<rect width="%d" height="%d" fill="url(#g)"/><circle cx="%.1f" cy="%.1f" r="%.1f" fill="url(#h)"/>'%(w,h,glow[0],glow[1],glow[2])+extra+''.join(el)+'</svg>')
    cairosvg.svg2png(bytestring=svg.encode(),write_to='tmp.png')
    im=Image.open('tmp.png').convert('RGB').resize((w,h),Image.LANCZOS)
    random.seed(9); px=im.load()
    for y in range(h):
        for x in range(w):
            n=random.gauss(0,6); r,g,b=px[x,y]
            px[x,y]=tuple(max(0,min(255,int(c+n))) for c in (r,g,b))
    im.save(nom)
# ---- avatar 200 x 320
el=[]; cx,cy=100,150
fond(cx,cy,60,96,24,el)
el.append('<circle cx="%d" cy="%d" r="57" fill="none" stroke="%s" stroke-width="0.7"/>'%(cx,cy,M))
el.append('<circle cx="%d" cy="%d" r="53.5" fill="none" stroke="%s" stroke-width="0.45" stroke-dasharray="0.7 1.8"/>'%(cx,cy,D))
el.append('<circle cx="%d" cy="%d" r="50" fill="none" stroke="%s" stroke-width="0.35" opacity="0.6"/>'%(cx,cy,D))
# deux brins qui encadrent le flacon
flacon(cx,cy+2,1.45,el)
for sg in (-1,1):
    ang=math.pi/2-sg*0.28
    branche(cx+sg*36,cy+36,ang,50,-sg*0.42,1.0,el)
# petits losanges cardinaux
for (x,y) in [(cx,cy-57),(cx,cy+57),(cx-57,cy),(cx+57,cy)]:
    el.append('<path d="M %.1f %.1f l 2.6 2.6 l -2.6 2.6 l -2.6 -2.6 z" fill="%s" stroke="%s" stroke-width="0.6" transform="translate(0,-2.6)"/>'%(x,y,F,L))
cadre(200,320,el)
rendu(200,320,el,'apothicaire-avatar-200x320.png',(cx,cy-4,96),True)
# ---- visuel 200 x 100
el=[]; cx,cy=100,50
fond(cx,cy,31,72,12,el)
el.append('<circle cx="%d" cy="%d" r="29" fill="none" stroke="%s" stroke-width="0.6"/>'%(cx,cy,M))
el.append('<circle cx="%d" cy="%d" r="26.5" fill="none" stroke="%s" stroke-width="0.4" stroke-dasharray="0.6 1.6"/>'%(cx,cy,D))
flacon(cx,cy+3,0.62,el)
for s in (-1,1):
    x0=cx+s*38; x1=cx+s*78
    el.append('<line x1="%d" y1="%d" x2="%d" y2="%d" stroke="%s" stroke-width="0.5"/>'%(x0,cy,x1,cy,M))
    el.append('<circle cx="%d" cy="%d" r="0.9" fill="%s"/>'%(x0,cy,L))
    el.append('<path d="M %d %d l 3 3 l -3 3 l -3 -3 z" fill="%s" stroke="%s" stroke-width="0.6" transform="translate(0,-3)"/>'%(x1+s*4,cy,F,L))
    for t in range(5):
        x=x0+s*(7+t*6)
        el.append('<line x1="%d" y1="%.1f" x2="%d" y2="%.1f" stroke="%s" stroke-width="0.35" opacity="0.6"/>'%(x,cy-1.6,x,cy+1.6,D))
el.append('<rect x="5.5" y="5.5" width="189" height="89" fill="none" stroke="%s" stroke-width="0.6"/>'%M)
el.append('<rect x="8.5" y="8.5" width="183" height="83" fill="none" stroke="%s" stroke-width="0.35" opacity="0.7"/>'%D)
for (x,y) in [(5.5,5.5),(194.5,5.5),(5.5,94.5),(194.5,94.5)]:
    el.append('<path d="M %.1f %.1f l 1.8 1.8 l -1.8 1.8 l -1.8 -1.8 z" fill="%s" stroke="%s" stroke-width="0.5" transform="translate(0,-1.8)"/>'%(x,y,F,L))
rendu(200,100,el,'apothicaire-visuel-200x100.png',(cx,cy,46))
a=Image.open('apothicaire-avatar-200x320.png'); b=Image.open('apothicaire-visuel-200x100.png')
pl=Image.new('RGB',(620,330),'#000'); pl.paste(a.resize((200,320)),(0,0)); pl.paste(b.resize((400,200),Image.LANCZOS),(215,60)); pl.save('apercu-apo.png')
a.resize((400,640),Image.LANCZOS).save('apercu-apo-grand.png')
