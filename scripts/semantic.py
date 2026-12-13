"""Local E5 passage selection. Only numeric indices return to the API."""
import sys,json
from pathlib import Path
import torch
from transformers import AutoTokenizer,AutoModel
torch.set_num_threads(4)
root=Path(__file__).resolve().parents[1]/'training/models/e5'
tokenizer=AutoTokenizer.from_pretrained(root,local_files_only=True,trust_remote_code=False)
model=AutoModel.from_pretrained(root,local_files_only=True,trust_remote_code=False,use_safetensors=True).eval()
payload=json.loads(sys.stdin.buffer.read())
@torch.inference_mode()
def embed(texts):
    vectors=[]
    for i in range(0,len(texts),8):
        encoded=tokenizer(texts[i:i+8],padding=True,truncation=True,max_length=256,return_tensors='pt')
        mask=encoded['attention_mask'].unsqueeze(-1)
        vectors.append((model(**encoded).last_hidden_state*mask).sum(1)/mask.sum(1))
    return torch.nn.functional.normalize(torch.cat(vectors),dim=1)
v=embed(['passage: '+p for p in payload['texts']])
q=embed(['query: '+x for x in payload['queries']])
scores=q@v.T
print(json.dumps([max(group,key=lambda j:float(scores[i,j])) for i,group in enumerate(payload['groups'])]))
