'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, UploadCloud, ShieldCheck } from 'lucide-react';

interface AccessoryRow {
  name: string;
  condition: string;
}

export function NewTransactionForm() {
  const router = useRouter();
  const [buyerEmail, setBuyerEmail] = useState('');
  const [deviceType, setDeviceType] = useState('Smartphone');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [imei, setImei] = useState('');
  const [agreedPrice, setAgreedPrice] = useState('');
  const [conditionDescription, setConditionDescription] = useState('');
  const [sellerNotes, setSellerNotes] = useState('');
  const [accessories, setAccessories] = useState<AccessoryRow[]>([
    { name: '', condition: 'Good' },
  ]);
  const [files, setFiles] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('buyerEmail', buyerEmail);
      formData.append('deviceType', deviceType);
      formData.append('brand', brand);
      formData.append('model', model);
      if (serialNumber) formData.append('serialNumber', serialNumber);
      if (imei) formData.append('imei', imei);
      formData.append('agreedPrice', agreedPrice);
      formData.append('conditionDescription', conditionDescription);
      if (sellerNotes) formData.append('sellerNotes', sellerNotes);
      formData.append(
        'accessories',
        JSON.stringify(accessories.filter((a) => a.name.trim().length > 0))
      );
      for (const f of files) {
        formData.append('evidenceFiles', f);
        formData.append('evidenceTypes', 'condition');
      }

      const res = await fetch('/api/transactions', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not create transaction.');
        return;
      }

      router.push(`/transactions/${data.transaction.id}`);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* Buyer */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">1. Designated Buyer</h2>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Buyer Registered Email *
          </label>
          <input
            type="email"
            required
            value={buyerEmail}
            onChange={(e) => setBuyerEmail(e.target.value)}
            placeholder="buyer@example.com"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <p className="text-xs text-slate-500 mt-1">
            For privacy, enter the exact email of the registered buyer account.
          </p>
        </div>
      </div>

      {/* Device Details */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">2. Hardware Specifications</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Device Category *
            </label>
            <select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white"
            >
              {[
                'Smartphone',
                'Laptop',
                'Tablet',
                'Smartwatch',
                'Camera',
                'Gaming Console',
                'Audio',
                'Other',
              ].map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Agreed Price (USD) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={agreedPrice}
              onChange={(e) => setAgreedPrice(e.target.value)}
              placeholder="850.00"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Brand *</label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Apple"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Model *</label>
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="iPhone 15 Pro 256GB"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Serial Number (Links Provenance &amp; Stolen Registry)
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="C39ZT09MP0"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              IMEI (Optional)
            </label>
            <input
              type="text"
              value={imei}
              onChange={(e) => setImei(e.target.value)}
              placeholder="354892110293847"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Physical &amp; Functional Condition *
          </label>
          <textarea
            required
            rows={3}
            value={conditionDescription}
            onChange={(e) => setConditionDescription(e.target.value)}
            placeholder="Describe battery health, screen scratches, repairs, and functionality…"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            Seller Handover Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={sellerNotes}
            onChange={(e) => setSellerNotes(e.target.value)}
            placeholder="Factory reset completed, iCloud signed out…"
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      {/* Accessories */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">3. Included Accessories</h2>
          <button
            type="button"
            onClick={() => setAccessories([...accessories, { name: '', condition: 'Good' }])}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add Item
          </button>
        </div>

        <div className="space-y-2.5">
          {accessories.map((acc, i) => (
            <div key={i} className="flex gap-2">
              <input
                type="text"
                value={acc.name}
                onChange={(e) => {
                  const next = [...accessories];
                  next[i] = { ...acc, name: e.target.value };
                  setAccessories(next);
                }}
                placeholder="e.g. Original 20W USB-C Adapter"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <select
                value={acc.condition}
                onChange={(e) => {
                  const next = [...accessories];
                  next[i] = { ...acc, condition: e.target.value };
                  setAccessories(next);
                }}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option>Like New</option>
                <option>Good</option>
                <option>Fair</option>
                <option>Worn</option>
              </select>
              {accessories.length > 1 && (
                <button
                  type="button"
                  onClick={() => setAccessories(accessories.filter((_, idx) => idx !== i))}
                  className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Evidence Upload */}
      <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-600" />
          4. Cryptographic Evidence Files (SHA-256)
        </h2>
        <p className="text-xs text-slate-500">
          Attach up to 6 JPEG, PNG, WebP, or PDF files (max 10 MB each). Magic bytes are verified server-side and SHA-256 hashes are permanently bound into the provenance chain.
        </p>
        <input
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,.pdf"
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
          className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
        />
        {files.length > 0 && (
          <ul className="text-xs text-slate-600 space-y-1 pt-2">
            {files.map((f, idx) => (
              <li key={idx}>
                • {f.name} ({Math.round(f.size / 1024)} KB)
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-60 cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          {loading ? 'Creating Transfer…' : 'Create Verified Transfer'}
        </button>
      </div>
    </form>
  );
}
