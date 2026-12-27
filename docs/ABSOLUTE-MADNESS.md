# Absolute Madness

Choose **Absolute Madness** on the title screen. Pick a venue, rule set, opening boss, starting gear and disaster frequency. The classic modes remain available on the title screen. In Play online, open a room and choose Absolute Madness before starting. Everyone should reload the same version. Versus needs two to four players.

## Tour controls

- Hold **H** for bonus gear and press **J** to cycle. Use D-pad down and left or the Gear and Next buttons on touch. Drop the basketball first. Your ordinary weapons remain on their existing controls.
- Pick up spinning stars to combine timed powers. The host tracks chaos from scoring and kills. Higher levels shorten the interval between disasters. Quiet leaves venue hazards on. Roulette runs on its own 20-second clock.
- Shoot the four striped crates with bonus gear to open the vault. Zombies players can buy the door with round cash. Find the gold ring inside. A secret headliner can appear if the court has no active boss.
- In Zombies, use J near the yellow mystery machine, purple Dunk-O-Matic, barricade sites or a damaged generator. In Boss Rush use J or H between rounds to choose an upgrade. Score a basket to finish the Final Referee at low health.
- In Outbreak, touch the gold beacon on three courts, then reach the helicopter. In Endless Carnage, extraction becomes available from round five. The Gauntlet takes ten rounds across ten courts.
- Hot Ball passes on hits. Human Basketball awards five points for launching a rival through the central ring. Infected players hunt at close range. The online referee cycles disasters with J and calls them with H.
- Open Trophies & prestige inside Absolute Madness. Boss trophies, mastery, XP and cosmetics are stored on this device. Clips must be enabled for local tour highlights. Calm mode and system reduced motion disable replay capture.

## Checks

Run `npm run build` and `npm run site`. With Chrome installed and playwright-core and peer on the Node module path, run each file under tests with Node, passing `dist/site/play/index.html`. The two-client tests use loopback matchmaking by default. The objective checks use controlled positions, damage and clocks to exercise transitions.
