/** Every cosmetic in the game, how each one is drawn, and the human player rig. Nothing here changes how the game plays. */
import {gun as courtModel,GUNS} from './weapons.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { P, merge, S, C, B, K, Cap, T, clamp, lerp, canvasTex } from './util.js';
import { realize } from './real.js';
import { indexCostume } from './costumeIndex.js';

export const SLOTS = { ball: 'Ball', gun: 'Gun finish', glove: 'Gloves', tracer: 'Tracers', kill: 'Exit effects', outfit: 'Outfits', hat: 'Hats', title: 'Titles', banner: 'Banners' };
export const ITEMS = [];
const add = (slot, rows) => { for (const [id, name, price, desc, o = {}] of rows) ITEMS.push({ id: `${slot}_${id}`, slot, name, price, desc, ...o }); };
// price 0: everybody owns it. price null: cannot be bought, `from` says where it is earned.

add('ball', [
  ['house', 'House Ball', 0, 'Regulation. Mostly.'],
  ['melon', 'Watermelon', 250, 'Bounces once. Traditionally.', { b: ['#1f7a34', '#0f4d1f'], pat: 'melon' }],
  ['disco', 'Disco Inferno', 600, 'It has never missed a wedding.', { b: ['#c9d2e8', '#8a93b8'], pat: 'tile', a: '#ffffff', glow: '#5a6aa0' }],
  ['eye', 'The Watcher', 450, 'It blinks when you are not looking.', { b: ['#f3ece0', '#d8c9b8'], pat: 'eye', a: '#b3121f' }],
  ['cheese', 'Aged Gouda', 300, 'Eighteen months in a cave. Full bounce.', { b: ['#ffc933', '#e59a12'], pat: 'holes', a: '#b8720a' }],
  ['moon', 'Pocket Moon', 500, 'The Moon has asked for it back.', { b: ['#c7c9d1', '#8d909c'], pat: 'holes', a: '#777a86' }],
  ['donut', 'Glazed Regret', 350, 'Sprinkles are structural.', { b: ['#ff8fc0', '#e0609a'], pat: 'sprinkle' }],
  ['galaxy', 'Small Universe', 900, 'Contains several billion clowns.', { b: ['#2a1060', '#0b0a2c'], pat: 'stars', a: '#ff7ae0', glow: '#4a20a0' }],
  ['checker', 'Checkered Past', 400, 'It does not want to talk about it.', { b: ['#f5f5f0', '#dcdcd4'], pat: 'checker', a: '#15151a' }],
  ['lava', 'Hot Potato', 750, 'Please stop holding it.', { b: ['#2a0d08', '#120504'], pat: 'crack', a: '#ff6a10', glow: '#ff4a08' }],
  ['cow', 'Moo Ball', 300, 'Free range. Occasionally on the rim.', { b: ['#f7f4ee', '#ddd6ca'], pat: 'blotch', a: '#1c1614' }],
  ['gold', 'Solid Gold-ish', 1500, 'The accountant said "ish" twice.', { b: ['#ffd968', '#b87a10'], pat: 'plain', a: '#6a4205', metal: 1 }],
  ['net', 'Honour Roll', null, 'For shooters who did the homework.', { from: 'Nothing But Net', b: ['#f2f6ff', '#b9c8e8'], pat: 'stripe', a: '#1f5bd8' }],
  ['brain', 'Loose Brain', null, 'Whoever dropped this has not noticed.', { from: 'Overtime of the Dead', b: ['#e49aa4', '#b05f70'], pat: 'crack', a: '#7a2f45' }],
  ['bee', 'Buzzer Beater', null, 'There are bees in it. That is the buzzer.', { from: 'Season tier 9', b: ['#ffcc22', '#e39a00'], pat: 'stripe', a: '#17120a' }],
]);
add('gun', [
  ['stock', 'Factory Smudge', 0, 'Fingerprints included.'],
  ['ketchup', 'Condiment', 300, 'Ketchup body. Mustard trim. Lawful.', { g: ['#a3121c', '#3a0508', '#e8b01c'] }],
  ['mint', 'Dentist Approved', 300, 'Four out of five dentists fled.', { g: ['#8fe0cc', '#f0f6f4', '#2a8f7c'] }],
  ['bubble', 'Bubblegum', 400, 'Loses its flavour after one magazine.', { g: ['#f285b5', '#7a2a55', '#ffd9ea'] }],
  ['camo', 'Clown Camo', 500, 'Invisible in any birthday party.', { g: ['#d83a5a', '#2ea89a', '#e8b83a'], pat: 'patch' }],
  ['chrome', 'Hall Of Mirrors', 800, 'Objects are sillier than they appear.', { g: ['#e6ebf5', '#8d96aa', '#ffffff'], metal: 1 }],
  ['toxic', 'Mystery Slurry', 600, 'Green. Warm. Humming.', { g: ['#3a4a1c', '#141a0a', '#9be022'], glow: '#a8ff2a' }],
  ['void', 'Lights Out', 700, 'The power bill was extraordinary.', { g: ['#0d0d12', '#050507', '#2a1240'], glow: '#9a4bff' }],
  ['denim', 'Double Denim', 450, 'Goes with your other denim.', { g: ['#35547e', '#1c2f4c', '#c98a3a'], matte: 1 }],
  ['sunset', 'Sunset Clause', 650, 'Read the small print on the barrel.', { g: ['#ff7a3a', '#5a1a5a', '#ffd06a'], pat: 'fade' }],
  ['gold', 'Trophy Case', 1800, 'Second place in everything, first in shiny.', { g: ['#d9a326', '#5a3d08', '#ffe9a0'], metal: 1 }],
  ['warp', 'Confiscated', null, 'Taken from a clown. He cried.', { from: 'Clown Control', g: ['#6a2ee0', '#ffce2a', '#1fc26a'], pat: 'patch', glow: '#ffce2a' }],
  ['arsenal', 'Master Of Nonsense', null, 'Every gun, one bad idea.', { from: 'Arsenal Of Nonsense', g: ['#f4f4f8', '#b8122a', '#d9a326'], metal: 1, glow: '#ff3a5a' }],
  ['rust', 'Barn Find', null, 'It was in the barn. The barn was angry.', { from: 'Season tier 5', g: ['#8a4a22', '#3a2014', '#5a6a5a'], pat: 'patch', matte: 1 }],
]);
add('glove', [
  ['plain', 'Loaners', 0, 'Smell like the last guy.'],
  ['oven', 'Oven Mitts', 200, 'Handles hot takes.', { g: ['#c8442e', '#f0e6d2', '#7a5a3a'] }],
  ['surgeon', 'Unlicensed Surgeon', 250, 'It is a look, not a claim.', { g: ['#6cc5d8', '#ffffff', '#4a8f9c'] }],
  ['rubber', 'Dish Duty', 200, 'Squeaky clean, emphasis on squeaky.', { g: ['#f2cf1f', '#d8a800', '#3a78b0'] }],
  ['mime', 'Mime Wardrobe', 350, 'You can almost feel the wall.', { g: ['#f2f2f2', '#17171b', '#17171b'] }],
  ['frog', 'Frog Hands', 400, 'Ribbed for grip. And because ribbit.', { g: ['#4fae3a', '#c7e86a', '#2c6a24'] }],
  ['velvet', 'Velvet Threat', 500, 'Soft touch. Hard luck.', { g: ['#5a1f78', '#d9a326', '#2a1038'] }],
  ['bone', 'Hand Bones', 600, 'Your own, on the outside.', { g: ['#d9d2bd', '#8a8370', '#141418'] }],
  ['flame', 'Warm Welcome', 550, 'Insured for exactly one handshake.', { g: ['#ff6a1f', '#ffd23f', '#7a1408'] }],
  ['silver', 'Butler Issue', 900, 'Dinner is served. So is the ball.', { g: ['#dfe4ee', '#aab3c6', '#1a1c26'] }],
  ['rim', 'Rim Grabbers', null, 'Slightly bent. Like the rim.', { from: 'Above The Rim', g: ['#ff5a1f', '#ffffff', '#12386a'] }],
  ['rot', 'Second-hand Hands', null, 'Second hand. First owner still looking.', { from: 'Overtime of the Dead', g: ['#7c8a5a', '#4a1a18', '#4a4438'] }],
]);
add('tracer', [
  ['stock', 'Standard Issue', 0, 'Whatever colour the gun feels like.'],
  ['mint', 'Fresh Breath', 200, 'Minty, then painful.', { c: '#7dffd6' }],
  ['rose', 'Love Letters', 250, 'Signed, sealed, extremely delivered.', { c: '#ff5f9e' }],
  ['lime', 'Citrus Warning', 250, 'Contains real lime light.', { c: '#b6ff2e' }],
  ['ice', 'Cold Shoulder', 300, 'It is not you. It is them.', { c: '#8fd8ff' }],
  ['violet', 'Bruise Preview', 300, 'A look at tomorrow.', { c: '#a05bff' }],
  ['gold', 'Expensive Miss', 600, 'Every shot costs a sandwich.', { c: '#ffc21f' }],
  ['party', 'Colour Commentary', 900, 'All of them. In order. Forever.', { cyc: ['#ff2e63', '#ffd23f', '#2ee6d6', '#7a5cff'], hz: 1.4 }],
  ['police', 'Fun Police', 750, 'Red. Blue. You are nicked, sunshine.', { cyc: ['#ff2030', '#2a5bff'], hz: 3 }],
  ['ember', 'Boss Heat', null, 'Borrowed from a much bigger clown.', { from: "Grandmaster's Downfall", cyc: ['#ff3a10', '#ffb020'], hz: 2 }],
  ['ghost', 'Pale Imitation', null, 'It was here a second ago.', { from: 'Season tier 13', c: '#dfe8ff' }],
]);
add('kill', [
  ['none', 'Classic Exit', 0, 'They fall apart. Tradition.'],
  ['feather', 'Pillow Fight', 300, 'One clown contains nine pillows.', { k: { colors: ['#ffffff', '#efe6d6'], n: 46, speed: 3, up: 3, grav: 1.4, size: 1.5, life: 3 } }],
  ['coin', 'Loose Change', 450, 'He was mostly pockets.', { k: { colors: ['#ffd23f', '#ffb000'], n: 34, speed: 4, up: 6, grav: 13, size: 0.8, glow: 1.6 }, sfx: 'token' }],
  ['bubble', 'Bath Time', 350, 'Clean fight.', { k: { colors: ['#bff2ff', '#ffc8ec', '#ffffff'], n: 40, speed: 2, up: 2, grav: -1.4, size: 0.8, glow: 1.3, life: 2.6 } }],
  ['spark', 'Faulty Wiring', 400, 'He was a very old clown.', { k: { colors: ['#7dfcff', '#ffffff'], n: 50, speed: 9, up: 1, grav: 8, size: 0.4, glow: 4, life: 0.7 }, ring: '#7dfcff' }],
  ['petal', 'Tasteful Service', 500, 'Family flowers only.', { k: { colors: ['#ff9ec4', '#ffd3e2', '#d83a6a'], n: 50, speed: 2.6, up: 4, grav: 1.8, size: 1.1, life: 3 } }],
  ['inferno', 'Birthday Candle', 700, 'Make a wish. Stand back.', { k: { colors: ['#ff5a1f', '#ffb347', '#ffe08a'], n: 60, speed: 4, up: 6, grav: -1, size: 1.1, glow: 3.4, life: 0.8 }, ring: '#ff7a1a' }],
  ['void', 'Closed For Good', 850, 'He has been discontinued.', { k: { colors: ['#6a2ee0', '#1a0a30', '#b98cff'], n: 60, speed: 6, up: 0.4, grav: 0, size: 0.9, glow: 1.8, life: 1.1 }, ring: '#9a4bff' }],
  ['popcorn', 'Intermission', 400, 'Extra butter. Extra clown.', { k: { colors: ['#fff3cf', '#ffd97a'], n: 54, speed: 5, up: 7, grav: 11, size: 1.1 } }],
  ['confetti', 'Employee Of The Month', null, 'The clown you beat gets a party too.', { from: 'Absolutely Not Normal', k: { colors: ['#ff2e63', '#ffd23f', '#2ee6d6', '#7a5cff', '#6dff5c'], n: 110, speed: 7, up: 7, grav: 4, size: 1.1, glow: 1.3, life: 3 }, ring: '#ffd23f' }],
  ['money', 'Tax Refund', null, 'Taxable.', { from: 'Season tier 21', k: { colors: ['#3fae62', '#8fe0a0'], n: 46, speed: 4, up: 5, grav: 2, size: 1.6, life: 2.6 } }],
]);
add('outfit', [
  ['rookie', 'Rookie Kit', 0, 'Number assigned by a raffle.', { w: { top: '#1f7a86', trim: '#ffd23f', shorts: '#17606a', shoe: '#e8e4da' } }],
  ['home', 'Home Sweet Home', 300, 'Smells of victory and fabric softener.', { w: { top: '#eeeae0', trim: '#c1121f', shorts: '#eeeae0', shoe: '#c1121f', paint: 'side' } }],
  ['night', 'Night Shift', 350, 'Overtime, but purple.', { w: { top: '#2a1a5e', trim: '#ff7ae0', shorts: '#2a1a5e', shoe: '#17121f', paint: 'side' } }],
  ['ref', 'Fired Referee', 500, 'He made the right call. Once.', { w: { top: '#f2f2f0', trim: '#121216', shorts: '#16161a', shoe: '#121216', paint: 'stripe', pants: '#16161a', num: 0 } }],
  ['tux', 'Formal Foul', 900, 'Black tie. White knuckle.', { w: { top: '#15151b', trim: '#f4f2ea', shorts: '#15151b', shoe: '#0b0b0e', sleeve: '#15151b', pants: '#15151b', paint: 'shirt', extra: 'bow', num: 0 } }],
  ['bee', 'Mascot Emergency', 650, 'The real mascot is in the van.', { w: { top: '#ffc61f', trim: '#17120a', shorts: '#17120a', shoe: '#ffc61f', sleeve: '#17120a', paint: 'hoop', extra: 'wings', num: 0 } }],
  ['chef', 'Kitchen Nightmare', 550, 'Today is soup. Everything is soup.', { w: { top: '#f4f1ea', trim: '#c1121f', shorts: '#3a3f4c', shoe: '#1a1a1e', sleeve: '#f4f1ea', pants: '#3a3f4c', extra: 'apron', num: 0 } }],
  ['robe', 'Bathrobe Champion', 700, 'Did not plan to win. Did not plan to dress.', { w: { top: '#7a1f3a', trim: '#e6b8a0', shorts: '#7a1f3a', shoe: '#d99ab0', sleeve: '#7a1f3a', extra: 'robe', num: 0 } }],
  ['bones', 'X-Ray Special', 800, 'The doctor said "huh" and left.', { w: { top: '#121216', trim: '#e6e0cc', shorts: '#121216', shoe: '#121216', sleeve: '#121216', pants: '#121216', paint: 'bones', num: 0 } }],
  ['hero', 'Discount Hero', 1000, 'Powers sold separately. By nobody.', { w: { top: '#1f4fd8', trim: '#ffd23f', shorts: '#c1121f', shoe: '#c1121f', sleeve: '#1f4fd8', pants: '#1f4fd8', extra: 'cape', num: 0 } }],
  ['hawaii', 'Mandatory Vacation', 450, 'HR insisted.', { w: { top: '#e85a3a', trim: '#ffe08a', shorts: '#d8c49a', shoe: '#7a5a3a', paint: 'spots', num: 0 } }],
  ['moon', 'Lost Luggage', 1200, 'Property of a space program. Which one is unclear.', { w: { top: '#dfe2e8', trim: '#ff7a1a', shorts: '#dfe2e8', shoe: '#aeb4c2', sleeve: '#dfe2e8', pants: '#dfe2e8', extra: 'pack', num: 0 } }],
  ['ring', 'Ringmaster', null, 'The circus has new management.', { from: "Grandmaster's Downfall", w: { top: '#b3121f', trim: '#ffd23f', shorts: '#f2eee2', shoe: '#0f0d10', sleeve: '#b3121f', pants: '#f2eee2', paint: 'shirt', extra: 'tails', num: 0 } }],
  ['undead', 'Slightly Bitten', null, 'It is fine. It is just a flesh jersey.', { from: 'Overtime of the Dead', w: { top: '#5a6a4a', trim: '#5a0d10', shorts: '#3a4034', shoe: '#3a342c', paint: 'torn' } }],
  ['team', 'Group Project', null, 'Everyone did their part. For once.', { from: 'Friends Like These', w: { top: '#ff7a1a', trim: '#2ee6d6', shorts: '#2ee6d6', shoe: '#ffffff', paint: 'half' } }],
  ['season', 'Opening Night', null, 'You were there. You have the sweat to prove it.', { from: 'Season tier 30', w: { top: '#d9a326', trim: '#ff2e63', shorts: '#1a0f2e', shoe: '#d9a326', paint: 'side', extra: 'cape' } }],
]);
add('hat', [
  ['none', 'Just Hair', 0, 'Bold.'],
  ['band', 'Headband', 150, 'Holds the thoughts in.', { h: 'band', c: ['#ff2e63', '#ffffff'] }],
  ['cap', 'Backwards Cap', 250, 'Facing the past.', { h: 'cap', c: ['#1f4fd8', '#ffd23f'] }],
  ['cone', 'Traffic Cone', 350, 'Please merge.', { h: 'cone', c: ['#ff6a1f', '#f4f4f4'] }],
  ['chef', 'Tall Chef', 400, 'Height is flavour.', { h: 'chef', c: ['#f6f4ee', '#e6e2d8'] }],
  ['prop', 'Propeller Beanie', 450, 'Generates no lift. We checked.', { h: 'prop', c: ['#ff2e63', '#ffd23f'] }],
  ['viking', 'Office Viking', 600, 'Pillages the good stapler.', { h: 'viking', c: ['#8d929c', '#e6dcc0'] }],
  ['top', 'Top Hat', 500, 'Contains one confused rabbit.', { h: 'top', c: ['#17151a', '#c1121f'] }],
  ['duck', 'Emotional Support Duck', 700, 'He judges every shot.', { h: 'duck', c: ['#ffd60a', '#ff7a1a'] }],
  ['cowboy', 'Eight Gallon Hat', 500, 'Two gallons short. Do not mention it.', { h: 'cowboy', c: ['#7a4a26', '#2e1a0e'] }],
  ['toast', 'Toaster', 650, 'Wedding gift. See episode three.', { h: 'toast', c: ['#c9ced8', '#c98a4a'] }],
  ['shark', 'Fin', 550, 'You will hear cellos.', { h: 'shark', c: ['#5a6a7c', '#8a98a8'] }],
  ['halo', 'Benefit Of The Doubt', 1000, 'Nobody has actually checked.', { h: 'halo', c: ['#ffe28a', '#ffe28a'] }],
  ['crown', 'King Of The Rim', null, 'Heavy is the head that hits the backboard.', { from: 'Above The Rim', h: 'crown', c: ['#e0a92a', '#c1121f'] }],
  ['brain', 'Open Mind', null, 'Airflow is excellent.', { from: 'Season tier 25', h: 'brain', c: ['#e49aa4', '#7a2f45'] }],
  ['antenna', 'Bad Reception', null, 'Picks up one channel. It is clowns.', { from: 'Absolutely Not Normal', h: 'antenna', c: ['#8d929c', '#2ee6d6'] }],
]);
add('title', [
  ['walkon', 'Walk-on', 0, 'Everybody starts somewhere. Here, mostly.'],
  ['sixth', 'Sixth Person', 100, 'First off the bench.'], ['clownbane', 'Honk Silencer', 200, 'Quiet, please.'], ['buckets', 'Bucket Inspector', 200, 'This bucket checks out.'],
  ['duckdad', 'Legal Guardian Of Ducks', 350, 'Paperwork pending.'], ['tax', 'Tax Deductible', 300, 'Consult nobody.'], ['nana', 'Told Nana About It', 250, 'She was so proud.'],
  ['unpaid', 'Unpaid Intern', 150, 'It is great exposure.'], ['hazard', 'Insurance Hazard', 400, 'Premiums have risen.'], ['moonlaw', 'Banned On The Moon', 500, 'One small step, then security.'],
  ['sniper', 'Net Worth', null, 'All of it is nets.', { from: 'Nothing But Net' }], ['hunter', 'Clown Control Officer', null, 'Has a van. Has a net.', { from: 'Clown Control' }],
  ['survivor', 'Not Dead Yet', null, 'Checked twice.', { from: 'Overtime of the Dead' }], ['mvp', 'Most Valuable Pal', null, 'Brings snacks.', { from: 'Friends Like These' }],
  ['weird', 'Absolutely Not Normal', null, 'Certified.', { from: 'Absolutely Not Normal' }], ['giggles', 'Giggle Remover', null, 'The big one. Gone.', { from: "Grandmaster's Downfall" }],
  ['rim', 'Rim Reaper', null, 'The rim has a family.', { from: 'Above The Rim' }], ['arsenal', 'Licensed For Pies', null, 'Eight hours of training.', { from: 'Arsenal Of Nonsense' }],
  ['opening', 'Was There', null, 'Opening night. Row A.', { from: 'Season tier 17' }], ['again', 'Doing It Again', null, 'On purpose.', { from: 'first prestige' }],
]);
add('banner', [
  ['plain', 'Plain Curtain', 0, 'Velvet. Beige velvet.', { f: ['#35195e', '#23103f'], pat: 'plain' }],
  ['tent', 'Big Top', 200, 'Red, white and a bit damp.', { f: ['#c1121f', '#f0e6d8'], pat: 'rays' }],
  ['court', 'Hardwood', 250, 'Sanded by hand. By a clown.', { f: ['#b8763a', '#8a5122'], pat: 'plank' }],
  ['tile', 'Bathroom Floor', 250, 'Where the best ideas happen.', { f: ['#e6ece8', '#2ea89a'], pat: 'checker' }],
  ['dots', 'Ruffle', 300, 'Loud. Comfortable. Loud.', { f: ['#ffd23f', '#ff2e63'], pat: 'dots' }],
  ['night', 'Regret Pier', 400, 'Best viewed from a moving coaster.', { f: ['#160b3a', '#7a5cff'], pat: 'stars' }],
  ['wave', 'Kraken Weather', 400, 'Light tentacles by evening.', { f: ['#0f4a5a', '#2ee6d6'], pat: 'wave' }],
  ['caution', 'Wet Floor', 350, 'It is not water.', { f: ['#ffc61f', '#17120a'], pat: 'stripe' }],
  ['canyon', 'Layer Cake Canyon', 450, 'Six million years. No candles.', { f: ['#e88a4a', '#8a3a1f'], pat: 'strata' }],
  ['dead', 'Graveyard Shift', null, 'Time and a half. Forever.', { from: 'Overtime of the Dead', f: ['#1c2a1a', '#8ab04a'], pat: 'wave' }],
  ['boss', 'Giggles Was Here', null, 'He is not any more.', { from: "Grandmaster's Downfall", f: ['#19d36b', '#5a0d14'], pat: 'rays' }],
  ['open', 'Opening Night', null, 'The spotlight found you.', { from: 'Season tier 1', f: ['#3a1470', '#ffb800'], pat: 'rays' }],
]);

// Tour rewards are earned through play. Append so existing defaults stay first.
add('outfit', [['commissioner','The Commissioner',null,'Stripes earned the hard way.',{from:'Beat the Final Referee',w:{top:'#130e22',trim:'#bbff49',shorts:'#4b2371',shoe:'#bbff49',paint:'side'}}]])
add('hat',[['granny','Sunday Best',null,'Slipper resistant.',{from:'Beat Grandma Ruthless',h:'cap',c:['#eb44ac','#fbe29b']}]])
add('tracer',[['sirens','Confetti Trail',null,'Tour colors in motion.',{from:'Ten bonus weapon eliminations with one model',cyc:['#cbff28','#ff2571','#5d27f5','#27e8ed'],hz:1.6}]])
add('gun',[['tour','Gold Season',null,'Reserved for headliners.',{from:'Collect eight boss trophies',g:['#f7bc2b','#6330a2','#efff60'],metal:1}]])

// Named Supporter Pack cosmetics (looks only, zero gameplay stats, never sold in random boxes).
add('outfit', [
  ['vip_ring', 'Velvet Ringmaster', null, 'Plum velvet tailcoat with gold trim.', { from: 'Ringmaster Supporter Pack', w: { top: '#6d0f2b', trim: '#ffd23f', shorts: '#1c0b2b', shoe: '#ffd23f', sleeve: '#6d0f2b', pants: '#1c0b2b', paint: 'shirt', extra: 'tails', num: 0 } }],
  ['vip_founder', 'Studio Founder', null, 'Deep night jersey with teal cape.', { from: 'All-Access Founders Pack', w: { top: '#140a26', trim: '#2ee6d6', shorts: '#140a26', shoe: '#ffd23f', sleeve: '#2b0716', paint: 'side', extra: 'cape' } }],
]);
add('hat', [
  ['vip_top', 'Spotlight Top Hat', null, 'Gold crown, crimson band.', { from: 'Ringmaster Supporter Pack', h: 'top', c: ['#ffd23f', '#e5123b'] }],
  ['vip_crown', 'Why Crown', null, 'Heavy gold with teal jewels.', { from: 'All-Access Founders Pack', h: 'crown', c: ['#ffd23f', '#2ee6d6'] }],
]);
add('ball', [
  ['vip_velvet', 'Curtain Call', null, 'Velvet stripes and warm gold glow.', { from: 'Ringmaster Supporter Pack', b: ['#7a102e', '#2b0716'], pat: 'stripe', a: '#ffd23f', glow: '#ffd23f' }],
]);
add('banner', [
  ['vip_curtain', 'Opening Curtain', null, 'Stage velvet and marquee gold rays.', { from: 'Ringmaster Supporter Pack', f: ['#7a102e', '#ffd23f'], pat: 'rays' }],
  ['vip_founder', 'Whymania Founders', null, 'Midnight stars for day-one supporters.', { from: 'All-Access Founders Pack', f: ['#140a26', '#2ee6d6'], pat: 'stars' }],
]);
add('gun', [
  ['vip_chrome', 'Whymania Chrome', null, 'Cream enamel, plum frame, gold trim.', { from: 'WhyWorld Founder Bundle', g: ['#fff6d1', '#2b0716', '#ffd23f'], metal: 1, glow: '#ffd23f' }],
]);
add('glove', [
  ['vip_gold', 'Showtime Gloves', null, 'Gold leather with crimson cuffs.', { from: 'WhyWorld Founder Bundle', g: ['#ffd23f', '#2b0716', '#e5123b'] }],
]);
add('tracer', [
  ['vip_prism', 'Big Top Prism', null, 'Gold, red, and teal light ribbons.', { from: 'WhyWorld Founder Bundle', cyc: ['#ffd23f', '#ff2e63', '#2ee6d6'], hz: 2.2 }],
]);
add('kill', [
  ['vip_fireworks', 'Grand Finale', null, 'Golden stage sparks and a cheering crowd.', { from: 'WhyWorld Founder Bundle', k: { colors: ['#ffd23f', '#ff2e63', '#2ee6d6', '#fff6e6'], n: 95, speed: 7, up: 8, grav: 4.5, size: 1.15, glow: 2.0, life: 2.4 }, ring: '#ffd23f', sfx: 'crowd' }],
]);
add('title', [
  ['vip_founder', 'Day One Supporter', null, 'Backed the studio from the opening tip.', { from: 'All-Access Founders Pack' }],
]);
export const BY_ID = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
export const DEFAULTS = Object.fromEntries(Object.keys(SLOTS).map((s) => [s, ITEMS.find((i) => i.slot === s).id]));
const item = (id, slot) => (BY_ID[id]?.slot === slot ? BY_ID[id] : BY_ID[DEFAULTS[slot]]);

// ---------- drawing ----------
const seeded = (n) => { let s = n * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
export const hash = (t) => { let h = 7; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
function drawBall(c, w, h, it) {
  const g = c.createLinearGradient(0, 0, 0, h), R = seeded(hash(it.id) % 9999); g.addColorStop(0, it.b[0]); g.addColorStop(1, it.b[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = it.a || '#1a0d08'; const pt = it.pat;
  const wrap = (x, f) => { for (const o of [-w, 0, w]) { c.save(); c.translate(x + o, 0); f(); c.restore(); } };
  if (pt === 'melon') { for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#0c3f18' : '#58b04a'; c.beginPath(); const x = (i / 12) * w; c.moveTo(x - 9, 0); for (let y = 0; y <= h; y += 8) c.lineTo(x - 9 + Math.sin(y * 0.09 + i) * 6, y); for (let y = h; y >= 0; y -= 8) c.lineTo(x + 9 + Math.sin(y * 0.11 + i * 2) * 6, y); c.fill(); } }
  if (pt === 'tile') { const n = 32, m = 16; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const l = 55 + R() * 45; c.fillStyle = `hsl(${220 + R() * 70} ${R() * 45}% ${l}%)`; c.fillRect((i * w) / n + 1, (j * h) / m + 1, w / n - 2, h / m - 2); } }
  if (pt === 'eye') { for (let i = 0; i < 26; i++) { c.strokeStyle = 'rgba(190,40,40,.55)'; c.lineWidth = 1.6; const x = R() * w; wrap(x, () => { c.beginPath(); c.moveTo(0, R() * h); c.quadraticCurveTo(20 - R() * 40, R() * h, 0, R() * h); c.stroke(); }); } for (const x of [w * 0.25, w * 0.75]) for (const [r, k] of [[58, '#3a0a0c'], [54, it.a], [38, '#e05a30'], [24, '#070405']]) { c.fillStyle = k; c.beginPath(); c.ellipse(x, h / 2, r, r, 0, 0, 7); c.fill(); } }
  if (pt === 'holes' || pt === 'blotch') for (let i = 0; i < (pt === 'holes' ? 34 : 15); i++) { const x = R() * w, y = h * (0.12 + R() * 0.76), r = pt === 'holes' ? 6 + R() * 19 : 18 + R() * 30; wrap(x, () => { if (pt === 'holes') { c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(2, y + 3, r, 0, 7); c.fill(); } c.fillStyle = it.a; c.beginPath(); c.ellipse(0, y, r, r * (0.7 + R() * 0.3), R() * 3, 0, 7); c.fill(); if (pt === 'blotch') { c.beginPath(); c.arc(r * 0.6, y + r * 0.4, r * 0.6, 0, 7); c.fill(); } }); }
  if (pt === 'sprinkle') { c.fillStyle = '#d99a55'; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * 0.66 + Math.sin(x * 0.0736) * 12); c.lineTo(w, h); c.fill(); for (let i = 0; i < 150; i++) { c.save(); c.translate(R() * w, R() * h * 0.6); c.rotate(R() * 6); c.fillStyle = ['#ffd23f', '#2ee6d6', '#fff', '#7a5cff', '#ff2e63'][(R() * 5) | 0]; c.fillRect(-6, -2, 12, 4); c.restore(); } }
  if (pt === 'stars') { for (let i = 0; i < 9; i++) { const x = R() * w, y = h * (0.25 + R() * 0.5), q = c.createRadialGradient(x, y, 0, x, y, 80); q.addColorStop(0, i % 2 ? 'rgba(255,90,210,.4)' : 'rgba(80,140,255,.4)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); } c.fillStyle = '#fff'; for (let i = 0; i < 380; i++) { const r = R() * 1.7; c.fillRect(R() * w, R() * h, r, r); } }
  if (pt === 'checker') for (let i = 0; i < 16; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect((i * w) / 16, (j * h) / 8, w / 16, h / 8);
  if (pt === 'crack') { c.lineCap = 'round'; for (let k = 0; k < 2; k++) for (let i = 0; i < 46; i++) { c.strokeStyle = it.a; c.lineWidth = 2 + R() * 4; let x = R() * w, y = R() * h; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) c.lineTo((x += (R() - 0.5) * 60), (y += (R() - 0.5) * 50)); c.stroke(); } }
  if (pt === 'stripe') for (let j = 0; j < 4; j++) c.fillRect(0, h * (0.1 + j * 0.24), w, h * 0.12);
  if (['plain', 'cow', 'checker', 'stripe'].includes(pt)) { c.strokeStyle = pt === 'plain' ? it.a : '#00000088'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); for (const x of [2, w / 2, w - 2]) { c.moveTo(x, 0); c.lineTo(x, h); } c.stroke(); for (const x of [w / 4, (3 * w) / 4]) for (const s of [-1, 1]) { c.beginPath(); for (let y = 0; y <= h; y += 6) c.lineTo(x + s * (16 + 48 * Math.sin((y / h) * Math.PI)), y); c.stroke(); } }
}
const ballCache = new Map();
export function ballMap(id) { const it = BY_ID[id]; if (!it?.b) return null; if (!ballCache.has(id)) ballCache.set(id, canvasTex(512, 256, (c, w, h) => drawBall(c, w, h, it))); return ballCache.get(id); }

/** Fill a rectangle with a banner design. */
export function drawBanner(c, w, h, id) {
  const it = item(id, 'banner'), [a, b] = it.f, pt = it.pat; c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.fillStyle = a; c.fillRect(0, 0, w, h); c.fillStyle = b; const R = seeded(hash(it.id) % 999), u = h / 4;
  if (pt === 'rays') for (let i = 0; i < 24; i += 2) { c.beginPath(); c.moveTo(w * 0.5, h * 1.1); c.arc(w * 0.5, h * 1.1, w, Math.PI + (i * Math.PI) / 24, Math.PI + ((i + 1) * Math.PI) / 24); c.fill(); }
  if (pt === 'checker') for (let x = 0; x < w / u; x++) for (let y = 0; y < 4; y++) if ((x + y) % 2) c.fillRect(x * u, y * u, u, u);
  if (pt === 'dots') for (let x = 0; x < w / u + 1; x++) for (let y = 0; y < 5; y++) { c.beginPath(); c.arc(x * u + (y % 2) * u * 0.5, y * u, u * 0.3, 0, 7); c.fill(); }
  if (pt === 'stripe') for (let x = -h; x < w; x += u * 2) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + h, 0); c.lineTo(x + h + u, 0); c.lineTo(x + u, h); c.fill(); }
  if (pt === 'plank') for (let y = 0; y < 5; y++) { c.globalAlpha = 0.35 + R() * 0.5; const o = R() * w * 0.3; for (let x = -1; x < 5; x++) c.fillRect(x * w * 0.3 + o, y * (h / 5), w * 0.295, h / 5 - 1); }
  if (pt === 'stars') { for (let i = 0; i < 90; i++) { c.fillStyle = i % 5 ? '#fff' : b; c.globalAlpha = 0.3 + R() * 0.7; const r = R() * h * 0.022 + 0.6; c.beginPath(); c.arc(R() * w, R() * h, r, 0, 7); c.fill(); } c.globalAlpha = 0.45; c.fillStyle = b; c.beginPath(); c.arc(w * 0.82, h * 0.4, h * 0.24, 0, 7); c.fill(); }
  if (pt === 'wave' || pt === 'strata') for (let j = 0; j < 5; j++) { c.globalAlpha = pt === 'wave' ? 0.22 + j * 0.12 : j % 2 ? 0.75 : 0.35; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, h * (0.2 + j * 0.17) + Math.sin(x * (pt === 'wave' ? 0.05 : 0.018) + j * 2) * h * 0.06); c.lineTo(w, h); c.fill(); }
  c.restore();
}

/** Recolour a gun or hands mesh in place. The original colours are kept on the geometry, so this can run any number of times. */
export function paintGun(geo, finishId, gloveId) {
  const f = item(finishId, 'gun'), gl = item(gloveId, 'glove'), A = geo.attributes.color, M = geo.attributes.mt, P3 = geo.attributes.position, U = geo.userData; U.base ||= A.array.slice(); U.mt ||= M.array.slice(); A.array.set(U.base); M.array.set(U.mt);
  const G = new THREE.Color('#8b8578'), near = (i, c) => Math.abs(U.base[i * 3] - c.r) + Math.abs(U.base[i * 3 + 1] - c.g) + Math.abs(U.base[i * 3 + 2] - c.b) < 0.004; if (U.hand === undefined) { U.hand = A.count; for (let i = 0; i < A.count; i++) if (near(i, G)) { U.hand = i; break; } }
  const Y = new THREE.Color('#ffd23f'), col = new THREE.Color(), gc = f.g?.map((x) => new THREE.Color(x)), hc = gl.g?.map((x) => new THREE.Color(x));
  for (let i = 0; i < A.count; i++) {
    if (i >= U.hand) { if (!hc) continue; col.copy(near(i, G) ? hc[0] : near(i, Y) ? hc[1] : hc[2]); } else {
      if (!gc) continue; const r = U.base[i * 3], g = U.base[i * 3 + 1], b = U.base[i * 3 + 2], mx = Math.max(r, g, b), sat = mx - Math.min(r, g, b); if (mx < 0.0005) continue; let k = mx < 0.03 ? 1 : sat > mx * 0.55 ? 2 : 0;
      if (f.pat === 'patch') { const t = i - (i % 3); k = Math.floor((Math.abs(Math.sin(Math.floor(P3.getX(t) * 55) * 12.9 + Math.floor(P3.getY(t) * 26) * 78.2 + Math.floor(P3.getZ(t) * 17) * 37.7)) * 43758.5) % 3); }
      col.copy(gc[k]); if (f.pat === 'fade' && k === 0) col.lerp(gc[1], clamp(-P3.getZ(i) * 2.4)); M.setX(i, f.metal ? 2 : f.matte ? 0 : M.getX(i));
    }
    A.setXYZ(i, col.r, col.g, col.b);
  }
  A.needsUpdate = M.needsUpdate = true;
}

/** Current colour of a tracer item, or null for the gun's own colour. */
export function tracerColor(id, t = performance.now() / 1000) { const it = BY_ID[id]; if (!it) return null; if (!it.cyc) return it.c || null; return it.cyc[Math.floor(t * it.hz * it.cyc.length) % it.cyc.length]; }

// ---------- the player ----------
export const SKINS = ['#e3b08e', '#c68a62', '#9a6241', '#6b4029', '#4a2a1b', '#edc6ac'];
const HAIR = ['#2a1a12', '#17110f', '#120d0c', '#0f0c0b', '#0d0a0a', '#8a4a22'];
const V = new THREE.Vector3(), COL = new THREE.Color(), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
function sculpt(geo, shape, paint, mt, p = [0, 0, 0]) {
  const a = geo.attributes.position, d = a.array.slice(), c = new Float32Array(a.count * 3), m = new Float32Array(a.count);
  for (let i = 0; i < a.count; i++) { V.fromBufferAttribute(a, i); shape(V); a.setXYZ(i, V.x + p[0], V.y + p[1], V.z + p[2]); } geo.computeVertexNormals();
  for (let i = 0; i < a.count; i++) { const q = paint(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]); COL.set(Array.isArray(q) ? q[0] : q); m[i] = Array.isArray(q) ? q[1] : mt; c[i * 3] = COL.r; c[i * 3 + 1] = COL.g; c[i * 3 + 2] = COL.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); geo.setAttribute('mt', new THREE.BufferAttribute(m, 1)); geo.deleteAttribute('uv'); return geo.index ? geo.toNonIndexed() : geo;
}
const mixc = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t)).getHexString();
const RB = (x, y, z) => new RoundedBoxGeometry(x, y, z, 2, Math.min(x, y, z) * 0.24);
const cap = (r, h, n = 22, m = 12) => new THREE.CapsuleGeometry(r, h, 6, n, m);
const wrinkle = (k, f) => (v) => { const r = Math.hypot(v.x, v.z) || 1, g = 1 + (Math.sin(v.y * f + Math.sin(Math.atan2(v.z, v.x) * 2 + v.y * 9) * 2) * k) / r; v.x *= g; v.z *= g; };

function hatParts(it, L, hair) {
  const [a, b] = it.c || [], h = it.h, dome = (c, k = 1) => P(new THREE.SphereGeometry(0.178 * k, 26, 12, 0, 6.283, 0, 1.45), c, { p: [0, 0.075, -0.012], s: [0.98, 0.92, 1.1] });
  if (h === 'band') L.push(P(T(0.166, 0.017, 8, 32), a, { p: [0, 0.105, -0.004], r: [Math.PI / 2 - 0.12, 0, 0], s: [0.98, 1.14, 1.7] }), P(RB(0.05, 0.026, 0.01), b, { p: [0, 0.117, 0.197] }));
  if (h === 'cap') L.push(dome(a, 1.02), P(C(0.115, 0.115, 0.012, 26), a, { p: [0, 0.085, -0.2], s: [1.05, 1, 1.05], r: [-0.12, 0, 0] }), P(S(0.014), b, { p: [0, 0.242, -0.01] }), P(RB(0.1, 0.022, 0.012), b, { p: [0, 0.12, 0.178], r: [-0.25, 0, 0] }));
  if (h === 'cone') L.push(P(RB(0.34, 0.02, 0.34), a, { p: [0, 0.17, 0] }), ...[0, 1, 2, 3, 4].map((i) => P(C(0.118 - i * 0.022, 0.14 - i * 0.022, 0.07, 26), i % 2 ? b : a, { p: [0, 0.21 + i * 0.07, 0] })));
  if (h === 'chef') { L.push(P(C(0.172, 0.168, 0.12, 30), a, { p: [0, 0.16, -0.01], s: [1, 1, 1.1] })); for (let i = 0; i < 8; i++) L.push(P(S(0.1, 14, 10), i % 2 ? a : b, { p: [Math.cos(i * 0.785) * 0.105, 0.3 + (i % 3) * 0.015, Math.sin(i * 0.785) * 0.115], m: 0 })); L.push(P(S(0.12, 14, 10), a, { p: [0, 0.36, 0] })); }
  if (h === 'prop') L.push(...[0, 1, 2, 3, 4, 5].map((i) => P(new THREE.SphereGeometry(0.182, 6, 10, i * 1.0472, 1.0472, 0, 1.45), i % 2 ? a : b, { p: [0, 0.075, -0.012], s: [0.98, 0.92, 1.1] })), P(C(0.008, 0.008, 0.06, 8), '#9aa0ac', { p: [0, 0.265, -0.01], m: 2 }), P(RB(0.3, 0.008, 0.045), '#2ee6d6', { p: [0, 0.295, -0.01], r: [0.2, 0.5, 0] }), P(S(0.016), a, { p: [0, 0.3, -0.01] }));
  if (h === 'viking') { L.push(P(new THREE.SphereGeometry(0.184, 28, 12, 0, 6.283, 0, 1.5), a, { p: [0, 0.075, -0.01], s: [0.98, 0.95, 1.1], m: 2 }), P(T(0.178, 0.014, 6, 30), '#6a5a3a', { p: [0, 0.09, -0.01], r: [Math.PI / 2, 0, 0], s: [0.98, 1.1, 1], m: 2 }), P(RB(0.022, 0.12, 0.014), '#6a5a3a', { p: [0, 0.055, 0.205], m: 2 })); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) L.push(P(C(0.034 - i * 0.0055, 0.039 - i * 0.0055, 0.046, 12), b, { p: [s * (0.185 + 0.035 * i - i * i * 0.0025), 0.14 + i * i * 0.0085, -0.01], r: [0, 0, -s * (1.3 - i * 0.22)], m: 3 })); }
  if (h === 'top') L.push(P(C(0.265, 0.27, 0.014, 34), a, { p: [0, 0.135, -0.01] }), P(C(0.176, 0.158, 0.27, 30), a, { p: [0, 0.27, -0.01] }), P(C(0.164, 0.161, 0.045, 30), b, { p: [0, 0.165, -0.01] }));
  if (h === 'duck') { const y = 0.21; L.push(P(S(0.12, 18, 12), a, { p: [0, y + 0.05, 0], s: [0.9, 0.7, 1.25] }), P(S(0.075, 16, 12), a, { p: [0, y + 0.18, 0.08] }), P(K(0.032, 0.07, 10), b, { p: [0, y + 0.172, 0.168], r: [Math.PI / 2, 0, 0], s: [1.4, 1, 0.6] }), P(K(0.045, 0.09, 8), a, { p: [0, y + 0.1, -0.15], r: [-1, 0, 0] })); for (const s of [-1, 1]) L.push(P(S(0.013), '#111', { p: [s * 0.042, y + 0.205, 0.132], m: 5 }), P(S(0.07, 10, 8), '#f2c400', { p: [s * 0.1, y + 0.06, -0.01], s: [0.3, 0.6, 1.1] })); }
  if (h === 'cowboy') { const brim = () => new THREE.RingGeometry(0.15, 0.32, 44, 4).rotateX(-Math.PI / 2), bend = (v) => { v.y += v.x * v.x * 1.5; v.z *= 1.12; }; L.push(sculpt(brim(), (v) => { v.y += Math.abs(v.x) ** 2 * 1.5; v.z *= 1.12; }, () => a, 3, [0, 0.14, -0.01]), sculpt(brim().rotateX(Math.PI), bend, () => b, 3, [0, 0.135, -0.01]), sculpt(new THREE.SphereGeometry(0.172, 26, 16, 0, 6.283, 0, 1.55), (v) => { v.y *= 1.25; const q = Math.exp(-((v.x / 0.045) ** 2)); if (v.y > 0.13) v.y -= q * 0.055; v.z *= 1.1; }, () => a, 3, [0, 0.12, -0.01]), P(T(0.17, 0.011, 6, 30), b, { p: [0, 0.155, -0.01], r: [Math.PI / 2, 0, 0], s: [1, 1.1, 1] })); }
  if (h === 'toast') { L.push(P(RB(0.34, 0.19, 0.22), a, { p: [0, 0.27, 0], m: 2 }), P(RB(0.012, 0.05, 0.03), '#1a1a1e', { p: [0.176, 0.3, 0.02] })); for (const z of [-0.045, 0.045]) L.push(P(RB(0.2, 0.17, 0.03), b, { p: [0, 0.36, z], m: 3 }), P(RB(0.165, 0.13, 0.034), '#e8c48a', { p: [0, 0.365, z], m: 0 })); }
  if (h === 'shark') L.push(dome(a, 1.02), sculpt(new THREE.ConeGeometry(0.13, 0.26, 24, 6), (v) => { v.z -= (v.y + 0.13) ** 2 * 1.5; v.x *= 0.22; }, () => a, 3, [0, 0.34, 0.02]));
  if (h === 'halo') L.push(P(T(0.13, 0.014, 10, 36), a, { p: [0, 0.35, -0.02], r: [Math.PI / 2 - 0.16, 0, 0], m: 5 }));
  if (h === 'crown') { L.push(P(C(0.176, 0.166, 0.075, 34), a, { p: [0, 0.165, -0.01], s: [1, 1, 1.1], m: 2 })); for (let i = 0; i < 8; i++) { const x = Math.cos(i * 0.785) * 0.168, z = Math.sin(i * 0.785) * 0.185 - 0.01; L.push(P(K(0.036, 0.1, 5), a, { p: [x, 0.245, z], m: 2 }), P(S(0.014), i % 2 ? b : '#2ee6d6', { p: [x * 1.02, 0.168, z * 1.02], m: 5 })); } }
  if (h === 'brain') { L.push(P(T(0.158, 0.012, 6, 30), '#7a1a1e', { p: [0, 0.13, -0.01], r: [Math.PI / 2, 0, 0], s: [1, 1.12, 1], m: 5 }), sculpt(new THREE.SphereGeometry(0.155, 40, 26), (v) => { const n = 1 + Math.sin(v.x * 70 + Math.sin(v.z * 48) * 2.6) * 0.055 - Math.exp(-((v.x / 0.012) ** 2)) * 0.13; v.multiplyScalar(n); v.z *= 1.12; v.y *= 0.72; }, () => a, 5, [0, 0.155, -0.01])); }
  if (h === 'antenna') { L.push(P(T(0.17, 0.012, 6, 30, Math.PI), a, { p: [0, 0.06, -0.01], m: 2 })); for (const s of [-1, 1]) L.push(P(C(0.006, 0.006, 0.24, 6), a, { p: [s * 0.11, 0.33, -0.01], r: [0, 0, -s * 0.38], m: 2 }), P(S(0.028, 12, 10), b, { p: [s * 0.155, 0.445, -0.01], m: 5 })); }
}
function headGeo(si, hat) {
  const skin = SKINS[si], hair = HAIR[si], dark = mixc(skin, '#1a0906', 0.45), lip = mixc(skin, '#7a2a28', 0.45), full = ['cap', 'chef', 'prop', 'viking', 'top', 'cowboy', 'shark', 'cone', 'toast', 'brain'].includes(hat.h), L = [];
  L.push(sculpt(new THREE.SphereGeometry(1, 56, 42), (v) => {
    const { x, y, z } = v, ax = Math.abs(x), l = Math.hypot(x, y, z) || 1, g = (a, b, c, w) => Math.exp(-(((ax - a) ** 2 + (y - b) ** 2 + (z - c) ** 2) / (w * w))); let r = 0; r += 0.012 * g(0.3, 0.32, 0.88, 0.24) - 0.017 * g(0.36, 0.14, 0.9, 0.17) + 0.012 * g(0.55, -0.12, 0.8, 0.22) + 0.022 * g(0, -0.82, 0.56, 0.24) + 0.012 * g(0.55, -0.6, 0.45, 0.28) + 0.008 * g(0, -0.42, 0.9, 0.16) - 0.006 * g(0, -0.6, 0.8, 0.12);
    const jaw = y < 0 ? 1 - 0.16 * y * y : 1; v.set((x / l) * (0.152 * jaw + r), (y / l) * (0.2 + r), (z / l) * (0.182 + r) - (y < 0 && z < 0 ? 0.03 * y * z : 0));
  }, (x, y, z) => { const ax = Math.abs(x); const line = 0.42 - (z < 0.35 ? (0.35 - z) * 0.75 : 0) + ax * 0.08; if (!full && y > line) return [hair, 4]; if (full && z < -0.1 && y > -0.35) return [hair, 4]; let c = skin; c = mixc(c, dark, Math.exp(-(((ax - 0.36) / 0.17) ** 2 + ((y - 0.13) / 0.12) ** 2)) * (z > 0 ? 0.4 : 0)); if (z > 0.3) { const by = y - 0.3 - (0.05 - (ax - 0.32) ** 2) * 0.5; if (Math.abs(by) < 0.035 && ax > 0.14 && ax < 0.56) return [hair, 4]; const m = Math.exp(-((x / 0.24) ** 4) - ((y + 0.44) / 0.06) ** 2); c = mixc(c, lip, m); if (Math.abs(y + 0.44 - x * x * 0.25) < 0.012 && ax < 0.24) c = dark; if (y < -0.34 && si % 3 !== 0) c = mixc(c, hair, 0.28 * ss(-0.34, -0.5, y)); } return c; }, 6));
  L.push(sculpt(S(0.026, 18, 14), (v) => { v.y *= 1.5; v.z *= 1.15; if (v.y < 0) v.x *= 1.35; }, () => skin, 6, [0, -0.005, 0.188]), P(cap(0.071, 0.14, 18, 4), skin, { p: [0, -0.24, -0.03], m: 6 }));
  for (const s of [-1, 1]) L.push(P(S(0.0225, 16, 12), '#e9e4da', { p: [s * 0.056, 0.026, 0.157], m: 5 }), P(S(0.0115, 12, 10), si % 3 ? '#3a2012' : '#3f6a86', { p: [s * 0.055, 0.026, 0.1705], m: 5 }), P(S(0.0062, 8, 6), '#050304', { p: [s * 0.0545, 0.026, 0.1775], m: 5 }), P(new THREE.SphereGeometry(0.0245, 14, 6, 0, 6.283, 0, 1.15), dark, { p: [s * 0.056, 0.026, 0.1565], r: [0.5, 0, 0], m: 6 }), P(T(0.026, 0.011, 7, 14), skin, { p: [s * 0.152, 0.005, -0.012], r: [0, s * 1.2, 0], s: [0.8, 1.35, 1], m: 6 }));
  hatParts(hat, L, hair); return merge(L);
}
function torsoGeo(w, top) {
  const t = w.trim, F = wrinkle(0.0035, 42), L = [], pt = w.paint;
  L.push(sculpt(cap(0.19, 0.36, 46, 26), (v) => { F(v); const sh = ss(0.02, 0.26, v.y), hem = ss(-0.1, -0.3, v.y); v.x *= 1.02 + sh * 0.36; v.z *= 0.8 + sh * 0.1 + hem * 0.12; }, (x, y, z) => {
    const ang = Math.atan2(z, x), ax = Math.abs(x);
    if (pt === 'stripe') return Math.floor(((ang + Math.PI) / 6.2832) * 22) % 2 ? t : top; if (pt === 'hoop') return Math.sin(y * 46) > 0 ? t : top; if (pt === 'half') return x > 0 ? t : top;
    if (pt === 'spots') return Math.sin(x * 48 + Math.sin(y * 30) * 1.5) * Math.sin(y * 42 + z * 20) > 0.45 ? t : top; if (pt === 'shirt') return z > 0 && ax < 0.03 + (y + 0.12) * 0.16 ? '#f2f0e8' : top;
    if (pt === 'bones') { if (z > 0) { if (ax < 0.018) return t; for (let i = 0; i < 5; i++) if (Math.abs(y - 0.2 + i * 0.075 + ax * 0.25) < 0.017 && ax < 0.15) return t; } return top; }
    if (pt === 'torn') return Math.sin(x * 60 + y * 31) * Math.sin(y * 53 + z * 40) > 0.52 ? t : top; if (pt === 'side' && ax > 0.155) return t; return y < -0.33 ? t : top;
  }, 0, [0, 0.27, 0]));
  L.push(P(T(0.085, 0.014, 8, 26), t, { p: [0, 0.555, -0.012], r: [Math.PI / 2 + 0.25, 0, 0], s: [1.1, 1, 1] })); if (!w.sleeve) for (const q of [-1, 1]) L.push(P(T(0.079, 0.0095, 8, 26), t, { p: [q * 0.232, 0.462, 0], r: [0, Math.PI / 2, q * 0.12], s: [1, 1.12, 1] })); const e = w.extra;
  if (e === 'bow') L.push(P(S(0.017), '#0b0b0e', { p: [0, 0.52, 0.13] }), ...[-1, 1].map((s) => P(K(0.03, 0.06, 4), '#0b0b0e', { p: [s * 0.036, 0.52, 0.13], r: [0, 0, s * 1.571] })), ...[0, 1, 2].map((i) => P(S(0.009), '#0b0b0e', { p: [0, 0.42 - i * 0.075, 0.178] })));
  if (e === 'wings') for (const s of [-1, 1]) for (const [y, r] of [[0.42, 0.21], [0.26, 0.15]]) L.push(P(S(r, 18, 10), '#dfeef2', { p: [s * r * 0.95, y, -0.23], s: [1, 0.55, 0.06], r: [0, s * 0.35, s * 0.35], m: 5 }));
  if (e === 'apron') L.push(sculpt(new THREE.CylinderGeometry(0.215, 0.235, 0.5, 20, 6, true, -0.95, 1.9), (v) => { v.x *= 1.05; v.z *= 0.93; }, (x, y) => (y > 0.21 ? '#c1121f' : '#e6e0d2'), 0, [0, 0.1, 0.012]), P(RB(0.12, 0.07, 0.01), '#cfc6b2', { p: [0, 0.12, 0.228] }));
  if (e === 'robe' || e === 'tails') L.push(sculpt(new THREE.CylinderGeometry(0.23, 0.3, 0.52, 34, 8, true, e === 'robe' ? 0.22 : 1.5, e === 'robe' ? 5.84 : 3.28), (v) => { const k = 1 + Math.sin(Math.atan2(v.z, v.x) * 9) * 0.03; v.x *= k; v.z *= k; }, (x, y) => (y < -0.22 ? t : top), 0, [0, -0.16, 0])); if (e === 'robe') L.push(P(T(0.215, 0.02, 8, 34), t, { p: [0, 0.1, 0], r: [Math.PI / 2, 0, 0], s: [1.05, 0.95, 1] }), P(cap(0.014, 0.16, 8, 2), t, { p: [0.05, 0.0, 0.215], r: [0, 0, 0.15] }));
  if (e === 'tails') for (let i = 0; i < 3; i++) for (const s of [-1, 1]) L.push(P(S(0.015), t, { p: [s * 0.095, 0.42 - i * 0.1, 0.168], m: 2 })); if (e === 'tails') for (const s of [-1, 1]) L.push(P(S(0.1, 14, 8), t, { p: [s * 0.27, 0.5, 0], s: [1.1, 0.35, 1], m: 2 }));
  if (e === 'cape') L.push(sculpt(new THREE.PlaneGeometry(0.62, 0.95, 26, 18), (v) => { const k = clamp(0.475 - v.y); v.z = -0.2 - k * 0.2 - Math.cos(v.x * 4) * 0.02 + Math.sin(v.x * 34 + v.y * 4) * 0.018 * (0.3 + k); v.x *= 0.78 + k * 0.4; }, () => t, 0, [0, 0.06, 0]), sculpt(new THREE.PlaneGeometry(0.62, 0.95, 26, 18).rotateY(Math.PI), (v) => { const k = clamp(0.475 - v.y); v.z = -0.206 - k * 0.2 - Math.cos(v.x * 4) * 0.02 + Math.sin(v.x * 34 + v.y * 4) * 0.018 * (0.3 + k); v.x *= 0.78 + k * 0.4; }, () => mixc(t, '#000', 0.3), 0, [0, 0.06, 0]));
  if (e === 'pack') { L.push(P(RB(0.34, 0.44, 0.17), '#c2c7d2', { p: [0, 0.32, -0.25] }), P(RB(0.2, 0.12, 0.05), '#8d94a4', { p: [0, 0.28, 0.19] }), P(T(0.125, 0.026, 10, 30), '#aeb4c2', { p: [0, 0.57, -0.01], r: [Math.PI / 2, 0, 0], m: 2 })); for (let i = 0; i < 4; i++) L.push(P(S(0.012), ['#ff2e63', '#ffd23f', '#3ecf5a', '#2ee6d6'][i], { p: [-0.06 + i * 0.04, 0.29, 0.222], m: 5 })); }
  return merge(L);
}
const limb = (r, h, y, col, mt, taper = 0.2) => sculpt(cap(r, h, 20, 12), (v) => { const k = 1 + (v.y / (h + 2 * r)) * taper + Math.exp(-(((v.y - h * 0.12) / (h * 0.4)) ** 2)) * 0.07; v.x *= k; v.z *= k; }, () => col, mt, [0, y, 0]);
function limbs(w, top, skin) {
  const F = wrinkle(0.004, 50), sl = w.sleeve, pn = w.pants, bones = w.paint === 'bones', up = [], lo = [], ul = [], ll = [];
  up.push(limb(0.062, 0.22, -0.15, sl || skin, sl ? 0 : 6)); up.push(P(S(0.074, 18, 14), sl || skin, { p: [-0.004, -0.03, 0], s: [0.95, 1.15, 1], m: sl ? 0 : 6 })); lo.push(limb(0.052, 0.24, -0.1, sl || skin, sl ? 0 : 6, 0.45)); if (sl) lo.push(P(T(0.047, 0.012, 6, 18), w.trim, { p: [0, -0.235, 0], r: [Math.PI / 2, 0, 0] })); else lo.push(P(T(0.043, 0.012, 6, 18), w.trim, { p: [0, -0.22, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 2.2] }));
  lo.push(P(S(0.044, 14, 10), skin, { p: [0, -0.285, 0], s: [0.62, 1.05, 1], m: 6 }), P(Cap(0.013, 0.04, 7), skin, { p: [0.012, -0.29, 0.05], r: [0.7, 0, 0.3], m: 6 })); for (let i = 0; i < 4; i++) lo.push(P(Cap(0.0115, 0.036, 7), skin, { p: [0.004, -0.335 + Math.abs(i - 1.4) * 0.005, 0.03 - i * 0.02], r: [0, 0, 0.16], m: 6 }), P(Cap(0.0108, 0.028, 7), skin, { p: [0.017, -0.367 + Math.abs(i - 1.4) * 0.005, 0.03 - i * 0.02], r: [0, 0, 0.75], m: 6 }));
  if (bones) { up.push(P(Cap(0.012, 0.2, 8), w.trim, { p: [0, -0.14, 0.062], m: 3 })); lo.push(P(Cap(0.01, 0.16, 8), w.trim, { p: [0, -0.12, 0.052], m: 3 })); }
  if (pn) ul.push(sculpt(cap(0.098, 0.28, 24, 14), F, () => pn, 0, [0, -0.22, 0])); else ul.push(limb(0.084, 0.28, -0.22, skin, 6), sculpt(new THREE.CylinderGeometry(0.112, 0.15, 0.36, 28, 10, true), (v) => { F(v); v.z *= 1.02; }, (x, y) => (y < -0.14 ? w.trim : w.shorts), 0, [0, -0.13, 0]), sculpt(new THREE.CylinderGeometry(0.108, 0.146, 0.36, 28, 4, true).scale(-1, 1, 1), F, () => mixc(w.shorts, '#000', 0.5), 0, [0, -0.13, 0])); ul.push(P(S(pn ? 0.112 : 0.122, 18, 12), w.shorts, { p: [0, 0.0, 0], s: [1, 0.8, 1.08] }));
  if (pn) ll.push(sculpt(cap(0.078, 0.33, 22, 14), F, () => pn, 0, [0, -0.135, 0])); else ll.push(limb(0.06, 0.32, -0.145, skin, 6, 0.55), P(C(0.05, 0.046, 0.12, 18), '#ece8de', { p: [0, -0.33, 0] }), P(T(0.049, 0.005, 6, 20), w.trim, { p: [0, -0.285, 0], r: [Math.PI / 2, 0, 0] })); if (bones) { ul.push(P(Cap(0.014, 0.26, 8), w.trim, { p: [0, -0.24, 0.096], m: 3 })); ll.push(P(Cap(0.012, 0.22, 8), w.trim, { p: [0, -0.17, 0.076], m: 3 })); }
  const sy = -0.4, shoe = w.shoe, sole = mixc(shoe, '#ffffff', 0.7); ll.push(sculpt(S(0.075, 26, 18), (v) => { const f = ss(-0.08, 0.08, v.z); v.x *= 0.68 + f * 0.1; v.y *= 0.95 - f * 0.32; v.z *= 1.85; if (v.y < -0.03) v.y = -0.03; }, (x, y, z) => (z > 0.052 ? mixc(shoe, '#000', 0.12) : Math.abs(y + z * 0.5) < 0.012 ? w.trim : shoe), 3, [0, sy, 0.055]), P(C(0.05, 0.056, 0.08, 18), shoe, { p: [0, sy + 0.055, -0.012], m: 3 }), P(RB(0.1, 0.028, 0.272), sole, { p: [0, sy - 0.038, 0.055], m: 3 }), ...[0, 1, 2, 3].map((i) => P(Cap(0.0045, 0.045, 5), '#f4f2ea', { p: [0, sy + 0.052 - i * 0.012, 0.045 + i * 0.022], r: [0, 0, Math.PI / 2] })));
  return { up: merge(up), lo: merge(lo), ul: merge(ul), ll: merge(ll) };
}
/** Skin is surface 6: none of the cracked make-up the clowns wear, a light sheen and faint pores. */
function skinned(m) {
  const f = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => { f(s, r); s.fragmentShader = s.fragmentShader.replace('normal=rBump(normal,faceDirection);', 'if(vMt<5.5)normal=rBump(normal,faceDirection);').replace('#include <emissivemap_fragment>', 'if(uReal>.5&&vMt>5.5){roughnessFactor=.5+.08*rG;diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*(.93+.1*rG),.85*(1.-rB));}\n#include <emissivemap_fragment>'); };
  m.customProgramCacheKey = () => (k ? k() : '') + 'skin'; return m;
}
/** Third-person guns: barrel along -Y so they follow the forearm. */
function gunGeo(id) {
  if(GUNS.some(g=>g.court&&g.id===id)){
    const parts=courtModel(id,false);
    const model=merge(parts).rotateX(-Math.PI/2);
    parts.forEach(g=>g.dispose());
    return model;
  }
  const D = '#22232a', M = '#7d8088', q = (g, c, x, y, z, o = {}) => P(g, c, { p: [x, y, z], m: 2, ...o }), L = [];
  if (id === 'pistol') L.push(q(RB(0.045, 0.25, 0.055), M, 0, -0.1, 0.05), q(RB(0.04, 0.05, 0.12), '#8a4014', 0, 0, 0.0, { m: 3 }));
  if (id === 'smg') L.push(q(RB(0.055, 0.32, 0.075), D, 0, -0.08, 0.05), q(C(0.017, 0.017, 0.2, 10), M, 0, -0.32, 0.05), q(RB(0.04, 0.05, 0.19), '#ffd23f', 0, -0.13, -0.06), q(RB(0.04, 0.05, 0.12), D, 0, 0, -0.01));
  if (id === 'shotgun') L.push(...[-1, 1].map((x) => q(C(0.024, 0.024, 0.52, 14), M, x * 0.025, -0.3, 0.06)), q(RB(0.08, 0.22, 0.07), '#3f2010', 0, 0, 0.05, { m: 3 }), q(RB(0.05, 0.22, 0.06), '#3f2010', 0, 0.18, 0.01, { m: 3, r: [0.3, 0, 0] }), q(RB(0.075, 0.2, 0.045), '#5d3216', 0, -0.26, 0.025, { m: 3 }));
  if (id === 'rail') L.push(q(RB(0.055, 0.36, 0.08), '#a9acb4', 0, -0.05, 0.05), ...[-1, 1].map((x) => q(RB(0.018, 0.5, 0.05), D, x * 0.03, -0.44, 0.06)), q(C(0.03, 0.03, 0.18, 14), D, 0, -0.04, 0.13), q(RB(0.02, 0.4, 0.02), '#c07bff', 0, -0.42, 0.06, { m: 5 }));
  if (id === 'launcher') L.push(q(C(0.085, 0.085, 0.5, 20), '#a85a80', 0, -0.18, 0.08, { m: 3 }), q(C(0.085, 0.11, 0.07, 20), '#fff8ea', 0, -0.44, 0.08, { m: 3 }), q(RB(0.045, 0.05, 0.12), D, 0, 0, -0.02));
  if (id === 'blower') L.push(q(C(0.09, 0.09, 0.2, 20), '#ff7a1a', 0, -0.02, 0.07), q(C(0.035, 0.055, 0.46, 16), D, 0, -0.34, 0.07), q(RB(0.045, 0.05, 0.12), D, 0, 0, -0.03));
  if (id === 'stapler') L.push(q(RB(0.06, 0.34, 0.05), '#e5123b', 0, -0.1, 0.08), q(RB(0.055, 0.34, 0.025), M, 0, -0.1, 0.03), q(RB(0.045, 0.05, 0.12), D, 0, 0, -0.03));
  return L.length ? merge(L) : null;
}
const esc = (s) => String(s ?? '').replace(/[^\p{L}\p{N} _.\-'!?]/gu, '').slice(0, 40);
function tagSprite(card) {
  const t = canvasTex(512, 144, (c, w, h) => { c.save(); c.beginPath(); c.roundRect(6, 6, w - 12, h - 12, 26); c.clip(); drawBanner(c, w, h, card.b); c.fillStyle = 'rgba(12,6,26,.62)'; c.fillRect(0, 0, w, h); c.restore(); c.textAlign = 'center'; c.fillStyle = '#fff6e6'; c.font = "400 50px 'Bowlby One',Impact,sans-serif"; c.fillText(esc(card.n) || 'Rookie', w / 2, 68, w - 50); c.fillStyle = '#ffd23f'; c.font = "800 36px 'Barlow Condensed','Arial Narrow',sans-serif"; c.fillText(`${card.l | 0 || 1}  ${esc(card.t)}`, w / 2, 114, w - 50); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, fog: false })); s.scale.set(1.25, 0.35, 1); return s;
}
/**
 * Human player in the realistic style. Same joints as makeClown, so poseClown drives it.
 * card: { n: name, l: level, t: title text, o: outfit id, h: hat id, c: jersey colour, s: skin 0..5, b: banner id }. Anything missing falls back to a default.
 */
// Run once per finished part, before the first upload. The left and right
// limbs already share geometry. Jersey decals, sprites and UVs stay untouched.
function compactRig(g) {
  if (!g || g.index || !g.attributes.mt) return g;
  const input = {};
  for (const [key,a] of Object.entries(g.attributes)) {
    if (a.isInterleavedBufferAttribute || a.normalized || a.itemSize !== (key === 'mt' ? 1 : 3)) return g;
    input[key] = a.array;
  }
  const data = indexCostume(input);
  if (data) {
    for (const key of Object.keys(input))
      g.setAttribute(key, new THREE.BufferAttribute(data[key], g.attributes[key].itemSize));
    g.setIndex(new THREE.BufferAttribute(data.index, 1));
  }
  return g;
}
export function makeBaller(card = {}, { tag = true } = {}) {
  card = card || {}; const o = item(card.o, 'outfit'), hat = item(card.h, 'hat'), w = o.w, H = hash(card.n || 'Rookie'), top = /^#[0-9a-f]{6}$/i.test(card.c || '') ? card.c : w.top, si = Number.isInteger(card.s) && SKINS[card.s] ? card.s : H % SKINS.length, junk = [];
  const mat = skinned(realize(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.02, envMapIntensity: 2.2 }))), G = (g) => (junk.push(g), compactRig(g));
  const mk = (g, par, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, mat); m.castShadow = true; const q = new THREE.Group(); q.position.set(x, y, z); q.add(m); par.add(q); q.mesh = m; return q; };
  const root = new THREE.Group(), hips = new THREE.Group(); root.add(hips); hips.position.y = 0.9; const p = { hips }, A = limbs(w, top, SKINS[si]); Object.values(A).forEach(G);
  p.torso = mk(G(torsoGeo(w, top)), hips); p.head = mk(G(headGeo(si, hat)), hips, 0, 0.82, 0.02);
  const eyes = new THREE.Mesh(G(merge([-1, 1].map((s) => P(S(0.0032, 6, 5), '#fff', { p: [s * 0.0535 + 0.004, 0.0315, 0.1805] })))), new THREE.MeshBasicMaterial({ color: '#ffffff' })); p.head.add(eyes);
  for (const [n, x] of [['L', 1], ['R', -1]]) { p['arm' + n] = mk(A.up, hips, x * 0.268, 0.48, 0); p['fore' + n] = mk(A.lo, p['arm' + n], 0, -0.3, 0); p['leg' + n] = mk(A.ul, hips, x * 0.115, 0.02, 0); p['shin' + n] = mk(A.ll, p['leg' + n], 0, -0.44, 0); }
  let numT, numM; if (w.num !== 0) { numT = canvasTex(128, 128, (c) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = "400 92px 'Bowlby One',Impact,sans-serif"; c.lineWidth = 12; c.lineJoin = 'round'; c.strokeStyle = '#17121fcc'; c.strokeText(H % 100, 64, 70, 116); c.fillStyle = w.trim; c.fillText(H % 100, 64, 70, 116); }); numM = new THREE.MeshStandardMaterial({ map: numT, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }); for (const b of [0, 1]) { const m = new THREE.Mesh(G(new THREE.CylinderGeometry(0.2, 0.2, 0.2, 14, 1, true, -0.55, 1.1)), numM); m.position.y = 0.3; m.rotation.y = b * Math.PI; m.scale.set(1.12, 1, 0.94); p.torso.mesh.add(m); } }
  let sp = null; if (tag) { sp = tagSprite(card); sp.position.y = 2.28 + (hat.h && !['band'].includes(hat.h) ? 0.22 : 0); root.add(sp); }
  let gm = null; const gun = new THREE.Group(); gun.position.set(0.01, -0.33, 0.02); p.foreR.add(gun);
  return {
    type: 'baller', root, p, mat, eyes, scale: 1, hipY: 0.9, stilt: false, phase: (H % 628) / 100, color: new THREE.Color(top), tag: sp, gun: null,
    setGun(id) { if (id === this.gun) return; this.gun = id; if (gm) { gun.remove(gm); gm.geometry.dispose(); gm = null; } const g = compactRig(gunGeo(id)); if (g) { gm = new THREE.Mesh(g, mat); gm.castShadow = true; gun.add(gm); } },
    dispose() { root.removeFromParent(); this.setGun(null); for (const g of junk) g.dispose(); mat.dispose(); eyes.material.dispose(); numT?.dispose(); numM?.dispose(); if (sp) { sp.material.map.dispose(); sp.material.dispose(); } },
  };
}
