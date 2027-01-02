import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  TrendingUp,
  PieChart,
  BarChart3,
  Award,
  CheckCircle2,
  IndianRupee,
} from 'lucide-react';
import { formatINR } from '../utils/currency';

const STATUS_META = {
  confirmed: { label: 'Confirmed', color: '#10b981', soft: 'bg-emerald-500' },
  completed: { label: 'Completed', color: '#3b82f6', soft: 'bg-blue-500' },
  pending: { label: 'Pending', color: '#f59e0b', soft: 'bg-amber-500' },
  cancelled: { label: 'Cancelled', color: '#a3a3a3', soft: 'bg-neutral-400' },
};

function buildMonthlySeries(bookings) {
  const buckets = new Map();

  for (const booking of bookings) {
    if (booking.status === 'cancelled') continue;
    const rawDate = booking.checkIn || booking.createdAt;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const existing = buckets.get(key) || {
      key,
      label: format(d, 'MMM yy'),
      revenue: 0,
      count: 0,
    };
    existing.revenue += Number(booking.totalPrice || 0);
    existing.count += 1;
    buckets.set(key, existing);
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => a.key.localeCompare(b.key));
  if (sorted.length === 1) {
    const only = sorted[0];
    return [
      { key: `${only.key}-prev`, label: 'Start', revenue: 0, count: 0 },
      only,
    ];
  }
  return sorted;
}

function RevenueAreaChart({ series }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const width = 640;
  const height = 240;
  const padX = 48;
  const padTop = 24;
  const padBottom = 38;
  const innerW = width - padX * 2;
  const innerH = height - padTop - padBottom;

  const maxVal = Math.max(1000, ...series.map((d) => d.revenue));
  const stepX = series.length > 1 ? innerW / (series.length - 1) : innerW;

  const points = series.map((item, idx) => {
    const x = padX + idx * stepX;
    const y = padTop + innerH - (item.revenue / maxVal) * innerH;
    return { ...item, x, y };
  });

  // Smooth cubic bezier curve path
  const linePath = points
    .map((pt, idx) => {
      if (idx === 0) return `M ${pt.x} ${pt.y}`;
      const prev = points[idx - 1];
      const cpX = (prev.x + pt.x) / 2;
      return `C ${cpX} ${prev.y}, ${cpX} ${pt.y}, ${pt.x} ${pt.y}`;
    })
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padTop + innerH} L ${points[0].x} ${
          padTop + innerH
        } Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const gridTicks = [0, 0.33, 0.66, 1];

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[240px] w-full overflow-visible"
        role="img"
        aria-label="Monthly booking revenue trend chart"
      >
        <defs>
          <linearGradient id="rev-stroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ff6b5a" />
            <stop offset="55%" stopColor="#f02e5e" />
            <stop offset="100%" stopColor="#b81054" />
          </linearGradient>
          <linearGradient id="rev-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff385c" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#ff385c" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick) => {
          const y = padTop + innerH - tick * innerH;
          const labelVal = Math.round(maxVal * tick);
          return (
            <g key={tick}>
              <line
                x1={padX}
                y1={y}
                x2={width - padX}
                y2={y}
                stroke="#eceae6"
                strokeDasharray={tick === 0 ? undefined : '4 5'}
              />
              <text
                x={padX - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-neutral-400 text-[10px] font-medium"
              >
                {labelVal >= 100000
                  ? `₹${(labelVal / 100000).toFixed(1)}L`
                  : labelVal >= 1000
                  ? `₹${Math.round(labelVal / 1000)}k`
                  : `₹${labelVal}`}
              </text>
            </g>
          );
        })}

        {areaPath && (
          <path d={areaPath} fill="url(#rev-area)" className="chart-area-fade" />
        )}
        {linePath && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#rev-stroke)"
            strokeWidth="3.2"
            strokeLinecap="round"
            pathLength="100"
            className="chart-line-draw"
          />
        )}

        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          return (
            <g
              key={pt.key}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <line
                x1={pt.x}
                y1={padTop}
                x2={pt.x}
                y2={padTop + innerH}
                stroke="#ff385c"
                strokeWidth="1"
                strokeOpacity={isHovered ? 0.3 : 0}
                strokeDasharray="3 3"
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 7 : 4.5}
                fill="#ffffff"
                stroke="#f02e5e"
                strokeWidth={isHovered ? 3 : 2.5}
                className="transition-all duration-150"
              />
              <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                className={`text-[10.5px] font-semibold transition-colors ${
                  isHovered ? 'fill-neutral-900' : 'fill-neutral-500'
                }`}
              >
                {pt.label}
              </text>
            </g>
          );
        })}
      </svg>

      {activePoint && (
        <div
          className="pointer-events-none absolute top-1 right-2 rounded-2xl border border-neutral-200 bg-neutral-900 px-3.5 py-2 text-xs text-white shadow-lg"
        >
          <p className="font-bold text-[#ffe6b8]">{activePoint.label}</p>
          <p className="text-sm font-extrabold">{formatINR(activePoint.revenue)}</p>
          <p className="text-[11px] text-neutral-300">
            {activePoint.count} reservation{activePoint.count === 1 ? '' : 's'}
          </p>
        </div>
      )}
    </div>
  );
}

function StatusDonutChart({ statusCounts, total }) {
  const radius = 56;
  const strokeWidth = 16;
  const circumference = 2 * Math.PI * radius;

  let cumulative = 0;
  const segments = ['confirmed', 'completed', 'pending', 'cancelled']
    .map((key) => {
      const value = statusCounts[key] || 0;
      if (value === 0 || total === 0) return null;
      const ratio = value / total;
      const length = ratio * circumference;
      const offset = -cumulative;
      cumulative += length;
      return { key, value, ratio, length, offset, ...STATUS_META[key] };
    })
    .filter(Boolean);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
      <div className="relative h-40 w-40 shrink-0">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90" role="img" aria-label="Reservations breakdown by status">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#f1efeb"
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.key}
              cx="75"
              cy="75"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={`${Math.max(seg.length - 3, 1)} ${circumference}`}
              strokeDashoffset={seg.offset}
              strokeLinecap="round"
              className="donut-segment-draw"
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold text-neutral-900">{total}</span>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
            Total stays
          </span>
        </div>
      </div>

      <div className="w-full max-w-[14rem] space-y-2.5">
        {['confirmed', 'completed', 'pending', 'cancelled'].map((key) => {
          const val = statusCounts[key] || 0;
          const pct = total > 0 ? Math.round((val / total) * 100) : 0;
          const meta = STATUS_META[key];
          return (
            <div key={key} className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-2 font-semibold text-neutral-700">
                <span className={`h-2.5 w-2.5 rounded-full ${meta.soft}`} aria-hidden="true" />
                {meta.label}
              </span>
              <span className="font-bold text-neutral-900">
                {val} <span className="font-medium text-neutral-400">({pct}%)</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function HostAnalyticsCharts({ listings = [], bookings = [], summary }) {
  const analytics = useMemo(() => {
    const monthlySeries = buildMonthlySeries(bookings);

    const statusCounts = bookings.reduce((acc, b) => {
      acc[b.status] = (acc[b.status] || 0) + 1;
      return acc;
    }, {});

    const nonCancelled = bookings.filter((b) => b.status !== 'cancelled');
    const avgBookingValue =
      nonCancelled.length > 0 ? summary.totalRevenue / nonCancelled.length : 0;
    const completionRate =
      bookings.length > 0
        ? Math.round(((statusCounts.completed || 0) / bookings.length) * 100)
        : 0;

    const byRevenue = [...listings].sort(
      (a, b) => Number(b.metrics?.revenue || 0) - Number(a.metrics?.revenue || 0)
    );
    const maxPropertyRev = Math.max(1, ...byRevenue.map((l) => Number(l.metrics?.revenue || 0)));

    const categoryMap = new Map();
    for (const listing of listings) {
      const cat = listing.category || 'Other';
      const current = categoryMap.get(cat) || { category: cat, revenue: 0, count: 0 };
      current.revenue += Number(listing.metrics?.revenue || 0);
      current.count += 1;
      categoryMap.set(cat, current);
    }
    const byCategory = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue);
    const maxCatRev = Math.max(1, ...byCategory.map((c) => c.revenue));

    return {
      monthlySeries,
      statusCounts,
      avgBookingValue,
      completionRate,
      byRevenue,
      maxPropertyRev,
      byCategory,
      maxCatRev,
      topListing: byRevenue[0] || null,
    };
  }, [listings, bookings, summary.totalRevenue]);

  return (
    <div className="space-y-6">
      {/* Highlights Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div
          data-reveal="up"
          className="glow-border-hover rounded-3xl border border-[#ece5da] bg-gradient-to-br from-[#fffdfb] to-[#f7f2ea] p-5 shadow-xs"
        >
          <div className="flex items-center justify-between text-[#9b6b32]">
            <span className="text-[11px] font-bold uppercase tracking-wider">Top Performer</span>
            <Award className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 truncate text-base font-extrabold text-neutral-900">
            {analytics.topListing?.title || 'No bookings yet'}
          </p>
          <p className="mt-1 text-xs font-semibold text-neutral-600">
            {analytics.topListing
              ? `${formatINR(analytics.topListing.metrics?.revenue || 0)} earned · ${
                  analytics.topListing.metrics?.totalBookings || 0
                } booking${analytics.topListing.metrics?.totalBookings === 1 ? '' : 's'}`
              : 'Publish listings to track performance'}
          </p>
        </div>

        <div
          data-reveal="up"
          style={{ '--reveal-delay': '60ms' }}
          className="glow-border-hover rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between text-brand">
            <span className="text-[11px] font-bold uppercase tracking-wider">Avg Booking Value</span>
            <IndianRupee className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {formatINR(analytics.avgBookingValue)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Across confirmed &amp; completed stays</p>
        </div>

        <div
          data-reveal="up"
          style={{ '--reveal-delay': '120ms' }}
          className="glow-border-hover rounded-3xl border border-neutral-200/80 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between text-emerald-600">
            <span className="text-[11px] font-bold uppercase tracking-wider">Completion Rate</span>
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-extrabold text-neutral-900">
            {analytics.completionRate}%
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            {analytics.statusCounts.completed || 0} of {bookings.length} reservations completed
          </p>
        </div>
      </div>

      {/* Main Graphs Row: Area Chart + Donut Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_0.95fr]">
        <section
          data-reveal="up"
          className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-[0_12px_36px_rgba(18,18,21,0.04)]"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">Revenue Trend</h2>
                <p className="text-xs text-neutral-500">Hover points to inspect monthly INR revenue</p>
              </div>
            </div>
            <span className="rounded-full bg-[#f6f3ee] px-3 py-1 text-xs font-extrabold text-neutral-900">
              {formatINR(summary.totalRevenue)}
            </span>
          </div>

          {analytics.monthlySeries.length === 0 ? (
            <div className="flex h-[220px] items-center justify-center text-sm text-neutral-500">
              No active booking revenue data yet.
            </div>
          ) : (
            <RevenueAreaChart series={analytics.monthlySeries} />
          )}
        </section>

        <section
          data-reveal="up"
          style={{ '--reveal-delay': '80ms' }}
          className="flex flex-col justify-between rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-[0_12px_36px_rgba(18,18,21,0.04)]"
        >
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-neutral-100 text-neutral-900">
              <PieChart className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-neutral-900">Booking Status Mix</h2>
              <p className="text-xs text-neutral-500">Live distribution of guest reservations</p>
            </div>
          </div>

          <StatusDonutChart
            statusCounts={analytics.statusCounts}
            total={bookings.length}
          />
        </section>
      </div>

      {/* Bottom Graphs Row: Earnings by Property + Revenue by Category */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section
          data-reveal="up"
          className="rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-[0_12px_36px_rgba(18,18,21,0.04)]"
        >
          <div className="mb-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-neutral-900">Earnings by Property</h2>
                <p className="text-xs text-neutral-500">Revenue &amp; booking share per stay</p>
              </div>
            </div>
          </div>

          {analytics.byRevenue.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral-500">
              Add a listing to track property earnings here.
            </p>
          ) : (
            <div className="space-y-4">
              {analytics.byRevenue.map((listing) => {
                const rev = Number(listing.metrics?.revenue || 0);
                const pct = Math.max(rev > 0 ? 5 : 0, (rev / analytics.maxPropertyRev) * 100);
                const share =
                  summary.totalRevenue > 0 ? Math.round((rev / summary.totalRevenue) * 100) : 0;
                return (
                  <div key={listing._id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="truncate font-semibold text-neutral-900">
                        {listing.title}{' '}
                        <span className="font-normal text-neutral-400">· {listing.city}</span>
                      </span>
                      <span className="shrink-0 font-extrabold text-neutral-900">
                        {formatINR(rev)}{' '}
                        <span className="text-[11px] font-medium text-neutral-400">({share}%)</span>
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="bar-fill-x h-full rounded-full bg-gradient-to-r from-[#ff6b5a] via-[#f02e5e] to-[#b81054]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section
          data-reveal="up"
          style={{ '--reveal-delay': '80ms' }}
          className="flex flex-col justify-between rounded-3xl border border-neutral-200/80 bg-white p-6 shadow-[0_12px_36px_rgba(18,18,21,0.04)]"
        >
          <div className="mb-5 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-neutral-900">Revenue by Category</h2>
              <p className="text-xs text-neutral-500">Top-earning property styles in your portfolio</p>
            </div>
          </div>

          {analytics.byCategory.length === 0 ? (
            <p className="py-10 text-center text-sm text-neutral-500">No categories yet.</p>
          ) : (
            <div className="flex h-[210px] items-end justify-around gap-3 border-b border-neutral-200 px-1 pt-6">
              {analytics.byCategory.slice(0, 6).map((cat) => {
                const heightPct = Math.max(
                  cat.revenue > 0 ? 12 : 4,
                  Math.round((cat.revenue / analytics.maxCatRev) * 100)
                );
                return (
                  <div key={cat.category} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                    <span className="text-[10px] font-bold text-neutral-700 opacity-80 transition group-hover:opacity-100">
                      {cat.revenue >= 100000
                        ? `₹${(cat.revenue / 100000).toFixed(1)}L`
                        : cat.revenue >= 1000
                        ? `₹${Math.round(cat.revenue / 1000)}k`
                        : formatINR(cat.revenue)}
                    </span>
                    <div
                      className="chart-bar-grow-y w-full max-w-[44px] rounded-t-xl bg-gradient-to-t from-[#18181b] via-[#c81e56] to-[#ff6b5a] shadow-sm transition group-hover:brightness-110"
                      style={{ height: `${heightPct}%` }}
                      title={`${cat.category}: ${formatINR(cat.revenue)} (${cat.count} listing${
                        cat.count === 1 ? '' : 's'
                      })`}
                    />
                    <span className="max-w-full truncate pb-1.5 text-[10px] font-semibold text-neutral-600">
                      {cat.category}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
