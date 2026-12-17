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
  const [attestSerial, setAttestSerial] = useState(false);
  const [attestCondition, setAttestCondition] = useState(false);
  const [attestUnlocked, setAttestUnlocked] = useState(false);

  const allAttested = attestSerial && attestCondition && attestUnlocked;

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
      setAttestSerial(false);
      setAttestCondition(false);
      setAttestUnlocked(false);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const modalInputCls =
    'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const backBtnCls =
    'px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer';

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 px-4 py-3 text-sm text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Pending Banner */}
      {status === 'PENDING' && isBuyer && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/60 p-5 flex flex-wrap items-center justify-between gap-4 transition-colors">
          <div>
            <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
              Action Required: Buyer Confirmation
            </h3>
            <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5">
              Inspect the hardware details, serial/IMEI, and evidence below. Confirming issues an HMAC-signed digital ownership certificate.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setModal('confirm')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm &amp; Accept
            </button>
            <button
              onClick={() => setModal('cancel')}
              className="px-4 py-2 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <XCircle className="w-4 h-4" /> Decline
            </button>
          </div>
        </div>
      )}

      {status === 'PENDING' && !isBuyer && (
        <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 p-5 flex flex-wrap items-center justify-between gap-4 transition-colors">
          <p className="text-xs text-indigo-900 dark:text-indigo-200 font-medium">
            Waiting for the designated buyer to inspect and confirm this transfer.
          </p>
          <button
            onClick={() => setModal('cancel')}
            className="px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-300 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold transition cursor-pointer"
          >
            Cancel Transfer
          </button>
        </div>
      )}

      {/* Confirmed / Disputed Governance Controls */}
      {['CONFIRMED', 'DISPUTED'].includes(status) && (
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 flex flex-wrap items-center justify-between gap-3 transition-colors">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Trust &amp; Protection Controls
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Flag disputes or report a stolen device to protect the registry and block unauthorized resales.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {status === 'CONFIRMED' && (
              <button
                onClick={() => setModal('dispute')}
                className="px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-500/25 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <ShieldAlert className="w-4 h-4" /> Open Dispute
              </button>
            )}
            {isBuyer && deviceFlagStatus !== 'STOLEN' && hasHardwareId && (
              <button
                onClick={() => setModal('stolen')}
                className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <AlertTriangle className="w-4 h-4" /> Report Device Stolen
              </button>
            )}
            {isBuyer && deviceFlagStatus === 'STOLEN' && (
              <button
                onClick={() => setModal('clearStolen')}
                className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" /> Mark Device Recovered
              </button>
            )}
          </div>
        </div>
      )}

      {/* Open Disputes List with Resolve Action */}
      {openDisputes.length > 0 && (
        <div className="rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800/60 p-5 space-y-3 transition-colors">
          <h3 className="text-sm font-bold text-orange-950 dark:text-orange-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-orange-600 dark:text-orange-400" />
            Active Disputes ({openDisputes.length})
          </h3>
          {openDisputes.map((d) => (
            <div
              key={d.id}
              className="rounded-xl bg-white dark:bg-slate-900 border border-orange-200 dark:border-orange-800/60 p-4 flex flex-wrap items-center justify-between gap-3"
            >
              <div>
                <span className="text-xs font-bold uppercase text-orange-700 dark:text-orange-400">
                  {d.type}
                </span>
                <p className="text-sm text-slate-800 dark:text-slate-200 mt-0.5">{d.reason}</p>
              </div>
              {d.openedByCurrentUser ? (
                <button
                  onClick={() => setModal({ resolveId: d.id })}
                  className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-white transition cursor-pointer"
                >
                  Resolve Dispute
                </button>
              ) : (
                <span className="text-xs font-semibold text-orange-700 dark:text-orange-300">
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
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {modal === 'confirm' && (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Confirm Physical Handover &amp; Seal
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  To close the physical-digital gap, confirm you have physically inspected the hardware before minting the HMAC-SHA256 ownership certificate.
                </p>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 text-xs text-slate-700 dark:text-slate-200">
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attestSerial}
                      onChange={(e) => setAttestSerial(e.target.checked)}
                      className="mt-0.5 rounded accent-emerald-600"
                    />
                    <span>
                      I dialed <strong className="font-mono">*#06#</strong> on the device and verified the on-screen <strong>Serial Number / IMEI</strong> matches this record and the SIM tray (prevents logic-board swaps).
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attestCondition}
                      onChange={(e) => setAttestCondition(e.target.checked)}
                      className="mt-0.5 rounded accent-emerald-600"
                    />
                    <span>
                      I inspected the physical condition, accessories, and core functionality in person.
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={attestUnlocked}
                      onChange={(e) => setAttestUnlocked(e.target.checked)}
                      className="mt-0.5 rounded accent-emerald-600"
                    />
                    <span>
                      I confirmed <strong>Find My / iCloud / FRP activation lock</strong> is removed and the device is clean.
                    </span>
                  </label>
                </div>

                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional buyer inspection notes (e.g. battery 98%, original box verified)…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
                    Back
                  </button>
                  <button
                    disabled={busy || !allAttested}
                    onClick={() => {
                      const attestationTag =
                        '[Physical Handover Attested: Serial/IMEI matched · Condition inspected · Activation lock cleared]';
                      const combinedNotes = notes.trim()
                        ? `${attestationTag} ${notes.trim()}`
                        : attestationTag;
                      return submitAction(`/api/transactions/${transactionId}/confirm`, 'POST', {
                        buyerNotes: combinedNotes,
                      });
                    }}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {busy ? 'Confirming…' : 'Confirm & Issue Certificate'}
                  </button>
                </div>
              </>
            )}

            {modal === 'cancel' && (
              <>
                <h3 className="text-lg font-bold text-rose-700 dark:text-rose-400">
                  Cancel Transfer
                </h3>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Reason for cancellation (min 3 characters)…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/cancel`, 'POST', {
                        cancelReason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {busy ? 'Cancelling…' : 'Confirm Cancel'}
                  </button>
                </div>
              </>
            )}

            {modal === 'dispute' && (
              <>
                <h3 className="text-lg font-bold text-amber-800 dark:text-amber-300">
                  Open Transaction Dispute
                </h3>
                <select
                  value={disputeType}
                  onChange={(e) => setDisputeType(e.target.value as 'DISPUTED' | 'TAMPERED')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="DISPUTED">Condition / Terms Dispute</option>
                  <option value="TAMPERED">Tampered / Counterfeit Hardware</option>
                </select>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe the discrepancy or issue in detail (min 10 characters)…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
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
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold transition cursor-pointer"
                  >
                    {busy ? 'Submitting…' : 'Open Dispute'}
                  </button>
                </div>
              </>
            )}

            {modal === 'stolen' && (
              <>
                <h3 className="text-lg font-bold text-rose-700 dark:text-rose-400">
                  Report Device Stolen
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  This will immediately revoke the ownership certificate, display a public STOLEN ALERT on /verify, and block future resale transfers of this Serial/IMEI.
                </p>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Provide theft details and police report number (min 10 characters)…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/flag-stolen`, 'POST', {
                        reason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-400 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {busy ? 'Flagging…' : 'Broadcast Stolen Alert'}
                  </button>
                </div>
              </>
            )}

            {modal === 'clearStolen' && (
              <>
                <h3 className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  Confirm Device Recovery
                </h3>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Confirm how the device was recovered…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
                    Back
                  </button>
                  <button
                    disabled={busy}
                    onClick={() =>
                      submitAction(`/api/transactions/${transactionId}/flag-stolen`, 'DELETE', {
                        reason: notes,
                      })
                    }
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-400 text-white text-xs font-semibold transition cursor-pointer"
                  >
                    {busy ? 'Updating…' : 'Clear Stolen Flag'}
                  </button>
                </div>
              </>
            )}

            {typeof modal === 'object' && 'resolveId' in modal && (
              <>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Resolve Dispute
                </h3>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Document how this dispute was resolved…"
                  className={modalInputCls}
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setModal(null)} className={backBtnCls}>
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
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-semibold transition cursor-pointer"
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
