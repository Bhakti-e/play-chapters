# Data and model experiments

| Source | Purpose | License / attribution | Use |
| --- | --- | --- | --- |
| [SQuAD 2.0](https://rajpurkar.github.io/SQuAD-explorer/) — Rajpurkar, Jia, Liang et al. | Passage-grounded questions and unanswerable examples | CC BY-SA 4.0 | Answerable training rows converted to QG; article-separated validation; official dev reserved for test |
| [PAWS-Wiki Labeled Final](https://github.com/google-research-datasets/paws) — Zhang, Baldridge, He, Google | Hard paraphrase negatives (same words, different meaning) | Upstream LICENSE downloaded alongside data | Train/dev/test lexical baseline; not an answer grader |
| [IndicQA](https://huggingface.co/datasets/ai4bharat/IndicQA) — AI4Bharat | Hindi and Kannada context QA | CC BY 4.0 per dataset card | Evaluation only; do not train on these evaluation examples |
| [FLAN-T5-small](https://huggingface.co/google/flan-t5-small) — Google | Small pretrained foundation for QG fine-tuning | Apache 2.0 per model card | English pilot; not a model trained from scratch |

No user uploads are collected for training. Downloads live in ignored `training/data/`; models and local reports also stay ignored. The downloader records source URLs, sizes and SHA-256 hashes. Keep all applicable source licenses when redistributing derived material; do not assume this project's code license replaces dataset/model licenses.

Run `python training/download.py`, then `python training/prepare.py`.
For QG: install compatible PyTorch + transformers + sentencepiece and run `python training/train_qg.py --steps 100`.
For the baseline: install scikit-learn + joblib + pyarrow and run `python training/train_similarity.py`.

The 100-step run is a pipeline pilot, not full training. It compares validation loss and sample generations before/after. Loss is not factual correctness. PAWS binary paraphrase accuracy is not exam-answer accuracy. Neither experiment automatically replaces the live Qwen verifier.

Still needed: teacher-reviewed English/Hindi/Kannada chapter questions, plausible MCQ distractors, math reasoning and partial-answer rubrics, wrong-language answers, speech transcription errors and adversarial answers. Create train/validation/test splits by chapter before annotation. Review factual support, ambiguity, answerability and false reward rate on unseen chapters. Never use benchmarks as the user's syllabus.
