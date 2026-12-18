# Troubleshooting

Run `node scripts/svc.mjs doctor` first. Add `SVC_DEBUG=1` before a command for the full error.

| Problem | Fix |
|---|---|
| something MISSING in doctor | `npm run setup` |
| ffmpeg missing | Mac: `brew install ffmpeg`. Ubuntu: `sudo apt install ffmpeg`. Windows: `winget install ffmpeg` |
| Python too old or missing | install Python 3.10 to 3.13, then `npm run setup` |
| first transcription is slow | the speech model (about 500 MB for `small`) downloads once |
| wrong language | `voice <name> <file> --lang yo` (any Whisper language code) |
| many wrong words | `analyze <name> --model medium`, or put the correct text in `script.md` |
| render stops or WebGL context lost | close other heavy apps, `render <name> --concurrency 1` |
| render is slow | use `--test` while working; the final takes about 2 to 4 times the video's length on an Apple M4, longer on older machines |
| "Not approved yet" | correct behaviour: show the work, ask, then `approve` |
| "Changed since approval" | show the change and approve again, or undo it |
| Chrome download fails | Remotion needs its own headless Chrome once: `npx remotion browser ensure` |
| no placeholder voice | that option needs a Mac; ask for a recording |

## What this kit cannot do

- Create a human-sounding voice.
- Recognise who is speaking in a mixed recording.
- Phoneme-exact lips without Rhubarb.
- Animal, robot or creature heroes: characters are human. Chickens and cows are scenery.
- Photorealism, or characters holding arbitrary complicated objects.
- More than about five characters in one shot without slower renders.
