import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'TrustChain — Cryptographic Device Provenance & Ownership Verification',
  description:
    'Tamper-evident chain of custody, SHA-256 evidence vault, multi-owner provenance timeline, dispute resolution, and stolen-device protection.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
