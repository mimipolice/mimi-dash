/** How the cards of a player stand in the deck: the rarest in front, each step rarer standing higher and freer. */

export const RARITIES = ["EX", "LR", "UR", "SS", "SR", "R", "C"] as const;

const LIFT = [48, 40, 31, 22, 13, 6, 0.4];
const AIR = [13, 9, 5, 1.7, 0.6, 0.12, 0];
const PAPER = 0.34;
/** the rare cards of a very long collection move closer together, so that they stay in front */
const FRONT = 230;
export const MAX_CARDS = 2600;
export const CARD_FIELDS = 5;

export interface RarityCount {
  rarity: string;
  count: number;
}

export interface DeckGroup {
  rarity: string;
  count: number;
  /** 0 for the rarest */
  tier: number;
  from: number;
  to: number;
  lift: number;
}

export interface Deck {
  /** x, lift, sideways shift, tier, chance: one row for each card */
  cards: Float32Array;
  groups: DeckGroup[];
  length: number;
  total: number;
}

export const tierOf = (rarity: string) => {
  const tier = (RARITIES as readonly string[]).indexOf(rarity);
  return tier < 0 ? RARITIES.length - 1 : tier;
};

export function byRarity<T extends { rarity: string }>(rows: T[]): T[] {
  const place = (r: string) => {
    const i = (RARITIES as readonly string[]).indexOf(r);
    return i < 0 ? RARITIES.length : i;
  };
  return [...rows].sort((a, b) => place(a.rarity) - place(b.rarity) || a.rarity.localeCompare(b.rarity));
}

/** Too many cards to draw: every group keeps its share, none disappears. */
export function fitCounts(counts: number[], max = MAX_CARDS): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total <= max) return counts;
  return counts.map((c) => (c > 0 ? Math.max(1, Math.floor((c / total) * max)) : 0));
}

export interface Name {
  text: string;
  /** the middle of the name and its lower edge, in pixels */
  x: number;
  y: number;
}

/** the lower edge of the menu that stands over the deck */
const MENU = 80;

/**
 * Which names of groups have room over the deck, the rarest first. One that would stick out at the
 * side moves inside; one that runs into the words or into a rarer one is left out. A few lone names
 * look like a mistake, so with fewer than three there are none: the list below has them all.
 */
export function placeNames(
  names: Name[],
  box: { width: number; right: number; bottom: number }
): Name[] {
  const kept: (Name & { half: number })[] = [];
  for (const { text, x: middle, y } of names) {
    const half = text.length * 5.6 + 6;
    if (middle < -half || middle > box.width + half || y < MENU) continue;
    const x = Math.min(Math.max(middle, 12 + half), box.width - 12 - half);
    if (x - half < box.right && y - 24 < box.bottom) continue;
    if (kept.some((k) => Math.abs(k.x - x) < k.half + half && Math.abs(k.y - y) < 26)) continue;
    kept.push({ text, x, y, half });
  }
  return kept.length < Math.min(3, names.length) ? [] : kept.map(({ text, x, y }) => ({ text, x, y }));
}

export function layDeck(rows: RarityCount[]): Deck {
  const kept = byRarity(rows).filter((r) => Number.isFinite(r.count) && r.count > 0);
  const total = kept.reduce((sum, r) => sum + Math.round(r.count), 0);
  const drawn = fitCounts(kept.map((r) => Math.round(r.count)));
  const tiers = kept.map((r) => tierOf(r.rarity));
  const rare = tiers.reduce((sum, tier, i) => sum + (tier < 4 ? drawn[i] * AIR[tier] : 0), 0);
  const squeeze = rare > FRONT ? FRONT / rare : 1;

  let seed = 11;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  const cards = new Float32Array(drawn.reduce((a, b) => a + b, 0) * CARD_FIELDS);
  const groups: DeckGroup[] = [];
  let x = 0;
  let at = 0;
  kept.forEach((row, i) => {
    const tier = tiers[i];
    const from = x;
    const air = AIR[tier] * squeeze;
    for (let k = 0; k < drawn[i]; k++) {
      const spread = tier === RARITIES.length - 1 ? 1 : 0.12 * LIFT[tier];
      cards.set([x, LIFT[tier] + chance() * spread, (chance() - 0.5) * 1.4, tier, chance()], at);
      at += CARD_FIELDS;
      x += PAPER + air * (0.55 + 0.9 * chance());
    }
    groups.push({ rarity: row.rarity, count: Math.round(row.count), tier, from, to: x, lift: LIFT[tier] });
  });
  return { cards, groups, length: x, total };
}
