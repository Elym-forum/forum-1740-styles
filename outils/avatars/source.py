import math, random, cairosvg, numpy as np
from PIL import Image
L='#C9CCB0'; M='#9EA28C'; D='#6E7262'; F='#141510'
def source(cx,cy,k,el,L=L,M=M,D=D,F=F):
    # ondes : ellipses concentriques à la surface, coupées derrière la goutte
    sy=cy+24*k
    for j,(rx,op) in enumerate([(9,1),(16,0.9),(24,0.7),(31,0.5)]):
        el.append('<ellipse cx="%.2f" cy="%.2f" rx="%.2f" ry="%.2f" fill="none" stroke="%s" stroke-width="%.2f" opacity="%.2f"/>'%(cx,sy,rx*k,rx*0.3*k,'#B8BBA1' if j<2 else M,(0.65 if j<2 else 0.55)*k,op))
    # couronne d'éclaboussures au point d'impact
    for s in (-1,1):
        for t,(dx,dy,r) in enumerate([(5,-4,1.1),(9,-7,0.85),(13,-5,0.65)]):
            el.append('<circle cx="%.2f" cy="%.2f" r="%.2f" fill="%s"/>'%(cx+s*dx*k,sy+dy*k,r*0.8*k,'#B8BBA1'))
    el.append('<path d="M %.2f %.2f Q %.2f %.2f %.2f %.2f Q %.2f %.2f %.2f %.2f" fill="none" stroke="%s" stroke-width="%.2f"/>'%(cx-3.5*k,sy,cx-2*k,sy-5*k,cx,sy-6*k,cx+2*k,sy-5*k,cx+3.5*k,sy,'#B8BBA1',0.6*k))
    # goutte qui tombe
    top=cy-22*k; bot=cy+6*k; w=9*k
    d=('M %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f A %.2f %.2f 0 1 1 %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f Z'%(
        cx,top, cx+2*k,top+8*k, cx+w,top+16*k, cx+w,bot-w, w,w, cx-w,bot-w, cx-w,top+16*k, cx-2*k,top+8*k, cx,top))
    el.append('<path d="%s" fill="%s" fill-opacity="0.62" stroke="%s" stroke-width="%.2f"/>'%(d,F,'#B8BBA1',0.68*k))
    # reflet et lignes d'eau dans la goutte
    el.append('<path d="M %.2f %.2f Q %.2f %.2f %.2f %.2f" fill="none" stroke="%s" stroke-width="%.2f"/>'%(cx-5*k,bot-10*k,cx-5.5*k,bot-5*k,cx-2*k,bot-2.5*k,M,0.5*k))
    for i,(y,ww) in enumerate([(bot-12*k,4.5),(bot-8*k,6.5),(bot-4*k,6)]):
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f" opacity="0.6"/>'%(cx-ww*k+2*k,y,cx+ww*k,y,D,0.45*k))
    # traits de chute au-dessus
    for s,h in ((-1,9),(0,14),(1,9)):
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f" opacity="0.7"/>'%(cx+s*4*k,top-4*k-h*k,cx+s*4*k,top-4*k-(h-6)*k,M,0.4*k))
def calque(w,h,elements,S=4):
    svg=('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">'%(w*S,h*S,w,h)+''.join(elements)+'</svg>')
    cairosvg.svg2png(bytestring=svg.encode(),write_to='calque.png')
    return Image.open('calque.png').convert('RGBA').resize((w,h),Image.LANCZOS)
# ---------- AVATAR : base exacte de L'Ancien ----------
base=Image.open('base-ancien-vide.png').convert('RGB')
el=[]; source(100,145,1.85,el)
c=calque(200,320,el)
out=Image.alpha_composite(base.convert('RGBA'),c).convert('RGB')
a=np.asarray(out).astype(float); al=np.asarray(c)[:,:,3:4]/255.0
rng=np.random.default_rng(12); a=a+rng.normal(0,9,(320,200,1))*al*0.8
Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('source-avatar-200x320.png')
# ---------- VISUEL : script exact du visuel de L'Ancien ----------
src=open('visuel_ancien.py').read()
debut=src.index('for k in range(6):'); fin=src.index("for (x,y) in [(cx,cy-24),(cx,cy+24)]:")
rempl='vis=[]\nsource(cx,cy-2,0.62,vis,L="#C9C6A8",M="#A8A690",D="#8C8A74",F="#141310")\nel+=vis\n'
src=src[:debut]+rempl+src[fin:]
src=src.replace("write_to='base.png'","write_to='base-v.png'").replace("Image.open('base.png')","Image.open('base-v.png')")
src=src.replace("im.save('ancien-visuel-200x100.png')","im.save('source-visuel-200x100.png')").replace("im.resize((800,400),Image.LANCZOS).save('apercu.png')","")
exec(src)
v=Image.open('/mnt/user-data/uploads/ed906756-image.png').convert('RGB'); n=Image.open('/mnt/user-data/uploads/dc942d5b-image.png').convert('RGB')
pl=Image.new('RGB',(860,320),'#000')
for i,im in enumerate([v,n,Image.open('apothicaire-avatar-200x320.png'),Image.open('source-avatar-200x320.png')]): pl.paste(im,(i*220,0))
pl.save('comparaison-source.png')
p2=Image.new('RGB',(410,100),'#000'); p2.paste(Image.open('ancien-visuel-200x100.png'),(0,0)); p2.paste(Image.open('source-visuel-200x100.png'),(210,0)); p2.resize((820,200),Image.LANCZOS).save('comparaison-visuel-source.png')
Image.open('source-avatar-200x320.png').resize((600,960),Image.LANCZOS).save('apercu-source-grand.png')
