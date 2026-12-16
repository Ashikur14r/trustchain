'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, Loader2 } from 'lucide-react';
import type { DemoPersonaKey } from '@/lib/demo';

interface DemoLaunchButtonProps {
  persona?: DemoPersonaKey;
  label?: string;
  redirectTo?: string;
  className?: string;
  showIcon?: boolean;
}

export function DemoLaunchButton({
  persona = 'alice',
  label = 'Try Live Demo',
  redirectTo = '/dashboard',
  className = '',
  showIcon = true,
}: DemoLaunchButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLaunch() {
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/demo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not start demo mode.');
        setLoading(false);
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError('Network error while starting demo mode.');
      setLoading(false);
    }
  }

  return (
    <div className="inline-flex flex-col items-start">
      <button
        type="button"
        onClick={handleLaunch}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 transition disabled:opacity-60 cursor-pointer ${className}`}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          showIcon && <Sparkles className="w-4 h-4" />
        )}
        {loading ? 'Opening Demo…' : label}
      </button>
      {error && <p className="mt-1.5 text-xs text-rose-500">{error}</p>}
    </div>
  );
}
