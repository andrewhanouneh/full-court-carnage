# Console Port Blueprint: PlayStation 5, Xbox Series X|S, and Nintendo Switch

Full Court Carnage runs on the web with Three.js + WebGL2. **Sony PlayStation 5 does not allow wrapped HTML/WebGL titles**, and **ID@Xbox prefers native GDK builds** over WebView2 UWP.

## Recommended Engine Path: Godot 4 (MIT, $0 License) + W4 Games Console Middleware

- **One native port covers PS5, Xbox Series X|S, Switch, and native Steam/Steam Deck.**
- **Canonical data stays single-source:** run `npm run export:native` to regenerate `native/godot/data/game_data.json` directly from `src/weapons.js`, `src/clowns.js`, `src/arenas.js`, `src/tour.js`, `src/progdata.js`, `src/cosmetics.js`, and `src/eggs.js`.
- **Current vertical slice:** `native/godot/` (Forward+/Vulkan, 120Hz physics, DualSense + Xbox InputMap, Big Top court, shot meter, dunks, 5 core weapons, clown AI, haptics bridge).

## Platform Status & Next Steps (Owner Portal Steps)

| Platform | Tech Route | Fee / Terms | Status in Repo |
| --- | --- | --- | --- |
| Xbox Series X|S (Dev Mode test) | Existing UWP WebView2 (`platforms/xbox/`) | $19 one-time Partner Center (free via ID@Xbox) | Builds in CI (`FullCourtCarnage-xbox-uwp-x64.zip`) |
| Xbox Series X|S (Retail) | Godot 4 + W4 Games GDK export | Free to apply via ID@Xbox | Native vertical slice ready in `native/godot/` |
| PlayStation 5 | Godot 4 + W4 Games PS5 export | Sony Partners registration (loaner dev kits available) | Native vertical slice + DualSense hooks ready |
| Nintendo Switch | Godot 4 + W4 Games Switch export | Nintendo Developer Portal | Shared Godot 4 codebase |

## DualSense (PS5) & Xbox Controller Specification

- **Right-stick look:** deadzone `0.14`, response curve in `PlayerController.gd`, aiming assist tuned for controllers.
- **Rumble profiles (`HapticsBridge.gd`):** pistol crisp tap (`0.25/0.45`), SMG rapid pulse (`0.15/0.30`), shotgun/bazooka punch (`0.90/0.65`), railgun slam (`1.00/0.85`), dunk impact (`1.00/1.00`, 350ms).
- **PS5 DualSense Adaptive Triggers (W4 Games SDK hook):**
  - Pistol / Railgun: weapon-mode click resistance on R2 (start=2, end=6, strength=6).
  - Shotgun: heavy break trigger on R2 (start=1, end=5, strength=8).
  - Basketball Jump Shot: progressive tension tied to the green release window.
  - SMG: vibration pulse on R2 (freq=24Hz).
- **PS5 Controller Speaker:** route `honk`, `swish`, `whistle`, and `buzzer` to the DualSense speaker.
- **PS5 Activity Cards:** wire Quarter 1-4 Quick Resume, Weekly Challenge, and Boss Rush directly to game states.

## TRC / XR Certification Checklist

- **Age Rating (Teen/PEGI 12 SKU):** compile with `FCC_NO_GORE=true` (confetti only, gore toggle stripped from UI and settings). Zero paid random boxes.
- **Controller Disconnect:** automatic pause overlay on active pad loss (already enforced on web in `src/main.js` `onPadLost`).
- **TV Safe Margins:** 48px overscan margin on 1920x1080 HUD (`Hud.gd`).
- **Suspend / Resume:** flush local save/state on `NOTIFICATION_APPLICATION_PAUSED` and reconnect online room gracefully.
- **Cross-Platform Demo:** Free demo matches `src/edition.js` (Clown School, Big Top + Canyon, Tip Off, Zombies, 5 rotating weekly WhyWorld events, 4-player rooms, Morty cutscene).

## Partner Pitch Outline (Sony Partners / ID@Xbox)

- **Hook:** First-person shooter meets arcade basketball against killer clowns, featuring 1-8 player online co-op/versus, 17 courts, 22 Madness rules, and a rotating WhyWorld festival.
- **Playable Proof Today:** Live browser build at `https://whymania.com/play/`, confetti-only retail demo at `https://whymania.com/demo/`, and Godot 4 console vertical slice in `native/godot/`.
- **Monetization Integrity:** Free to play, with every court, mode and weapon included. Sales come only from named cosmetic packs at a plain price. Zero loot boxes, zero pay-to-win.

## Full Trophy & Achievement Mapping (65 Badges = 1000G + Platinum)

- **Platinum Trophy (PS5):** **Full Court Legend** (Unlock all 65 trophies.)
- **PS5 Grade Totals:** Gold 12, Silver 15, Bronze 38
- **Xbox Gamerscore Total:** **1000G**

| # | ID | Name | PS Grade | Xbox G | Unlock Condition |
| --- | --- | --- | --- | --- | --- |
| 1 | `nose1` | Nose Collector | Bronze | 10G | kills >= 25 (They are detachable.) |
| 2 | `nose2` | Red Nose Dealer | Silver | 15G | kills >= 250 (Wholesale only.) |
| 3 | `nose3` | Honk No More | Gold | 15G | kills >= 2000 (The silence is lovely.) |
| 4 | `nose4` | Last Laugh | Gold | 25G | kills >= 10000 (It was yours.) |
| 5 | `head1` | Eye Contact | Bronze | 10G | head >= 10 (Brief.) |
| 6 | `head2` | Hat Remover | Silver | 15G | head >= 150 (Heads not included.) |
| 7 | `head3` | Phrenologist | Gold | 15G | head >= 1000 (You know every bump.) |
| 8 | `types` | Bird Watcher | Bronze | 15G | kinds >= 6 (But clowns.) |
| 9 | `tidy` | Spring Clean | Bronze | 15G | bKills >= 50 (All in one go.) |
| 10 | `tidy2` | Deep Clean | Silver | 20G | bKills >= 120 (Even behind the bleachers.) |
| 11 | `nerve` | Steady Hands | Bronze | 15G | bHead >= 15 (Coffee was involved.) |
| 12 | `net1` | String Music | Bronze | 10G | makes >= 10 (First chair.) |
| 13 | `net2` | Bucket List | Silver | 15G | makes >= 200 (All ticked.) |
| 14 | `net3` | Net Profit | Gold | 15G | makes >= 1500 (File accordingly.) |
| 15 | `three1` | Arc Enemy | Bronze | 10G | threes >= 10 (The arc started it.) |
| 16 | `three2` | Third Degree | Silver | 15G | threes >= 150 (You have questions. It goes in.) |
| 17 | `three3` | Three Wise Balls | Gold | 20G | threes >= 700 (Bearing buckets.) |
| 18 | `perf1` | Good Timing | Bronze | 10G | perfect >= 5 (For once.) |
| 19 | `perf2` | Swiss Wrist | Bronze | 15G | perfect >= 100 (Accurate to the second.) |
| 20 | `perf3` | Metronome | Gold | 20G | perfect >= 600 (Tick. Swish. Tick.) |
| 21 | `perfg` | Ten Out Of Ten | Bronze | 15G | bPerfect >= 10 (The other judge is asleep.) |
| 22 | `dunk1` | Gravity Optional | Bronze | 10G | dunks >= 5 (Terms apply on landing.) |
| 23 | `dunk2` | Rim Service | Bronze | 15G | dunks >= 75 (With breakfast.) |
| 24 | `dunk3` | Demolition Permit | Gold | 20G | dunks >= 500 (Laminated.) |
| 25 | `post1` | Wrong Place | Bronze | 10G | dunkedOn >= 3 (Wrong time. Wrong shoes.) |
| 26 | `post2` | Human Ladder | Silver | 20G | dunkedOn >= 60 (Clown ladder.) |
| 27 | `deep1` | Long Story | Bronze | 15G | deep >= 10 (Goes in at the end.) |
| 28 | `deep2` | Satellite Office | Silver | 20G | deep >= 100 (Working remotely.) |
| 29 | `trick1` | On Purpose | Bronze | 10G | trick >= 3 (That is the official line.) |
| 30 | `trick2` | Geometry Crime | Silver | 20G | trick >= 75 (Angles have been hurt.) |
| 31 | `win1` | Winner, Technically | Bronze | 10G | wins >= 1 (It counts.) |
| 32 | `win2` | Bigger Shelf | Bronze | 15G | wins >= 10 (Then a bigger wall.) |
| 33 | `win3` | Boring Champion | Silver | 20G | wins >= 50 (Yawn. Another one.) |
| 34 | `pts` | Box Score Bully | Bronze | 15G | bPoints >= 60 (Leave some for the others.) |
| 35 | `full` | Clocked In | Bronze | 10G | quarters >= 10 (And stayed.) |
| 36 | `boss1` | Giggle Fit | Bronze | 15G | giggles >= 1 (He is not laughing now.) |
| 37 | `boss2` | Repeat Offender | Silver | 20G | giggles >= 10 (He asked for your autograph.) |
| 38 | `guns` | Full Cupboard | Bronze | 15G | guns >= 5 (It no longer closes.) |
| 39 | `pie` | Just Desserts | Bronze | 15G | g_launcher >= 50 (No fork required.) |
| 40 | `bench` | Off The Bench | Silver | 15G | g_pistol >= 200 (The starter pistol starts.) |
| 41 | `rail` | Shish Kebab | Bronze | 15G | g_rail >= 75 (Hold the onions.) |
| 42 | `dead1` | Light Sleeper | Bronze | 10G | undead >= 25 (Them, not you.) |
| 43 | `dead2` | Gravedigger, Reversed | Gold | 15G | undead >= 1200 (Back in. All of you.) |
| 44 | `rnd1` | Past Bedtime | Bronze | 10G | bestRound >= 5 (One more round.) |
| 45 | `rnd2` | Night Owl | Bronze | 15G | bestRound >= 10 (Hoot.) |
| 46 | `rnd3` | What Is Sleep | Gold | 25G | bestRound >= 20 (Please drink water.) |
| 47 | `zboss` | Dead Again | Bronze | 15G | undeadBoss >= 3 (Third time lucky.) |
| 48 | `perk` | Sampler Platter | Bronze | 15G | perkKinds >= 3 (Pickle first.) |
| 49 | `egg1` | Did Anyone Else See That | Bronze | 10G | eggs >= 1 (No. Just you.) |
| 50 | `egg2` | Expert Witness | Bronze | 15G | eggs >= 6 (The court is adjourned.) |
| 51 | `egg3` | Seen It All | Gold | 25G | eggs >= 12 (Every last absurdity.) |
| 52 | `sec` | Snoop | Bronze | 10G | secrets >= 1 (It was behind the thing.) |
| 53 | `strk` | Help Is A Goose | Bronze | 10G | streaks >= 5 (And the goose is help.) |
| 54 | `strk2` | Air Goose One | Silver | 20G | streaks >= 100 (Diplomatic plumage.) |
| 55 | `tok` | Piggy Bank | Silver | 15G | tokens >= 5000 (The pig is fine.) |
| 56 | `onl` | Good Sport | Bronze | 10G | online >= 1 (You said "good game". Probably.) |
| 57 | `pvp` | No Longer Friends | Bronze | 15G | pvp >= 25 (Dinner will be awkward.) |
| 58 | `rev` | Best Pal | Bronze | 15G | revives >= 15 (You carry snacks and people.) |
| 59 | `shop` | Retail Therapy | Bronze | 10G | bought >= 5 (You did not need the hat.) |
| 60 | `shop2` | Wardrobe Department | Silver | 20G | bought >= 40 (You needed the hat.) |
| 61 | `chal` | To Do List | Bronze | 15G | chal >= 15 (Done list.) |
| 62 | `chal2` | Overachiever | Silver | 20G | chal >= 100 (Your teacher cried.) |
| 63 | `lvl` | Quarter Century | Bronze | 15G | level >= 25 (And only one bad knee.) |
| 64 | `lvl2` | Triple Digits | Gold | 25G | level >= 100 (Now do it again.) |
| 65 | `pres` | Back To School | Gold | 25G | prestige >= 1 (Same desk.) |
