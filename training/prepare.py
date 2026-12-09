"""Prepare source-grounded QG data. Keep official development data evaluation-only."""
import json, hashlib
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def rows(document):
 for article in document['data']:
  for paragraph in article['paragraphs']:
   context=paragraph['context']
   for q in paragraph['qas']:
    if q.get('is_impossible') or not q.get('answers'): continue
    a=q['answers'][0]; start=a['answer_start']; answer=a['text']
    if context[start:start+len(answer)]!=answer: continue
    # Window guarantees the requested answer appears in the model's passage.
    left=max(0,start-400); excerpt=context[left:min(len(context),start+len(answer)+400)]
    yield {'id':q['id'],'article':article['title'],'input':'Generate a question answered by the given answer using only the passage. Answer: '+answer+' Passage: '+excerpt,'target':q['question']}

def main():
 dest=ROOT/'data'/'prepared';dest.mkdir(parents=True,exist_ok=True)
 groups={'train':[],'validation':[],'test':[]}
 for r in rows(json.loads((ROOT/'data/raw/squad-train.json').read_text(encoding='utf8'))):
  split='validation' if int(hashlib.sha256(r['article'].encode()).hexdigest()[:8],16)%10==0 else 'train'
  groups[split].append(r)
 groups['test']=list(rows(json.loads((ROOT/'data/raw/squad-dev.json').read_text(encoding='utf8'))))
 for split,items in groups.items():
  (dest/(split+'.jsonl')).write_text(''.join(json.dumps(r,ensure_ascii=False)+'\n' for r in items),encoding='utf8')
  print(split,len(items))
if __name__=='__main__': main()
