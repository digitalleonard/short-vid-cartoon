# Audio and lip sync

## The recording

MP3 or WAV (M4A, AAC, FLAC and OGG also work). One person close to the microphone in a quiet room is best. `voice` removes rumble, evens the level and reports clipping, background noise and long pauses. It never moves a word: timing in equals timing out.

## Reading the results

- **DIFFERENT**: the recording does not say what the script says. Show both, ask which is right. If the recording wins, change the script text with the user's yes and run `analyze`.
- **UNSURE**: heard with low confidence. Play safe: ask.
- Long pauses need a picture: a look, a step, a reveal.

`audio/timing.json` has `words` (number, start, end), `sentences`, `suggested_scenes`, `visemes` and `loud` (how loud, 60 times a second).

## Several speakers

Use `name: words` lines in `script.md`, or `dialogue` ranges in `project.json` when the user brings audio. The kit does not recognise voices by itself: work out speakers from the text, then ask. Only the speaker's mouth moves, and others look at them.

## How good is the lip sync?

- With [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) installed (free, optional), mouth shapes come from the sound itself.
- Without it they are estimated from spelling, inside each word's measured start and end, and opened by the measured loudness. It looks right for a cartoon. Do not call it phoneme-perfect.

The narrator has no mouth. To make a character tell the story, set `"narrator": "tobi"` in `project.json` and keep them on screen.

## Effects and music

`python audio/sound.py --list` prints the names: 44 effects, 9 backgrounds (wind, rain, waves, birds, crickets, city, market, room, machines) and 7 music moods (warm, playful, sad, tense, epic, mystery, afro). All are generated on this computer, so there is nothing to license. They are simple sounds. For a better one, put `mysound.wav` in the project's `audio/` folder and use `"sound": "mysound"`. For music: `"music": { "file": "track.mp3" }`. Only use music the user has the right to use.

- Put an effect on what we see: the bite, the thud, the door. Two or three per scene.
- Start a quiet background at 0 in each new place.

The mix lands at -14 LUFS with peaks under -1 dB. Music and background drop while someone talks and always stay at least 12 dB below the voice.
