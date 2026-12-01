# Gear & Bicycle Transmission Studio

**Sakura Atelier — The Mechanics Workshop**

Turn a crank, follow the chain, and see how a transmission trades torque for angular travel. The release contains a complete static application, its editable source, reproducible build, independent numerical tests, a browser integration suite, and verification evidence.

## Open the portable application

Double-click **portable/Gear-Bicycle-Transmission-Studio.html** in a modern desktop browser. This edition embeds the Three.js dependency, CSS, icons and scientific modules. It can open directly from the downloaded file. It omits service-worker installation. Some browsers restrict file-origin storage, so use CSV to keep a portable copy of observations.

## Open the prebuilt studio on Windows

1. Extract the entire release ZIP. Open the extracted Gear-Bicycle-Transmission-Studio folder in File Explorer.
2. Type `cmd` in the Explorer address bar and press Enter.
3. Start the local server.

```cmd
py -m http.server 8000 --bind 127.0.0.1 --directory dist
```

4. Open **http://localhost:8000/** in Chrome, Edge, Firefox, or Safari. Keep the CMD window open while using the local server. Press Ctrl+C to stop it.

On macOS or Linux, substitute `python3` for `py`. With Node.js 20 or later, `npm run preview` serves the prebuilt application on **http://localhost:8080/**. The production folder works without installing JavaScript dependencies. Opening index.html directly as a file bypasses the required HTTP module origin.

## First experiment

Select **Bicycle transmission**. Drag the drive-side pedal clockwise, or choose **Run motor**. Leave the front chainring at 32 teeth and the cadence at 90 RPM. Compare the 16-tooth and 32-tooth rear sprockets. Shifting stops the apparatus, fits the chain and restarts the turn and work counters. Click Run motor again. The target cadence and torque stay in place. The instruments show actual motion, so a stopped wheel reads zero RPM. The torque setting is the imposed quasi-static input.

| Rear sprocket | Wheel RPM | Road speed | Wheel torque at 24 N·m input |
| --- | ---: | ---: | ---: |
| 16 teeth | 180 | 22.68 km/h | 12 N·m |
| 32 teeth | 90 | 11.34 km/h | 24 N·m |

In **Compare bikes**, the two instruments can share cadence, crank torque, target road speed, or required wheel torque. Specify the complementary torque or cadence condition to calculate power too. Compare uses its own Run comparison control.

## Operate the laboratory

| Control | Action |
| --- | --- |
| Pedal or driver rim | Drag to turn. The drive pauses on release. The bicycle uses forward-only engaged drive. |
| Run motor / Pause | Run the apparatus at the set physical RPM, or stop at its present position. |
| One turn / 15° | Play exactly one new input revolution, or advance a single angular step. |
| Playback speed | Slow simulation time and animation together. The physical RPM setting stays the same. |
| Camera menu | Choose an inspection direction, a close-up, pitch geometry, an exploded assembly, or a vector diagram. |
| Drive settings | Change assumed efficiency and input torque. Gear benches also allow reverse rotation. The hill bench has rider mass and rolling resistance. |
| Learning depth | Reveal the model and detailed settings while keeping the apparatus and counters. |
| Field notes | Read the active exhibit, reveal an equation, or select one of eight optional guided experiments. |
| Telemetry | Read signed turns, tooth passages or chain travel, cumulative work, and power flow. Choose among five graphs. |
| Inspector | Select parts on the apparatus or in the list. Reveal construction lines, tooth markers, force arrows or an exploded assembly as applicable. |
| Classroom | Fullscreen, large text, simplified layout, visible instruments and equations, reduced motion, quality and optional garden petals. |
| Notebook | Capture an immutable trial with a note. Export all trials as CSV. Resetting a mechanism preserves the notebook. Clearing records has a session undo. |

Click or focus the apparatus, then use **Space** to run/pause, **R** for one turn, or **Right Arrow** to step. Buttons and selectors also work by keyboard. The app pauses when the browser tab is hidden. The incline exhibit is an illustrated steady-speed instrument. Its required-force and required-power values describe the selected climb even while its playback is paused.

## Edit, test, and rebuild

Requires Node.js 20+ and npm. The Three.js dependency is pinned to the local vendored package. A normal clean install and rebuild can run without network access.

```sh
npm ci --offline
npm test
npm run build
npm run preview
```

Production entry point: `dist/index.html`. The build writes an immutable revision directory and relative module paths. Rebuilding replaces dist. Edit the files at the project root or in src, then rebuild.

| Source | Responsibility |
| --- | --- |
| src/physics.js | Signed ratios, steady transmission, climb resistance, comparison constraints and integration of angular displacement, work and chain advance |
| src/gears.js | Tooth profile, meshing phase, shaft construction, annular markers and force overlays |
| src/chain.js, src/bicycle.js | Pitch geometry, constant-length tension solution, instanced roller chain, cassette, wheel and inspection assembly |
| src/render.js | Camera transforms, pointer-to-crank projection, selection and demand drawing |
| src/workshop.js | Procedural light environment, local textures, materials, shadows and garden |
| src/softwareRenderer.js, src/workshopBackdrop.js | CPU depth-buffered rendering of the same meshes with simplified lighting |
| src/diagrams.js | Lightweight bicycle comparisons, incline projection and vector instrument |
| src/app.js, src/learning.js, src/records.js | Controls, experiments, local records, graphs and exports |
| tools/build.mjs | Reproducible static release and coherent service-worker precache |
| tests/ | Node regression suite and standalone browser checks |
| evidence/ | Actual report, screenshots and machine-readable check results |

### Run the browser suite

From the extracted project folder, run `py -m http.server 8001 --bind 127.0.0.1` (or use python3). Open **http://localhost:8001/tests/browser.html** and choose **Run browser suite**. This opens dist inside a same-origin frame, manipulates its ordinary controls, profiles active bicycle rendering and checks cached assets. Run it in a fresh test profile or separate localhost port. It captures one clearly labeled test observation. Use Download results to retain the JSON report.

## GitHub Pages

Two deployment methods are included. Neither deploys when you open the package.

**Prebuilt deployment ZIP.** Extract the separate Pages ZIP into a repository root. Check that index.html, sw.js, the revision folder, icons, and .nojekyll are in the root. Commit and push the files. In repository Settings → Pages choose **Deploy from a branch**, select that branch and **/(root)**, and save. A project site uses the repository subpath.

**Full source repository.** Commit this full release folder's contents, including dist and .github/workflows, to your repository. Set Settings → Pages to **GitHub Actions**. Under Actions, run **Deploy the prebuilt studio** manually. After editing the source, rebuild and commit the updated dist before running the workflow. This project deliberately uses a manual deployment trigger.

### Offline use

The downloaded static build can run on a local HTTP server with the network disconnected. On an HTTPS site or localhost, the service worker precaches one complete release after the first successful visit. Leave the first visit online until caching completes. A cached origin can then reopen its studio offline as long as the browser retains site data. Browser privacy/storage settings can restrict this behavior. Observation records use browser-local storage on the same origin. CSV export is the portable copy.

### Scientific scope and verification

Read **docs/SCIENTIFIC-MODEL.md**, **evidence/VERIFICATION.md**, and **THIRD-PARTY-NOTICES.md**. Hardware-accelerated performance varies by device. No accounts, external fonts, analytics, external service requests or API keys are used.

The deployment instructions follow GitHub's current guides for [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) and [custom Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
