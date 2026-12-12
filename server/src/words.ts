import { ImposterWordPair } from './types.js';

export const BUILTIN_SKETCH_WORDS: string[] = [
  'pizza', 'astronaut', 'bicycle', 'volcano', 'penguin', 'guitar', 'lighthouse',
  'skateboard', 'cactus', 'hamburger', 'octopus', 'helicopter', 'snowman',
  'pineapple', 'headphones', 'dragon', 'campfire', 'umbrella', 'butterfly',
  'telescope', 'sandwich', 'submarine', 'rainbow', 'tornado', 'backpack',
  'kangaroo', 'microphone', 'rollercoaster', 'mushroom', 'camera', 'pyramid',
  'dolphin', 'alarm clock', 'surfboard', 'pancakes', 'treasure chest', 'ninja',
  'flamingo', 'spaceship', 'watermelon', 'basketball', 'crown', 'ghost',
  'jellyfish', 'keyboard', 'mountain', 'popcorn', 'robot', 'sunglasses',
  'treehouse', 'unicorn', 'waterfall', 'wizard', 'zombie', 'avocado',
  'boomerang', 'compass', 'dinosaur', 'espresso', 'fireworks', 'giraffe',
  'hotdog', 'igloo', 'jigsaw', 'kettle', 'lantern', 'mermaid', 'notebook',
  'origami', 'parachute', 'quicksand', 'rocket', 'scarecrow', 'trampoline',
  'vacuum', 'whale', 'xylophone', 'yacht', 'zipper', 'iceberg', 'donut',
];

export const BUILTIN_IMPOSTER_PAIRS: ImposterWordPair[] = [
  { word: 'Pizza', decoy: 'Pasta', hint: 'Italian Food' },
  { word: 'Coffee', decoy: 'Tea', hint: 'Morning Drink' },
  { word: 'Netflix', decoy: 'YouTube', hint: 'Video Streaming' },
  { word: 'Basketball', decoy: 'Volleyball', hint: 'Court Sport' },
  { word: 'Guitar', decoy: 'Violin', hint: 'String Instrument' },
  { word: 'Beach', decoy: 'Swimming Pool', hint: 'Summer Spot' },
  { word: 'iPhone', decoy: 'iPad', hint: 'Apple Device' },
  { word: 'Sushi', decoy: 'Ramen', hint: 'Japanese Dish' },
  { word: 'Spider-Man', decoy: 'Batman', hint: 'Superhero' },
  { word: 'Snowman', decoy: 'Igloo', hint: 'Winter' },
  { word: 'Airplane', decoy: 'Helicopter', hint: 'Air Travel' },
  { word: 'Dog', decoy: 'Wolf', hint: 'Canine' },
  { word: 'Minecraft', decoy: 'Roblox', hint: 'Sandbox Game' },
  { word: 'Burger', decoy: 'Hotdog', hint: 'Fast Food' },
  { word: 'Doctor', decoy: 'Nurse', hint: 'Hospital' },
  { word: 'Chocolate', decoy: 'Caramel', hint: 'Sweet Treat' },
  { word: 'Camping', decoy: 'Hiking', hint: 'Outdoors' },
  { word: 'Instagram', decoy: 'TikTok', hint: 'Social Media' },
  { word: 'Bicycle', decoy: 'Scooter', hint: 'Two Wheels' },
  { word: 'Lion', decoy: 'Tiger', hint: 'Big Cat' },
  { word: 'Pancake', decoy: 'Waffle', hint: 'Breakfast' },
  { word: 'Cinema', decoy: 'Theater', hint: 'Entertainment Venue' },
  { word: 'Submarine', decoy: 'Cruise Ship', hint: 'Ocean Vessel' },
  { word: 'Vampire', decoy: 'Werewolf', hint: 'Classic Monster' },
  { word: 'Keyboard', decoy: 'Piano', hint: 'Has Keys' },
  { word: 'Spotify', decoy: 'Apple Music', hint: 'Music App' },
  { word: 'Sunglasses', decoy: 'Goggles', hint: 'Eyewear' },
  { word: 'Tornado', decoy: 'Hurricane', hint: 'Extreme Weather' },
  { word: 'Chess', decoy: 'Checkers', hint: 'Board Game' },
  { word: 'Donut', decoy: 'Bagel', hint: 'Ring-shaped Baked Good' },
];

export function pickRandom<T>(items: T[], count = 1): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}
