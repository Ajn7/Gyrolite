"use client";
import { useMemo } from "react";

/* ------------------------------------------------------------------ *
 * Ops order dashboard for the backoffice Overview.
 *
 * Renders from the data the backoffice already loads every 12s
 * (admin_overview aggregates + the latest orders page), so it stays
 * live with no extra requests. Charts are dependency-free: CSS bars and
 * a segmented status meter, each carrying labels and values so colour is
 * never the only signal (palette validated with the dataviz skill).
 * ------------------------------------------------------------------ */

export interface DashOverview {
  customers: number;
  orders: number;
  awaiting: number;
  paid: number;
  delivered: number;
  failedAttempts: number;
  grossByCurrency: Record<string, number>;
}

export interface DashOrder {
  id: string;
  status: string;
  created_at?: string;
  totals: { total: number; currency: string };
}

/* Status palette — amber / emerald / blue validated ΔE-safe on white; red
 * reserved for failures. Each use is paired with a text label. */
const TONE = {
  awaiting: "#B45309",
  paid: "#047857",
  delivered: "#1D4ED8",
  failed: "#B42318",
  ink: "#1d1d1f",
  neutral: "#86868b",
} as const;

const STATUS_TONE: Record<string, string> = {
  "Awaiting payment": TONE.awaiting,
  Confirmed: TONE.paid,
  Processing: TONE.delivered,
  Shipped: TONE.delivered,
  Delivered: TONE.paid,
  Expired: TONE.neutral,
};

const money = (n: number, currency: string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(n / 100);

function timeAgo(iso?: string): string {
  if (!iso) return "";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}

const DAYS = 14;

export function AdminDashboard({
  overview,
  orders,
}: {
  overview: DashOverview;
  orders: DashOrder[];
}) {
  // New orders per day across the trailing fortnight, from the latest page.
  const trend = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buckets = Array.from({ length: DAYS }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (DAYS - 1 - i));
      return { d, count: 0 };
    });
    const startMs = buckets[0].d.getTime();
    for (const o of orders) {
      if (!o.created_at) continue;
      const day = new Date(o.created_at);
      day.setHours(0, 0, 0, 0);
      const idx = Math.round((day.getTime() - startMs) / 86400000);
      if (idx >= 0 && idx < DAYS) buckets[idx].count += 1;
    }
    return buckets;
  }, [orders]);

  const peak = Math.max(1, ...trend.map((b) => b.count));
  const trendTotal = trend.reduce((n, b) => n + b.count, 0);

  const segments = [
    { key: "awaiting", label: "Awaiting", value: overview.awaiting, tone: TONE.awaiting },
    { key: "paid", label: "Paid", value: overview.paid, tone: TONE.paid },
    { key: "delivered", label: "Delivered", value: overview.delivered, tone: TONE.delivered },
  ];
  const segTotal = segments.reduce((n, s) => n + s.value, 0);

  const gross = Object.entries(overview.grossByCurrency);

  const recent = orders.slice(0, 6);
  const dayLabel = (d: Date) =>
    d.toLocaleDateString(undefined, { day: "numeric", month: "short" });

  return (
    <section className="ops" aria-label="Order operations overview">
      <div className="ops-head">
        <h2>Operations</h2>
        <span className="ops-live" aria-label="Live — refreshes automatically">
          <i aria-hidden />
          Live
        </span>
      </div>

      {/* KPI tiles -------------------------------------------------- */}
      <div className="ops-kpis">
        {gross.length === 0 ? (
          <Kpi label="Gross revenue" value="—" tone={TONE.ink} wide />
        ) : (
          gross.map(([c, n]) => (
            <Kpi key={c} label={`Gross revenue (${c})`} value={money(n, c)} tone={TONE.ink} wide />
          ))
        )}
        <Kpi label="Total orders" value={overview.orders} tone={TONE.ink} />
        <Kpi label="Awaiting payment" value={overview.awaiting} tone={TONE.awaiting} />
        <Kpi label="Paid" value={overview.paid} tone={TONE.paid} />
        <Kpi label="Delivered" value={overview.delivered} tone={TONE.delivered} />
        <Kpi label="Customers" value={overview.customers} tone={TONE.neutral} />
        <Kpi label="Failed payments" value={overview.failedAttempts} tone={TONE.failed} />
      </div>

      <div className="ops-grid">
        {/* Orders-per-day trend ----------------------------------- */}
        <div className="ops-card">
          <div className="ops-card-head">
            <h3>New orders</h3>
            <span className="ops-sub">
              last {DAYS} days · {trendTotal} total
            </span>
          </div>
          <div
            className="ops-bars"
            role="group"
            aria-label={`New orders per day over the last ${DAYS} days`}
          >
            {trend.map((b, i) => {
              const label = `${b.count} order${b.count === 1 ? "" : "s"} · ${dayLabel(b.d)}`;
              return (
                <div key={i} className="ops-bar-col" title={label} aria-label={label}>
                  <div className="ops-bar-track">
                    <div
                      className="ops-bar"
                      style={{ height: `${(b.count / peak) * 100}%` }}
                      data-zero={b.count === 0 || undefined}
                    />
                  </div>
                  <span className="ops-bar-x">
                    {i % 3 === 0 || i === DAYS - 1 ? b.d.getDate() : ""}
                  </span>
                </div>
              );
            })}
          </div>
          {trendTotal === 0 && (
            <p className="ops-empty">No orders in this window yet.</p>
          )}
        </div>

        {/* Fulfilment status meter -------------------------------- */}
        <div className="ops-card">
          <div className="ops-card-head">
            <h3>Fulfilment</h3>
            <span className="ops-sub">{segTotal} in pipeline</span>
          </div>
          {segTotal === 0 ? (
            <p className="ops-empty">Nothing in the pipeline yet.</p>
          ) : (
            <>
              <div className="ops-meter" role="img" aria-label="Order status mix">
                {segments
                  .filter((s) => s.value > 0)
                  .map((s) => (
                    <span
                      key={s.key}
                      className="ops-meter-seg"
                      style={{
                        flexGrow: s.value,
                        background: s.tone,
                      }}
                      title={`${s.label}: ${s.value}`}
                    />
                  ))}
              </div>
              <ul className="ops-legend">
                {segments.map((s) => (
                  <li key={s.key}>
                    <span className="ops-dot" style={{ background: s.tone }} aria-hidden />
                    {s.label}
                    <b>{s.value}</b>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      {/* Recent orders ------------------------------------------- */}
      <div className="ops-card">
        <div className="ops-card-head">
          <h3>Recent orders</h3>
          <a href="/orders">View all orders →</a>
        </div>
        {recent.length === 0 ? (
          <p className="ops-empty">Orders will appear here as they come in.</p>
        ) : (
          <ul className="ops-orders">
            {recent.map((o) => (
              <li key={o.id}>
                <a href={"/orders/" + o.id} className="ops-ref">
                  GY-{o.id.slice(0, 8).toUpperCase()}
                </a>
                <span
                  className="ops-chip"
                  style={{ color: STATUS_TONE[o.status] ?? TONE.neutral }}
                >
                  <span
                    className="ops-dot"
                    style={{ background: STATUS_TONE[o.status] ?? TONE.neutral }}
                    aria-hidden
                  />
                  {o.status}
                </span>
                <span className="ops-amt">{money(o.totals.total, o.totals.currency)}</span>
                <span className="ops-when">{timeAgo(o.created_at)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function Kpi({
  label,
  value,
  tone,
  wide,
}: {
  label: string;
  value: number | string;
  tone: string;
  wide?: boolean;
}) {
  return (
    <div className={"ops-kpi" + (wide ? " ops-kpi-wide" : "")}>
      <span className="ops-kpi-top">
        <span className="ops-dot" style={{ background: tone }} aria-hidden />
        {label}
      </span>
      <span className="ops-kpi-n">{value}</span>
    </div>
  );
}
