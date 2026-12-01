# Transmission Studio release verification

Release 1.0.0 · 1 December 2026 · static revision db0b865a6648

## Outcome

27 Node tests and 16 browser checks passed. The final browser suite ran against the extracted GitHub Pages ZIP at the repository-style subpath /pages-extraction/. The production build loaded all requested styles and modules from that subpath. The final release ZIP was reopened and its prebuilt artifacts were compared against a clean offline rebuild.

## Evidence

| Evidence | Method and observation |
| --- | --- |
| Independent physics checks | Equal, reduction and overdrive pairs; idler cancellation; 1/6 compound train; both bicycle reference gears; 90% efficiency; accumulated work and dissipation; reversal; zero speed; invalid input; fixed-speed climb; partial and fully constrained comparisons. See unit-tests.txt. |
| Geometry checks | Sampled working flanks and common-module pitch spacings; phase over forward, reverse and long runs; two separated compound stages on one shaft; highlight transforms; 300 sampled engagement positions across the five prescribed gear pairs. No sampled flank crossings above the test tolerance. This is a discrete test. |
| Chain checks | All 24 indexed combinations closed the same 1.524 m loop. The suite checks projected pin spacing along 512 positions per configuration to a 0.041 mm bound and verifies the 12.7 mm pitch chord. |
| Timing checks | Identical numerical results after 100 simulated seconds at 30, 60, 120 and 144 analytic updates per second. Actual rendering throughput was measured separately. |
| GUI checks | Actual Chromium controls exercised motor drive, one-turn playback, shaft layouts, reverse direction, efficiency, classroom-depth changes, exploded/side cameras, keyboard steps, all four comparison constraints, paired power, hill torque/cadence tradeoff, notebook capture/reset/reload and a 390 px layout. See browser-results.json. |
| Direct manipulation | In the software-rendered bicycle view, dragging the visible drive-side pedal advanced the input counter to 0.26 revolutions and released at zero speed. |
| Energy comparison in the shipped build | At 90 RPM and 24 N·m, both bicycles read 226.19 W input and useful output. Selecting 32/32 versus 32/16 yielded 11.34 versus 22.68 km/h and 24 versus 12 N·m. |
| Offline caching | The final browser suite found an active worker and 21 scoped cache requests. A separate origin-unavailable test temporarily removed the previous revision's served directory. Reload and one full crank turn still worked, reporting two output turns and 0.406 m chain advance. See cached-reopen.txt. |
| Portable edition | The self-contained HTML loaded via HTTP and its input/output/chain telemetry changed during a one-turn command. The cloud browser restricts file URLs, so direct double-click launch in a desktop browser remains unverified. |
| Packaging | Clean extraction, offline npm ci, complete test rerun and build reproducibility checks are logged in clean-extraction.txt. The Pages archive has its actual index.html at the root. |

## Measured performance

Chrome 156 on Linux. Balanced preset, CPU software mesh renderer, garden petals off. Viewport 1316 × 700, active drawing buffer 920 × 392. Measurements were collected from 120 real animation-frame intervals during 90 RPM motor drive. Draw-call CPU timing excludes later browser compositing and frame delivery.

| Measurement | Result |
| --- | ---: |
| Sample duration | 23.995 s |
| Mean delivered frame rate | 5.00 FPS |
| Median delivered frame interval | 200.0 ms |
| 95th percentile frame interval | 200.1 ms |
| Maximum frame interval | 216.6 ms |
| Median software renderer call | 7.3 ms |
| 95th percentile software renderer call | 66.2 ms |
| Separate idle animation-frame baseline, 30 intervals | 36.74 FPS |

The remote software-rendered run fell short of interactive frame-rate targets. It supports mechanical verification but does not establish 60 FPS classroom performance. The GPU renderer was unavailable on this browser, which reported disabled WebGL when requesting a graphics context. Hardware-accelerated 60/120/144 Hz rendering, GPU material appearance, GPU context-loss restoration, real smart-panel touch and Safari/mobile installation remain unverified. Software drawing uses the original Three.js meshes and transforms with a simpler lighting model. Choose the vector diagram for lighter rendering.

## Screenshots

release-preview.jpg is the opening view from the extracted deployment ZIP. final-compound.jpg shows frozen exploded shaft inspection. final-geometry.jpg shows pitch-circle overlays. chain-contact.jpg shows the chain and selected rear sprocket at higher magnification. gear-reference.jpg shows the running 20/40 bench. hill-climb.jpg shows the incline instrument. fallback-running.jpg shows the vector instrument. Diagnostic images were captured during integration; the final preview is from the packaged revision. All images are browser captures.

## Scientific and product boundaries

The bicycle uses mean chain motion, indexed stationary shifts and an engaged rear hub. The freewheel is explained in inspection. The gear root and sprocket tooth profiles simplify manufacturing geometry. The hill exhibit is a steady-speed load calculation. Prescribed efficiency represents lumped dissipation. The comparisons and hill scene use lightweight vector drawings, and the workshop uses native ES modules with Three.js r160. Local records depend on browser storage availability.

The release includes the four requested exhibits. Optional rack-and-pinion and audio were omitted. The gear builder uses valid indexed shaft arrangements and size choices. Physical hardware checks and public hosting are outside this verification run.
