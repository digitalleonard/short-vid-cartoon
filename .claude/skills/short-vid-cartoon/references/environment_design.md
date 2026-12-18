# Environment design

20 built-in places: village, farm, forest, park, beach, street, city, market, shop, office, school, restaurant, hospital, living_room, bedroom, kitchen, factory, enchanted, ancient, throne_room. `environments all` draws them. `catalog` lists each one's marks, seats and objects.

```json
{ "id": "orchard", "preset": "farm", "light": "golden", "seed": 5,
  "colors": { "wall": "#e8c9a0" }, "sign": "FRESH FRUIT",
  "extras": [{ "prop": "mango_tree", "x": -2.6, "z": -2.6, "scale": 0.9 }],
  "remove": ["cow"], "marks": { "gate": { "x": 1.4, "z": -0.6, "yaw": -0.5 } } }
```

- **seed** changes small placement details. Same seed, same place: keep it for scenes that return.
- **extras** adds any prop from `catalog`. Keep the middle (x -1 to 1, z -0.5 to 1.5) clear for acting.
- **marks** names your own standing places.
- **colors** recolours walls and main surfaces.

## Make the place tell the story

1. Choose the nearest preset and add two or three things only this story would have.
2. Use three depths: something near an edge, the actors, something far away.
3. If a place returns later, change one thing: more trees, a new sign, evening light.
4. A place that does not exist as a preset (a boat deck, a moon base) is built from a near preset plus `remove` and `extras`. Say honestly when that is only an approximation. For a real new preset, add an entry to `ENVS` in `kit/environments/index.ts`, following its neighbours, and run `npm run typecheck`.

## Props

Scene props belong to the scene, not the place: `{ "id": "letter", "prop": "letter", "on": "desk" }`. Use `on` with an object of that place, or `x`/`z` for the ground, or `held_by`. `keys` change them over time: `{ "at": "grew", "dur": 0.8, "scale": 1.3 }`, or `"hide": true`.

Things people can hold: mango, seedling, coin, money, phone, book, letter, cup, bag, briefcase, box, hoe, watering_can, ball, flower, trophy, laptop.
