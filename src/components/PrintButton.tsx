'use client';

import React from 'react';
import { Printer } from 'lucide-react';

export function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2 transition cursor-pointer"
    >
      <Printer className="w-4 h-4" />
      Print / Save PDF
    </button>
  );
}
