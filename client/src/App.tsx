/**
 * App.tsx — The entire React dashboard (single-file by design)
 *
 * Renders a live call activity monitor that polls GET /api/calls every 5
 * seconds and updates without a page refresh.
 *
 * Layout (top → bottom):
 *   <header>        — page title + "last updated" timestamp
 *   <metrics-bar>   — 4 summary cards: Total / Completed / Voicemails / Active
 *   <error-banner>  — shown if the API is unreachable (stale data stays visible)
 *   <call-table>    — one row per call, newest first
 *
 * Each table row shows:
 *   • Localised timestamp of when the call arrived
 *   • Caller's phone number
 *   • Coloured status badge (green=completed, amber=live, red=missed/failed)
 *   • Duration in seconds (— until the call ends)
 *   • Which IVR option the caller pressed
 *   • HTML5 <audio> player if a voicemail recording exists, otherwise "No Voicemail"
 *
 * Sub-components (defined in this file):
 *   MetricCard  — a single summary stat card
 *   CallRow     — a single table row
 *
 * Styling lives entirely in App.css (dark theme, no external UI library).
 */
import { useState, useEffect, useCallback } from 'react';
import './App.css';

// ─── Types ────────────────────────────────────────────────────────────────────
// Mirrors the CallLog Mongoose schema so TypeScript catches field name typos
interface CallLog {
  _id: string;
  twilioCallSid: string;
  fromNumber: string;
  toNumber: string;
  direction: 'inbound';
  status:
    | 'queued'
    | 'ringing'
    | 'in-progress'
    | 'completed'
    | 'failed'
    | 'busy'
    | 'no-answer'
    | 'canceled';
  duration: number;
  menuSelection: string | null;
  voicemailUrl: string | null;
  voicemailDuration: number | null;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse {
  data: CallLog[];
  total: number;
  page: number;
  limit: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────
// VITE_API_URL lets us point at the Express server in dev without hardcoding
const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const POLL_MS  = 5000; // Refresh table every 5 seconds (as specified)

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Maps a Twilio call status to a CSS badge class defined below in App.css */
function statusClass(status: CallLog['status']): string {
  if (status === 'completed')                            return 'badge badge--green';
  if (status === 'ringing' || status === 'in-progress') return 'badge badge--amber';
  return 'badge badge--red'; // failed, busy, no-answer, canceled
}

/** Human-readable label for the IVR digit the caller pressed */
const MENU_LABELS: Record<string, string> = {
  '1': '1 — Forward',
  '2': '2 — Voicemail',
  timeout: 'No Input',
};

/** Aggregates headline stats from the current call list */
function deriveMetrics(calls: CallLog[]) {
  return {
    total:      calls.length,
    completed:  calls.filter(c => c.status === 'completed').length,
    voicemails: calls.filter(c => c.voicemailUrl !== null).length,
    active:     calls.filter(
      c => c.status === 'ringing' || c.status === 'in-progress'
    ).length,
  };
}

// ─── Root component ───────────────────────────────────────────────────────────
export default function App() {
  const [calls, setCalls]             = useState<CallLog[]>([]);
  const [total, setTotal]             = useState(0);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  // ── Data fetching ──────────────────────────────────────────────────────────
  const fetchCalls = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/calls?limit=100`);
      if (!res.ok) throw new Error(`HTTP ${res.status} from API`);

      const json: ApiResponse = await res.json();
      setCalls(json.data);
      setTotal(json.total);
      setError(null);
      setLastRefresh(new Date());
    } catch (err) {
      // Show the error banner but keep stale data visible rather than blanking the table
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load + polling interval — clears itself on unmount
  useEffect(() => {
    fetchCalls();
    const timer = setInterval(fetchCalls, POLL_MS);
    return () => clearInterval(timer);
  }, [fetchCalls]);

  const m = deriveMetrics(calls);

  return (
    <div className="app">

      {/* ── Page header ──────────────────────────────────────────────────── */}
      <header className="app-header">
        <h1 className="app-title">IVR Call Activity</h1>
        {lastRefresh && (
          <span className="refresh-hint">
            Updated {lastRefresh.toLocaleTimeString()} · auto-refreshes every 5 s
          </span>
        )}
      </header>

      <main className="app-main">

        {/* ── Metric cards ─────────────────────────────────────────────── */}
        <section className="metrics-bar" aria-label="Summary metrics">
          <MetricCard label="Total Calls"     value={total}       />
          <MetricCard label="Completed"       value={m.completed} accent="green" />
          <MetricCard label="Voicemails"      value={m.voicemails} accent="blue" />
          <MetricCard label="Active Now"      value={m.active}    accent="amber" />
        </section>

        {/* ── Error banner ─────────────────────────────────────────────── */}
        {error && (
          <div className="error-banner" role="alert">
            ⚠ Could not reach API: {error}
          </div>
        )}

        {/* ── Activity table ───────────────────────────────────────────── */}
        <section className="table-section">
          <h2 className="section-title">Call Log</h2>

          {loading ? (
            <p className="loading-text">Loading calls…</p>
          ) : calls.length === 0 ? (
            <p className="loading-text">No calls recorded yet. Waiting for inbound activity.</p>
          ) : (
            <div className="table-wrapper">
              <table className="call-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>From</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Menu</th>
                    <th>Voicemail</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map(call => (
                    <CallRow key={call._id} call={call} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

// ─── MetricCard ───────────────────────────────────────────────────────────────
function MetricCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: 'green' | 'blue' | 'amber';
}) {
  return (
    <div className={`metric-card${accent ? ` metric-card--${accent}` : ''}`}>
      <span className="metric-value">{value}</span>
      <span className="metric-label">{label}</span>
    </div>
  );
}

// ─── CallRow ──────────────────────────────────────────────────────────────────
function CallRow({ call }: { call: CallLog }) {
  return (
    <tr className="call-row">
      {/* Localised timestamp — full ISO string in title for copy-paste */}
      <td className="td-time" title={call.createdAt}>
        {new Date(call.createdAt).toLocaleString()}
      </td>

      {/* Caller number */}
      <td className="td-number">{call.fromNumber}</td>

      {/* Coloured status pill */}
      <td>
        <span className={statusClass(call.status)}>{call.status}</span>
      </td>

      {/* Duration — only meaningful once Twilio fires the status callback */}
      <td className="td-duration">
        {call.duration > 0 ? `${call.duration}s` : '—'}
      </td>

      {/* Which IVR option the caller pressed */}
      <td className="td-menu">
        {call.menuSelection
          ? (MENU_LABELS[call.menuSelection] ?? call.menuSelection)
          : <span className="text-muted">—</span>}
      </td>

      {/* Inline HTML5 audio player — only shown when a recording URL is present */}
      <td className="td-voicemail">
        {call.voicemailUrl ? (
          <div className="voicemail-container">
            {/*
              preload="none" avoids auto-downloading every recording on page load —
              the browser only fetches audio when the user actually hits play.
            */}
            <audio controls preload="none" src={call.voicemailUrl}>
              Your browser does not support the audio playback element.
            </audio>
            <span className="duration-tag">({call.voicemailDuration}s)</span>
          </div>
        ) : (
          <span className="text-muted">No Voicemail</span>
        )}
      </td>
    </tr>
  );
}
