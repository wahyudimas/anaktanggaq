import numpy as np,onnxruntime as ort,soundfile as sf,glob,random,sys
sys.argv=['x']
exec(open('/tmp/w/1-ekstrak-fitur.py').read().split("files=sorted")[0].replace("enc=WhisperModel","#").replace("SHIFT=float","SHIFT=1.0#"))
fe.mel_filters.astype(np.float32).tofile('/tmp/w/mel-80x201.bin'); print(fe.mel_filters.shape)
s32=ort.InferenceSession('penilai.onnx');s8=ort.InferenceSession('penilai-int8.onnx')
fs=sorted(glob.glob('/tmp/ds/x/*/*.wav'));random.seed(0);fs=random.sample(fs,600)
ag=0;d=[];acc8=0
for f in fs:
    a,_=sf.read(f,dtype='float32'); a=trim(a)[:32000]; a=np.pad(a,(0,32000-len(a)))
    mel=fe(a,sampling_rate=16000,max_length=32000,return_tensors='np').input_features[:, :, :200].astype(np.float32)
    p32=s32.run(None,{'mel':mel})[0][0];p8=s8.run(None,{'mel':mel})[0][0]
    ag+=p32.argmax()==p8.argmax(); d.append(abs(p32-p8).max())
    acc8+= p8.argmax()==int(f.split('/')[-2].split('.')[0])-1
print('argmax sama',ag/len(fs),'beda p maks rata2',np.mean(d),'p95',np.percentile(d,95),'acc8(train,leaky)',acc8/len(fs))
a,_=sf.read(fs[0],dtype='float32'); np.save('/tmp/w/contoh_a.npy',a); b=trim(a)[:32000]; b=np.pad(b,(0,32000-len(b)))
np.save('/tmp/w/contoh_mel.npy',fe(b,sampling_rate=16000,max_length=32000,return_tensors='np').input_features[0][:, :200]); print(fs[0])
