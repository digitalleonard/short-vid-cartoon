# Quality control

```
check  →  read FAIL lines  →  fix the cause  →  check again  →  sheet, look at it  →  render --test  →  look  →  render
```

Never say a check passed unless the command printed PASS in this session. Never edit a report.

## What is measured

| Before rendering (`check`) | After rendering (`render`, `qa`) |
|---|---|
| project files and names | size, frame rate, H.264, frame count |
| character identity, scene by scene | black frames |
| missing or off-screen characters | one-frame flicker |
| missing props | sudden light changes |
| object position, hand contact | frozen picture |
| people passing through things | brightness on a phone |
| foot sliding | errors in the render log |
| nobody frozen | sound offset against the mix |
| camera in walls, hidden subjects | words on speech |
| mouth against loudness | loudness, peaks |
| caption timing and safe area | music under the voice |
| approved files unchanged | |

## Fixing

`check <name> --fix` repairs mechanical problems (a blocked camera, two people too close, an object in a table) and keeps a repair only if the number of failures drops. On an approved storyboard it only lists what it would change: ask the user, then add `--allow-approved`.

| Message | Usual cause |
|---|---|
| hand is N cm away | no `walk` to the object, or no `kneel` for the ground |
| overlaps | marks under 0.7 m apart, or a walk through furniture |
| outside the picture | shot too tight, or people too far apart |
| starts N s late | the action before it needs more time |
| hardly moves | give them an action |
| foot slides | a `dur` too short for the distance |
| no caption / does not match | run `analyze` again |

WARN means look at it and decide. FAIL means fix it. If the same FAIL survives three honest attempts, stop and tell the user what it is, what you tried and the options.

## Your own eyes

The checks cannot judge taste. Before each checkpoint open the pictures and ask:

- Do I understand the story with the sound off?
- Is the face readable at thumbnail size?
- Does anything poke through clothes or hair?
- Are two neighbouring shots too alike?

For the test video make a strip: `ffmpeg -i output/test.mp4 -vf "fps=2,scale=180:-1,tile=10x6" -frames:v 1 checks/strip.png`
