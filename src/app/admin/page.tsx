'use client';

import { useEffect, useState } from 'react';
import { Check, Cpu, Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';

interface AdminRecipe {
  id: number;
  title: string;
  cuisine: string;
  isPublic: boolean;
  isFlagged: boolean;
  flagReason: string | null;
  flagCount: number;
}

interface ProviderConfig {
  provider: 'google' | 'anthropic' | 'deepseek' | 'openrouter' | 'openai';
  displayName: string;
  hasKey: boolean;
  maskedKey: string;
  selectedModel: string;
  availableModels: string[];
  isActive: boolean;
  lastTestStatus: string | null;
  lastTestMessage: string | null;
}

export default function AdminPage() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [recipes, setRecipes] = useState<AdminRecipe[]>([]);
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [keyInputs, setKeyInputs] = useState<Record<string, string>>({});
  const [modelInputs, setModelInputs] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState('');

  async function loadAdminData() {
    setChecking(true);
    const [rRes, pRes] = await Promise.all([
      fetch('/api/admin/recipes', { cache: 'no-store' }),
      fetch('/api/admin/providers', { cache: 'no-store' }),
    ]);
    if (rRes.status === 401 || pRes.status === 401) {
      setAuthed(false);
      setChecking(false);
      return;
    }
    const rData = await rRes.json();
    const pData = await pRes.json();
    setRecipes(rData.recipes || []);
    const provs: ProviderConfig[] = pData.providers || [];
    setProviders(provs);
    const modelsMap: Record<string, string> = {};
    provs.forEach((p) => {
      modelsMap[p.provider] = p.selectedModel;
    });
    setModelInputs(modelsMap);
    setAuthed(true);
    setChecking(false);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      setLoginError('Invalid password. Demo password is: admin');
      return;
    }
    setPassword('');
    await loadAdminData();
  }

  async function handleUnflag(id: number) {
    await fetch('/api/admin/recipes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, isFlagged: false }),
    });
    await loadAdminData();
  }

  async function handleTogglePublic(r: AdminRecipe) {
    await fetch('/api/admin/recipes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, isPublic: !r.isPublic }),
    });
    await loadAdminData();
  }

  async function handleDeleteRecipe(id: number) {
    await fetch(`/api/admin/recipes?id=${id}`, { method: 'DELETE' });
    await loadAdminData();
  }

  async function saveProvider(provider: ProviderConfig['provider'], setActive = false) {
    setStatusMsg('Saving to Neon DB...');
    await fetch('/api/admin/providers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        provider,
        apiKey: keyInputs[provider] || undefined,
        selectedModel: modelInputs[provider],
        setActive,
      }),
    });
    setKeyInputs((prev) => ({ ...prev, [provider]: '' }));
    await loadAdminData();
    setStatusMsg(setActive ? `${provider} set as active AI provider!` : `${provider} settings saved.`);
  }

  async function verifyProvider(provider: ProviderConfig['provider']) {
    setStatusMsg(`Verifying ${provider} key & loading models...`);
    const res = await fetch('/api/admin/providers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider }),
    });
    const data = await res.json();
    await loadAdminData();
    setStatusMsg(data.message || (res.ok ? 'Verified!' : 'Verification failed'));
  }

  if (checking) return <div className="h-64 animate-pulse rounded-2xl bg-[#DCE3DC]/50" />;

  if (!authed) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-[#DCE3DC] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2 text-[#1F6E43]">
          <ShieldCheck className="h-6 w-6" />
          <h1 className="font-display text-2xl font-bold text-[#16231B]">Admin Login</h1>
        </div>
        <p className="mt-2 text-sm text-[#526358]">
          Enter the admin password to manage recipes, moderation, and AI provider keys. (Demo password: <code className="rounded bg-[#FAF9F5] px-1.5 py-0.5 font-semibold">admin</code>)
        </p>
        <form onSubmit={handleLogin} className="mt-5 space-y-4">
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#DCE3DC] px-4 py-2.5 text-sm"
          />
          {loginError && <p className="text-xs text-red-600">{loginError}</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1F6E43] py-2.5 text-sm font-semibold text-white hover:bg-[#175432]"
          >
            Sign In to Admin
          </button>
        </form>
      </div>
    );
  }

  const flagged = recipes.filter((r) => r.isFlagged);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Admin Control Center</h1>
          <p className="text-sm text-[#526358]">
            Manage public recipes, flagged moderation queue, and Neon-persisted AI provider keys.
          </p>
        </div>
        {statusMsg && (
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-[#1F6E43]">
            {statusMsg}
          </span>
        )}
      </div>

      {/* Multi-Provider AI Key & Model Switcher */}
      <section className="space-y-4 rounded-2xl border border-[#DCE3DC] bg-white p-6">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-[#1F6E43]" />
          <h2 className="font-display text-xl font-bold">AI Providers, API Keys & Model Switcher</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {providers.map((p) => (
            <div
              key={p.provider}
              className={`space-y-3 rounded-xl border p-4 ${
                p.isActive ? 'border-[#1F6E43] bg-emerald-50/40' : 'border-[#DCE3DC] bg-[#FAF9F5]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold">{p.displayName}</span>
                {p.isActive && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#1F6E43] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Check className="h-3 w-3" /> Active
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <KeyRound className="h-4 w-4 shrink-0 text-[#526358]" />
                <input
                  type="password"
                  placeholder={p.hasKey ? `Saved (${p.maskedKey}) — enter new key to replace` : 'Paste API key...'}
                  value={keyInputs[p.provider] || ''}
                  onChange={(e) => setKeyInputs((prev) => ({ ...prev, [p.provider]: e.target.value }))}
                  className="w-full rounded-lg border border-[#DCE3DC] bg-white px-3 py-1.5 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#526358]">Model</label>
                <select
                  value={modelInputs[p.provider] || p.selectedModel}
                  onChange={(e) => setModelInputs((prev) => ({ ...prev, [p.provider]: e.target.value }))}
                  className="w-full rounded-lg border border-[#DCE3DC] bg-white px-2.5 py-1.5 text-xs"
                >
                  {p.availableModels.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => saveProvider(p.provider, false)}
                  className="rounded-lg border border-[#DCE3DC] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-50"
                >
                  Save Key/Model
                </button>
                <button
                  type="button"
                  onClick={() => verifyProvider(p.provider)}
                  className="rounded-lg border border-[#DCE3DC] bg-white px-3 py-1.5 text-xs font-semibold hover:bg-emerald-50"
                >
                  Verify & Load Models
                </button>
                {!p.isActive && (
                  <button
                    type="button"
                    onClick={() => saveProvider(p.provider, true)}
                    className="rounded-lg bg-[#1F6E43] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175432]"
                  >
                    Set Active
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Flagged User Recipes */}
      <section className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50/50 p-6">
        <h2 className="font-display text-xl font-bold">Flagged Recipes Queue ({flagged.length})</h2>
        {flagged.length === 0 ? (
          <p className="text-sm text-[#526358]">No flagged recipes pending review.</p>
        ) : (
          <div className="space-y-2">
            {flagged.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-white p-4"
              >
                <div>
                  <p className="font-semibold">{r.title}</p>
                  <p className="text-xs text-amber-800">
                    Reason: {r.flagReason} (Flags: {r.flagCount})
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUnflag(r.id)}
                    className="rounded-lg bg-[#1F6E43] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve & Unflag
                  </button>
                  <button
                    onClick={() => handleDeleteRecipe(r.id)}
                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Public Recipe Library */}
      <section className="space-y-3 rounded-2xl border border-[#DCE3DC] bg-white p-6">
        <h2 className="font-display text-xl font-bold">Public Recipe Library ({recipes.length})</h2>
        <div className="divide-y divide-[#DCE3DC]">
          {recipes.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <p className="font-semibold">{r.title}</p>
                <p className="text-xs text-[#526358]">
                  {r.cuisine} · {r.isPublic ? 'Public' : 'Hidden'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleTogglePublic(r)}
                  className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#526358] hover:text-[#16231B]"
                  title="Toggle public visibility"
                >
                  {r.isPublic ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </button>
                <button
                  onClick={() => handleDeleteRecipe(r.id)}
                  className="rounded-lg border border-[#DCE3DC] p-1.5 text-[#526358] hover:text-red-600"
                  title="Delete recipe"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
