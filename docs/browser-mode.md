# Browser edition
Run npm ci and node scripts/pages.mjs; publish only dist/ on a static site, with a trailing slash on the base URL. This edition needs no Ollama, API key or laptop server. The normal npm start path remains the separate server edition. Speech recognition can use an external browser speech service. Client-side scores are for practice, not trusted examinations.

## Training
Download https://rajpurkar.github.io/SQuAD-explorer/dataset/train-v1.1.json to training/data/train-v1.1.json and run node training/train-browser.mjs to regenerate src/rankers.json. Source: Rajpurkar et al., Stanford Question Answering Dataset v1.1, CC BY-SA 4.0 https://creativecommons.org/licenses/by-sa/4.0/. Derived weights shared under the same license. No uploaded student work is used for training.

Two logistic models learn which sentences contain answer spans and which words overlap them. Every tenth training article is held out, with every sixth negative token retained. The run measured ROC AUC 0.688 (9,805 sentences) and 0.715 (67,050 sampled tokens). This measures ranking, not educational accuracy. The dataset is English. Hindi and Kannada use the same features and are not separately validated.

Questions are extractive gap fills and integer-root linear equations. Incorrect options are other terms in the upload and may be ambiguous. The short-answer mode expects the printed term, not a paraphrase. The deterministic equation solver is restricted to clean text. Browser formats: PDF, DOCX body text, PNG and JPEG. Printed OCR depends on image quality. Legacy DOC and generative explanations need the server edition.
