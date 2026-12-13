import torch,glob,soundfile as sf,numpy as np,os,sys,re,time
from transformers import WhisperModel, WhisperFeatureExtractor
torch.set_num_threads(4)
SHIFT=float(sys.argv[1]) if len(sys.argv)>1 else 1.0
fe=WhisperFeatureExtractor.from_pretrained('/tmp/m/tarteel')
enc=WhisperModel.from_pretrained('/tmp/m/tarteel').encoder.eval()
N=200  # mel frames = 2 s
def trim(a):
    f=np.sqrt(np.convolve(a*a,np.ones(320)/320,'same')); thr=max(f.max()*0.08,1e-4)
    idx=np.where(f>thr)[0]
    if len(idx)==0: return a
    s=max(idx[0]-1600,0); e=min(idx[-1]+1600,len(a)); return a[s:e]
def encode(mel):  # mel: B,80,N
    x=torch.nn.functional.gelu(enc.conv1(mel)); x=torch.nn.functional.gelu(enc.conv2(x)).permute(0,2,1)
    x=x+enc.embed_positions.weight[:x.shape[1]]
    hs=[]
    for l in enc.layers:
        o=l(x,attention_mask=None); x=o[0] if isinstance(o,tuple) else o; hs.append(x)
    return hs[3],enc.layer_norm(x)
files=sorted(glob.glob('/tmp/ds/x/*/*.wav'))
labs=[];spk=[];F=np.zeros((len(files),100,1024),np.float16);t=time.time()
B=32
for i in range(0,len(files),B):
    mels=[]
    for f in files[i:i+B]:
        a,sr=sf.read(f,dtype='float32'); a=a if a.ndim==1 else a.mean(1)
        if SHIFT!=1.0:
            import librosa; a=librosa.resample(a,orig_sr=int(16000*SHIFT),target_sr=16000)  # speeds up -> higher pitch & formants
        a=trim(a)[:32000]; a=np.pad(a,(0,32000-len(a)))
        mels.append(fe(a,sampling_rate=16000,max_length=32000,return_tensors='np').input_features[0][:, :N])
    with torch.no_grad(): h4,h6=encode(torch.tensor(np.stack(mels)))
    F[i:i+B]=torch.cat([h4,h6],-1).numpy().astype(np.float16)
    if i%640==0: print(i,time.time()-t,flush=True)
for f in files:
    d=os.path.basename(os.path.dirname(f)); labs.append(int(d.split('.')[0])-1)
    b=os.path.basename(f); spk.append(re.split(r'_(alif|ba|ta|tsa|jim|hah|kha|dal|dzal|ra|zay|sin|shin|sad|dad|tah|zah|ain|ghaiin|fa|qaf|kaf|lam|mim|nun|Ha|waw|ya)_',b)[0].strip().lower().replace('_mts','').strip(' _'))
np.save(f'/tmp/w/F{SHIFT}.npy',F); np.save('/tmp/w/y.npy',np.array(labs)); np.save('/tmp/w/spk.npy',np.array(spk))
print('done',time.time()-t)
