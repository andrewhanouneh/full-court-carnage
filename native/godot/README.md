# Full Court Carnage - Godot 4 Native Vertical Slice

Console-ready native port vertical slice targeting **PlayStation 5**, **Xbox Series X|S**, **Nintendo Switch**, and **Steam Native**, built with **Godot 4.3+ Forward+ (Vulkan / D3D12)**.

## What is included

- `project.godot`: Forward+ renderer, ACES Filmic environment, 1920x1080 viewport, 120Hz physics tick, full DualSense + Xbox Series X|S + Keyboard/Mouse `InputMap`.
- `data/game_data.json`: Canonical tuning exported directly from the web repo via `npm run export:native` (15 weapons, 15 clown types, 17 arenas, 65 Trophy/Achievement mappings summing to `1000G`, 143 cosmetics, 12 cutscenes).
- `scenes/Main.tscn` & `scenes/BigTopArena.tscn`: Procedural Big Top court (`16m x 30m`, rims at `y=3.05, z=±13.2`), glowing backboards, trampolines, spawn markers, ACES Filmic + bloom lighting.
- `scripts/`: `GameData.gd`, `GameManager.gd`, `PlayerController.gd`, `Basketball.gd`, `WeaponSystem.gd`, `ClownAI.gd`, `HapticsBridge.gd`, `Hud.gd`.

## Open & Run

1. Install [Godot 4.3+](https://godotengine.org/download/) (MIT, $0).
2. Refresh canonical data after any web balance edits:
   ```bash
   npm run export:native
   ```
3. Open `native/godot/project.godot` in Godot and press **F5** to play the Big Top vertical slice.

## Console Export Pipeline

See [docs/CONSOLE-PORT.md](../../docs/CONSOLE-PORT.md) for the PlayStation Partners, ID@Xbox, W4 Games middleware, DualSense adaptive triggers, and full 65-trophy / 1000G achievement specification.
