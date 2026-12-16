'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ShieldCheck,
  LayoutDashboard,
  ArrowLeftRight,
  Award,
  SearchCheck,
  Settings,
  LogOut,
  PlusCircle,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { DEMO_PERSONAS, isDemoEmail, type DemoPersonaKey } from '@/lib/demo';

interface AppShellProps {
  user: { id: string; name: string; email: string; twoFactorEnabled: boolean };
  children: React.ReactNode;
}

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { href: '/certificates', label: 'Certificates', icon: Award },
  { href: '/verify', label: 'Public Verify', icon: SearchCheck },
  { href: '/settings', label: 'Security & Profile', icon: Settings },
];

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switchingPersona, setSwitchingPersona] = useState<DemoPersonaKey | null>(null);
  const isDemo = isDemoEmail(user.email);

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push(isDemo ? '/' : '/login');
    router.refresh();
  }

  async function handleSwitchPersona(persona: DemoPersonaKey) {
    if (switchingPersona) return;
    setSwitchingPersona(persona);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setSwitchingPersona(null);
    }
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-200">
          <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">TrustChain</span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <Link
            href="/transactions/new"
            className="flex items-center justify-center gap-2 w-full mb-4 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition shadow-sm"
          >
            <PlusCircle className="w-4 h-4" />
            New Transfer
          </Link>

          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-sm flex items-center justify-center">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900 truncate">{user.name}</p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="no-print lg:hidden fixed top-0 inset-x-0 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-slate-900">
          <ShieldCheck className="w-5 h-5 text-indigo-600" />
          TrustChain
        </Link>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print lg:hidden fixed inset-0 z-40 bg-slate-900/40" onClick={() => setMobileOpen(false)}>
          <div
            className="w-64 h-full bg-white p-4 flex flex-col justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <Link
                href="/transactions/new"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-2 w-full mb-4 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
              >
                <PlusCircle className="w-4 h-4" />
                New Transfer
              </Link>
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pt-14 lg:pt-0">
        {isDemo && (
          <div className="no-print bg-emerald-950 text-emerald-50 border-b border-emerald-800/70">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold uppercase tracking-wider text-[10px]">
                  <Sparkles className="w-3 h-3" />
                  Demo Mode
                </span>
                <span className="text-emerald-100/90">
                  Signed in as <strong>{user.name}</strong>. Switch accounts to test both sides of a transfer:
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                {DEMO_PERSONAS.map((p) => {
                  const isCurrent = user.email.toLowerCase() === p.email;
                  return (
                    <button
                      key={p.key}
                      type="button"
                      disabled={isCurrent || switchingPersona !== null}
                      onClick={() => handleSwitchPersona(p.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer disabled:cursor-default ${
                        isCurrent
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-white/10 text-emerald-100 hover:bg-white/20 disabled:opacity-50'
                      }`}
                    >
                      {switchingPersona === p.key ? '…' : p.name.split(' ')[0]}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="ml-1 px-2.5 py-1 rounded-lg text-xs font-medium text-emerald-200 hover:text-white hover:bg-white/10 transition cursor-pointer"
                >
                  Exit Demo
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
