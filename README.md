# Short Vid Cartoon

A Claude Code skill that makes vertical 3D cartoon shorts. You type `/short-vid-cartoon`, answer a few questions, approve the story and the look, and get a 1080x1920 MP4 for TikTok, Reels or Shorts.

Everything is drawn by code (Three.js and Remotion) on your own computer. No image or video generator is involved, so a character looks the same in every scene because it is the same model.

## Two looks

![Four frames in the white-faced look](docs/white_face.jpg)

| | Classic 3D | White-faced |
|---|---|---|
| People | detailed faces, hair, hands with fingers | round white faces, stick limbs, ink outlines |
| Places | 20 ready-made | room, street and field to recolour, or build your own |
| Good for | stories with dialogue and emotion | fast, funny or true stories with a narrator |
| A film is | JSON files | a few short TypeScript files Claude writes |
| Example | `tobis_last_mango` | `free_coffee_tomorrow` |

Claude asks which one you want. From the command line, add `--style white_face` to `npm run new`.

## What you get in the classic look

- People with real faces: eyes, brows, noses, lips, hair, layered clothes, hands with fingers. 17 emotions.
- 20 places (village, farm, city, shop, school, hospital, castle hall and more) with ten light presets from morning to night.
- Walking, sitting, kneeling, throwing, giving, crying, laughing and about 25 gestures, timed to spoken words.

The white-faced look has 7 outfits, 8 hats, 13 faces and 10 kinds of prop, including signs and cards with your own words.

Both looks come with:

- Mouths that follow your recording when a character speaks.
- 44 sound effects and 7 music moods, all synthesised, so nothing to license.
- Optional captions, off by default.
- Checks that measure the animation before rendering and the video after.

## Install

You need [Node 20+](https://nodejs.org), Python 3.10 to 3.13 and ffmpeg (`brew install ffmpeg` on a Mac).

```bash
npm run setup
```

```bash
npm run install-skill -- --link
```

The first command downloads about 1 GB of free tools. The second makes `/short-vid-cartoon` work in every Claude Code session and points it at this folder. Without `--link`, the skill creates its own studio in `~/short-vid-cartoon` the first time you use it.

## Use it

Open Claude Code and type `/short-vid-cartoon`. You pick one of three:

1. Create a new script. You get ten ideas, then a full script sized to your length.
2. I already have audio. Your MP3 or WAV sets the timing and is never cut or reworded.
3. Continue an existing project.

Claude stops for your OK on the idea, the script, the storyboard, the look and the final video. The final render refuses to run until the storyboard and look are approved, and approved files are locked.

You bring the voice. The kit does not generate one. On a Mac it can make a rough computer voice for testing the timing, clearly marked as a placeholder.

## Try the examples

`examples/tobis_last_mango` is a 27 second story in the classic look. `examples/free_coffee_tomorrow` is a 30 second one in the white-faced look. Their placeholder voices are not in the repository, so make that first (Mac only). Swap in the other name to see the other look:

```bash
npm run voice -- tobis_last_mango --placeholder --lang en
```

```bash
npm run render:test -- tobis_last_mango
```

The video lands in `examples/tobis_last_mango/output/test.mp4`.

## Commands

| Command | Does |
|---|---|
| `npm run doctor` | check this computer |
| `npm run new -- my_story --title "My Story"` | start a project |
| `npm run new -- my_story --style white_face` | start one in the white-faced look |
| `npm run voice -- my_story ~/voice.mp3` | clean, transcribe and time a recording |
| `npm run storyboard -- my_story` | write the storyboard and production sheet |
| `npm run characters -- my_story` | picture of the cast |
| `npm run environments -- my_story` | picture of the places |
| `npm run sheet -- my_story` | contact sheet of every shot |
| `npm run still -- my_story --t 3.2` | one frame |
| `npm run check -- my_story` | measure the animation |
| `npm run fix -- my_story` | repair mechanical problems |
| `npm run render:test -- my_story` | small, quick version |
| `npm run render -- my_story` | final video |
| `npm run studio -- my_story` | live preview |
| `npm run status` | all projects and what is next |
| `npm run catalog` | every place, prop, action, emotion and effect; add `-- --style white_face` for that look |
| `npm run typecheck`, `npm test` | developer checks |

Size and frame rate are in `project.json`, or set them when you start: `npm run new -- my_story --width 720 --height 1280 --fps 30`. Add `--crf 14` to `render` for a bigger, cleaner file.

On an Apple M4 the 27 second example takes about 25 seconds as a test and about a minute at full size.

## Audio

One clear voice, little background noise, MP3 or WAV. Transcription runs locally with faster-whisper. The speech model (about 500 MB) downloads once, and after that no audio or text leaves your computer.

Mouth shapes are estimated from spelling, word timing and loudness. That looks right for a cartoon but is not exact. If you install [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync), the kit uses it and the mouths come from the sound itself.

## Limits

- Characters are human. In the classic look animals are background only; in the white-faced look Claude can build simple ones as props.
- It cannot tell voices apart in one recording. You say who speaks which lines.
- The effects and music are simple. Drop your own files into the project's `audio/` folder to replace them.
- The checks find broken things, not boring ones. Watch the test render.

More in [troubleshooting](.claude/skills/short-vid-cartoon/references/troubleshooting.md) and [how it works](docs/architecture.md).

## Licence

MIT. Built on [cartoon-shorts-kit](https://github.com/WinkLore/cartoon-shorts-kit) and work by Mr omi; see [NOTICE.md](NOTICE.md). Remotion needs a paid licence for larger companies.
