# Demonstration content and media credits

Nerfies and HyperNeRF are existing research by their respective authors. They are included solely as clearly labelled examples for the Capability-Aware website framework, not as Capability-Aware publications. The summaries are newly written short descriptions; the research, author lists, and original media are credited below.

## Nerfies

- Original website: https://nerfies.github.io/
- Authors: Keunhong Park, Utkarsh Sinha, Jonathan T. Barron, Sofien Bouaziz, Dan B Goldman, Steven M. Seitz, Ricardo Martin-Brualla.
- Paper: https://arxiv.org/abs/2011.12948 (ICCV 2021).
- Original website content license: [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), as stated on the original website.
- `assets/nerfies-teaser.mp4`: unmodified copy of https://nerfies.github.io/static/videos/teaser.mp4
- `assets/nerfies-start.jpg`: unmodified copy of https://nerfies.github.io/static/images/interpolate_start.jpg
- `assets/nerfies-end.jpg`: unmodified copy of https://nerfies.github.io/static/images/interpolate_end.jpg
- The copied assets retain CC BY-SA 4.0. Any adaptations of these assets must retain that license and attribution.
- Original presentation: https://www.youtube.com/watch?v=MrKrnHhk8IA

## HyperNeRF

- Original website: https://hypernerf.github.io/
- Authors: Keunhong Park, Utkarsh Sinha, Peter Hedman, Jonathan T. Barron, Sofien Bouaziz, Dan B Goldman, Ricardo Martin-Brualla, Steven M. Seitz.
- Paper: https://arxiv.org/abs/2106.13228 (ACM Transactions on Graphics, 2021).
- Figure and MP4 are embedded from the original website, not copied into this repository. Rights remain with their original owners.
- Architecture figure: https://hypernerf.github.io/static/figures/architecture.svg
- Result video: https://hypernerf.github.io/static/videos/espresso_rgb.mp4
- Original presentation: https://www.youtube.com/watch?v=qzgdE_ghkaI

## Site structure

The hub → project page → paper/code/video navigation is inspired by https://project-instinct.github.io/. The HTML, CSS, JavaScript, and page generator in this demo were independently written.

## BasicLoco videos

The seven homepage videos and their extracted preview frames in `assets/videos/tempoloco/` were provided by Hao Zhang from BasicLoco v3 for publication on this website. They are separate from the archived third-party demo media listed above.

The featured TempoLoco video (`assets/videos/tempoloco/tempoloco.mp4`) and its extracted cover were also supplied by Hao Zhang for the homepage.

## TempoLoco paper page

The three figures in `assets/papers/tempoloco/`, author information, abstract, and reported results were supplied in the authors' manuscript on October 10, 2026. The public preprint is available at https://arxiv.org/abs/2610.14753. Its identifier is displayed on the project page; no conference acceptance is claimed.

The TempoLoco compilation is also used on its standalone project page. Its published version carries `Hao Zhang | HaoZhangRobotics.github.io` in every frame, and its poster is extracted from the watermarked video. Original sources are preserved outside published output.

## Paper 2 demo

The simulation film `assets/videos/paper2/footholds-and-pose.mp4` and the two research figures in `assets/papers/paper2/` come from Hao Zhang’s foothold and body-pose project. The film runs at 1600 × 900 and 25 fps. The cover is a frame from the teacher replay. The method diagram uses colored arrows for the frozen policy and the correction target. The rightmost column of the overview figure reconstructs poses from two hardware logs.

The 16 featured simulations in `assets/videos/paper2/experiments/` come from this project. The same frozen student is used for stepping, pose tracking, combined commands and the plank comparison. Two supplemental low-beam films remove the arm and its attachments in simulation. Their physical model differs from the 16-condition benchmark. The speed comparison also includes a vision-based velocity controller that receives no stance command. The heading film has its own controller and evaluation. Older recordings remain in a separate archive.

The matched policy plots in 2/policy-data.js use simulated joint targets and sampled records of two earlier hardware trials from the same project. The training comparison uses a separate nine-student experiment.

The 66-second overview and ten full trials in `assets/videos/paper2/applications/` replay independent B2RM simulations from this project. These tasks use the Union3 leg policy with planned footholds and body poses. This policy differs from the student evaluated in the other gallery tabs. A separate controller operates the arm and gripper in the four manipulation trials. The long load is rigidly mounted, the ball moves freely, and inspection views show camera coverage only. Floor and wood textures are [Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02) and [Wood Table 001](https://polyhaven.com/a/wood_table_001) from Poly Haven, released under [CC0](https://polyhaven.com/license).
