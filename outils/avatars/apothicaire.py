import math, random, re, cairosvg, numpy as np, cv2
from PIL import Image
exec(open('motifs_apothicaire.py').read().split('def fond(')[0])        # flacon() et branche()
L='#C9CCB0'; M='#9EA28C'; D='#6E7262'; F='#141510'
def calque(w,h,elements,S=4):
    svg=('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">'%(w*S,h*S,w,h)+''.join(elements)+'</svg>')
    cairosvg.svg2png(bytestring=svg.encode(),write_to='calque.png')
    return Image.open('calque.png').convert('RGBA').resize((w,h),Image.LANCZOS)
# ---------- AVATAR : base exacte de L'Ancien, rosette effacée ----------
base=Image.open('base-ancien-vide.png').convert('RGB')
cx,cy=100,150
el=[]
flacon(cx,cy+2,1.6,el)
el=[x.replace('fill="%s"'%F,'fill="%s" fill-opacity="0.62"'%F) for x in el]
for sg in (-1,1):
    branche(cx+sg*39,cy+40,math.pi/2-sg*0.28,50,-sg*0.42,1.1,el)
c=calque(200,320,el)
out=Image.alpha_composite(base.convert('RGBA'),c).convert('RGB')
# même grain sur les nouveaux traits que sur le reste
a=np.asarray(out).astype(float); al=np.asarray(c)[:,:,3:4]/255.0
rng=np.random.default_rng(11); a=a+rng.normal(0,9,(320,200,1))*al*0.8
Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('apothicaire-avatar-200x320.png')
# ---------- VISUEL : le script exact du visuel de L'Ancien, rosette remplacée ----------
src=open('visuel_ancien.py').read()
debut=src.index('for k in range(6):'); fin=src.index("for (x,y) in [(cx,cy-24),(cx,cy+24)]:")
L2,D2="#C9C6A8","#8C8A74"
rempl=('vis=[]\nL,M,D,F="#C9C6A8","#A8A690","#8C8A74","#141310"\nflacon(cx,cy+1,0.55,vis)\n'
 'for sg in (-1,1):\n    branche(cx+sg*13.5,cy+13,math.pi/2-sg*0.24,15,-sg*0.4,0.45,vis)\nel+=vis\n')
src=src[:debut]+rempl+src[fin:]
src=src.replace("write_to='base.png'","write_to='base-v.png'").replace("Image.open('base.png')","Image.open('base-v.png')")
src=src.replace("im.save('ancien-visuel-200x100.png')","im.save('apothicaire-visuel-200x100.png')").replace("im.resize((800,400),Image.LANCZOS).save('apercu.png')","")
exec(src)
v=Image.open('/mnt/user-data/uploads/ed906756-image.png').convert('RGB'); n=Image.open('/mnt/user-data/uploads/dc942d5b-image.png').convert('RGB')
pl=Image.new('RGB',(640,320),'#000'); pl.paste(v,(0,0)); pl.paste(n,(220,0)); pl.paste(Image.open('apothicaire-avatar-200x320.png'),(440,0)); pl.save('comparaison.png')
anc=Image.open('ancien-visuel-200x100.png'); vv=Image.open('apothicaire-visuel-200x100.png')
p2=Image.new('RGB',(410,100),'#000'); p2.paste(anc,(0,0)); p2.paste(vv,(210,0)); p2.resize((820,200),Image.LANCZOS).save('comparaison-visuel.png')
print('ok')
