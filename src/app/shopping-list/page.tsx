'use client';

import { useEffect, useState } from 'react';
import { CheckSquare, Plus, ShoppingCart, Square, Trash2 } from 'lucide-react';

interface ComputedItem {
  canonicalName: string;
  displayName: string;
  neededQty: number;
  inPantryQty: number;
  toBuyQty: number;
  unit: string;
  category: string;
  excludedExpired: boolean;
  isChecked: boolean;
}

interface ManualItem {
  id: number;
  displayName: string;
  quantity: number;
  unit: string;
  isChecked: boolean;
}

export default function ShoppingListPage() {
  const [computed, setComputed] = useState<ComputedItem[]>([]);
  const [manual, setManual] = useState<ManualItem[]>([]);
  const [plannedCount, setPlannedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');

  async function load() {
    setLoading(true);
    const res = await fetch('/api/shopping-list', { cache: 'no-store' });
    const data = await res.json();
    setComputed(data.computedItems || []);
    setManual(data.manualItems || []);
    setPlannedCount(data.plannedMealsCount || 0);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function toggleComputed(item: ComputedItem) {
    await fetch('/api/shopping-list', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        canonicalName: item.canonicalName,
        displayName: item.displayName,
        quantity: item.toBuyQty,
        unit: item.unit,
        category: item.category,
        isChecked: !item.isChecked,
        isManual: false,
      }),
    });
    setComputed((prev) =>
      prev.map((c) => (c.canonicalName === item.canonicalName ? { ...c, isChecked: !c.isChecked } : c))
    );
  }

  async function addManual(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    await fetch('/api/shopping-list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: newName.trim(), quantity: 1, unit: 'pcs' }),
    });
    setNewName('');
    await load();
  }

  async function removeManual(id: number) {
    await fetch(`/api/shopping-list?id=${id}`, { method: 'DELETE' });
    setManual((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Auto-Generated Shopping List</h1>
        <p className="text-sm text-[#526358]">
          Computed from {plannedCount} planned meals minus your non-expired pantry stock.
        </p>
      </div>

      <form onSubmit={addManual} className="flex gap-2">
        <input
          type="text"
          placeholder="Add extra item (e.g., Paper Towels)..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className="w-full max-w-md rounded-xl border border-[#DCE3DC] bg-white px-4 py-2 text-sm"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F6E43] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175432]"
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </form>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />
      ) : computed.length === 0 && manual.length === 0 ? (
        <div className="rounded-2xl border border-[#DCE3DC] bg-white p-8 text-center">
          <ShoppingCart className="mx-auto h-8 w-8 text-[#1F6E43]" />
          <p className="mt-2 font-semibold">You have everything needed for your planned meals!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {computed.map((item) => (
            <div
              key={item.canonicalName}
              onClick={() => toggleComputed(item)}
              className={`flex cursor-pointer items-center justify-between rounded-2xl border p-4 transition ${
                item.isChecked
                  ? 'border-[#DCE3DC] bg-[#FAF9F5] opacity-60'
                  : 'border-[#DCE3DC] bg-white hover:border-[#1F6E43]'
              }`}
            >
              <div className="flex items-center gap-3">
                {item.isChecked ? (
                  <CheckSquare className="h-5 w-5 text-[#1F6E43]" />
                ) : (
                  <Square className="h-5 w-5 text-[#526358]" />
                )}
                <div>
                  <p className={`font-semibold ${item.isChecked ? 'line-through' : ''}`}>
                    {item.displayName}
                  </p>
                  <p className="text-xs text-[#526358]">
                    Needed: {item.neededQty} {item.unit} · In Pantry: {item.inPantryQty} {item.unit}
                    {item.excludedExpired ? ' (expired stock excluded)' : ''}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-[#1F6E43]">
                Buy {item.toBuyQty} {item.unit}
              </span>
            </div>
          ))}

          {manual.map((m) => (
            <div
              key={m.id}
              className="flex items-center justify-between rounded-2xl border border-[#DCE3DC] bg-white p-4"
            >
              <span className="font-semibold">{m.displayName}</span>
              <button
                onClick={() => removeManual(m.id)}
                className="text-[#526358] hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
