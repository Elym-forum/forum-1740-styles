import math, random, cairosvg
from PIL import Image
def lanterne(cx,cy,k,el,L="#C9C6A8",M="#A8A690",D="#8C8A74",F="#141310"):
    sw=0.75*k
    # anneau et crochet
    el.append('<circle cx="%.2f" cy="%.2f" r="%.2f" fill="none" stroke="%s" stroke-width="%.2f"/>'%(cx,cy-25*k,2.6*k,L,sw))
    el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx,cy-22.4*k,cx,cy-20.5*k,L,sw))
    # toit
    el.append('<path d="M %.2f %.2f L %.2f %.2f L %.2f %.2f Z" fill="%s" stroke="%s" stroke-width="%.2f" stroke-linejoin="round"/>'%(cx,cy-20.5*k,cx+11*k,cy-14*k,cx-11*k,cy-14*k,F,L,sw))
    el.append('<path d="M %.2f %.2f L %.2f %.2f L %.2f %.2f" fill="none" stroke="%s" stroke-width="%.2f" opacity="0.7"/>'%(cx-5*k,cy-16*k,cx,cy-18.8*k,cx+5*k,cy-16*k,M,0.45*k))
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(cx-14*k,cy-14*k,28*k,3*k,F,L,sw))
    # corps vitré
    el.append('<path d="M %.2f %.2f L %.2f %.2f L %.2f %.2f L %.2f %.2f Z" fill="%s" fill-opacity="0.75" stroke="%s" stroke-width="%.2f"/>'%(cx-11*k,cy-11*k,cx+11*k,cy-11*k,cx+12.5*k,cy+13*k,cx-12.5*k,cy+13*k,F,L,sw))
    for dx in (-4,4):
        el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx+dx*k,cy-11*k,cx+dx*1.08*k,cy+13*k,L,0.6*k))
    el.append('<line x1="%.2f" y1="%.2f" x2="%.2f" y2="%.2f" stroke="%s" stroke-width="%.2f"/>'%(cx-11.7*k,cy+1*k,cx+11.7*k,cy+1*k,L,0.6*k))
    # flamme et sa lueur
    el.append('<defs><radialGradient id="fl" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#F4E7C2" stop-opacity="0.95"/><stop offset="0.45" stop-color="#E3C98A" stop-opacity="0.35"/><stop offset="1" stop-color="#E3C98A" stop-opacity="0"/></radialGradient></defs>')
    el.append('<ellipse cx="%.2f" cy="%.2f" rx="%.2f" ry="%.2f" fill="url(#fl)"/>'%(cx,cy+1*k,9*k,10*k))
    el.append('<path d="M %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f C %.2f %.2f %.2f %.2f %.2f %.2f Z" fill="#EADBB0" stroke="%s" stroke-width="%.2f"/>'%(
        cx,cy-6*k, cx+3.2*k,cy-2*k, cx+3.2*k,cy+4*k, cx,cy+7*k, cx-3.2*k,cy+4*k, cx-3.2*k,cy-2*k, cx,cy-6*k, L,0.4*k))
    # socle avec trois points, et pied
    el.append('<rect x="%.2f" y="%.2f" width="%.2f" height="%.2f" fill="%s" stroke="%s" stroke-width="%.2f"/>'%(cx-15*k,cy+13*k,30*k,4*k,F,L,sw))
    for dx in (-7,0,7):
        el.append('<circle cx="%.2f" cy="%.2f" r="%.2f" fill="%s"/>'%(cx+dx*k,cy+15*k,0.75*k,L))
    el.append('<path d="M %.2f %.2f L %.2f %.2f L %.2f %.2f L %.2f %.2f" fill="none" stroke="%s" stroke-width="%.2f"/>'%(cx-12*k,cy+17*k,cx-9*k,cy+20.5*k,cx+9*k,cy+20.5*k,cx+12*k,cy+17*k,L,sw))
src=open('visuel_ancien.py').read()
debut=src.index('for k in range(6):'); fin=src.index("for (x,y) in [(cx,cy-24),(cx,cy+24)]:")
src=src[:debut]+'vis=[]\nlanterne(cx,cy+1.5,0.78,vis)\nel+=vis\n'+src[fin:]
src=src.replace("write_to='base.png'","write_to='base-v.png'").replace("Image.open('base.png')","Image.open('base-v.png')")
src=src.replace("im.save('ancien-visuel-200x100.png')","im.save('veilleur-visuel-200x100.png')").replace("im.resize((800,400),Image.LANCZOS).save('apercu.png')","")
exec(src)
p=Image.new('RGB',(410,100),'#000'); p.paste(Image.open('ancien-visuel-200x100.png'),(0,0)); p.paste(Image.open('veilleur-visuel-200x100.png'),(210,0)); p.resize((820,200),Image.LANCZOS).save('comparaison-visuel-veilleur.png')
