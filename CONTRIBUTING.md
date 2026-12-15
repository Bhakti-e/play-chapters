# Work on Play Chapters

## Graphics only

Work on a branch from main. Use the existing Three.js and CSS tools before adding dependencies.

- UI: edit colors, typography, textures and spacing in src/style.css. Keep controls accessible and touch targets usable.
- 3D: src/world.js mixes art and logic. Limit edits to materials, lighting and decorative meshes. Preserve collisions, scale, note locations, interactions, camera behavior and hit detection.
- Leave the quiz, scoring, timers, rewards, training and server code unchanged. Do not edit generated gh-pages files.

Preview the live edition locally: run npm ci, then node scripts/pages.mjs and npx vite preview. Open the printed URL. Check desktop and mobile, inspect the first note, and confirm the timer and controls remain visible. Submit before/after screenshots and asset credits in a pull request.

## General workflow

1. Open an issue describing the change and claim a task to avoid duplicate work.
2. Fork the repo, or create a feature branch if you are an invited collaborator.
3. Run `npm ci`, `npm test`, and `npm run build`. Use Node 22+.
4. Submit a pull request with the problem, change, test results, and screenshots for visual changes.
5. Have another contributor review before merging. Never push secrets, learner PDFs, recordings, model weights or raw datasets.

## Visible credit
Use a commit email associated with your GitHub account (GitHub's private noreply address is fine). GitHub's Contributors view reflects qualifying commits on the default branch, not invitations alone. For pair work use a genuine `Co-authored-by` trailer with that person's consent. Do not invent contributors or duplicate commits to inflate counts.

The README links to the contributors graph; TEAM.md records agreed roles including testing/art/research work that may not generate commits.

## Owner: invite friends
Open repository Settings → Collaborators → Add people. Enter a friend's GitHub username and send the invitation; they must accept. Add only people you trust with write access. Others can fork and submit pull requests without direct access. A personal public repo cannot have private individual files: keep private services in a separate private repo and credentials in deployment environment variables.
