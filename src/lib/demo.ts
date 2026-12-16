export type DemoPersonaKey = 'alice' | 'bob' | 'charlie';

export interface DemoPersona {
  key: DemoPersonaKey;
  name: string;
  email: string;
  roleLabel: string;
  summary: string;
}

export const DEMO_PERSONAS: readonly DemoPersona[] = [
  {
    key: 'alice',
    name: 'Alice Morgan',
    email: 'alice@trustchain.dev',
    roleLabel: 'Original Seller',
    summary: 'Genesis iPhone 15 Pro seller & outgoing MacBook Pro transfer',
  },
  {
    key: 'bob',
    name: 'Bob Lee',
    email: 'bob@trustchain.dev',
    roleLabel: 'Buyer & Reseller',
    summary: 'Mid-chain reseller with a pending MacBook Pro to confirm',
  },
  {
    key: 'charlie',
    name: 'Charlie Rivera',
    email: 'charlie@trustchain.dev',
    roleLabel: '2nd-Hand Buyer',
    summary: 'Current verified owner of the 2-hop iPhone 15 Pro chain',
  },
] as const;

export const DEMO_DEFAULT_PASSWORD = 'TrustChain2026!';

const DEMO_EMAILS = new Set<string>(DEMO_PERSONAS.map((p) => p.email));

export function isDemoEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return DEMO_EMAILS.has(email.trim().toLowerCase());
}

export function getDemoPersona(key?: string | null): DemoPersona {
  const normalized = (key || 'alice').trim().toLowerCase();
  return (
    DEMO_PERSONAS.find((p) => p.key === normalized || p.email === normalized) ??
    DEMO_PERSONAS[0]!
  );
}
