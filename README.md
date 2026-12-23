# Ragna Ultima — Battle Screen

A JRPG-style battle screen for **Fabula Ultima** tabletop sessions set in the world of **Ragnarok Online**.
The game master (GM) runs encounters from a control panel, and the players watch a synced "big screen"
(the *telão*), for example on a tablet.

The app's interface is in Brazilian Portuguese. Button names below are quoted as they appear in the
UI, with a translation where it helps.

## Running

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (rules, reducer, rigs, formation, sync)
npm run build    # production build (dist/)
```

Deploying on Vercel: import the repository. `vercel.json` already sets up Vite and `dist`. Routing uses
the URL hash (`#/telao`), so no rewrites are needed.

## Usage

1. **Encontros** (encounters, left): `+ Novo` opens the scene menu, where you set a name and pick a
   background. **Editar cena** (in the inspector) reopens the same menu.
2. **Library** (left): hero and monster sheets. `+` adds a sheet to the active encounter, `✎` edits it.
3. **Stage** (center): click a unit to select it. The selected unit is marked with ▶ in the status
   window, on the player screen too.
4. **Inspector** (right):
   - rounds;
   - **PV/PM inimigo visível**, which shows the enemies' HP and MP (numbers and bars) on the player
     screen, for example after the *Study* action;
   - HP/MP/IP damage and healing;
   - statuses: Dazed, Enraged, Poisoned, Shaken, Slow, Weak;
   - "already acted" and "hidden" (for ambushes).

   Type a value and press **Enter** to deal that much HP damage.
5. **Abrir telão dos jogadores** opens the player screen (`#/telao`) in a separate window, already
   synced with the GM panel.

Heroes carry their state between encounters: HP, MP, IP and conditions belong to the character
(the hero sheet), so damage taken in one encounter is still there in the next, and a hero added to a
new encounter arrives as they are. **Restaurar tudo** restores them everywhere. Monsters stay
independent in each encounter, and "already acted" is per encounter.

Built-in Fabula Ultima rules: **Crisis** at HP ≤ half, KO at 0 HP, IP only for heroes, and repeated
enemies get a letter suffix (Esporo A, Esporo B…).

On the player screen, **⚔ Atacar** (attack) and **✦ Magia** (spell) in the unit controls play the
matching animation. Losing HP plays the "hurt" pose, and 0 HP shows the KO frame.

### Player screen on another device (Supabase)

If the `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables are set (on Vercel, and in
`.env.local` for local development), the GM can run the game from one device while the player screen
runs on another:

1. In the GM panel (for example on a phone), the **Telão** box shows a room code (e.g. `K7Q2-M9XP`) and
   an **Enviar link do telão** button. It opens the phone's share sheet, or copies the link on a
   computer.
2. On the tablet, open the link, or go to `/#/telao` and type the code. The tablet remembers the room.
3. Every change made by the GM reaches the player screen in real time. If the connection drops, the
   player screen shows a notice, reconnects on its own and fetches the current state.
   **Nova sala** (new room) generates a new code.

Only the active encounter goes to the cloud (table `rooms`, one row per room). Sheets and encounters
stay stored on the GM's device. Without the variables, the player screen only syncs with another
tab/window of the same browser. SQL for the table:

```sql
create table public.rooms (id text primary key, state jsonb not null, updated_at timestamptz not null default now());
alter table public.rooms enable row level security;
create policy "ler salas" on public.rooms for select to anon using (true);
create policy "criar salas" on public.rooms for insert to anon with check (true);
create policy "atualizar salas" on public.rooms for update to anon using (true) with check (true);
alter publication supabase_realtime add table public.rooms;
```

Anyone who knows the code can see (and, technically, change) the room. Supabase's free plan pauses
projects after 7 days without use. If the player screen stops connecting, restore the project in the
Supabase dashboard.

### Screen sizes

The GM panel adapts to the device:

| Width | Layout |
|---|---|
| ≥ 1440 px (desktop) | three columns: library, scene, inspector |
| 901–1439 px (tablet in landscape, laptops) | scene with the library below it on the left, inspector on the right; each column scrolls on its own and the scene stays visible |
| ≤ 900 px (tablet in portrait, phones) | one column; the scene stays pinned to the top while the panels scroll below it |

The selected unit's controls always sit at the top of the inspector, and selecting a unit scrolls
straight to them. On phones, dialogs take up the whole screen.

### Player screen on a tablet (iPad)

The player screen (`#/telao`) is designed for an iPad (4:3 display).

- **Layout:** on screens taller than 16:9, the scene takes the full width and the status window moves
  below it instead of covering the floor.
- **Sizing:** the scene shrinks just enough for the status window to fit, based on the number of heroes.
- **Fullscreen:** to hide Safari's toolbar, open the room link and use
  **Share → Add to Home Screen**. The shortcut opens straight into that room, in fullscreen. The ⛶
  button at the top also tries to go fullscreen.

## Characters (class + hair)

The sheets in `sprite-bank/classes/` are assembled in layers:

- `... Classes (<Variant>) - <Class>.png` is the class **body** (e.g. `Classes (Male) - Knight.png`).
- `... Heads (<Family>) - <Color>.png` holds the **heads**: each row is a hairstyle, each file a hair color.

In the sheet editor, heroes are built by picking a class, head set, hair color and hairstyle, with a
preview of every pose. New classes, colors or sets (e.g. `Heads (Female) - Blue.png`) show up
automatically, as long as they follow the naming pattern.

The sheets have no fixed grid, so the app slices them automatically (transparent bands and columns)
and finds the poses using the conventions of RO sprite sheets:

| Pose | Source |
|---|---|
| Battle stance (looped) | group of 5–8 near-identical standing frames (swaying), on row 6 |
| Attack | front-facing group of 4–9 frames with the most movement (row 4 preferred) |
| Hurt / KO | last group of rows 0–2 that ends with the body lying down |
| Spell | battle stance + aura |

Front- and back-facing frames are told apart by color, compared with the front and back idle frames.

The sheets have no attachment points, so the **neck is tracked frame by frame**:

- The neck/collar area of the battle stance becomes a template, searched for in each frame near its
  previous position. This keeps the head on the body even when arms or weapons rise above it.
- The starting point is the neck stub, found by skin color, since shoulder pads and hoods can sit higher.
- On the KO frame, the neck is the topmost point of the lying body. Skin color does not work there,
  because pinkish clothes pass the test.

Between hairstyles in the head sheets only the hair changes; the face is identical. Each hairstyle is
aligned to the first one by comparing face pixels, so long hair does not shift the head.

Per-class fixes live in `sprite-bank/classes/rig-overrides.json`. Values are in sheet pixels, and a
negative `x` moves the head left (forward):

| Field | Effect |
|---|---|
| `ready` / `attack` | pick the frame group (`row`, `group`; without them the automatic choice is used); `flip` mirrors it |
| `neckOffset` | moves the head in the standing poses |
| `attackNeckOffset` | extra offset for the attack only |
| `attackFrameOffsets` | extra offset per attack frame, in animation order |
| `hurtNeckOffset` | extra offset for the hurt pose |
| `deadHeadOffset` | center of the lying head on the KO frame, relative to the neck (default 2, -4), shared by every color and hairstyle |

## Monsters

Enemies use the fixed sheets in `sprite-bank/monsters/` (`... Enemies - <Name>.png`). In the sheet
editor, set **Lado** (side) to **Inimigo** (enemy) and pick the monster from the grid, which previews its
poses. A new sheet takes the monster's Portuguese name.

Monster sheets mix labels, arrows, effects and several facing directions, so the frames of each pose
are listed in `sprite-bank/monsters/monsters.json`. Only the front-facing direction is used.

| Field | Meaning |
|---|---|
| `label` | displayed name |
| `idle` | idle frames, looped (`idleFps`) |
| `attack` | attack frames, played once (`attackFps`) |
| `hurt` / `dead` | hurt frame / KO frame |
| `x`, `y`, `w`, `h` | frame rectangle on the sheet |
| `ax`, `ay` | anchor point (feet/base) on the sheet; every frame is drawn with it in the same spot |

If a frame "jumps", adjust its `ax`/`ay`. To add a monster, drop its sheet into the folder and add an
entry with the same name as the file.

On KO, the enemy shows its death frame and then fades out on the player screen. With
**PV/PM inimigo visível** turned on, each monster shows its HP and MP (numbers and bars) under its name.
The GM panel shows the same labels as the player screen; the full numbers are always in the inspector.

Units have no name labels in the scene; names live in the status window. The unit the GM selects
(in the scene or in the combatant list) is marked there with a blinking ▶ cursor and a highlight, on
the GM panel and on the player screen alike, like the active turn or target in classic JRPGs.

HP/MP boxes and status badges are drawn on a layer above every sprite, so a unit in front never hides them.
On wide screens, where the status window sits over the bottom of the scene, the usable floor ends
above it (measured live), so feet and labels never end up under the window. When the enemies' HP/MP
is visible, their lanes are spaced further apart so the boxes do not touch.

The Ragnarok Online sprites are not part of the repository. The files in these folders are yours, and
they ship with the build/deploy.

## NPCs

NPCs live in `sprite-bank/npcs/`: `<name>.png` is the in-scene sprite (facing left/front, like RO
sprites) and `<name>_portrait.png` is the portrait. `sprite-bank/npcs/npcs.json` can set the displayed
name (`{ "lime": { "label": "Lime" } }`) and `portraitScale`, a multiplier for the portrait size on the
player screen (default 1). Use it when a portrait has more empty space around the character than the
others, so every character shows at the same size; anything taller than the scene is cut at the top.

In the GM panel, the **NPCs** box lists them:

- **+ Cena** places the NPC in the current scene, standing in the middle of the floor, between the two
  groups. Click it again to take the NPC out.
- **Retrato** opens the NPC's portrait on the player screen, like a game dialogue window without the
  text box: it slides in from the left over a slightly darkened scene. **Fechar retrato** closes it.
  In the GM panel you can also click the NPC in the scene, or the portrait itself, to toggle it.

Only one portrait is open at a time. Taking the NPC out of the scene also closes its portrait.

## Backgrounds

Backgrounds live in `sprite-bank/backgrounds/` (PNG, JPG or WebP, 16:9) and appear in the scene menu
automatically. In `sprite-bank/backgrounds/backgrounds.json`, each file can have:

| Field | Meaning |
|---|---|
| `label` | displayed name |
| `floorTop` / `floorBottom` | the floor band where units stand, as a fraction of the image height |
| `lights` | animated lights: `flicker` (lanterns, flames) or `wisp` (will-o'-wisps that pulse and float), with position, size and color |
| `mists` | bands of mist that drift slowly |

The effects are pure CSS, drawn behind the units, and turned off when the system's "reduce motion"
setting is on.

The scene is always 16:9 and fits the window, with black bars if space is left over. Sprites, names
and windows scale with the scene height (1 sprite pixel = 1/450 of the height), so proportions match
on the GM panel and on the player screen. Enemies stand on the left and heroes on the right, spread
from back to front in a zigzag of up to 3 lanes, slightly smaller toward the back.

## Architecture

```
src/
  domain/      Fabula Ultima types and pure rules
  store/       pure reducer + minimal store (useSyncExternalStore), persistence and cross-tab sync
  sync/        cloud room (Supabase): room code, GM publishing, real-time listening on the player screen
  lib/         localStorage, ids, shared animation clock
  hooks/       poses, damage popups
  components/
    battle/    stage, units, FF-style status window
    gm/        library, encounters, GM controls, character/monster/scene editors
    ui/        Button, Modal (<dialog>), Meter
  avatar/      layered characters: catalog from file names, slicing, poses, canvas
  scene/       backgrounds (folder + backgrounds.json), ambient effects, unit formation on the floor
  monster/     monsters: catalog (sheets + monsters.json), canvas with a fixed anchor point
  views/       GMView (game master) and PlayerScreen (player screen)
```

- A single state tree in a pure reducer, tested with Vitest.
- Components subscribe only to the slice of state they use; units are `memo`.
- Animations run on canvas with one shared clock, so React does not re-render per frame.
- Persistence in `localStorage`, debounced.
