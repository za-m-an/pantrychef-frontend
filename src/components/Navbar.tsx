'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChefHat,
  Refrigerator,
  BookOpen,
  CalendarDays,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Kitchen', icon: ChefHat },
  { href: '/pantry', label: 'Pantry', icon: Refrigerator },
  { href: '/recipes', label: 'Recipes', icon: BookOpen },
  { href: '/planner', label: 'Planner', icon: CalendarDays },
  { href: '/shopping-list', label: 'Shop', icon: ShoppingCart },
  { href: '/ai-chef', label: 'AI Chef', icon: Sparkles },
  { href: '/admin', label: 'Admin', icon: ShieldCheck },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#DCE3DC] bg-[#FAF9F5]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1F6E43] text-white shadow-sm">
              <ChefHat className="h-5 w-5" />
            </span>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-[#16231B]">
                PantryChef
              </span>
              <span className="ml-2 hidden rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-[#1F6E43] sm:inline-block">
                GraphRAG Kitchen
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#1F6E43] text-white'
                      : 'text-[#526358] hover:bg-emerald-50 hover:text-[#16231B]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Mobile bottom bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#DCE3DC] bg-white/95 px-1 py-1.5 backdrop-blur-sm md:hidden">
        {NAV_ITEMS.slice(0, 6).map(({ href, label, icon: Icon }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium ${
                active ? 'text-[#1F6E43]' : 'text-[#526358]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
