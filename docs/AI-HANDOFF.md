# Play Chapters | AI developer handoff

Start with a short, printed chapter you have permission to use. This setup runs locally; it does not require a paid API key.

## Reproduce the full stack

Use Node 22.13+ (tested on Node 24), Python 3.11, Git and [Ollama](https://ollama.com/). In a terminal in the cloned repository:

```sh
npm ci
ollama pull qwen2.5:7b
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
python -m pip install torch transformers==4.41.2 sentencepiece safetensors
python scripts/setup_e5.py
npm run check:e5
npm test
npm start
```

Keep the virtual environment active and Ollama running. Open http://127.0.0.1:8787 in a browser. Check /api/health for the selected retriever (configuration only). If Kaggle is unavailable, omit setup_e5 and check:e5: npm start uses keyword retrieval when no weights are installed. A broken E5 installation reports an error; set RETRIEVER=bm25 to explicitly use keyword search. If Python is installed under another command, set E5_PYTHON to the interpreter path.

## What happens to a chapter

1. server/read.js extracts native text with PDF.js. PNG/JPEG and PDF pages with fewer than 24 letters or digits use local Tesseract.js with the three pinned language packs. Low-confidence or nearly blank results stop preparation and identify the page. No remote OCR API.
2. server/retrieve.js splits each upload into 1,000-character overlapping passages. BM25 ranks passages against automatically extracted terms in up to six sections. With E5, scripts/semantic.py reranks up to four candidates per section using local embeddings. No external search or persistent vector database. Different students' uploads are never pooled.
3. server/index.js sends selected passages to Qwen. src/rules.js requires a quotation on the stated page. A second query using the question and expected answer retrieves supporting evidence on that page for model review. Only accepted questions reach the session.
4. server/verification.js checks typed or spoken transcripts twice; the same model can repeat mistakes. MCQs use the approved key. Browser speech services may process microphone audio. Server sessions use memory, expire, and do not train the models.

## Model sources

- [Kaggle multilingual E5 small v2](https://www.kaggle.com/models/shahriarislam6130/multilingual-e5-small-v2) version 1, compared to [intfloat/multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small). Only allowlisted data files are installed. The safetensors SHA-256 is pinned in setup_e5.py. No remote model code or pickle loading.
- Tesseract.js language packages eng/hin/kan (4.0.0_best_int) install from npm with the lockfile. Qwen2.5 7B is installed through Ollama. These are pretrained models. Model binaries are not part of Git.
- The earlier FLAN-T5 and PAWS experiments are separate; see [results](EXPERIMENTS.md). They do not grade student answers.

## First tasks for an AI contributor

Measure retrieval recall and incorrect reward rates on unseen, teacher-reviewed chapters in all three languages. Test blurry scans, math notation, negation, partial answers and speech transcription errors. Record only aggregate metrics and synthetic examples in public issues. Review CPU latency: Python currently loads E5 once per upload. Replace this with a persistent worker if needed.

Limits: 12 MB, 80 PDF pages, 12 OCR pages, 350,000 extracted characters. Only selected passages are covered. Mixed text/image pages with sufficient native text may miss diagrams. OCR confidence is not factual accuracy. Handwriting, formulas, multilingual grading and phone microphones still need validation. Use local testing only until public hosting and resource limits are ready.
