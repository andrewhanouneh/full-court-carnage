// IDs are part of the room protocol and the links on the studio site.
const split = (x) => x.split('|');
export const rogues = split(
  'The Loading Screen|The Entire State of Ohio|Terms and Conditions|The Last Brain Cell|World’s Strongest Baby|Infinite Accountant|The Wi-Fi Router|Final Shopping Cart|The Main Menu|The Concept of Gravity|Previous Final Boss|WhyMania Board of Directors',
);
export const attacks = split(
  'Buffering|Corn belt|Binding contract|Skill theft|Temper quake|Bankruptcy|Packet loss|Bad wheel|Settings reset|Gravity well|Severance package|Motion carried',
);
attacks.push('Escalation','Repossession','Needle storm','Prediction','Click trap','Impact winter');
export const cards = [
  [
    'WhyWorld • Buy Milk',
    'Walk up to a shop and use L to start a job. Finish three, defeat the board and get milk.',
  ],
  ['Grand Theft Grandma', 'Ride through five bingo gates and escape the patrol.'],
  ['Minimum Wage Warfare', 'Protect your checkout. Restock it with three deliveries before it breaks.'],
  ['The Floor Is Actually Lava', 'Jump as the lava rises. Land on four cool islands.'],
  ['Dad Simulator 3000', 'Collect charcoal and deliver it to three barbecues. Keep the lawns clear.'],
  ['Unpaid Internship', 'Retrieve three contracts from the office dragon and file them.'],
  ['Refrigerator Royale', 'Press L to blast rivals away from the freezer. Hold it for 15 seconds.'],
  ['Please Remain Seated', 'Collect the missing tickets then return to the plane before it crashes.'],
  ['The HOA', 'Build four fences. Hold construction through a surprise inspection.'],
  ['Accidentally Summoned', 'Collect three books and survive the creatures each spell summons.'],
  ['Get In The Van', 'Deliver three heavy sofas. L drops furniture for a teammate.'],
  ['Mall Cop Apocalypse', 'Ride through the mall. Stop eight looters before the lights go out.'],
  ['The Last Slice', 'Steal pizza from the opposition and deliver it to your base three times.'],
  ['Grocery sprint', 'Sweep seven aisles before closing time.'],
  ['Ragdoll diving', 'Use L to launch. Land on the blue target three times.'],
  ['Office-chair downhill', 'Fight the slope to clear five gates in your jet chair.'],
  ['Extreme parallel parking', 'Stop the bus inside three marked bays, facing downcourt.'],
  ['Synchronized sleeping', 'Settle on the pillow together without moving for eight seconds.'],
  ['Lawn mower derby', 'Ram six mannequins in a monster truck.'],
  ['Shopping cart jousting', 'Charge the targets in a rocket cart. Hit five at speed.'],
  ['Human bowling', 'Aim at pins and press L to launch yourself. Knock down six.'],
  ['Furniture assembly', 'Bring matching parts to three work benches. L rotates your part.'],
  ['Full-contact musical chairs', 'Get inside the shrinking circle when the horn sounds. Win three beats.'],
  ['Elevator etiquette', 'Wait on the mark, then board when the doors open. Repeat three times.'],
  ['ER speedrun', 'Carry medicine to four patients before the countdown expires.'],
  ['Everyone Is the Basketball', 'Bounce through the glowing hoop zone. L launches a power bounce.'],
  ['Divorce Court', 'Grab furniture. Deliver it to your team’s baseline. Shoot the carrier to steal.'],
  ['One Giant vs the Bench', 'One giant hunts the bench. L slams the ground or builds a turret.'],
  ['Courtroom Carnage', 'KOs put the scorer on trial. L votes guilty, J then L for mercy.'],
  ['The Truman Tournament', 'The star scores baskets. Everyone else uses L to aim disasters.'],
  ['Reverse Hide and Seek', 'Find the hidden player and stay close. The last seeker loses.'],
  ['Basketball Civilization', 'Gather tech at beacons. L spends tech on increasingly silly weapons.'],
  ['The Auction House', 'J selects your bid. L bids for the next lot of gear, gravity or a ride.'],
  ['Insurance Fraud Olympics', 'Collect points from high-speed impacts. L launches you.'],
  ['Hot Potato Universe', 'L passes the planet bomb to a nearby rival. Survive each detonation.'],
  ['Zombie Tycoon', 'Serve customers at the counter, then L to invest profits in automation.'],
  ['Infinite Elevator', 'Every floor is a different district. Clear it and ride to the next.'],
  ['Protect the Last Chicken Nugget', 'Escort the crown by staying close. Keep enemies away.'],
  ['Zombie Evolution', 'Each kill makes the horde tougher against that weapon. Switch often.'],
  ['Build Your Own Apocalypse', 'Build during daylight. Defend the core through five nights.'],
  ['Reverse Apocalypse', 'Infect the defenders with L at close range. Convert twelve.'],
  ['Survival Road Trip', 'Drive the RV through gold checkpoints. Find fuel before it runs dry.'],
  ['The Last Tuesday', 'L rewinds to your recorded position and sends a ghost to fight.'],
  ['Zombie Commander', 'The host spends command points with L to deploy a horde against guests.'],
  ['Escape the Simulation', 'Find five glitches before the simulation resets. L deletes nearby enemies.'],
  ['WhyMania Workshop', 'Test your creation. Clear three custom waves to win.'],
  ['WhyMania Olympics', 'Twelve events in one run. Medal in every event.'],
  ['WhyWorld After Dark', 'Run three storefront jobs and buy milk during a zombie outbreak.'],
];
export const series = cards.map(([title, hint], j) => [
  title,
  j >= 25 && j < 35 ? 'versus' : j >= 35 && j !== 46 ? 'zombies' : 'match',
  hint,
]);
export const rideFor = { 18: 0, 28: 0, 32: 9, 33: 8, 35: 1, 36: 2, 58: 8 };
export const isTown = (r) => r === 17 || r === 64;
export const kitNames = ['Bounce', 'Fury', 'Freeze', 'Shove', 'Meteor', 'Vortex'];
export const triggers = ['At wave start', 'Every 15 seconds', 'After a KO', 'On a basket'];
export const responses = [
  'Drop a turret',
  'Heal the room',
  'Summon a brute',
  'Trigger a disaster',
  'Launch everyone',
];
export function recipe(v) {
  if (!Array.isArray(v)) v = [];
  return [3, 5, 5, 3, 4, 29, 29, 29, 3, 3, ...Array(35).fill(5)].map((max, i) =>
    Number.isInteger(v[i]) && v[i] >= 0 && v[i] <= max ? v[i] : i >= 5 && i < 8 ? 12 + i : 0,
  );
}
