import torch,numpy as np,sys,json,collections
torch.manual_seed(0);np.random.seed(0);torch.set_num_threads(4)
import os
FAKTOR=os.environ.get('FAKTOR','1.0,1.15').split(',')
y=np.load('/tmp/w/y.npy');spk=np.load('/tmp/w/spk.npy')
F={}
for s in FAKTOR:
    a=np.load(f'/tmp/w/F{s}.npy',mmap_mode='r'); F[s]=torch.from_numpy((a[:,0::2].astype(np.float32)+a[:,1::2])/2); del a
L=['alif','ba','ta','tsa','jim','hah','kha','dal','dzal','ra','zay','sin','shin','sad','dad','tah','zah','ain','ghain','fa','qaf','kaf','lam','mim','nun','Ha','waw','ya']
H=['a','i','u']
name=lambda c:L[c//3]+'_'+H[c%3]
PAIRS=[('hah','Ha'),('tsa','sin'),('kaf','qaf'),('dzal','zay'),('alif','ain'),('sin','sad'),('ta','tah'),('dal','dad'),('dzal','zah'),('zay','zah'),('sin','shin'),('kha','hah'),('tsa','dzal'),('ghain','ra')]
class Head(torch.nn.Module):
    def __init__(s,d=1024,h=256,n=84):
        super().__init__(); s.n=torch.nn.LayerNorm(d); s.p=torch.nn.Linear(d,h); s.a=torch.nn.Linear(h,1); s.o=torch.nn.Linear(h,n); s.dr=torch.nn.Dropout(0.2)
    def forward(s,x):
        h=torch.nn.functional.gelu(s.p(s.dr(s.n(x)))); w=torch.softmax(s.a(h),1); return s.o(s.dr((w*h).sum(1)))
def fit(tr,epochs=12):
    m=Head(); opt=torch.optim.AdamW(m.parameters(),1e-3,weight_decay=1e-2)
    X=[(k,i) for k in F for i in tr]; sched=torch.optim.lr_scheduler.OneCycleLR(opt,2e-3,total_steps=epochs*(len(X)//128+1))
    import time; t0=time.time()
    for ep in range(epochs):
        print("ep",ep,time.time()-t0,flush=True)
        m.train(); np.random.shuffle(X)
        for b in range(0,len(X),128):
            bb=X[b:b+128]; xb=torch.cat([F[k][torch.tensor([i for kk,i in bb if kk==k],dtype=torch.long)] for k in F]); yb=torch.tensor(np.concatenate([y[[i for kk,i in bb if kk==k]] for k in F]))
            # time-shift augmentation
            xb=torch.roll(xb,np.random.randint(-4,4),1)
            loss=torch.nn.functional.cross_entropy(m(xb),yb,label_smoothing=0.1); opt.zero_grad(); loss.backward(); opt.step(); sched.step()
    return m.eval()
def predict(m,idx,k):
    with torch.no_grad(): return torch.softmax(m(F[k][torch.tensor(idx,dtype=torch.long)]),-1).numpy()
us=np.unique(spk); np.random.shuffle(us); folds=np.array_split(us,5)
P={k:np.zeros((len(y),84),np.float32) for k in FAKTOR}
for fi,fs in enumerate(folds):
    te=np.where(np.isin(spk,fs))[0]; tr=np.where(~np.isin(spk,fs))[0]
    m=fit(tr)
    for k in P: P[k][te]=predict(m,te,k)
    print('fold',fi,'acc',(P['1.0'][te].argmax(1)==y[te]).mean(),flush=True)
[np.save(f'/tmp/w/P2_{k}.npy',v) for k,v in P.items()]
res={}
for k,Pk in P.items():
    acc=(Pk.argmax(1)==y).mean()
    r={'top1_84':float(acc),'huruf_saja':float((Pk.argmax(1)//3==y//3).mean()),'harakat_saja':float((Pk.argmax(1)%3==y%3).mean())}
    for thr in [0.15,0.25,0.35,0.5]:
        frr=float((Pk[np.arange(len(y)),y]<thr).mean())
        fa=[];pr={}
        for a,b in PAIRS:
            ia,ib=L.index(a),L.index(b); acc_ab=[]
            for h in range(3):
                ca,cb=ia*3+h,ib*3+h
                acc_ab+=list(Pk[y==ca][:,cb]>=thr)+list(Pk[y==cb][:,ca]>=thr)
            pr[a+'/'+b]=float(np.mean(acc_ab)); fa+=acc_ab
        # any other letter (same harakat) accepted
        other=[]
        for c in range(84):
            idx=np.where(y==c)[0]
            for e in range(84):
                if e//3!=c//3 and e%3==c%3: other.append((Pk[idx,e]>=thr).mean())
        r[f'thr{thr}']={'tolak_bacaan_benar':frr,'terima_huruf_mirip':float(np.mean(fa)),'terima_huruf_lain':float(np.mean(other)),'per_pasangan':pr}
    res[k]=r
json.dump(res,open('/tmp/w/hasil2.json','w'),indent=1)
print(json.dumps({k:{kk:(vv if not isinstance(vv,dict) else {a:b for a,b in vv.items() if a!='per_pasangan'}) for kk,vv in v.items()} for k,v in res.items()},indent=1))
print(json.dumps(res['1.0']['thr0.25']['per_pasangan'],indent=0))
# worst classes
acc_c=[(name(c),round(float((P['1.0'][y==c].argmax(1)==c).mean()),2)) for c in range(84)]
print(sorted(acc_c,key=lambda t:t[1])[:15])
