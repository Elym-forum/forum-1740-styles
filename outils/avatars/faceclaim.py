import sys, numpy as np, cv2
from PIL import Image
BASE='/home/claude/forum-1740-styles/outils/avatars/base-ancien-vide.png'
def avatar(src, sortie, bande=13, vig=.62, grain=.035, seed=7):
    im=Image.open(src).convert('RGB'); w,h=im.size; r=200/320
    if w/h>r: nw=int(h*r); im=im.crop(((w-nw)//2,0,(w-nw)//2+nw,h))
    else: nh=int(w/r); im=im.crop((0,0,w,nh))
    a=np.asarray(im.resize((200,320),Image.LANCZOS)).astype(np.float32)/255
    H,W=a.shape[:2]; y,x=np.mgrid[0:H,0:W]
    d=np.sqrt(((x-W/2)/(W/2))**2+((y-H*.42)/(H/2))**2)
    m=np.clip((d-.45)/(1.2-.45),0,1)**1.5
    a=a*(1-m[...,None]*vig)
    n=np.random.default_rng(seed).normal(0,1,(H,W)).astype(np.float32)
    n=cv2.GaussianBlur(n,(0,0),.55); n/=n.std()
    a=np.clip(a+n[...,None]*grain*(.35+.65*(1-a.mean(-1,keepdims=True))),0,1)
    base=np.asarray(Image.open(BASE).convert('RGB')).astype(np.float32)/255
    # Cadre de L'Ancien, sans les rayons de son motif : les côtés reprennent une période
    # propre (rangées 20 à 31, un petit cercle) répétée sur toute la hauteur
    cadre_img=base.copy()
    per=base[20:32]
    for yy in range(20, H-20):
        cadre_img[yy, :bande] = per[(yy-20) % 12, :bande]
        cadre_img[yy, W-bande:] = per[(yy-20) % 12, W-bande:]
    cadre=(x<bande)|(x>=W-bande)|(y<bande)|(y>=H-bande)
    a[cadre]=cadre_img[cadre]
    Image.fromarray((a*255+.5).astype(np.uint8)).save(sortie)
if __name__=='__main__':
    avatar(sys.argv[1], sys.argv[2] if len(sys.argv)>2 else 'avatar-200x320.png')
