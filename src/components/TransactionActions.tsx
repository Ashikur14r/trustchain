'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';

interface TransactionActionsProps {
  transactionId: string;
  status: string;
  isBuyer: boolean;
  isSeller: boolean;
  deviceFlagStatus: string;
  hasHardwareId: boolean;
  openDisputes: Array<{
    id: string;
    type: string;
    reason: string;
    openedByCurrentUser: boolean;
    createdAt: string;
  }>;
}

export function TransactionActions({
  transactionId,
  status,
  isBuyer,
  deviceFlagStatus,
  hasHardwareId,
  openDisputes,
}: TransactionActionsProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<
    null | 'confirm' | 'cancel' | 'dispute' | 'stolen' | 'clearStolen' | { resolveId: string }
  >(null);
  const [notes, setNotes] = useState('');
  const [disputeType, setDisputeType] = useState<'DISPUTED' | 'TAMPERED'>('DISPUTED');

  async function submitAction(url: string, method: string, body: Record<string, unknown>) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Action failed.');
        return;
      }
      setModal(null);
      setNotes('');
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Pending Banner */}
      {status === 'PENDING' && isBuyer && (
        <div className="rounded-2xl bg-amber-50 border border-amber-300 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-amber-950">Action Required: Buyer Confirmation</h3>
            <p className="text-xs text-amber-800 mt-0.5">
              Inspect the hardware details, serial/IMEI, and evidence below. Confirming issues an HMAC-signed digital ownership certificate.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setModal('confirm')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm &amp; Accept
            </button>
            <button
              onClick={() => setModal('cancel')}
              className="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-4 h-4" /> Decline
            </button>
          </div>
        </div>
      )}

      {status === 'PENDING' && !isBuyer && (
        <div className="rounded-2xl bg-sky-50 border border-sky-200 p-5 flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs text-sky-900 font-medium">
            Waiting for the designated buyer to inspect and confirm this transfer.
          </p>
          <button
            onClick={() => setModal('cancel')}
            className="px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 bg-white hover:bg-rose-50 text-xs font-semibold cursor-pointer"
          >
            Cancel Transfer
          </button>
        </div>
      )}

      {/* Confirmed / Disputed Governance Controls */}
      {['CONFIRMED', 'DISPUTED'].includes(status) && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Trust &amp; Protection Controls</h3>
            <p className="text-xs text-slate-500">
              Flag disputes or report a stolen device to protect the registry and block unauthorized resales.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {status === 'CONFIRMED' && (
              <button
                onClick={() => setModal('dispute')}
                className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" /> Open Dispute
              </button>
            )}
            {isBuyer && deviceFlagStatus !== 'STOLEN' && hasHardwareId && (
              <button
                onClick={() => setModal('stolen')}
                className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" /> Report Device Stolen
              </button>
            )}
            {isBuyer && deviceFlagStatus === 'STOLEN' && (
              <button
                onClick={() => setModal('clearStolen')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Mark Device Recovered
              </button>
            )}
          </div>
        </div>
      )}

      {/* Open Disputes List with Resolve Action */}
      {openDisputes.length > 0 && (
        <div className="rounded-2xl bg-orange-50 border border-orange-200 p-5 space-y-3">
          <h3 className="text-sm font-bold text-orange-950 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-orange-600" />
            Active Disputes ({openDisputes.length})
          </h3>
          {openDisputes.map((d) => (
            <div
              key={d.id}
              className="rounded-xl bg-white border border-orange-200 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <span className="text-xs font-bold uppercase text-orange-700">{d.type}</span>
                <p className="text-sm text-slate-800 mt-0.5">{d.reason}</p>
              </div>
              {d.openedByCurrentUser ? (
                <button
                  onClick={() => setModal({ resolveId: d.id })}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                >
                  Resolve Dispute
                </button>
              ) : (
                <span className="text-xs font-semibold text-orange-700">
                  Awaiting opener resolution
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Action Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {modal === 'confirm' && (
              <>
                <h3 className="text-lg font-bold text-slate-900">Confirm Device Transfer</h3>
                <p className="text-xs text-slate-600">
                  Confirming locks this record into the SHA-256 provenance chain and issues an HMAC-signed digital certificate.
                </p>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional buyer inspection notes (e.g. IMEI & battery health verified)…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/confirm`, 'POST', {
                        buyerNotes: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Confirming…' : 'Confirm & Issue Certificate'}
                  </button>
                </div>
              </>
            )}

            {modal === 'cancel' && (
              <>
                <h3 className="text-lg font-bold text-rose-700">Cancel Transfer</h3>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason for cancellation (min 3 characters)…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/cancel`, 'POST', {
                        cancelReason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Cancelling…' : 'Confirm Cancel'}
                  </button>
                </div>
              </>
            )}

            {modal === 'dispute' && (
              <>
                <h3 className="text-lg font-bold text-amber-800">Open Transaction Dispute</h3>
                <select
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value as 'DISPUTED' | 'TAMPERED')}
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-sm bg-white"
                >
                  <option value="DISPUTED">Condition / Terms Dispute</option>
                  <option value="TAMPERED">Tampered / Counterfeit Hardware</option>
                </select>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe the discrepancy or issue in detail (min 10 characters)…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/disputes`, 'POST', {
                        type: disputeType,
                        reason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Submitting…' : 'Open Dispute'}
                  </button>
                </div>
              </>
            )}

            {modal === 'stolen' && (
              <>
                <h3 className="text-lg font-bold text-red-700">Report Device Stolen</h3>
                <p className="text-xs text-slate-600">
                  This will immediately revoke the ownership certificate, display a public STOLEN ALERT on /verify, and block future resale transfers of this Serial/IMEI.
                </p>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide theft details and police report number (min 10 characters)…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/flag-stolen`, 'POST', {
                        reason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Flagging…' : 'Broadcast Stolen Alert'}
                  </button>
                </div>
              </>
            )}

            {modal === 'clearStolen' && (
              <>
                <h3 className="text-lg font-bold text-emerald-700">Confirm Device Recovery</h3>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Confirm how the device was recovered…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/flag-stolen`, 'DELETE', {
                        reason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Updating…' : 'Clear Stolen Flag'}
                  </button>
                </div>
              </>
            )}

            {typeof modal === 'object' && 'resolveId' in modal && (
              <>
                <h3 className="text-lg font-bold text-slate-900">Resolve Dispute</h3>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Document how this dispute was resolved…"
                  className="w-full rounded-xl border border-slate-300 p-3 text-sm"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className="px-4 py-2 text-xs font-semibold text-slate-600">
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/disputes/${modal.resolveId}/resolve`, 'POST', {
                        resolutionNotes: notes,
                        outcome: 'RESOLVED',
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    {busy ? 'Resolving…' : 'Mark Resolved'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
