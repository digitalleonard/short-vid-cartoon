# Camera and lighting

## Shots

`type`: extreme_wide, wide, full, medium, close, extreme_close, over_shoulder (needs `over`), low, high, top.
`move`: static, push_in, pull_out, dolly_left, dolly_right, track, orbit_left, orbit_right, crane_up, crane_down, reveal (`from` a thing or place).

`{ "type": "medium", "on": ["tobi", "mama_ada"], "at": "eat-0.1", "move": "push_in", "angle": 20 }`

The camera finds its own distance, frames everyone in `on`, and avoids walls and furniture. Adjust with `angle` (degrees around the subject), `zoom` (above 1 is closer), `amount` (size of the move) and `offset` `[x, y, z]`.

| Moment | Try |
|---|---|
| Hook | medium, push_in on one face and one object |
| Two people | full with both, then over_shoulder |
| Walking | full, track |
| Realisation | close, push_in |
| Scale, success | wide, crane_up |
| Loneliness | wide, pull_out |
| Power, threat | low |
| Discovery | reveal, from the thing |

- One move per shot. Never push in twice in a row on one person.
- Keep people on the same side of the picture within a conversation.
- `medium` is already near in a vertical frame, because heads are big. Use `close` for feeling, not for habit.

## Light

Presets: morning, day, golden, overcast, dusk, night, interior_day, interior_evening, interior_night, fantasy. Set it on the place, or override it on one scene with `"light"`.

Every preset includes sun or key light, sky light, rim light, soft shadows, contact shadows, haze and surface shading. Lamps and torches switch on by themselves after dark.

Use light for the story: warm when things go well, overcast when they do not, dusk for endings. If the same place changes light, cross-fade so it reads as time passing; a hard cut is reported as a lighting jump.

## Effects

confetti, sparkle, rain, snow, dust, leaves, hearts, smoke, coins, water, question, exclaim, idea. One per scene is usually enough.
