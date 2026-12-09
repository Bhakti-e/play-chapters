# Play Chapters

Missi Game: upload a chapter and explore a first-person survival world where verified answers earn supplies. Community development project, **not a finished public service**.

[Team and roles](TEAM.md) · [How to contribute](CONTRIBUTING.md) · [Contributor activity](https://github.com/Bhakti-e/play-chapters/graphs/contributors) · [Dataset research](docs/DATASETS.md) · [Measured experiments](docs/EXPERIMENTS.md)

## Start locally

Requires Node 22.13+, Ollama, and the `qwen2.5:7b` model.

```sh
npm ci
# Copy .env.example to .env using your file manager or shell.
ollama pull qwen2.5:7b
npm run server
# In another terminal:
npm run dev
```

Open the Vite HTTP address, not index.html through file://. With no AI backend, world inspection works but study rewards stay locked.

## Current behavior

- Procedural 3D first-person world, shelters, river, snow, zombies, desktop and mobile control code.
- Text PDF extraction; source evidence validation and independent model review.
- MCQ grading and reviewed typed/spoken transcripts; server-controlled timers and duplicate-reward prevention.
- Correct answers grant supplies. Wrong answers grant none. Uncertain grading permits retry.
- New: visible elapsed time during question preparation; full enemy/location/input reset on a new expedition.
- Own-model experiments are isolated from live reward decisions; see training scripts and dataset notes.

## Netlify

Connect this GitHub repo. Build command `npm run build`; publish directory `dist` (also configured in netlify.toml).

This deploys the game frontend only. **GitHub and the frontend deployment do not run the local Ollama process.** Host the Node API and model separately on an always-on service. Set `VITE_STUDY_API_URL` in Netlify to its actual HTTPS origin and rebuild. Set the backend `ALLOWED_ORIGINS` to the exact Netlify site origin. Run the backend with `HOST=0.0.0.0` only in an appropriately secured deployment. Never expose Ollama's port directly. Public launch still needs abuse limits, persistence, HTTPS, privacy/retention review and a live deployment test.

To embed in AVIGHNA, build and copy the contents of dist into `games/missi-game/`, keeping its homepage link. Use the same API environment configuration at build time.

## Verification and limits

The previous local integration check on a short English photosynthesis PDF generated two questions, accepted a correct answer, rejected a wrong answer and prevented a duplicate reward. Generation took about 127 seconds on CPU. That is not a general accuracy benchmark.

The microphone itself, Hindi/Kannada grading, scanned PDFs, math correctness and public hosting are not fully verified. Local Ollama mode currently supports text PDFs only (10,000 characters maximum); image/scanned-PDF OCR is unfinished. Spoken answers use browser speech recognition, not a custom speech model. No 100% accuracy claim.

Run `npm run build:standalone` for a single-file world preview (study AI still needs HTTP).

Run `npm test`, `npm run build`, and `python -m unittest discover -s training -p 'test_*.py'`. CI checks tests/build on pushes and pull requests.

## Privacy and collaboration

Public repository files are visible to everyone; there is no private folder inside a public repo. `.gitignore` excludes local secrets, datasets, weights, uploads and recordings; it is not encryption and cannot hide an already committed file. Share private service code separately if needed. Environment variable examples contain no credentials.
