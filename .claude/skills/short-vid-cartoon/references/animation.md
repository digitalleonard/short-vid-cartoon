# Animation

Breathing, blinking, weight shifts, eye movement and looking at whoever speaks happen on their own. You add the acting.

## Actions

| Kind | Names |
|---|---|
| Body | walk, run (`to`), turn (`to`), sit (`seat`), stand, jump, fall, get_up, kneel |
| Props | pick_up, put_down (`to`), give (`to` a character), throw (`to`), eat (`gone: true` to finish it), drop, pour |
| Gestures | point, wave, think, cry, facepalm, shrug, cheer, clap, hands_on_hips, cross_arms, nod, shake_head, look (`target`), laugh, gasp, cower, present, reach, beckon, thumbs_up, fist_shake, heart, bow, work, hug_self, pray, idea |

`{ "do": "point", "target": "mama_ada", "at": "she-0.1", "dur": 1.2, "hand": "right" }`

Emotions: neutral, happy, excited, laughing, proud, love, sad, crying, angry, surprised, scared, confused, thinking, worried, determined, tired, smug. They change posture as well as the face.

## Making it feel alive

- **Eyes, then face, then hands.** `look` first, the emotion 0.1 s later, the gesture on the word.
- **Lead the word by about 0.1 s** (`"mango-0.1"`). Exactly on the word feels late.
- **Listeners act too.** A nod, crossed arms, a worry. Nobody waits for their turn.
- **One big thing at a time.** If someone cheers, others stay small.
- **Objects make acting easier.** Holding, giving and dropping read better than any gesture.
- **Use contrast.** A still, sad beat before a jump makes the jump bigger.

## Hands and objects

- A hand reaches about 0.5 m. Walk to the object first: `"to": "letter"` stops at the right distance.
- For things on the ground, `kneel` first.
- A hand that holds something is not used by gestures.
- Pouring water: hold a `watering_can`, use `pour`, and add the effect `{ "type": "water", "on": "can" }` for the same time.

To have someone already at a desk or table, put `"seat": "desk"` on the cast member instead of walking them there: the walk and sitting down take about 3 seconds.

Moves wait for each other. If a `walk` is still going when the next body action should start, the next one starts late and `check` says by how much. Feet are planted step by step, so never animate a slide yourself.
