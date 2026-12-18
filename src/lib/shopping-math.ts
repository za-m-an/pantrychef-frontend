export function canonicalizeIngredient(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ies$/, 'y')
    .replace(/tomatoes$/, 'tomato')
    .replace(/potatoes$/, 'potato')
    .replace(/s$/, '')
    .trim();
}

export function daysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr + 'T00:00:00');
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function currentMondayIso(): string {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  return d.toISOString().slice(0, 10);
}

type UnitFamily = 'mass' | 'volume' | 'count';

const UNIT_FACTORS: Record<string, { family: UnitFamily; factor: number; baseUnit: string }> = {
  g: { family: 'mass', factor: 1, baseUnit: 'g' },
  kg: { family: 'mass', factor: 1000, baseUnit: 'g' },
  oz: { family: 'mass', factor: 28.3495, baseUnit: 'g' },
  lb: { family: 'mass', factor: 453.592, baseUnit: 'g' },
  ml: { family: 'volume', factor: 1, baseUnit: 'ml' },
  l: { family: 'volume', factor: 1000, baseUnit: 'ml' },
  tsp: { family: 'volume', factor: 5, baseUnit: 'ml' },
  tbsp: { family: 'volume', factor: 15, baseUnit: 'ml' },
  cup: { family: 'volume', factor: 240, baseUnit: 'ml' },
  cups: { family: 'volume', factor: 240, baseUnit: 'ml' },
  pcs: { family: 'count', factor: 1, baseUnit: 'pcs' },
  pc: { family: 'count', factor: 1, baseUnit: 'pcs' },
};

export function normalizeQty(quantity: number, unit: string): { qty: number; baseUnit: string; family: UnitFamily } {
  const key = unit.toLowerCase().trim();
  const info = UNIT_FACTORS[key];
  if (!info) {
    return { qty: quantity, baseUnit: unit, family: 'count' };
  }
  return { qty: quantity * info.factor, baseUnit: info.baseUnit, family: info.family };
}

export interface PlannedNeed {
  canonicalName: string;
  displayName: string;
  quantity: number;
  unit: string;
  category: string;
}

export interface PantryStock {
  canonicalName: string;
  quantity: number;
  unit: string;
  expiryDate: string;
}

export interface ComputedShoppingRow {
  canonicalName: string;
  displayName: string;
  neededQty: number;
  inPantryQty: number;
  toBuyQty: number;
  unit: string;
  category: string;
  excludedExpired: boolean;
}

export function computeShoppingList(needs: PlannedNeed[], pantry: PantryStock[]): ComputedShoppingRow[] {
  const aggregatedNeeds = new Map<string, { displayName: string; qty: number; baseUnit: string; family: UnitFamily; category: string }>();

  for (const item of needs) {
    const key = canonicalizeIngredient(item.canonicalName || item.displayName);
    const norm = normalizeQty(item.quantity, item.unit);
    const existing = aggregatedNeeds.get(key);
    if (!existing) {
      aggregatedNeeds.set(key, {
        displayName: item.displayName,
        qty: norm.qty,
        baseUnit: norm.baseUnit,
        family: norm.family,
        category: item.category,
      });
    } else if (existing.family === norm.family) {
      existing.qty += norm.qty;
    } else {
      existing.qty += item.quantity;
    }
  }

  const validPantry = new Map<string, { qty: number; family: UnitFamily }>();
  const expiredKeys = new Set<string>();

  for (const p of pantry) {
    const key = canonicalizeIngredient(p.canonicalName);
    if (daysUntil(p.expiryDate) < 0) {
      expiredKeys.add(key);
      continue;
    }
    const norm = normalizeQty(p.quantity, p.unit);
    const existing = validPantry.get(key);
    if (!existing) {
      validPantry.set(key, { qty: norm.qty, family: norm.family });
    } else if (existing.family === norm.family) {
      existing.qty += norm.qty;
    }
  }

  const rows: ComputedShoppingRow[] = [];
  for (const [key, need] of aggregatedNeeds.entries()) {
    const stock = validPantry.get(key);
    const inPantryQty = stock && stock.family === need.family ? Math.round(stock.qty * 10) / 10 : 0;
    const neededQty = Math.round(need.qty * 10) / 10;
    const toBuyQty = Math.max(0, Math.round((neededQty - inPantryQty) * 10) / 10);

    if (toBuyQty > 0) {
      rows.push({
        canonicalName: key,
        displayName: need.displayName,
        neededQty,
        inPantryQty,
        toBuyQty,
        unit: need.baseUnit,
        category: need.category,
        excludedExpired: expiredKeys.has(key),
      });
    }
  }

  return rows.sort((a, b) => a.category.localeCompare(b.category) || a.displayName.localeCompare(b.displayName));
}
