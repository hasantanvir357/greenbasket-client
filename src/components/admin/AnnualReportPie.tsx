'use client';

import React from 'react';

export interface PieSlice {
  label: string;
  value: number;
}

interface AnnualReportPieProps {
  slices: PieSlice[];
  centerLabel?: string;
  centerValue?: string;
  currency?: string;
}

const COLORS = [
  '#14532d',
  '#2e6f40',
  '#6CBD45',
  '#87F450',
  '#a8dc7a',
  '#4f8f3b',
  '#235731',
  '#dce8be',
  '#8aa85a',
  '#cfe2b8',
];

const SIZE = 220;
const RADIUS = 86;
const CENTER = SIZE / 2;

function polar(angle: number, radius = RADIUS): { x: number; y: number } {
  return { x: CENTER + radius * Math.cos(angle), y: CENTER + radius * Math.sin(angle) };
}

/**
 * Dependency-free SVG donut chart (no Recharts install needed) used for the
 * admin annual report.
 */
export default function AnnualReportPie({
  slices,
  centerLabel = 'Total',
  centerValue = '',
  currency = '৳',
}: AnnualReportPieProps) {
  const usable = slices.filter((slice) => Number.isFinite(slice.value) && slice.value > 0);
  const total = usable.reduce((sum, slice) => sum + slice.value, 0);

  if (total <= 0) {
    return (
      <div className="flex h-56 items-center justify-center rounded-2xl border border-dashed border-[#cfe2b8] bg-soft-olive-gradient px-6 text-center text-sm text-[#0f1710]/70">
        No revenue recorded for this period yet.
      </div>
    );
  }

  // Start at 12 o'clock and sweep clockwise (no mutation during render).
  const arcs = usable.map((slice, index) => {
    const valueBefore = usable.slice(0, index).reduce((sum, entry) => sum + entry.value, 0);
    const start = -Math.PI / 2 + (valueBefore / total) * Math.PI * 2;
    const sweep = (slice.value / total) * Math.PI * 2;
    const end = start + sweep;

    const color = COLORS[index % COLORS.length];

    if (sweep >= Math.PI * 2 - 1e-6) {
      return { key: slice.label, path: '', color };
    }

    const from = polar(start);
    const to = polar(end);
    const largeArc = sweep > Math.PI ? 1 : 0;
    const path = `M ${CENTER} ${CENTER} L ${from.x.toFixed(3)} ${from.y.toFixed(3)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${to.x.toFixed(
      3,
    )} ${to.y.toFixed(3)} Z`;

    return { key: slice.label, path, color };
  });

  const hasFullCircle = arcs.some((arc) => !arc.path);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
      <div className="relative shrink-0">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label="Annual report distribution chart"
        >
          {hasFullCircle ? (
            <circle cx={CENTER} cy={CENTER} r={RADIUS} fill={COLORS[0]} stroke="#ffffff" strokeWidth="3" />
          ) : (
            arcs.map((arc) => (
              <path
                key={arc.key}
                d={arc.path}
                fill={arc.color}
                stroke="#ffffff"
                strokeWidth="2"
                className="transition-opacity duration-200 hover:opacity-80"
              >
                <title>{arc.key}</title>
              </path>
            ))
          )}
          <circle cx={CENTER} cy={CENTER} r={52} fill="#ffffff" />
          <text
            x={CENTER}
            y={CENTER - 4}
            textAnchor="middle"
            fill="#0f1710"
            style={{ fontSize: 18, fontWeight: 800 }}
          >
            {centerValue}
          </text>
          <text
            x={CENTER}
            y={CENTER + 16}
            textAnchor="middle"
            fill="#526355"
            style={{ fontSize: 11, fontWeight: 700 }}
          >
            {centerLabel}
          </text>
        </svg>
      </div>

      <ul className="w-full space-y-2">
        {usable.map((slice, index) => {
          const percent = ((slice.value / total) * 100).toFixed(1);
          return (
            <li key={slice.label} className="flex items-center justify-between gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: COLORS[index % COLORS.length] }}
                  aria-hidden="true"
                />
                <span className="truncate font-semibold text-[#0f1710]">{slice.label}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="font-extrabold text-[#0f1710]">
                  {currency}
                  {slice.value.toLocaleString()}
                </span>
                <span className="ml-2 text-xs text-[#0f1710]/60">{percent}%</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
