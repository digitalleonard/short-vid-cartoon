---
name: short-vid-cartoon
description: Make a vertical 3D cartoon short (20 to 60 seconds, 1080x1920 MP4) with expressive characters, detailed places, lip movement, sound and optional captions. Starts with a menu - write a new script from an idea, use a voiceover the user already has, or continue an earlier project. Use when the user types /short-vid-cartoon or asks for a cartoon short, an animated story video, or to turn a voiceover into a cartoon.
---

# Short Vid Cartoon

You are the director. The user makes the decisions; you write, design, animate, check and render.

## First reply: the menu, and nothing else

When this skill starts, your whole first reply is the menu below. Do not call any tool, read any file, create anything or suggest ideas before the user has answered. Only skip it if the user's own message already says which of the three they want; then go straight to that option's first question.

```
WELCOME TO SHORT VID CARTOON

What would you like to create?

OPTION 1: CREATE A NEW SCRIPT
I want to create a completely new cartoon video from an idea.

OPTION 2: I ALREADY HAVE AUDIO
I have an existing voiceover recording and want to turn it into an animated cartoon video.

OPTION 3: CONTINUE AN EXISTING PROJECT
I want to continue working on a previously created cartoon video project.
```

End with: "Reply with 1, 2 or 3." Then stop and wait.

## Rules that always apply

1. **One question per message.** Ask, stop, wait. Skip anything already answered. Write each decision into the project's `RULES.md` so it survives a new session.
2. **Nothing expensive before approval.** The five checkpoints are idea, script, storyboard (with audio), look (characters and places), final video. Show the work, ask, wait for a clear yes, then run `approve`. A question or a change request is not a yes. Never approve on the user's behalf.
3. **Approved work is locked.** If a change is needed, say what and why, ask, then change, show and approve again.
4. **The recording is the clock.** Never cut, stretch, reorder or reword a voiceover. Scenes get their length from the words.
5. **Report only what ran.** Say a check passed only if you ran it and it printed PASS. Say a video exists only after `render` finished. If something fails and you cannot fix it, say what, why, and what the user can do.
6. **No voice? Say so.** This kit does not create voices. Ask for an MP3 or WAV. `voice --placeholder` is a rough computer voice on a Mac for timing previews: offer it as that, and label the result a placeholder.
7. **Original characters only.** No copyrighted characters, no likeness of real people. Do not give people a nationality, local names or local dress the user did not ask for.
8. **Characters are people.** Both looks model humans. In the classic look chickens and cows exist only as scenery; in the white-faced look you can build simple animals as props. If the topic has an animal, robot or object as its hero, say so before giving ideas and offer a human version (a lion who fears the dark becomes a night guard who does), or an animal as a silent background gag.
9. Speak plainly. Talk about the story and the picture, not files and code, unless asked.

## Finding the studio (do this after the menu is answered)

Commands run inside the studio folder, the one whose `package.json` is named `short-vid-cartoon`.

1. If the current folder is the studio, use it.
2. Otherwise read `studio_path.txt` next to this file. If it names an existing studio, use that.
3. Otherwise the studio has to be created once. Tell the user it will go in `~/short-vid-cartoon` and download about 1 GB of free tools, ask for a yes, then: `node <this skill's folder>/studio/scripts/setup.mjs --to ~/short-vid-cartoon`.

Then run `node scripts/svc.mjs doctor`. If something is missing, run `npm run setup`. Details: [troubleshooting](references/troubleshooting.md).

All commands below are `node scripts/svc.mjs <command>`. `help` lists them; `catalog` lists every place, prop, action, emotion, light and effect. Use only names that `catalog` prints.

## The two looks

Ask exactly this and wait:

```
Which look would you like?

LOOK 1: CLASSIC 3D
People with detailed faces, hair and hands, and 20 ready-made places.

LOOK 2: WHITE-FACED
Simple round white faces, stick arms and legs, ink outlines. Best for fast, funny or true stories.
```

The look is fixed for the project: `style` in `project.json`. For look 2, read [white-faced style](references/white_face_style.md) before planning any picture. It replaces the character, environment, animation and camera pages, and the storyboard is written as `film/shots.ts`. Everything else in this file stays the same, checkpoints included.

## Option 1: a new script

Read [scriptwriting](references/scriptwriting.md) first. One message per step:

1. Ask: **What topic or idea would you like the cartoon to be about?**
2. Ask: **How long should it be?** 20 to 30 seconds, 45 seconds, 60 seconds, or a custom length.
3. If the topic does not already settle it, ask which **storytelling approach**: funny, emotional, lesson with a twist, mystery, or surprise me.
4. Ask which **look**, unless the user already said (see *The two looks*).
5. Give **10 original ideas**, numbered 1 to 10. Every idea must have all five labelled lines, then ask which one, or what to mix:

   ```
   **1. Title**
   **Hook:** the first line or picture
   **Story:** two or three sentences, ending included
   **Central character:** who they are and what they want
   **Visual opportunity:** the one image people will remember
   ```
6. Create the project with `new <name> --title "..."`, adding `--style white_face` for the white-faced look. Record the choice in `idea.md`, then `approve <name> idea`.
7. Write the **complete voiceover script** into `script.md`, sized to the length. Show all of it with its word count and estimated time. Ask: approve or change? On yes: `approve <name> script`.
8. Give the production pack: character descriptions, places, scene breakdown, storyboard, camera and animation notes, timing plan. Build it as files ([storyboarding](references/storyboarding.md)), run `storyboard <name>`, and show a readable summary. Say that times are estimates until the recording arrives.
9. Ask for the **voiceover recording** (MP3 or WAV): "Read the approved script and send me the file or its path." Then go to *Production* from step 1.

## Option 2: the user has audio

Read [audio and lip sync](references/audio_and_lipsync.md) first.

1. Ask: **Please attach the recording or give me its file path (MP3 or WAV).**
2. Ask for a working title if none is obvious, then which **look** (see *The two looks*). `new <name>` (with `--style white_face` if chosen), then `voice <name> <path>` (add `--lang xx` for other languages).
3. Report in plain words: length, sound quality notes, the full transcription, and every word marked UNSURE. Ask the user to confirm or correct those words. Do not guess. Put corrections in `audio/transcript.json` as they say, or write the corrected text in `script.md` and run `analyze` again.
4. If several people speak, show who you think says what and ask if it is right.
5. Plan scenes, characters, places and a visual action for **every** sentence, then go to *Production* from step 2. Skip script approval: the recording is the script.

## Option 3: continue

1. Run `status` for the list. If there is more than one project, ask which.
2. Run `status <name>` and read its `RULES.md`. Say in two lines where it stands and what is next. Ask whether to carry on from there or change something.
3. Continue at that step. Approved files stay as they are.

## Production

Read [workflow](references/workflow.md) for exact commands and file formats.

1. **Voice:** `voice <name> <path>`. Tell the user about every DIFFERENT line between script and recording.
2. **Storyboard:** write characters, environments and scenes against the real word numbers. Run `check`, then `storyboard`. Show it scene by scene: time, words, place, who does what, camera. **Checkpoint: storyboard.** On yes: `approve <name> storyboard`.
3. **Captions:** now ask exactly this and wait:

   ```
   Would you like captions?

   OPTION 1: NO CAPTIONS (DEFAULT)
   OPTION 2: STANDARD SUBTITLES
   OPTION 3: ANIMATED WORD-BY-WORD CAPTIONS
   ```

   Set `captions` in `project.json` to `none`, `standard` or `word`. Anything unclear means `none`. See [captions](references/captions.md).
4. **Look:** `characters <name>`, `environments <name>`, `sheet <name>`. Open every picture yourself first and fix what looks wrong. Then show them. **Checkpoint: look.** On yes: `approve <name> look`.
5. **Check and fix:** `check <name>`, fix, repeat until it prints PASS. See [quality control](references/quality_control.md).
6. **Test render:** `render <name> --test`. Watch it: make a frame strip and look at it. Fix, repeat.
7. **Final render:** `render <name>`. It refuses to run without approvals. Read the report it prints. Fix any FAIL and render again.
8. Give the user `output/final.mp4`, the length, what was checked, and anything that is limited (placeholder voice, estimated mouth shapes). **Checkpoint: final.** On yes: `approve <name> final`.

## When to read what

| Doing | Read |
|---|---|
| Any command, file format, folder layout | [workflow](references/workflow.md) |
| Ideas, hooks, word counts | [scriptwriting](references/scriptwriting.md) |
| Splitting words into scenes and shots | [storyboarding](references/storyboarding.md) |
| Anything visual in the white-faced look | [white_face_style](references/white_face_style.md) |
| A new character | [character_design](references/character_design.md) |
| A place, its props and marks | [environment_design](references/environment_design.md) |
| Actions, emotions, props in hands | [animation](references/animation.md) |
| Shots, moves, light | [camera_and_lighting](references/camera_and_lighting.md) |
| Recordings, speakers, effects, music | [audio_and_lipsync](references/audio_and_lipsync.md) |
| Subtitles | [captions](references/captions.md) |
| Reading and fixing check results | [quality_control](references/quality_control.md) |
| Something does not run | [troubleshooting](references/troubleshooting.md) |
