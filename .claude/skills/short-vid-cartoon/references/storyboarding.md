# Storyboarding

Start from `audio/timing.json`: numbered words with times. `voice` also prints suggested scenes.

1. **Split into scenes** where place, time or goal changes. 2.5 to 7 seconds each.
2. **Write the purpose first.** If a scene has no purpose, merge it.
3. **Give each sentence an action** with an object or another person in it.
4. **Choose shots.** Change shot when the subject or the emotion changes, about every 1.5 to 3 seconds. Nothing under 0.5 seconds.
5. **Change size between neighbours.** Wide to medium, medium to close. Two medium shots of one person in a row look like a mistake.
6. **Plan the cut.** `cut` is the default. `crossfade` for time passing, `whip` for energy, `iris` or `dip` for a chapter, `slide` for "meanwhile".

## Placing people

- `left` and `right` are one metre apart: right for two people talking. `far_left` and `far_right` are 2.4 m apart, for groups or strangers.
- For a third person use coordinates at least 0.7 m from anyone, and a little behind (`z: -1`).
- Someone who leaves walks to `off_left` or `off_right`, with `exit` just after.
- Moments need room: `pick_up` and `put_down` touch the object 0.55 to 0.6 s after they start; `give` takes 0.6 s; walking covers about 1 to 1.4 m a second. Start the action early enough for the touch to land on the word.

## Before showing it to the user

- Every word is in a scene, and no scene repeats the one before it.
- Every character on screen has at least one action.
- The first frame alone makes you curious.
- The last shot answers the first one.
- `check` has no FAIL.

Show the user a table per scene in plain words, not the JSON.
