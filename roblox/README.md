# Whymania Roblox Projects (Rojo v7)

Two turnkey, All-Ages / confetti-only Roblox experiences generated from the Whymania Productions game universe. Zero realistic weapons or harm effects.

## Projects

1. **`roblox/clown-hoops/`** (*Full Court Carnage: Confetti Edition*)
   - Procedural Big Top basketball court scaled from `CONTRACT.md` (1m = 3.57 studs)
   - Server-authoritative shooting arc, jump-shot timing meter, dunk detection, and 4-quarter loop
   - 5 confetti-safe gadgets (`PieLauncher`, `BasketballBazooka`, `RefereeChicken`, `LeafBlower`, `FoamMallet`)
   - Procedural clown waves (`MalletClown`, `UnicycleClown`, `BalloonClown`) + Quarter-4 `GiantRingmaster` boss
   - Center-court **WHY Button** triggering global server chaos (Moon Gravity, Giant Beach Ball, Rubber Duck Rain, Confetti Storm, Triple Espresso)
   - `MarketplaceService` GamePasses / Developer Products + `DataStoreService` persistence
   - Full Keyboard/Mouse, Xbox/PlayStation Gamepad, and Mobile Touch HUD

2. **`roblox/big-top-repo/`** (*Big Top Repo* — 1 to 4 player co-op circus hauling)
   - All 6 circus props from the web prototype (`Unicycle`, `RingmasterHat`, `TentPole`, `Cannon`, `GrandPiano`, `GrumpyElephant`)
   - Cooperative `RopeConstraint` hauling (extra players pulling heavy props increase haul speed)
   - Condition-damage bumps, peanut bribes for the Grumpy Elephant, collapsible roof flap on Tent Pole pull, and self-firing Cannon
   - 3 patrolling security clowns with horn-startle mechanic and itemized comedy receipt payout
   - `DataStoreService` career cash persistence

## Build with Rojo

Install [Rojo](https://rojo.space/) (or the Rojo Roblox Studio plugin), then run:

```bash
cd roblox/clown-hoops
rojo build -o clown-hoops.rbxl

cd ../big-top-repo
rojo build -o big-top-repo.rbxl
```

For live syncing during Studio edits:

```bash
rojo serve
```

## Creator Hub Publish Checklist

1. Open the built `.rbxl` file in Roblox Studio.
2. Save & Publish to Roblox (set **Genre: Sports / Comedy**, **Max Players: 8** for Clown Hoops, **4** for Big Top Repo).
3. In **Game Settings > Security**, enable **Enable Studio Access to API Services** so `DataStoreService` works in testing.
4. Create GamePasses and Developer Products in Creator Hub and replace every placeholder `0` ID in:
   - `roblox/clown-hoops/src/shared/Config.luau` (`Config.GamePasses`, `Config.DevProducts`)
   - `roblox/big-top-repo/src/shared/RepoItems.luau` (`RepoItems.GamePasses`)
5. Complete the **Experience Questionnaire** (Mild cartoon slapstick / confetti only -> **Minimal / Mild / All Ages**).
6. Run a **2-player Studio Local Server** test for both projects before clicking Publish.

## Automated Static Check

Run from repo root:

```bash
node scripts/verify-roblox.mjs
```
