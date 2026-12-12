// Original characters & costumes (no third-party IP). Seeded into Supabase by tools/gen_seed.mjs
export const BRAWLERS = [
  { id: 'rex', name: 'Rex', role: 'Marksman', cls: 'bolt', weapon: 'bow', hp: 100, speed: 9, rate: .28, dmg: 14, pspeed: 26, pierce: 0, bcolor: 0xffee88, sup: 'Arrow Storm', supd: 'Fires a ring of 14 arrows.', cost: 0, desc: 'Fast, accurate bow. Great all-rounder.' },
  { id: 'brutus', name: 'Brutus', role: 'Tank', cls: 'melee', weapon: 'sword', hp: 170, speed: 7.5, rate: .55, dmg: 34, range: 3.4, arc: 6.3, bcolor: 0xffffff, sup: 'Earthquake', supd: 'Slams the ground, hurting and stunning all nearby.', cost: 0, desc: 'Huge health. Spins his blade at anything close.' },
  { id: 'luna', name: 'Luna', role: 'Sniper', cls: 'bolt', weapon: 'staff', hp: 90, speed: 8, rate: .42, dmg: 20, pspeed: 18, pierce: 3, bcolor: 0x66ffff, sup: 'Nova Burst', supd: 'Ten huge piercing orbs in every direction.', cost: 250, desc: 'Piercing magic orbs shred lines of enemies.' },
  { id: 'blaze', name: 'Blaze', role: 'Shotgunner', cls: 'spread', weapon: 'shotgun', hp: 125, speed: 8.2, rate: .7, dmg: 11, pellets: 5, spread: .55, pspeed: 22, life: .55, bcolor: 0xff9933, sup: 'Hail of Lead', supd: 'A massive cone blast of 24 pellets.', cost: 450, desc: 'Devastating up close. Five pellets per shot.' },
  { id: 'boomer', name: 'Boomer', role: 'Artillery', cls: 'lob', weapon: 'launcher', hp: 105, speed: 7.8, rate: .9, dmg: 30, blast: 2.8, pspeed: 15, bcolor: 0xff5533, sup: 'Carpet Bomb', supd: 'Seven bombs rain down in a line.', cost: 650, desc: 'Lobs bombs that explode in an area.' },
  { id: 'shade', name: 'Shade', role: 'Assassin', cls: 'melee', weapon: 'dagger', hp: 85, speed: 10.5, rate: .24, dmg: 13, range: 2.6, arc: 1.7, bcolor: 0xcc66ff, sup: 'Shadow Dash', supd: 'Dash through enemies, invulnerable.', cost: 900, desc: 'Blistering speed and rapid slashes.' }
];

export const SKINS = [
  { id: 'classic', name: 'Classic', color: '#4aa8ff', hat: 'none', glow: 0, cape: 0, cost: 0, rarity: 'common' },
  { id: 'custom', name: 'Custom Color', color: '#4aa8ff', hat: 'none', glow: 0, cape: 0, cost: 0, rarity: 'common' },
  { id: 'frost', name: 'Frostbite', color: '#7fe9ff', hat: 'halo', glow: 1, cape: 0, cost: 150, rarity: 'rare' },
  { id: 'inferno', name: 'Inferno', color: '#ff4a2e', hat: 'horns', glow: 1, cape: 1, cost: 200, rarity: 'rare' },
  { id: 'candy', name: 'Candy Pop', color: '#ff6fb5', hat: 'cone', glow: 0, cape: 0, cost: 120, rarity: 'common' },
  { id: 'cyber', name: 'Cyber Ops', color: '#35f08a', hat: 'antenna', glow: 1, cape: 0, cost: 300, rarity: 'epic' },
  { id: 'shadow', name: 'Shadow Guard', color: '#2a2a44', hat: 'helmet', glow: 0, cape: 1, cost: 350, rarity: 'epic' },
  { id: 'royal', name: 'Royal Gold', color: '#ffc928', hat: 'crown', glow: 1, cape: 1, cost: 600, rarity: 'legendary' }
];

export const PERKS = [
  { id: 'hp', n: '❤️ Vitality', d: '+20% max health', f: m => m.hp *= 1.2 },
  { id: 'dmg', n: '💥 Power Up', d: '+15% damage', f: m => m.dmg *= 1.15 },
  { id: 'spd', n: '👟 Swift Boots', d: '+10% move speed', f: m => m.spd *= 1.1 },
  { id: 'rate', n: '⚡ Quick Hands', d: '+15% attack speed', f: m => m.rate *= 1.15 },
  { id: 'vamp', n: '🧛 Vampire', d: 'Heal 6% of damage dealt', f: m => m.vamp += .06 },
  { id: 'pierce', n: '🎯 Piercing', d: 'Shots pierce +1 enemy', f: m => m.pierce += 1 },
  { id: 'sup', n: '🌟 Super Charge', d: '+35% super charge rate', f: m => m.sup *= 1.35 },
  { id: 'dash', n: '💨 Nimble', d: 'Dash cooldown -30%', f: m => m.dash *= .7 },
  { id: 'magnet', n: '🧲 Magnet', d: 'Pickups fly to you', f: m => m.magnet += 3 },
  { id: 'elix', n: '🧪 Elixir Well', d: '+50% elixir regeneration', f: m => m.elix *= 1.5 }
];

export const LEAGUES = [[0, 'Bronze'], [40, 'Silver'], [120, 'Gold'], [260, 'Crystal'], [450, 'Master'], [700, 'Champion'], [1000, 'Legend']];
export const MAXLEVEL = 10;
