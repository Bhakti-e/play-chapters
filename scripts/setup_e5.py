"""Install only data files. Never execute code or load pickle from a mirror."""
from pathlib import Path
import hashlib, tarfile, tempfile, shutil, sys, urllib.request
root=Path(__file__).resolve().parents[1]/'training/models/e5'
url='https://www.kaggle.com/api/v1/models/shahriarislam6130/multilingual-e5-small-v2/PyTorch/default/1/download'
expected='1a55775f53449dac10a2bcbc312469fac40b96d53198c407081a831f81c98477'
names={'config.json','model.safetensors','tokenizer.json','tokenizer_config.json','sentencepiece.bpe.model','special_tokens_map.json'}
with tempfile.TemporaryDirectory() as temp:
    folder=Path(temp)
    if len(sys.argv)>1: archive=Path(sys.argv[1])
    else:
        archive=folder/'e5.tar.gz'
        urllib.request.urlretrieve(url,archive)
    with tarfile.open(archive,'r|*') as tar:
        for entry in tar:
            name=Path(entry.name).name
            if entry.isfile() and name in names and entry.size<500_000_000:
                with (folder/name).open('wb') as out: shutil.copyfileobj(tar.extractfile(entry),out)
    weights=folder/'model.safetensors'
    if not weights.exists() or hashlib.sha256(weights.read_bytes()).hexdigest()!=expected:
        raise SystemExit('Kaggle weights did not match the original E5 safetensors. No model installed.')
    if not all((folder/n).exists() for n in ('tokenizer.json','config.json')):raise SystemExit('Missing tokenizer or config.')
    root.mkdir(parents=True,exist_ok=True)
    for name in names:
        if (folder/name).exists():shutil.copyfile(folder/name,root/name)
    print('Installed verified multilingual E5 weights:',root)
