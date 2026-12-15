# Play Chapters

[Play now](https://bhakti-e.github.io/play-chapters/) · [Graphics contributors: start here](CONTRIBUTING.md#graphics-only) · [Browser edition and limitations](docs/browser-mode.md)

Missi Game: upload a chapter and explore a first-person survival world where verified answers earn supplies. Community development project, **not a finished public service**.

[Team and roles](TEAM.md) · [How to contribute](CONTRIBUTING.md) · [Contributor activity](https://github.com/Bhakti-e/play-chapters/graphs/contributors) · [Dataset research](docs/DATASETS.md) · [Measured experiments](docs/EXPERIMENTS.md)

## Start locally

**[AI developer setup and model sources](docs/AI-HANDOFF.md)** · [Experiment results](docs/EXPERIMENTS.md)

Install Node 22.13+ and Ollama. Run `npm ci`, `ollama pull qwen2.5:7b`, then `npm start`. Open http://127.0.0.1:8787. This serves the game and API together with local OCR and keyword retrieval. Follow the AI guide to add multilingual E5 reranking. Do not open index.html directly.

## Current behavior

- Procedural 3D first-person world, shelters, river, snow, zombies, desktop and mobile control code.
- Native and scanned PDFs, PNG/JPEG OCR, Word body text (.doc and .docx), per-upload BM25 retrieval, optional E5 reranking and a second review of cited passages.
- MCQ grading and reviewed typed/spoken transcripts; server-controlled timers and duplicate-reward prevention.
- Correct answers grant supplies. Wrong answers grant none. Uncertain grading permits retry.
- New: visible elapsed time during question preparation; full enemy/location/input reset on a new expedition.
- Own-model experiments are isolated from live reward decisions; see training scripts and dataset notes.

## Netlify

Connect this GitHub repo. Build command `npm run build`; publish directory `dist` (also configured in netlify.toml).

This deploys the game frontend only. **GitHub and the frontend deployment do not run the local Ollama process.** Host the Node API and model separately on an always-on service. Set `VITE_STUDY_API_URL` in Netlify to its actual HTTPS origin and rebuild. Set the backend `ALLOWED_ORIGINS` to the exact Netlify site origin. Run the backend with `HOST=0.0.0.0` only in an appropriately secured deployment. Never expose Ollama's port directly. Public launch still needs abuse limits, persistence, HTTPS, privacy/retention review and a live deployment test.

To embed in AVIGHNA, build and copy the contents of dist into `games/missi-game/`, keeping its homepage link. Use the same API environment configuration at build time.

## Verification and limits

Local smoke test: matching English photosynthesis PDF, DOCX and PNG files produced MCQs. Correct PDF and PNG choices earned supplies, a wrong DOCX choice earned nothing, and repeated submissions were rejected. Legacy DOC was not in this test. Question quality and latency vary. After preparation, select Enter Expedition and press E at the first note.

The microphone itself, Hindi/Kannada grading, scanned PDFs, math correctness and public hosting are not fully verified. OCR supports printed pages; recognition errors are possible, and only a selection of passages is used. Spoken answers use browser speech recognition, not a custom speech model. No 100% accuracy claim.

Run `npm run build:standalone` for a single-file world preview (study AI still needs HTTP).

Run `npm test`, `npm run build`, and `python -m unittest discover -s training -p 'test_*.py'`. CI checks tests/build on pushes and pull requests.

## Privacy and collaboration

Public repository files are visible to everyone; there is no private folder inside a public repo. `.gitignore` excludes local secrets, datasets, weights, uploads and recordings; it is not encryption and cannot hide an already committed file. Share private service code separately if needed. Environment variable examples contain no credentials.
