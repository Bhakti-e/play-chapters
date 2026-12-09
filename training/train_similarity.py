"""Measure a deliberately simple baseline; NEVER use this to award weapons."""
import csv,io,json,tarfile,re,hashlib
from pathlib import Path
from difflib import SequenceMatcher
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score,precision_score,recall_score,confusion_matrix
import joblib
ROOT=Path(__file__).resolve().parent

def features(a,b):
 x=re.findall(r'\w+',a.lower());y=re.findall(r'\w+',b.lower());sx=set(x);sy=set(y)
 bx=set(zip(x,x[1:]));by=set(zip(y,y[1:]))
 return [len(sx&sy)/max(1,len(sx|sy)),len(bx&by)/max(1,len(bx|by)),min(len(x),len(y))/max(1,len(x),len(y)),SequenceMatcher(None,a.lower(),b.lower()).ratio(),float(set(re.findall(r'\d+',a))==set(re.findall(r'\d+',b)))]

def main():
 import pyarrow.parquet as pq
 sets={s:pq.read_table(ROOT/('data/raw/paws-'+f+'.parquet')).to_pylist() for s,f in [('train','train'),('dev','validation'),('test','test')]}
 seen={tuple(sorted((r['sentence1'],r['sentence2']))) for r in sets['train']}
 model=LogisticRegression(max_iter=500,class_weight='balanced',random_state=42)
 model.fit([features(r['sentence1'],r['sentence2']) for r in sets['train']],[int(r['label']) for r in sets['train']])
 report={'model':'lexical-logistic-baseline','production_approved':False,'train_count':len(sets['train']),'limitations':'Lexical baseline, not semantic understanding or answer correctness. English only. Not connected to rewards.'}
 for split in ['dev','test']:
  rows=[r for r in sets[split] if tuple(sorted((r['sentence1'],r['sentence2']))) not in seen]
  y=[int(r['label']) for r in rows];pred=model.predict([features(r['sentence1'],r['sentence2']) for r in rows])
  report[split]={'count':len(rows),'accuracy':accuracy_score(y,pred),'precision':precision_score(y,pred,zero_division=0),'recall':recall_score(y,pred,zero_division=0),'confusion_matrix':confusion_matrix(y,pred).tolist()}
 (ROOT/'models').mkdir(exist_ok=True);joblib.dump(model,ROOT/'models/similarity-baseline.joblib')
 (ROOT/'runs').mkdir(exist_ok=True);(ROOT/'runs/similarity-baseline.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps(report,indent=2))
if __name__=='__main__':main()
