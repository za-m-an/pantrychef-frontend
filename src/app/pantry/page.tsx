'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { daysUntil } from '@/lib/shopping-math';

interface PantryItem {
  id: number;
  name: string;
  canonicalName: string;
  category: string;
  quantity: number;
  unit: string;
  expiryDate: string;
  notes: string | null;
}

const CATEGORIES = ['Produce', 'Protein', 'Dairy', 'Grains', 'Pantry', 'Spices', 'Condiments'];
const UNITS = ['g', 'kg', 'ml', 'L', 'pcs', 'cups', 'tbsp', 'tsp', 'oz', 'lb'];

export default function PantryPage() {
  const [items, setItems] = useState<PantryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'expiring' | 'expired' | 'fresh'>('all');
  const [search, setSearch] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Produce');
  const [quantity, setQuantity] = useState('200');
  const [unit, setUnit] = useState('g');
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  });
  const [saving, setSaving] = useState(false);

  async function loadPantry() {
    setLoading(true);
    const res = await fetch('/api/pantry', { cache: 'no-store' });
    const data = await res.json();
    setItems(data.items || []);
    setLoading(false);
  }

  useEffect(() => {
    loadPantry();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    const res = await fetch('/api/pantry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        category,
        quantity: Number(quantity),
        unit,
        expiryDate,
      }),
    });
    if (res.ok) {
      setName('');
      await loadPantry();
    }
    setSaving(false);
  }

  async function handleDelete(id: number) {
    await fetch(`/api/pantry/${id}`, { method: 'DELETE' });
    setItems((prev) => prev.filter((i) => i.id !== id));
  }

  const filtered = items.filter((item) => {
    const d = daysUntil(item.expiryDate);
    if (filter === 'expiring' && !(d >= 0 && d <= 3)) return false;
    if (filter === 'expired' && d >= 0) return false;
    if (filter === 'fresh' && d <= 3) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Pantry Inventory</h1>
          <p className="text-sm text-[#526358]">
            Items expiring within 3 days are highlighted in amber so you can cook them first.
          </p>
        </div>
      </div>

      {/* Add Pantry Item Form */}
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-2xl border border-[#DCE3DC] bg-white p-5 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="lg:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[#526358]">Ingredient Name</label>
          <input
            type="text"
            required
            placeholder="e.g., Baby Spinach"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm focus:border-[#1F6E43] focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#526358]">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-[#DCE3DC] bg-white px-3 py-2 text-sm"
          >
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <div className="w-1/2">
            <label className="mb-1 block text-xs font-medium text-[#526358]">Qty</label>
            <input
              type="number"
              step="any"
              min="0.1"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
            />
          </div>
          <div className="w-1/2">
            <label className="mb-1 block text-xs font-medium text-[#526358]">Unit</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full rounded-lg border border-[#DCE3DC] bg-white px-2 py-2 text-sm"
            >
              {UNITS.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[#526358]">Expiry Date</label>
          <input
            type="date"
            required
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            className="w-full rounded-lg border border-[#DCE3DC] px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1F6E43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175432] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" />
            {saving ? 'Adding...' : 'Add Item'}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'All'],
              ['expiring', 'Expiring Soon (≤3d)'],
              ['expired', 'Expired'],
              ['fresh', 'Fresh'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? 'bg-[#1F6E43] text-white'
                  : 'border border-[#DCE3DC] bg-white text-[#526358] hover:bg-emerald-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search pantry..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-[#DCE3DC] bg-white px-3 py-1.5 text-sm sm:w-64"
        />
      </div>

      {/* Pantry List */}
      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-24 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-8 text-center text-sm text-[#526358]">
          No pantry items match this filter.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const d = daysUntil(item.expiryDate);
            const isExpired = d < 0;
            const isExpiring = d >= 0 && d <= 3;

            return (
              <div
                key={item.id}
                className={`flex items-start justify-between rounded-2xl border p-4 ${
                  isExpired
                    ? 'border-red-300 bg-red-50'
                    : isExpiring
                      ? 'border-amber-300 bg-amber-50'
                      : 'border-[#DCE3DC] bg-white'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#16231B]">{item.name}</span>
                  </div>
                  <p className="text-sm text-[#526358]">
                    {item.quantity} {item.unit} · {item.category}
                  </p>
                  <div className="flex items-center gap-1.5 pt-1 text-xs font-medium">
                    {isExpired ? (
                      <span className="inline-flex items-center gap-1 text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> Expired ({item.expiryDate})
                      </span>
                    ) : isExpiring ? (
                      <span className="inline-flex items-center gap-1 text-amber-800">
                        <Clock className="h-3.5 w-3.5" /> {d === 0 ? 'Expires today' : `${d}d left`} ({item.expiryDate})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[#1F6E43]">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {d}d left ({item.expiryDate})
                      </span>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="rounded-lg p-1.5 text-[#526358] hover:bg-white/70 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
