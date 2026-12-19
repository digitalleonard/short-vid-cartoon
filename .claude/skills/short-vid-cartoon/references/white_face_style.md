# The white-faced style

Simple round white faces, stick limbs, ink outlines and painted sets. Everyone shares one face, so hair, hat and clothes say who is who. It suits fast, funny or factual stories with one clear picture per sentence. `examples/free_coffee_tomorrow` is a full film in this style: read its `film/` folder before writing your first one.

The steps, approvals, voice, captions, mixing and video checks are the same as in the classic style. What differs is that the film is code instead of JSON files.

## Files

`new <name> --style white_face` creates `shorts/<name>/film/`:

| File | Holds | Locked by |
|---|---|---|
| `people.ts` | the cast, one export each | look |
| `places.ts` | the places, one export each | look |
| `props.ts` | props, each built once | nothing |
| `shots.ts` | every shot: time, camera, acting, sounds | storyboard |
| `film.ts`, `index.tsx` | wiring, leave as they are | nothing |

`catalog --style white_face` prints the outfits, hats, faces, places, props and sounds. Use only those names, or build your own as shown below. Projects must live in `shorts/` or `examples/`.

## People

```ts
export const owner = person({ outfit: "apron", color: "#2E8B6A", accent: "#F2B92E", hair: "#33241C", mustache: true, width: 1.14 });
```

Options: `outfit`, `color`, `accent`, `trousers`, `hair` (a colour, or `null` for bald), `hairVolume`, `ponytail`, `hat`, `hatColor`, `hatBand`, `width`, `size`, `mustache`, `skin`. Give each person a different main colour and silhouette. Two people who share a scene should never both need a close look to tell apart.

## Places

`room`, `street` and `field` take colours and words:

```ts
export const cafe = room({ counter: true, wall: "#F4CC74", board: ["COFFEE", "$3"] });
export const town = street({ sign: "OLD CAFE", wall: "#F4C661", night: false });
export const park = field({ sunset: true });
```

Metres, floor at y 0, camera in front at +z. With a counter, people stand behind it at `y: 0.1, z: 0`; its top is at y 0.695, z 0.5.

For anything else (a ship, a palace, an office) write your own function `(scene) => group`: make a `Builder`, add boxes, cylinders and balls with `flatPaint` or `paintedWood`, call `finish(root, A)`, add `sky()` and lights. Copy the shape of `field` in `kit/whiteface/places.ts`. Build it lazily inside the function, never at the top of the file.

## Props

Ready made: `k.sign(lines)`, `k.mark("?")`, `k.coin()`, `k.mug()`, `k.phone()`, `k.bag("$")`, `k.book()`, `k.box()`. Build others with `k.build((B) => …)` for solid things and `k.card(w, h, draw)` for flat drawings. Animals work the same way: a rat is a few balls, two ears and a tail. Every prop is hidden at the start of a frame; `Q.put(prop, position, rotation, size)` shows it.

## Shots

```ts
{ id: "sign", t: c.say("his") - 0.12, set: "town", note: "He holds up the sign",
  cam: [[0, 1.4, 3.8], [0, 1.28, 0], [0, 1.35, 3.1], [0, 1.22, 0]],
  sfx: [[c.say("tomorrow"), "ding", -3]],
  who: (T) => [[owner, { x: 0, face: faces(T, F.smile, [c.say("tomorrow"), F.smug]), hr: key(T, down(-1), [c.say("sign"), up(-1)]) }]],
  props: (T, Q, [o]) => Q.put(Q.sign, [0, 2.06, 0.16]) }
```

- **Time.** Take every time from the clock `c`: `c.say("rats", 2)` is when the second "rats" is said, `c.at(12)` and `c.after(12)` are the start and end of word 12. The first shot starts at 0. Start a shot about 0.1 s before its word.
- **Camera.** Position and target at the start, then at the end. Always let it drift a little. One person: 2.4 to 3.4 m away. Two or three: 3 to 4.4 m. Target height 1.0 to 1.3.
- **Acting.** `x, z, y, turn, headTurn, tilt, hop, face`, and hands `hr`, `hl` as `[side, height, forward]` from the feet. A hand reaches about 0.5 m. `key` moves a value, `faces` changes a face, `stroll` walks someone in, `bounce`, `jump` and `wave` add life, `pop` makes a prop appear.
- **Props in hands.** The third argument of `props` gives where each hand really is (`.R`, `.L`), in the order of `who`.
- **Speech.** `says: [[4, 9]]` moves that person's mouth on words 4 to 9. A narrator needs none.
- **Sound.** `[time, name, gain in dB, length]`. Ambience such as `room` or `birds` needs a length.

## Making it good

- One new picture per sentence, 1.5 to 3.5 seconds each. The picture shows the point, not just the person saying it.
- Put numbers and signs on big cards. Heads are at about 1.5 m, so a sign held up goes at y 2.06.
- Captions use the band from 67% to 76% of the height. Keep faces and the thing people must read above it.
- Keep faces and props within 0.7 m of the middle when the camera is 3 m away.
- Change a face on the word that causes it, then hold it.
- Never use `Math.random` or the date. Use `rnd(seed)`.

## Commands that behave differently

- `characters` draws the cast in a row. There is no single-character sheet.
- `storyboard` writes `storyboard.md` from the shots. There is no production sheet.
- `check` typechecks the film, then measures it: shot order, everyone in the picture, captions clear of faces, people not standing in each other, hands in reach, movement. It cannot see whether a prop covers a face or a sign, so open the contact sheet.
- `check --fix` does nothing here. Change the film and check again.
