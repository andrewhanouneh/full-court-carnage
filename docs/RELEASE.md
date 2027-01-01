# Release guide

One codebase, one build of the game, wrapped per platform. Every push to `main` runs `.github/workflows/build.yml`, which builds the packages below. Download them from the Actions tab.

| Platform | How it ships | Status | What only the owner can do |
| --- | --- | --- | --- |
| Web | GitHub Pages serves `dist/site` at [whymania.com](https://whymania.com/) | Manual `site.yml` deployment | Authorize a release |
| Windows, macOS, Linux | Electron (`npm run dist:win`, `dist:mac`, `dist:linux`) | Builds | Code signing certificates, a Steam, Epic or itch.io account |
| Android | Capacitor project in `android/` | Builds | Google Play developer account and an upload signing key |
| iPhone, iPad | Capacitor project in `ios/` | Project ready, needs a Mac or CI to compile | Apple Developer account, signing |
| Xbox | UWP app with WebView2 in `platforms/xbox/` | Project ready for Developer Mode testing | Partner Center account, ID@Xbox concept approval |
| PlayStation 5 | Needs a port, see below | Controller support ready, no package | PlayStation Partners approval, dev kit, signed agreement |

## Xbox

1. Put a retail Xbox in Developer Mode, install the package from the `xbox-uwp` build and play it. This is the first real test on hardware.
2. Apply to ID@Xbox and submit the game concept. Microsoft lists no fee to apply, certify or publish.
3. Ask them directly whether they accept a UWP game for your concept. Microsoft points managed partners at its native GDK, and WebView2 has not been available there. If they say no, Xbox needs the same port as PlayStation.

Replace `Identity Name` and `Publisher` in `Package.appxmanifest` with the values from Partner Center.

## PlayStation

Sony does not publish a supported way to run a browser game as a PS5 title, and its tools are only available to approved partners. No honest package can be built before that.

1. Register at https://partners.playstation.net with a studio profile and short project plan. Newly registered partners can be offered loan dev hardware.
2. Choose a port route: rebuild in an engine with official PS5 export (Unity, Unreal), or hire a porting studio that has a JavaScript and WebGL runtime for PS5.
3. What carries over: rules, tuning numbers, clown AI, dialogue, melodies and cutscene direction. Rendering and input get rewritten.

Doing the engine port once also covers a native Xbox build and Nintendo Switch.

## Store checklist

- Change the app id `com.fullcourtcarnage.game` now if you want a different one. It is permanent after the first store upload. It is set in `package.json`, `capacitor.config.json`, `android/` and `ios/`.
- Get a trademark search on the name.
- Age rating: complete the IARC questionnaire. Expect a teen rating for cartoon violence and scary clowns.
- Saves and replays stay on the device unless the player exports them. Online play connects to matchmaking and exchanges game data with peers. Review [Online play](ONLINE.md) before publishing network or privacy disclosures.
- Back up the Android signing key.
- Test on a real low-end phone. Graphics scale down automatically, or choose Low in settings.

## Gore and age ratings

Raters judge the most violent setting in the game, not the default one. The gore option (blood, or limbs coming off) will likely raise the rating compared with cartoon violence. If you want the lowest rating, remove the option from that store's build: delete the `gore` row in `src/index.html` and force `save.gore = 'off'` in `src/main.js`.

## Selling cosmetics

The plan is a free game with in-game purchases. Every court, mode, weapon and online room stays free. The only things for sale are named, looks-only packs at a plain price. Buying is not switched on yet.

Three rules keep the age rating and the law simple. Do not break them without checking both again:

- **Never sell Honks or tokens.** The Odd Machine takes tokens. If players could buy tokens, it would become a paid random box, which PEGI rates 16 or higher.
- **No countdowns or limited stock.** PEGI gives timed offers a minimum rating of 12, and regulators treat false urgency as a trick.
- **Nothing sold may change how the game plays.**

### Selling packs on the website

Players buy on a Stripe page and get a restore code. It appears in the shop, and on the Stripe receipt if receipts are turned on. The server hands items out only after Stripe confirms the payment, and takes them back after a full refund or a dispute.

1. Open a Stripe account and work through it in test mode first.
2. In Stripe, turn on emailed receipts and add a webhook to `https://api.whymania.com/api/webhooks/stripe` with these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `charge.dispute.created`, `charge.dispute.closed`.
3. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` with `wrangler secret put`, set `STRIPE_CHECKOUT_ENABLED` to `"1"` in `server/wrangler.api.toml`, and deploy the worker.
4. Buy one of each pack with a test card. Refund one and check that its items go away.
5. Before taking real money, publish terms, a refund policy and a contact address, and decide how sales tax and VAT are handled.

### Selling packs in stores

Steam, PlayStation, Xbox, Apple and Google each need the packs set up as their own products, and their own checkout. The game talks to them through a provider object with `products`, `purchase` and `restore` (see `src/billing/`). Receipts must be checked by a server or by the store itself, because save files can be edited.

Apple and Google generally require their own billing for digital items sold inside phone apps, and they take a cut. Check each store's current rules before you submit.


## Online play

See [ONLINE.md](ONLINE.md) for the hosted matchmaker and local testing. A Pages release updates the game and website. It leaves the matchmaking service unchanged.

## Double Booked release checks

The 16 courts occupy room numbers 317 through 348. Each odd number is Hoops and the next number is Zombies. Every participant needs room protocol 22. The new rooms use the existing signaling service. Publishing the site does not require a server change.

Use Node 22 and the locked dependencies. After the full game build, `npm run site` produces the linked program, posters and playable site together. In a fresh checkout of the release commit, verify both tracked packages against the rebuild. The app wrapper in `dist/index.html` sets the server address. The offline edition in `dist/full-court-carnage.html` omits it. Both embed the audio packs.

```sh
npm ci
npm run build
npm run site
cmp dist/web/index.html dist/site/play/index.html
git diff --exit-code --quiet -- dist/index.html dist/full-court-carnage.html
node --test --test-concurrency=1 tests/booked-*.mjs
```

The Node checks exercise the rules, timing, bot support, guest snapshots, stage and character poses, highlights and saved plays. They include an interrupted two-room final with eight occupied seats on each floor. The simulation uses synthetic seats for that case.

Run the following commands separately inside the disposable Linux environment described below, from the root containing the built site. Use a private local PeerServer and loopback signaling. The clients need a network interface for WebRTC. Keep their external requests blocked. Set `SNAP` to an empty disposable directory when collecting screenshots.

```sh
export FCC_ISOLATED_TEST=1
export NODE_OPTIONS=--require=./tests/isolated-browser.cjs
node tests/booked-site.cjs
node tests/booked-input.cjs
ALL=1 node tests/booked-tour.cjs
ALL=1 PLAYERS=2 node tests/booked-online.cjs
PLAYERS=4 node tests/booked-online.cjs
PLAYERS=8 node tests/booked-online.cjs
CLOSE=horn PLAYERS=2 ONLY=317 node tests/booked-online.cjs
CLOSE=replay PLAYERS=2 ONLY=317 node tests/booked-online.cjs
PLAYERS=4 node tests/booked-link.cjs
node tests/booked-clock.cjs
node tests/booked-update.cjs previous dist/site/play
```

For the update check, place the previous public game's `index.html` and `sw.js` in `previous/` inside the test container. The test uses a fresh profile, checks an offline visit to that cached game, then loads the new edition. After deployment set `FCC_PUBLIC_CHECK=1` only for isolated live checks against Whymania and its existing signaling service. Use fresh private room codes and synthetic players. Keep the input check local.

The tour checks both languages across desktop and phone sizes. It exercises the downloadable team picture, slow motion, camera, rematch and floor change. The input check uses a virtual controller and holds a press through a disappearing rescue button.

The online sweep drives separate clients on a controlled clock. Longer events use a staged ending after real input and replication checks. The four-player run also requires two rivals to accept their own rematch. The link test stages player positions, tests opt-in on two hosts and checks that both rooms keep the confirmed score after the link closes. The clock test uses the normal renderer and game clock through two last-shot finals. It checks the lunch bell win and the rescue loss on both screens.

After publication, verify the normal landing page, [program](https://whymania.com/double-booked/), [Spanish program](https://whymania.com/double-booked/?lang=es), [basement finale](https://whymania.com/play/index.html?series=318&last=1), [heart finale](https://whymania.com/play/index.html?series=340&last=1), demo and field guide against the release build. Include the service worker upgrade from the previous public version and the public game in the isolated checks. Browser clients on a single host cannot demonstrate connectivity across different home networks.

## Multiplayer and Zombies checks

The rope checks move both non-bot players out of the opening crossfire. In the two knockout cases, the test host delivers a hit through the game’s damage routine at the second armor break. Check the surviving player’s jumps separately from the ghost’s four haunts. The browser must restore the controls on both revival and exit.

Build the playable website with `npm run build` followed by `npm run site`. The game, guide and landing page ship together in `dist/site`. The standalone HTML is built separately from the same source. Peers need the same release, so reload each browser before joining a room.

For browser checks use a disposable Linux container with no device or profile mounts, the game's normal test dependencies and a matching Playwright image and `playwright-core` (tested with 1.55.1). The commands below run inside that container. Leave `LIVE` unset for local verification. The tests create loopback signaling servers and use actual browser data channels.

```sh
export FCC_ISOLATED_TEST=1
export NODE_OPTIONS=--require=./tests/isolated-browser.cjs
node tests/livewire-lobby.cjs
node tests/livewire-handles.cjs
node tests/livewire-court.cjs
node tests/livewire-presence.cjs
node tests/livewire-scrimmage.cjs
node tests/livewire-shift.cjs
PLAYERS=2 FIT=1 ONLY=254,255 node tests/livewire-online.cjs
PLAYERS=2 ONLY=$(seq -s, 0 253) node tests/livewire-online.cjs
PLAYERS=2 FRIENDS=1 ONLY=239,240 node tests/livewire-online.cjs
node tests/ghost-hud.mjs
PLAYERS=2 ROPES=1 ONLY=225,226 node tests/livewire-online.cjs
PLAYERS=2 ROPES=1 GHOST=host ONLY=225,226 node tests/livewire-online.cjs
PLAYERS=2 ROPES=1 GHOST=guest ONLY=225,226 node tests/livewire-online.cjs
PLAYERS=2 ROPES=1 GHOST=guest GHOST_EXIT=1 ONLY=226 node tests/livewire-online.cjs
PLAYERS=4 STUNTS=1 ONLY=$(seq -s, 254 316) node tests/livewire-online.cjs
PLAYERS=4 RESCUE=host ONLY=255 node tests/livewire-online.cjs
PLAYERS=2 RESCUE=offline ONLY=254 node tests/livewire-online.cjs
node tests/livewire-post.cjs
DROP=1 PLAYERS=2 node tests/livewire-post.cjs
MANUAL=1 PLAYERS=4 node tests/why-online.cjs dist/site/play/index.html
MANUAL=1 node tests/exchange.cjs dist/site/play/index.html
node tests/why-site.cjs
node tests/livewire-field.cjs
node tests/livewire-show.cjs
node tests/livewire-garage.cjs
FORGE=1 node tests/scrapyard.cjs dist/site/play/index.html
STALL=1 CLIP=1 node tests/disaster-reel.cjs dist/site/play/index.html
TOUR=1 node tests/disaster.cjs dist/site/play/index.html
node tests/disaster-drive.cjs
PLAYERS=8 node tests/disaster-online.cjs dist/site/play/index.html
```

The broad event sweeps advance the game clock and stage outcomes to inspect rules, replication and results. The shift test leaves the clock and gameplay untouched, has two clients watch six bots earn the opening checkpoint, gives only the guest a vote and checks the saved chapter and substitute. The linked-room test stages parcel pickups and checks both scoreboards. Keep an ordinary playthrough alongside the sweeps.

The rope check steps two clients at 32 ms. The host stands still, the guest presses Jump just before each crossing and six bots attack. It checks both armor gates, the bilingual prompts and the same number of scored jumps on both clients.

The scrimmage opens two clients, fills six seats on Regular and observes the first 11 seconds of play using Auto graphics. Neither client drives or shoots. Use `MODES=coop`, `MODES=versus` or `MODES=zombies` to isolate a route. Check the host’s actions and the guest’s view. Software rendering can take several minutes per court. The presence test covers a Versus start without guest packets, then suspends a guest’s movement for 22 seconds in each of the three modes. It resumes motion, disconnects and verifies the substitute.

Run `node tests/crew-geometry.mjs` and `node tests/disaster-presence.mjs` for mesh indexing, graphics recovery, network congestion and stale-seat deadlines.
