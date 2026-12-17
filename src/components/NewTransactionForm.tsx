'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, UploadCloud, ShieldCheck, Camera, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { inspectImageMetadata, type ExifForensicResult } from '@/lib/exif-check';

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
  const [exifReports, setExifReports] = useState<ExifForensicResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleAddFiles(selected: File[]) {
    if (selected.length === 0) return;
    const merged = [...files, ...selected].slice(0, 6);
    setFiles(merged);
    const reports = await Promise.all(merged.map((f) => inspectImageMetadata(f)));
    setExifReports(reports);
  }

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

  const inputCls =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors';
  const labelCls = 'block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5';
  const cardCls =
    'rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-4 transition-colors';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-4 py-3 text-sm font-medium text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Buyer */}
      <div className={cardCls}>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Designated Buyer</h2>
        <div>
          <label className={labelCls}>Buyer Registered Email *</label>
          <input
            type="email"
            required
            value={buyerEmail}
            onChange={(e) => setBuyerEmail(e.target.value)}
            placeholder="buyer@example.com"
            className={inputCls}
          />
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            For privacy, enter the exact email of the registered buyer account.
          </p>
        </div>
      </div>

      {/* Device Details */}
      <div className={cardCls}>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          2. Hardware Specifications
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Device Category *</label>
            <select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              className={inputCls}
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
            <label className={labelCls}>Agreed Price (USD) *</label>
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={agreedPrice}
              onChange={(e) => setAgreedPrice(e.target.value)}
              placeholder="850.00"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Brand *</label>
            <input
              type="text"
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Apple"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Model *</label>
            <input
              type="text"
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="iPhone 15 Pro 256GB"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>
              Serial Number (Links Provenance &amp; Stolen Registry)
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="C39ZT09MP0"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>IMEI (Optional — 15-digit Luhn verified)</label>
            <input
              type="text"
              value={imei}
              onChange={(e) => setImei(e.target.value)}
              placeholder="354892110293847"
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Physical &amp; Functional Condition *</label>
          <textarea
            required
            rows={3}
            value={conditionDescription}
            onChange={(e) => setConditionDescription(e.target.value)}
            placeholder="Describe battery health, screen scratches, repairs, and functionality…"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Seller Handover Notes (Optional)</label>
          <textarea
            rows={2}
            value={sellerNotes}
            onChange={(e) => setSellerNotes(e.target.value)}
            placeholder="Factory reset completed, iCloud signed out…"
            className={inputCls}
          />
        </div>
      </div>

      {/* Accessories */}
      <div className={cardCls}>
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            3. Included Accessories
          </h2>
          <button
            type="button"
            onClick={() => setAccessories([...accessories, { name: '', condition: 'Good' }])}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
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
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <select
                value={acc.condition}
                onChange={(e) => {
                  const next = [...accessories];
                  next[i] = { ...acc, condition: e.target.value };
                  setAccessories(next);
                }}
                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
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
                  className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Evidence Upload */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-3 transition-colors">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          4. Cryptographic Evidence Files (SHA-256 + EXIF Check)
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Attach up to 6 original JPEG, PNG, WebP, or PDF files (max 10 MB each). For Genesis registrations, include your original retail receipt + a photo of the device&apos;s <span className="font-mono">*#06#</span> IMEI screen. Magic bytes and EXIF metadata are checked automatically.
        </p>
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-xs font-semibold text-white cursor-pointer transition">
            <Camera className="w-3.5 h-3.5" />
            Snap with Rear Camera
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => void handleAddFiles(Array.from(e.target.files || []))}
            />
          </label>
          <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer transition">
            <UploadCloud className="w-3.5 h-3.5" />
            Upload Files / Receipts
            <input
              type="file"
              multiple
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              className="hidden"
              onChange={(e) => void handleAddFiles(Array.from(e.target.files || []))}
            />
          </label>
        </div>
        {files.length > 0 && (
          <ul className="space-y-2 pt-2">
            {files.map((f, idx) => {
              const report = exifReports[idx];
              return (
                <li
                  key={`${f.name}-${idx}`}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {f.name} ({Math.round(f.size / 1024)} KB)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles(files.filter((_, i) => i !== idx));
                        setExifReports(exifReports.filter((_, i) => i !== idx));
                      }}
                      className="text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {report && (
                    <div
                      className={`flex items-start gap-1.5 text-[11px] ${
                        report.status === 'edited'
                          ? 'text-rose-600 dark:text-rose-400'
                          : report.status === 'stripped'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {report.status === 'clean' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      )}
                      <span>{report.message}</span>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-60 transition cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          {loading ? 'Creating Transfer…' : 'Create Verified Transfer'}
        </button>
      </div>
    </form>
  );
}
