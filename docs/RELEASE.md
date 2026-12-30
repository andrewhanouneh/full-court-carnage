# Release guide

One codebase, one build of the game, wrapped per platform. Every push to `main` runs `.github/workflows/build.yml`, which builds the packages below. Download them from the Actions tab.

| Platform | How it ships | Status | What only the owner can do |
| --- | --- | --- | --- |
| Web | `dist/` on any host, installable as an app | Ready | Pick a host |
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
- Privacy: the game collects nothing and makes no network requests. Progress is saved on the device only.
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

See [ONLINE.md](ONLINE.md). Run your own matchmaking server before a real launch.
