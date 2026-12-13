import torch,numpy as np,sys,json
sys.argv=['x']
src=open('/tmp/w/train.py').read().split("us=np.unique")[0]   # defs + data
exec(src)
from transformers import WhisperModel, WhisperFeatureExtractor
torch.manual_seed(1)
head=fit(np.arange(len(y)),epochs=12)
torch.save(head.state_dict(),'/tmp/w/head.pt')
enc=WhisperModel.from_pretrained('/tmp/m/tarteel').encoder.eval()
class Full(torch.nn.Module):
    def __init__(s,enc,head): super().__init__(); s.e=enc; s.h=head; s.pos=torch.nn.Parameter(enc.embed_positions.weight[:100].detach().clone(),requires_grad=False)
    def forward(s,mel):  # 1,80,200
        e=s.e; x=torch.nn.functional.gelu(e.conv1(mel)); x=torch.nn.functional.gelu(e.conv2(x)).permute(0,2,1)+s.pos
        hs=[]
        for l in e.layers:
            o=l(x,attention_mask=None); x=o[0] if isinstance(o,tuple) else o; hs.append(x)
        f=torch.cat([hs[3],e.layer_norm(x)],-1)
        f=(f[:,0::2]+f[:,1::2])/2
        return torch.softmax(s.h(f),-1)
M=Full(enc,head).eval()
mel=torch.randn(1,80,200)
torch.onnx.export(M,(mel,),'/tmp/w/penilai.onnx',input_names=['mel'],output_names=['prob'],opset_version=17,dynamo=False)
from onnxruntime.quantization import quantize_dynamic,QuantType
quantize_dynamic('/tmp/w/penilai.onnx','/tmp/w/penilai-int8.onnx',weight_type=QuantType.QInt8)
fe=WhisperFeatureExtractor.from_pretrained('/tmp/m/tarteel')
np.save('/tmp/w/melfilters.npy',fe.mel_filters)
import os;print({f:os.path.getsize('/tmp/w/'+f) for f in ['penilai.onnx','penilai-int8.onnx']})
