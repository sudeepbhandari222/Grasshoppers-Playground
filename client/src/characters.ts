export interface GrasspCharacter {
  id: string;
  initial: string;
  name: string;
  title: string;
  emoji: string;
  color: string;
  glowClass: string;
}

export const GRASSP_CHARACTERS: GrasspCharacter[] = [
  {
    id: 'gungun',
    initial: 'G',
    name: 'GunGun',
    title: 'Explosives',
    emoji: '🔫',
    color: '#34d399',
    glowClass: 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300',
  },
  {
    id: 'rivera',
    initial: 'R',
    name: 'Riviera',
    title: 'Early Bird',
    emoji: '🦋',
    color: '#fb7185',
    glowClass: 'border-rose-400/70 bg-rose-500/15 text-rose-300',
  },
  {
    id: 'ashika',
    initial: 'A',
    name: 'Aashika',
    title: 'Alert',
    emoji: '🍬',
    color: '#c084fc',
    glowClass: 'border-purple-400/70 bg-purple-500/15 text-purple-300',
  },
  {
    id: 'sudeep',
    initial: 'S',
    name: 'Sudeep',
    title: 'Clutch Ace',
    emoji: '💻',
    color: '#3b82f6',
    glowClass: 'border-blue-500/70 bg-blue-500/15 text-blue-300',
  },
  {
    id: 'sajan',
    initial: 'S',
    name: 'Sijan',
    title: 'Doctor',
    emoji: '🩺',
    color: '#22d3ee',
    glowClass: 'border-cyan-400/70 bg-cyan-500/15 text-cyan-300',
  },
  {
    id: 'prakriti',
    initial: 'P',
    name: 'Prakriti',
    title: 'Neon Hopper',
    emoji: '🥄',
    color: '#a3e635',
    glowClass: 'border-lime-400/70 bg-lime-500/15 text-lime-300',
  },
];

export function getCharacterById(id?: string): GrasspCharacter | undefined {
  if (!id) return undefined;
  return GRASSP_CHARACTERS.find((c) => c.id === id);
}
