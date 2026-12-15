# TrustChain (v2 — Modern Full-Stack TypeScript)

TrustChain is a production-ready cryptographic chain-of-custody, device provenance, dispute resolution, and stolen-device verification platform for second-hand hardware transfers.

## Stack

- **Runtime & Language:** Node.js 22+ & TypeScript (strict mode)
- **Full-Stack Framework:** Next.js 15 (App Router, React 19, Server Components & API Route Handlers)
- **Database & ORM:** Prisma ORM (SQLite for zero-config local dev, PostgreSQL for production)
- **Styling:** Tailwind CSS v4 (zero external CDN dependencies)
- **Validation & Security:** Zod, Node.js native `crypto` (scrypt, AES-256-GCM, HMAC-SHA256, SHA-256, RFC 6238 TOTP)
- **Testing:** Vitest

## Game-Changing Production Features

- **Multi-Owner Cryptographic Provenance Chain:** Resales sharing a normalized Serial Number or IMEI automatically link to the prior confirmed transfer via a tamper-evident SHA-256 hash chain (`previousChainHash → chainHash`).
- **Stolen-Device Protection & Resale Blocking:** Verified owners can report a device stolen, immediately revoking its certificate, broadcasting a public **STOLEN ALERT** on `/verify`, and blocking any future resale attempts using that Serial or IMEI.
- **Dispute Resolution Workflow:** Participants can open disputes (`DISPUTED` / `TAMPERED`), updating certificate visibility on `/verify` in real time, and resolve them with a full immutable audit trail.
- **HMAC-SHA256 Signed Certificates & Real Scannable QR Codes:** Every certificate is cryptographically sealed and verified live on every lookup, paired with a real SVG QR code.
- **Zero-Upload Client-Side SHA-256 Evidence Verifier:** Anyone on `/verify/{token}` can drop a local photo or PDF to hash it in-browser via Web Crypto API and confirm an exact match against the certified manifest.
- **Hardened Security Architecture:**
  - `scrypt` salted password hashing & DB-backed SHA-256 opaque sessions (`HttpOnly`, `SameSite=Lax`, `Secure`)
  - AES-256-GCM encrypted TOTP 2FA secrets, **replay protection**, and single-use hashed recovery codes
  - Magic-byte file validation (blocks spoofed `Content-Type`), path-traversal guards, and SHA-256 tamper checks on download
  - HTTP Security Headers (CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`)
  - Per-IP/account rate limiting on auth and `/api/verify` endpoints, plus masked emails on public verification pages

## Quick Start

```bash
cp .env.example .env
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`. Seeded development accounts (password `TrustChain2026!`):
- `alice@trustchain.dev`
- `bob@trustchain.dev`
- `charlie@trustchain.dev`

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```
