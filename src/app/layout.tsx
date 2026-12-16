import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TrustChain — Cryptographic Device Provenance & Ownership Verification',
  description:
    'Tamper-evident chain of custody, SHA-256 evidence vault, multi-owner provenance timeline, dispute resolution, and stolen-device protection.',
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('tc-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored ? stored === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', isDark);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-50">
        {children}
      </body>
    </html>
  );
}
