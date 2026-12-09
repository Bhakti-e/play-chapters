"""Fine-tune a small pretrained QG model. Pilot only; not a game grading authority."""
import argparse,json,random,time
from pathlib import Path
import torch
from transformers import AutoTokenizer,AutoModelForSeq2SeqLM
ROOT=Path(__file__).resolve().parent

def main():
 p=argparse.ArgumentParser();p.add_argument('--steps',type=int,default=100);p.add_argument('--model',default='google/flan-t5-small');args=p.parse_args()
 random.seed(42);torch.manual_seed(42);torch.set_num_threads(4)
 train=[json.loads(x) for x in (ROOT/'data/prepared/train.jsonl').read_text(encoding='utf8').splitlines()]
 valid=[json.loads(x) for x in (ROOT/'data/prepared/validation.jsonl').read_text(encoding='utf8').splitlines()][:16]
 device='cuda' if torch.cuda.is_available() else 'cpu';print('Device:',device,flush=True)
 tok=AutoTokenizer.from_pretrained(args.model);model=AutoModelForSeq2SeqLM.from_pretrained(args.model).to(device)
 def evaluate():
  model.eval();losses=[];examples=[]
  with torch.no_grad():
   for r in valid:
    enc=tok(r['input'],return_tensors='pt',max_length=384,truncation=True).to(device)
    label=tok(r['target'],return_tensors='pt',max_length=80,truncation=True).input_ids.to(device)
    losses.append(model(**enc,labels=label).loss.item())
    if len(examples)<4:
     out=model.generate(**enc,max_new_tokens=64);examples.append({'id':r['id'],'reference':r['target'],'generated':tok.decode(out[0],skip_special_tokens=True)})
  return {'validation_loss':sum(losses)/len(losses),'examples':examples,'evaluation_examples':len(valid)}
 before=evaluate();model.train();opt=torch.optim.AdamW(model.parameters(),lr=5e-5);start=time.time();random.shuffle(train)
 for step in range(args.steps):
  batch=[train[(step*2+i)%len(train)] for i in range(2)]
  enc=tok([r['input'] for r in batch],padding=True,truncation=True,max_length=384,return_tensors='pt').to(device)
  labels=tok([r['target'] for r in batch],padding=True,truncation=True,max_length=80,return_tensors='pt').input_ids.to(device);labels[labels==tok.pad_token_id]=-100
  opt.zero_grad();loss=model(**enc,labels=labels).loss;loss.backward();torch.nn.utils.clip_grad_norm_(model.parameters(),1);opt.step()
  if (step+1)%10==0:print('step',step+1,'loss',round(loss.item(),4),flush=True)
 after=evaluate();out=ROOT/'models/qg-pilot';out.mkdir(parents=True,exist_ok=True);model.save_pretrained(out);tok.save_pretrained(out)
 report={'base_model':args.model,'steps':args.steps,'seed':42,'device':device,'seconds':time.time()-start,'before':before,'after':after,'production_approved':False,'limitations':'English pilot; validation loss is not factual accuracy. No MCQ distractors, Hindi/Kannada, exam difficulty or grading certification.'}
 (ROOT/'runs').mkdir(exist_ok=True);(ROOT/'runs/qg-pilot.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps(report),flush=True)
if __name__=='__main__':main()
