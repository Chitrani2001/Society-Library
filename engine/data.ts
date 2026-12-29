import type { Item, Resident } from './types.ts';

export const SOCIETY = { name: 'Lakeview Residency', towers: 8 };

/** Where each tower's lobby stands, in walking minutes. Used for "how far is it". */
export const TOWERS: Record<string, [number, number]> = { A: [0, 0], B: [2, 0], C: [4, 0], D: [6, 0], E: [0, 3], F: [2, 3], G: [4, 3], H: [6, 3] };

export const RESIDENTS: Resident[] = [
  { id: 'kiran', name: 'Kiran Rao', flat: 'H-102', color: '#B9E0F2', verified: true, since: 2023, lent: 4, borrowed: 9, onTime: 100 },
  { id: 'meera', name: 'Meera Iyer', flat: 'B-704', color: '#FFE88A', verified: true, since: 2019, lent: 31, borrowed: 6, onTime: 100 },
  { id: 'arjun', name: 'Arjun Nair', flat: 'H-801', color: '#CDE8CF', verified: true, since: 2021, lent: 17, borrowed: 12, onTime: 92 },
  { id: 'priya', name: 'Priya Shah', flat: 'G-303', color: '#F6CFCB', verified: true, since: 2020, lent: 22, borrowed: 15, onTime: 93 },
  { id: 'dev', name: 'Dev Menon', flat: 'D-1105', color: '#DAD3F1', verified: true, since: 2022, lent: 9, borrowed: 3, onTime: 100 },
  { id: 'rohan', name: 'Rohan Das', flat: 'C-305', color: '#E3DED5', verified: false, since: 2026, lent: 0, borrowed: 0, onTime: 100 },
];
export const GUARD = { id: 'guard', name: 'Suresh', post: 'Main gate' };
export const COMMITTEE = { id: 'committee', name: 'Farida Khan', post: 'Society secretary' };

export const CATEGORIES = [
  { id: 'tools', name: 'Tools', icon: 'hammer-screwdriver' },
  { id: 'camping', name: 'Camping', icon: 'tent' },
  { id: 'games', name: 'Games', icon: 'dice-multiple-outline' },
  { id: 'party', name: 'Party', icon: 'party-popper' },
  { id: 'travel', name: 'Travel', icon: 'bag-suitcase-outline' },
  { id: 'home', name: 'Home', icon: 'home-outline' },
  { id: 'kitchen', name: 'Kitchen', icon: 'pot-steam-outline' },
  { id: 'sports', name: 'Sports', icon: 'badminton' },
] as const;

const item = (id: string, owner: string, category: string, name: string, about: string, parts: string[], deposit: number, more: Partial<Item> = {}): Item => ({
  id, owner, category, name, about, parts, deposit, condition: 'Good', maxDays: 5, instant: false, gate: true, rating: 4.8, loans: 8, paused: false, blocked: [], photo: id, ...more,
});

export const ITEMS: Item[] = [
  item('drill', 'meera', 'tools', 'Hammer drill, 13 mm', 'Drills concrete, brick and wood. Please use the right bit for the wall.', ['Drill', 'Chuck key', '6 mm masonry bit'], 1500, { loans: 23, rating: 4.9, maxDays: 4 }),
  item('ladder', 'meera', 'tools', 'Aluminium stepladder', 'Reaches ceiling fans and lofts. Fits in the service lift.', ['Ladder', 'Rubber feet'], 1000, { loans: 19, gate: false, maxDays: 3 }),
  item('jigsaw', 'dev', 'tools', 'Cordless jigsaw', 'For curved cuts in ply and board. Battery lasts about 40 minutes.', ['Jigsaw', 'Battery', 'Two blades'], 2000, { loans: 6, rating: 4.6 }),
  item('saw', 'dev', 'tools', 'Circular saw', 'Straight cuts in timber. Use between 9 AM and 6 PM only.', ['Saw', 'Guide rail'], 2500, { loans: 3, condition: 'Fair', rating: 4.4, maxDays: 3 }),
  item('roller', 'priya', 'tools', 'Paint roller set', 'Enough for one room. Wash it before you return it.', ['Roller', 'Tray', 'Handle'], 300, { loans: 11, condition: 'Fair', instant: true, rating: 4.5 }),
  item('gluegun', 'priya', 'tools', 'Hot glue gun', 'Good for school projects and small repairs.', ['Glue gun'], 200, { loans: 14, instant: true }),
  item('tent', 'arjun', 'camping', 'Dome tent', 'Light and quick to pitch. Dry it fully before you pack it.', ['Tent', 'Poles', 'Pegs', 'Bag'], 2000, { loans: 12, rating: 4.9, maxDays: 7 }),
  item('backpack', 'arjun', 'camping', 'Trekking backpack', 'Adjustable frame with a side net for bottles.', ['Backpack'], 1200, { instant: true, maxDays: 10, loans: 9 }),
  item('stove', 'dev', 'camping', 'Portable gas stove', 'Folds small. Buy your own gas can.', ['Burner', 'Case'], 600, { loans: 5, rating: 4.7, maxDays: 7 }),
  item('hammock', 'priya', 'camping', 'Garden hammock', 'Holds one adult. Hooks are not included.', ['Hammock', 'Two ropes'], 400, { instant: true, condition: 'Like new', loans: 4 }),
  item('carrom', 'arjun', 'games', 'Carrom board, full size', 'Smooth surface, with a full set of coins.', ['Board', '19 coins', 'Two strikers'], 800, { loans: 27, rating: 4.9 }),
  item('chess', 'meera', 'games', 'Wooden chess set', 'Weighted pieces. Please count them before you return it.', ['Board', '32 pieces'], 500, { instant: true, loans: 10, maxDays: 7 }),
  item('monopoly', 'priya', 'games', 'Monopoly', 'All cards and money are there.', ['Board', 'Cards', 'Money', 'Tokens'], 300, { instant: true, loans: 16 }),
  item('scrabble', 'dev', 'games', 'Scrabble', 'Tile bag and four racks.', ['Board', '100 tiles', 'Four racks'], 300, { instant: true, loans: 7 }),
  item('projector', 'meera', 'party', 'Full HD projector', 'Bright enough for a terrace screening after sunset.', ['Projector', 'Power cable', 'HDMI cable', 'Remote'], 4000, { condition: 'Like new', loans: 21, rating: 4.9, maxDays: 2 }),
  item('grill', 'arjun', 'party', 'Charcoal grill', 'Feeds about eight. Allowed only in the clubhouse lawn.', ['Grill', 'Tongs', 'Brush'], 1000, { loans: 8, condition: 'Fair', gate: false, maxDays: 2 }),
  item('table', 'priya', 'party', 'Folding table', 'Seats six. Folds flat.', ['Table'], 700, { loans: 18, gate: false, maxDays: 3 }),
  item('chair', 'priya', 'party', 'Folding chairs, set of 4', 'White, easy to wipe clean.', ['Four chairs'], 800, { loans: 20, gate: false, maxDays: 3, instant: true }),
  item('suitcase', 'dev', 'travel', 'Large hard suitcase', 'Check-in size with a number lock.', ['Suitcase', 'Lock code card'], 1500, { loans: 6, maxDays: 14 }),
  item('cabin', 'meera', 'travel', 'Cabin suitcase', 'Fits most overhead bins.', ['Suitcase'], 1200, { condition: 'Like new', loans: 5, maxDays: 14, instant: true }),
  item('vacuum', 'arjun', 'home', 'Vacuum cleaner', 'Strong suction for carpets and sofas. Empty the bag after use.', ['Vacuum', 'Hose', 'Two heads'], 1500, { loans: 13, maxDays: 2 }),
  item('airbed', 'dev', 'home', 'Single air bed', 'For guests. Takes five minutes to fill.', ['Air bed', 'Pillow'], 900, { loans: 9, rating: 4.7, maxDays: 7 }),
  item('waffle', 'meera', 'kitchen', 'Waffle maker', 'Makes four at a time. Let it cool before you clean it.', ['Waffle maker'], 600, { condition: 'Like new', instant: true, loans: 7, maxDays: 3 }),
  item('racket', 'arjun', 'sports', 'Squash racket and ball', 'Freshly strung for the clubhouse court.', ['Racket', 'Ball'], 500, { instant: true, loans: 5, maxDays: 7 }),
  item('pump', 'kiran', 'sports', 'Bicycle pump', 'Works with both common valve types.', ['Pump'], 200, { instant: true, loans: 12 }),
];
