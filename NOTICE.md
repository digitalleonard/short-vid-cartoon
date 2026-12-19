# Notices

Short Vid Cartoon started from [cartoon-shorts-kit](https://github.com/WinkLore/cartoon-shorts-kit), which itself builds on work by Mr omi. Both are MIT licensed. Their licence texts are in [LICENSE-cartoon-shorts-kit](LICENSE-cartoon-shorts-kit) and [LICENSE-mr-omi](LICENSE-mr-omi) and must stay with any copy.

## Kept from cartoon-shorts-kit

| Here | What it is |
|---|---|
| `kit/legacy/` | the original white-faced rig, camera and materials; `kit/whiteface/` draws its characters with it |
| `examples/pirate_ship/` | the original example |
| `checkers/legacy/`, `checkers/flaw_scan.py` | the original checks |
| `audio/legacy/`, `audio/loudness.py`, `audio/sfxlib.py` | the original voice and mixing scripts; the new audio code uses `loudness.py` |
| `scripts/fetch_assets.mjs`, `docs/legacy/` | the original texture downloader and notes |

The classic look's characters, the places, lighting, acting, camera, scene format, new audio scripts, new checks, command line tool and skill were written for this project.

## Other software

- [Remotion](https://remotion.dev) has its own licence. It is free for individuals and small companies; larger companies need a paid one. Check https://remotion.dev/license before commercial use.
- three.js, React and esbuild: MIT.
- faster-whisper: MIT. The Whisper speech models are from OpenAI, MIT.
- numpy and scipy: BSD.
- ffmpeg is not included. You install it yourself, under its LGPL or GPL licence.
- Poly Haven textures for the original example: CC0, downloaded only if you ask for them.

Characters and places are original. Sound effects and music are calculated by `audio/sound.py`; no recordings are included. The examples' voices come from the speech built into macOS. They are placeholders, are not part of this repository and should not be published.
