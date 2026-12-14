# Project sprite sheets

- `classes/`: class bodies (`... Classes (Male) - <Class>.png`) and heads per hair color
  (`... Heads (<Family>) - <Color>.png`). Head-fitting fixes: `classes/rig-overrides.json`.
- `monsters/`: monster sheets (`... Enemies - <Name>.png`). The frames of each pose are listed in
  `monsters/monsters.json`; a monster only shows up in the app once it has an entry there.
- `npcs/`: NPC sprites (`<name>.png`) and portraits (`<name>_portrait.png`). Displayed names:
  `npcs/npcs.json`.
- `backgrounds/`: 16:9 backgrounds for the scene menu. Name, floor band and ambient effects:
  `backgrounds/backgrounds.json`.

See the main README for details.

> Note: the files in this folder ship with the build. On a public Vercel deploy, anyone with the link
> can access them.
