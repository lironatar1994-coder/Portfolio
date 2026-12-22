import json, os, numpy as np
A,B,C,D='promo-a-tall','promo-b-tall','promo-c-tall','promo-d-tall'
names=lambda d: sorted(os.listdir(f'fr/{d}'))
fr=lambda d,i,j: [f'fr/{d}/{n}' for n in names(d)[i:j]]
seq=fr(A,0,324)+fr(B,0,285)+fr(C,6,136)+fr(C,143,223)+fr(D,3,195)
open('list.txt','w',encoding='utf8').write(''.join(f"file '{f}'\nduration {1/30:.6f}\n" for f in seq))
drop=159/30; b=324/30; c=b+9.5; d=c+7.0; dur=len(seq)/30
m=json.load(open('marks-a.json'))
rush=np.cumsum([0,1300,1200,1050,900,760,620,500,400,320,260,210,180,160])/1000/2.6
json.dump(dict(duration=dur,drop=drop,sky=d,end=d+105/30,cuts=[b,b+1.5,b+3,b+4,b+6.1,c+.1,c+2.05,c+4.05]+[c+4.5+.5*k for k in range(5)],taps=m['taps'],keys=m['keys'],sales=[b+6.55+x for x in rush if x<2.9],stops=[c+2.35+(.02+k*.196)*4.4/3 for k in range(5)]),open('timeline.json','w'))
print(len(seq),'frames',round(dur,2),'s; cuts',round(b,2),round(c,2),round(d,2),round(d+3.5,2))
