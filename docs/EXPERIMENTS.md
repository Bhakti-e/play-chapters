# Initial experiments — 9 December 2026

These results are development baselines, not release approval. Neither trained model controls game rewards.

## Question generator

Fine-tuned Google's pretrained FLAN-T5-small for 100 optimizer steps, batch size 2, seed 42, on SQuAD training examples. This is a custom fine-tuned checkpoint, not a new foundation model trained from scratch. Training ran on the MSI laptop CPU.

A 16-example validation smoke check had loss **1.3756 before → 1.2680 after**. These examples are from one held-out article; this is too small and narrow to establish generalization. Some generated questions still ask about the wrong entity or date, so the checkpoint is **not approved for game use**. It needs broader evaluation and reviewed exam-domain data. The held-out test split has not been used to tune the generator.

## Answer-similarity baseline

Trained a logistic regression classifier with lexical overlap, bigram overlap, length, character similarity and number-match features on 49,401 PAWS-Wiki pairs. Official dev/test sets were kept separate; exact training-pair overlap was filtered out.

| Split | Examples | Accuracy | Paraphrase precision | Paraphrase recall |
| --- | ---: | ---: | ---: | ---: |
| Development | 8,000 | 71.05% | 65.76% | 72.08% |
| Test | 8,000 | 69.55% | 64.16% | 70.48% |

The test had **1,392 false positives**. That is unacceptable for granting rewards. This baseline demonstrates why word matching alone cannot safely grade answers. It does not evaluate answer completeness, chapter grounding, maths or speech recognition.

## Next research work

Build a teacher-reviewed chapter benchmark with correct paraphrases, missing reasoning, negation, numeric/unit changes and wrong-language answers. Fine-tune a semantic verifier, evaluate false reward rate and abstention, and compare with the existing Qwen verifier. Evaluate Hindi/Kannada on reserved IndicQA and independently reviewed exam chapters. Keep all checkpoints isolated until they meet agreed release criteria.
