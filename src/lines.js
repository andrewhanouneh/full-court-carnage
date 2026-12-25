/** Broadcast booth: Chip Sterling (play by play) and Barb Wyre (colour, zero sympathy). */
export const LINES = {
  tip: ['Chip: And we are underway! The clowns look focused. Mostly on you.', 'Barb: I have seen the scouting report. It is a drawing of a knife.', 'Chip: Tip-off! Remember folks, it is only a foul if the ref survives.'],
  make: ['Chip: Cash! That one paid its taxes.', 'Barb: Nothing but net. And one tooth.', 'Chip: Shooter took the shot, the shot took a clown, everybody got home safe.', 'Barb: Smooth. Like a buttered seal.', 'Chip: Bottom of the net! The crowd honks its approval.'],
  three: ['Chip: From downtown! From a different tax bracket!', 'Barb: Three points. The clowns can count to two, so this will confuse them.', 'Chip: That ball had a boarding pass.'],
  deep: ['Chip: FROM THE PARKING LOT! Release the ducks!', 'Barb: That shot was illegal in nine states.'],
  dunk: ['Chip: OH MY SQUEAKY SHOES! PUT IT DOWN!', 'Barb: That rim has a family, you monster.', 'Chip: That dunk brought the building with it!'],
  poster: ['Chip: POSTERIZED! Frame it! Hang it in a dentist office!', 'Barb: That clown is going to be a trading card. A sad one.'],
  miss: ['Barb: Brick. You could build a nice patio with those.', 'Chip: Off the iron! The iron is fine, thanks for asking.', 'Barb: My nana shoots better, and she is a lamp.'],
  clownScore: ['Barb: The clowns score. This is embarrassing for everyone with bones.', 'Chip: Two points for the big shoes!', 'Barb: You let a man in a ruffle dunk on you. Think about that.'],
  streak: ['Chip: They are dropping like whoopee cushions!', 'Barb: Somebody call their moms. Collect.', 'Chip: That is a full tiny car worth of clowns, gone!'],
  head: ['Barb: Right in the honker.', 'Chip: That nose is now a satellite.'],
  fire: ['Chip: ON FIRE! Not the medical kind!', 'Barb: Somebody get a marshmallow.'],
  death: ['Barb: And down goes our hero. I had money on that. Imaginary money. Lots of it.', 'Chip: To the bench! The bench is a coffin with cushions!'],
  boss: ['Chip: Is that... oh no. That is GRANDMASTER GIGGLES! He has a permit for that hammer!', 'Barb: Baskets hurt him. Emotionally, and also with damage.'],
  own: ['Barb: Wrong basket. Bold. Stupid, but bold.'],
  trick: ['Chip: SHOT IT IN! With a GUN! Is that legal? It is now!', 'Barb: I am calling my old physics teacher to apologise.'],
  barrel: ['Barb: There is a man in that barrel. He has made his choices.', 'Chip: Rolling clown! Step aside and shoot the end with the feet!', 'Barb: That barrel is rated for pickles. Not for this.'],
  split: ['Chip: That was two clowns in one coat!', 'Barb: I knew it. Nobody that tall orders that much juice.', 'Chip: The coat has filed for separation!'],
  steal: ['Chip: Picked his pocket! Which was full of scarves!'],
  buzzer: ['Chip: That is the buzzer! Hydrate, reload, stretch the hamstrings!', 'Barb: Quarter over. Please return your trays and your limbs.'],
};
export const MODS = [
  { id: 'bighead', name: 'BIG HEAD TIME', sub: 'Their noggins have been inflated' },
  { id: 'dance', name: 'MANDATORY DANCE BREAK', sub: 'It is in their contract', dur: 7 },
  { id: 'lowgrav', name: 'GRAVITY IS ON LUNCH', sub: 'Back in ten seconds' },
  { id: 'tiny', name: 'FUN SIZE CLOWNS', sub: 'Please do not eat them' },
  { id: 'bullettime', name: 'SLOW MOTION SPONSORED BY SOUP', sub: 'Soup. It is wet food.', dur: 6 },
  { id: 'double', name: 'DOUBLE TOKENS', sub: 'The accountant is at the dentist' },
  { id: 'ducks', name: 'DUCK WEATHER', sub: 'Light quacking, clearing by evening', dur: 5 },
  { id: 'beach', name: 'THE BALL IS HUGE NOW', sub: 'No further questions' },
];
export const SHOP = [
  { id: 'shotgun', gun: 2, name: 'Double Dribble', desc: 'Two barrels. Zero manners.', price: 110, icon: 'gun' },
  { id: 'rail', gun: 3, name: 'Full Court Press', desc: 'Rail gun. Goes through every clown in line.', price: 200, icon: 'gun' },
  { id: 'launcher', gun: 4, name: 'Just Desserts', desc: 'Launches explosive cream pies.', price: 280, icon: 'gun' },
  { id: 'blower', gun: 5, name: 'Foul Wind', desc: 'Leaf blower. Moves clowns to somebody else\'s yard.', price: 150, icon: 'gun' },
  { id: 'stapler', gun: 6, name: 'The Paperwork', desc: 'Staples clowns to the floor. In triplicate.', price: 240, icon: 'gun' },
  { id: 'green', name: 'Butter Fingers Cure', desc: 'Wider green window on every shot.', price: 60, max: 3 },
  { id: 'hp', name: 'Chewable Vitamins', desc: '+30 max health.', price: 70, max: 3 },
  { id: 'dmg', name: 'Spicy Bullets', desc: '+20% gun damage.', price: 90, max: 3 },
  { id: 'reload', name: 'Tiny Quick Hands', desc: 'Reload 25% faster.', price: 60, max: 2 },
  { id: 'speed', name: 'Rocket Sneakers', desc: 'Move 10% faster, slide further.', price: 70, max: 2 },
  { id: 'jump', name: 'Trampoline Socks', desc: 'A third jump. Dunk from further out.', price: 120, max: 1 },
  { id: 'magnet', name: 'Clingy Ball', desc: 'Ball flies to you after every basket.', price: 100, max: 1 },
  { id: 'bean', name: 'Pinball Wizardry', desc: 'Thrown ball bounces to 3 more clowns.', price: 90, max: 2 },
  { id: 'timeout', name: 'Extra Timeout', desc: '+1 life. Tastes like orange slices.', price: 130, max: 9 },
];
export const DIFF = {
  rookie: { name: 'Rookie', hp: 0.75, dmg: 0.5, speed: 0.86, count: 0.75, boss: 0.6, lives: 6 },
  starter: { name: 'Starter', hp: 1, dmg: 0.9, speed: 1, count: 1, boss: 0.9, lives: 4 },
  legend: { name: 'Legend', hp: 1.3, dmg: 1.4, speed: 1.18, count: 1.4, boss: 1.5, lives: 2 },
};
export const STREAKS = [
  { n: 6, id: 'balls', name: 'FREE THROW FRENZY', sub: 'Homing basketballs' },
  { n: 12, id: 'zamboni', name: "GRANDMA'S ZAMBONI", sub: 'She never got a licence' },
  { n: 18, id: 'rain', name: 'RAINING THREES', sub: 'Exploding balls from the sky' },
  { n: 25, id: 'goose', name: 'THE GOOSE', sub: 'Nobody survives the goose' },
];
