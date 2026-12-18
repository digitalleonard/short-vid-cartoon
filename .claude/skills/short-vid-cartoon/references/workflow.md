# Workflow: files and commands

A project is data. You write JSON; the kit turns it and the measured voice into one timeline. The checks, the storyboard and the renderer all read that same timeline.

```
shorts/<name>/
  project.json         settings, scene order, who speaks which words, approvals
  idea.md script.md    story
  RULES.md             decisions made with the user
  characters/*.json    one file per character, used by every scene
  environments/*.json  one file per place
  scenes/*.json        one file per scene
  storyboard.md production_sheet.md   generated: never edit by hand
  audio/               original, voice.wav, timing.json, mix.wav
  checks/              reports, contact sheets, stills
  output/              test.mp4, final.mp4
```

`examples/tobis_last_mango` is a complete project. Copy its patterns.

## Commands

| Command | What it does |
|---|---|
| `new <name> --title "..."` | start a project (`--width --height --fps` to change the format) |
| `voice <name> <file> [--lang en] [--model small]` | clean, transcribe, time every word. The script's words are used if `script.md` has a Voiceover section |
| `analyze <name>` | time the words again, for example with `--model medium` |
| `compile <name>` | check files, build the timeline |
| `storyboard <name>` | write the storyboard and production sheet |
| `characters <name> [id]` | picture of the cast, or every side and emotion of one |
| `environments <name>` or `all` | picture of the project's places, or all 20 presets |
| `still <name> --t 3.2` | one frame (`--scale 1` for full size) |
| `sheet <name> [--times 1,2,3]` | contact sheet of every shot |
| `check <name> [--fix]` | measure the animation; `--fix` applies safe repairs |
| `render <name> --test` | small version, about as long as the video itself |
| `render <name>` | final, then inspects the file |
| `qa <name>` | inspect an existing render again |
| `approve <name> <idea, script, storyboard, look or final>` | lock what the user approved |
| `status [name]` | where things stand |
| `studio <name>` | live preview to scrub through |

## project.json

```json
{ "id": "my_story", "title": "My Story", "width": 1080, "height": 1920, "fps": 30, "seed": 7,
  "captions": "none", "scenes": ["s1", "s2"],
  "dialogue": [{ "speaker": "tobi", "words": [5, 9] }],
  "music": { "mood": "playful", "gain_db": 0 }, "tail": 0.6 }
```

`dialogue` gives word ranges to characters; everything else belongs to the narrator. It is filled in automatically from `name: words` lines in `script.md`.

## A scene

```json
{ "id": "s2", "title": "He buries it", "purpose": "why this scene exists", "visual": "what we see",
  "words": [8, 15], "environment": "plot", "light": "day",
  "transition": { "type": "crossfade", "dur": 0.4 },
  "cast": [{ "character": "tobi", "start": "left", "face": "camera", "emotion": "worried",
             "emotions": [{ "at": "mango", "emotion": "love" }],
             "actions": [{ "do": "walk", "to": "center", "at": 0 },
                         { "do": "point", "target": "mama_ada", "at": "look-0.1", "dur": 1.2 }] }],
  "props": [{ "id": "mango", "prop": "mango", "held_by": "tobi" }],
  "shots": [{ "type": "full", "on": "tobi", "move": "track" },
            { "type": "medium", "on": "tobi", "at": "look-0.1", "move": "push_in" }],
  "fx": [{ "type": "sparkle", "at": "look", "on": "mango" }],
  "sfx": [{ "sound": "pop", "at": "look" }] }
```

Scenes must cover every word once, in order: `[0,7]`, `[8,15]`, and so on.

**Times** (`at`, `until`) are seconds from the scene's start, or a spoken word: `"mango"`, `"mango#2"` (second time it is said in this scene), `"mango-0.1"`, `"end-0.5"`. Prefer words: they stay correct when the recording changes.

**Places** (`start`, `to`, `face`, `target`, `on`) are a mark (`center`, `left`, `right`, `far_left`, `back`...), a seat, a character id, a prop id, `"camera"`, or `{ "x": 0.4, "z": -0.2 }` in metres. +x is screen right, +z is toward the camera.
