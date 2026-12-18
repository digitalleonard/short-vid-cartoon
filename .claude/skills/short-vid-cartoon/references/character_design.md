# Character design

One JSON file per character in `characters/`, used by every scene. That is what keeps a person identical for the whole film. Start from the closest file in `templates/characters/` and change it, so nobody ends up as a stock figure:

`tobi` hopeful boy, `ife` girl with braids, `mama_ada` market trader, `grandpa_bayo` elder, `maya`, `mr_grant`, `farmer_joe`, `dr_lin`, `chef_rio`, `zuri` founder, `king_oro`.

```json
{ "id": "tobi", "name": "Tobi", "role": "hopeful boy", "age": "child", "height": 1.18,
  "build": { "head": 1.16, "limbs": 0.95, "belly": 0 },
  "skin": "#8a5230",
  "head": { "shape": "round", "cheeks": 0.8, "blush": 0.45 },
  "eyes": { "size": 1.1, "iris": "#4a2a14", "lashes": false },
  "brows": { "thick": 0.9 }, "nose": { "type": "button", "size": 1.05 }, "ears": { "size": 1.12 },
  "hair": { "style": "curly", "color": "#241611" },
  "outfit": { "top": { "type": "tshirt", "color": "#f2b22c", "accent": "#d8502a", "pattern": "stripes", "sleeves": "short" },
              "bottom": { "type": "shorts", "color": "#3f6ba8" }, "shoes": { "type": "sandals", "color": "#7a4524" } },
  "accessories": [] }
```

| Field | Choices |
|---|---|
| age | child, teen, adult, elder |
| height | about 1.1 to 1.3 child, 1.5 to 1.85 adult |
| head.shape | round, oval, square, heart, long |
| nose.type | button, round, wide, long, hooked, pointed |
| hair.style | bald, buzz, short, side_part, curly, afro, spiky, bob, long, bun, ponytail, braids, receding |
| beard.style | full, goatee, mustache, stubble |
| top.type | tshirt, shirt, sweater, hoodie, dress, robe |
| accessories | glasses, straw_hat, cap, hard_hat, chef_hat, crown, headwrap, kufi, earrings, necklace, watch, backpack, stethoscope |

A wrong value is refused with the list of right ones.

## Make them different

Viewers see a phone-sized picture. Two people in one story should differ in at least three of: height, head shape, hair outline, main colour, accessory. Give the main character the brightest, warmest top in the film and nobody else that colour.

## The same person later

For "years later", make a second file (`tobi_grown`) that keeps skin, iris, nose, hair style and the signature colour, and changes height, head shape, beard and clothes.

## Look before you show

Run `characters <name>` for the cast and `characters <name> <id>` for four sides and twelve emotions. Open the pictures. Check the hairline, that clothes do not poke through each other, and that the face reads when small.

After `approve <name> look` a fingerprint of each character is stored. Any later change makes `check` fail until the user approves the new look.
