# Pretty Worms — 3D Clash Arena

A zero-build, mobile-friendly 2D-navigation / 3D-visuals snakes clash arena game built with Vanilla ES Modules and Three.js.

## Features
- **3D Worms & Collectibles on a 2D Arena**: Glossy segmented 3D worms, 3D flowers, speckled eggs, distinct luminous worm-burst orbs, and glowing Speed (`1.6×`) & Power Surge (`2×` clash power) crystals.
- **Size-Based Clash Mechanics**: Longer / more powerful worms break smaller ones into colored burst orbs; clashing into a bigger worm ends your run (or triggers a 2.5s auto-respawn in 2P mode). Rival length badges appear only when worms come close.
- **50 Time-Limited Levels Across 10 Biomes**: Progress from *Sunlit Meadow* to *Starlight Cloudscape* and face each level's **Queen Clash** pass/fail showdown when the timer hits `0:00`.
- **1P & Local 2P Split-Screen + AI Bots**: Always maintains at least the level's minimum number of active worms by backfilling autonomous AI worms (all starting at length `5`).
- **Desktop & Mobile Touch Controls**:
  - **1-Player**: Touch & drag anywhere (floating virtual joystick), Mouse cursor, or `WASD` / `Arrow Keys`.
  - **2-Player Local**: Left-half touch or `WASD` for P1; Right-half touch, `Arrow Keys`, or right-half Mouse for P2.

## Run Locally
```bash
python3 -m http.server 8765
```
Then open:
- Game: `http://localhost:8765/`
- Unit tests: `http://localhost:8765/tests/test-runner.html`

## Deploy on GitHub Pages
This repository is preconfigured for GitHub Pages (zero build step, relative asset paths, `.nojekyll`, and a GitHub Actions workflow).

1. Create a GitHub repository and push this folder to the `main` branch:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Pretty Worms"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. On GitHub, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions** (or **Deploy from a branch** → `main` / `/ (root)`).
4. Once the workflow finishes, your game will be live at `https://<your-username>.github.io/<your-repo>/`.
