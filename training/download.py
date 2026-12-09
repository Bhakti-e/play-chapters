"""Download attributed research data locally; never upload learner documents."""
from pathlib import Path
import hashlib, json, urllib.request
ROOT = Path(__file__).resolve().parent
SOURCES = {
 'squad-train.json': ('https://rajpurkar.github.io/SQuAD-explorer/dataset/train-v2.0.json','CC-BY-SA-4.0'),
 'squad-dev.json': ('https://rajpurkar.github.io/SQuAD-explorer/dataset/dev-v2.0.json','CC-BY-SA-4.0'),
 'paws-train.parquet': ('https://huggingface.co/datasets/google-research-datasets/paws/resolve/main/labeled_final/train-00000-of-00001.parquet','PAWS upstream license; see paws-LICENSE.txt'),
 'paws-validation.parquet': ('https://huggingface.co/datasets/google-research-datasets/paws/resolve/main/labeled_final/validation-00000-of-00001.parquet','PAWS upstream license; see paws-LICENSE.txt'),
 'paws-test.parquet': ('https://huggingface.co/datasets/google-research-datasets/paws/resolve/main/labeled_final/test-00000-of-00001.parquet','PAWS upstream license; see paws-LICENSE.txt'),
 'paws-LICENSE.txt': ('https://raw.githubusercontent.com/google-research-datasets/paws/master/LICENSE','Upstream license text'),
 'indicqa-hi.json': ('https://huggingface.co/datasets/ai4bharat/IndicQA/resolve/main/data/indicqa.hi.json','CC-BY-4.0'),
 'indicqa-kn.json': ('https://huggingface.co/datasets/ai4bharat/IndicQA/resolve/main/data/indicqa.kn.json','CC-BY-4.0'),
}
def main():
 dest=ROOT/'data'/'raw'; dest.mkdir(parents=True,exist_ok=True); manifest=[]
 for name,(url,license) in SOURCES.items():
  p=dest/name
  if not p.exists():
   request=urllib.request.Request(url,headers={'User-Agent':'PlayChapters-research/0.1'})
   with urllib.request.urlopen(request,timeout=120) as response: data=response.read()
   if name.endswith('.json'): json.loads(data)
   tmp=p.with_suffix(p.suffix+'.partial'); tmp.write_bytes(data); tmp.replace(p)
  data=p.read_bytes()
  manifest.append(dict(file=name,url=url,license=license,bytes=len(data),sha256=hashlib.sha256(data).hexdigest()))
  (ROOT/'data'/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
  print(name,len(data),'bytes',flush=True)
 (ROOT/'data'/'manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf8')
if __name__=='__main__': main()
