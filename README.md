# Capability Aware

Live website: https://capability-aware.github.io/

A minimal academic showcase: Research Projects dropdown, centered title and author, dark link buttons, teaser video, project previews, a short abstract, and project links.

## Update content

- `featured-video.json`: main homepage video (currently TempoLoco).
- `links.json`: homepage black buttons. Fill the empty YouTube/Bilibili `url` values to activate them.
- `papers.json`: research page titles, paths, status, and content. The first paper has a standalone page at `/beyond-fixed-visual-history/`; `/paper1/` redirects there. Paper 2 lives at `/2/` with its demo showcase at `/2/demo/`; its paper is in preparation. Paper 3 lives at `/3/` and remains a placeholder. The old numbered paths have been removed.
- `scripts/build_site.py`: homepage text, link buttons, teaser, and project page content.
- `assets/site.css` and `assets/site.js`: shared layout and dropdown/carousel behavior.
- `projects.json`: archived Nerfies and HyperNeRF demonstration content. These are not Capability Aware publications.

The homepage features TempoLoco in the main player. The horizontal strip contains six BasicLoco real-world videos from `videos.json`, playing muted on a loop with native playback controls. Simulation is excluded from the strip. Videos for this work live under `assets/videos/tempoloco/`; Paper 2 demo videos live under `assets/videos/paper2/`.

The first research entry is **Beyond Fixed Visual History: Learning Motion-Adaptive Temporal Receptive Fields for Complex-Terrain Quadruped Locomotion**. Its standalone page presents the supplied manuscript and demonstration compilation; the public preprint is available as [arXiv:2610.14753](https://arxiv.org/abs/2610.14753), with direct PDF and arXiv links.

## First paper: TempoLoco preprint

The author order and affiliations, abstract, method summary, overview figure, and architecture figure are taken from the supplied manuscript. The TempoLoco compilation is embedded beneath the overview figure. The public page ends after Method Overview; standalone experiment tables, analysis/ablation content, and the BibTeX placeholder are omitted at the author’s request. The original manuscript and figures remain available in the author’s source files.

Edit the first entry in `papers.json` for future content updates. The Paper button links to the arXiv PDF and the arXiv button links to its abstract page. The status displays the public preprint identifier. Code remains marked as coming soon until a public repository is supplied. Figures live in `assets/papers/tempoloco/`. The published TempoLoco video has `Hao Zhang | HaoZhangRobotics.github.io` burned into every frame; the poster is extracted from that version. Original video and manuscript source files are preserved outside published output. Do not commit the manuscript ZIP or extracted LaTeX project.

The standalone layout follows the centered title, author block, resource buttons, teaser, and section structure of [Embrace Collisions](https://project-instinct.github.io/embrace-collisions/), using original HTML/CSS and no copied research media or text.

```sh
python3 scripts/build_site.py
python3 scripts/check_site.py
```

Commit the generated HTML together with source changes. GitHub Pages publishes `main` / repository root. No build dependencies are required.

## Project pages

Project pages currently live in subdirectories of this repository. They are not separate GitHub repositories. Replace placeholders with research content when ready.

The archived demos remain at `/demo-nerfies/` and `/demo-hypernerf/`. They can still be exported with `python3 scripts/export_project.py demo-nerfies` (or `demo-hypernerf`). Exports are written to the ignored `_export/` folder.

See [CREDITS.md](CREDITS.md) for demo media attribution. The simplified layout follows the academic showcase structure of [Project Instinct](https://project-instinct.github.io/), with original site code and placeholder content.

## Paper 2 · Footholds and body pose

`/2/` is a direct-link research preview. Keep `discoverable` false in `papers.json` and retain the robots directives. The site and repository are public. The homepage still uses the generic Paper 2 label.

Edit `templates/paper2.html`, `2/paper.css`, `2/paper.js` and `2/film.en.vtt`. The project title lives in the two preview fields of `papers.json`. Run `python3 scripts/build_site.py` and commit the generated `2/index.html`. Check chapter timings and captions if the video changes. `/2/#learning` replays the method at half speed and `/2/#walk` starts the 40-second comparison. The former gallery and `/2/demo/` cover earlier experiments.

## Paper 4 · When the Ground Gives Way

Edit the static paper page in `4/index.html`, the Chinese route browser in `4/demo/index.html`, and the 7 m comparison in `4/demo/compare.html`. These pages are intentionally outside the generated homepage and project menus. The URLs are public; noindex is not access control.

The figures and downloadable trajectory maps live in `assets/papers/paper4/`. MP4s and posters are shared from `assets/videos/paper4/`. All runs are simulations. Route times refer to goal acceptance in the 500 Hz logs, not MP4 duration. Run `python3 scripts/check_site.py` after editing.

### Paper 4 results and playback

The results at `/4/#results` use four terrain rows. Each row pairs an oblique SVG or top-view PNG with up to two independent players. The nav3 row has landmarks and two reserved slots. Add only verified runs there. Keep the figures and the video sources for each route tied to the same run.

`4/players.js` handles explicit group controls on the results and 7 m pages. The Chinese browser opens one inline player per selection. Check simultaneous playback of two routes, two close-ups, and all six runs after changes. Closing or seeking one should leave the rest playing.

The 11 web copies were encoded from the archived masters. Their combined size fell from 207.5 to 109.9 MB with the original dimensions, frame counts, frame rates and durations. They use H.264, yuv420p, fast start and up to two seconds between keyframes. Keep the masters separate and encode replacements from those original recordings. For a 20 fps complete run use the following command.

```sh
ffmpeg -i input.mp4 -map 0:v:0 -an -c:v libx264 -threads 5 -preset slow -crf 25 -maxrate 1100k -bufsize 2200k -g 40 -pix_fmt yuv420p -movflags +faststart output.mp4
```

For 50 fps runs use `-g 100 -maxrate 1380k -bufsize 2760k`. For the eight-second close-ups use `-crf 23 -g 40 -maxrate 1700k -bufsize 3400k`. Update the video URL version across the three pages together. Network speed and device decoding capacity still affect concurrent playback.

The Results player defaults to a compact encode for multi-video comparisons. Six compact copies total 36.25 MB. Use the quality selector to restore 1280 × 660 at the current playhead. The Chinese route browser, 7 m comparison and close-ups still use the 1280 × 660 files. Encode compact copies directly from the masters with the same frame rates and keyframe intervals, adding `-vf scale=768:396:flags=lanczos -crf 26` and using maxrate/bufsize 415k/830k at 20 fps or 560k/1120k at 50 fps.
