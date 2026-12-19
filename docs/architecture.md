# How it works

```
script.md + recording                     project.json, characters, environments, scenes
        │                                                 │
  audio/*.py: clean, transcribe, time                     │
        └────────────► audio/timing.json ───► kit/scene/compile.ts ───► one timeline
                                                                            │
                        ┌───────────────────────┬───────────────────────────┤
                 checkers/*.ts           scripts/docs.ts            kit/video (Remotion)
                 measure every frame     storyboard.md              draw every frame
                 in Node, no render      production_sheet.md               │
                                                                     MP4 ──► checkers/*.py
```

`kit/scene/stage.ts` builds a scene and can pose it at any time `t`. The renderer and the checks both use it, so a check measures exactly the picture you will get. Nothing depends on the previous frame and nothing is random without a seed, which is why frames can be rendered in any order and come out the same.

| Folder | Job |
|---|---|
| `kit/character` | character file → face, hair, clothes, skeleton |
| `kit/animation` | gestures, and the performer that plans steps, posture, hands and gaze |
| `kit/environments` | 20 places and about 90 props |
| `kit/lighting`, `kit/materials` | light presets, surface patterns |
| `kit/camera` | film words → camera position, keeping clear of walls |
| `kit/scene` | file format, compiler, stage, effects |
| `kit/video` | Remotion compositions, post-processing, captions |
| `kit/legacy` | the original kit, untouched apart from imports |
| `kit/whiteface` | the white-faced style: people, places, props, staging, renderer and its checks, on top of `kit/legacy` |

## The white-faced style

A project with `"style": "white_face"` keeps its film as code in `film/`. `kit/whiteface/node.ts` runs that code in Node and writes the same `checks/timeline.json`, so the mixer and the video checks are shared. `kit/whiteface/Film.tsx` draws it. Both call the same `shots` function with the same word clock.

New hat or outfit: `kit/whiteface/people.ts`. New stock place: `places.ts`. New prop: `props.ts`.

## Extending it

- New gesture: add an entry to `GESTURES` in `kit/animation/gestures.ts`.
- New prop: `PROPS` in `kit/environments/props.ts`; add it to `HAND_PROPS` if people can hold it.
- New place: `ENVS` in `kit/environments/index.ts`.
- New light: `LIGHTS` in `kit/lighting/index.ts`.
- New sound: `SFX` in `audio/sound.py`.

`catalog` picks all of these up. Run `npm run typecheck` and `npm test` afterwards.
