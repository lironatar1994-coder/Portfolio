import os, numpy as np
from PIL import Image
def load(d): return [np.asarray(Image.open(f'fr/{d}/{n}').convert('L').resize((54,96)),dtype=float) for n in sorted(os.listdir(f'fr/{d}'))]
for d in ('promo-a-tall','promo-b-tall','promo-c-tall','promo-d-tall'):
    f=load(d); diff=[np.abs(f[i]-f[i-1]).mean() for i in range(1,len(f))]
    print(d,len(f),'big changes at',[(i+1,round(x)) for i,x in enumerate(diff) if x>22])
a=load('promo-a-tall'); ref=a[185]
print('site fully open at', next(i for i in range(90,190) if np.abs(a[i]-ref).mean()<1.2), [round(np.abs(a[i]-ref).mean(),1) for i in range(140,176,4)])
dd=load('promo-d-tall'); e=dd[-1]; print('end words', next(i for i in range(60,195) if np.abs(dd[i][20:45]-e[20:45]).mean()<3))
