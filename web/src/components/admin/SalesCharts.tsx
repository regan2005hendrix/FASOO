"use client";

import React, { useState, useMemo } from "react";
import type { HourlyCompareBucket, TimeframeBucket } from "@/lib/adminAnalytics";

interface SalesTrendDiagramProps {
  hourlyComparison: HourlyCompareBucket[];
  weeklyTrend: TimeframeBucket[];
  yearlyTrend: TimeframeBucket[];
  todayLabel: string;
  yesterdayLabel: string;
}

type ChartWindow = "comparison" | "weekly" | "yearly";
type MetricMode = "revenue" | "items" | "orders";

function formatMetricValue(val: number, mode: MetricMode): string {
  if (mode === "revenue") return `₹${val.toLocaleString("en-IN")}`;
  return val.toLocaleString("en-IN");
}

/**
 * Interactive SVG diagram comparing Today vs Yesterday, Weekly, and Yearly sales and items sold.
 */
export function SalesTrendDiagram({
  hourlyComparison,
  weeklyTrend,
  yearlyTrend,
  todayLabel,
  yesterdayLabel,
}: SalesTrendDiagramProps) {
  const [windowMode, setWindowMode] = useState<ChartWindow>("comparison");
  const [metric, setMetric] = useState<MetricMode>("revenue");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const chartData = useMemo(() => {
    if (windowMode === "comparison") {
      // Group 24h into 8 clean 3-hour blocks so labels stay readable across all screen widths
      const blocks: Array<{ label: string; primary: number; secondary: number }> = [];
      for (let i = 0; i < 24; i += 3) {
        const slice = hourlyComparison.slice(i, i + 3);
        const startH = String(i).padStart(2, "0");
        const endH = String(i + 3).padStart(2, "0");
        const primary = slice.reduce((acc, h) => {
          if (metric === "revenue") return acc + h.todayRevenue;
          if (metric === "items") return acc + h.todayItems;
          return acc + h.todayOrders;
        }, 0);
        const secondary = slice.reduce((acc, h) => {
          if (metric === "revenue") return acc + h.yesterdayRevenue;
          if (metric === "items") return acc + h.yesterdayItems;
          return acc + h.yesterdayOrders;
        }, 0);
        blocks.push({ label: `${startH}–${endH}h`, primary, secondary });
      }
      return blocks;
    }

    const source = windowMode === "weekly" ? weeklyTrend : yearlyTrend;
    return source.map((entry) => ({
      label: entry.label,
      primary:
        metric === "revenue" ? entry.revenue : metric === "items" ? entry.items : entry.orders,
      secondary: 0,
    }));
  }, [windowMode, metric, hourlyComparison, weeklyTrend, yearlyTrend]);

  const maxVal = useMemo(() => {
    let highest = 0;
    for (const row of chartData) {
      if (row.primary > highest) highest = row.primary;
      if (row.secondary > highest) highest = row.secondary;
    }
    return highest > 0 ? highest : 10;
  }, [chartData]);

  const svgWidth = 680;
  const svgHeight = 250;
  const padLeft = 52;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const slotWidth = plotW / Math.max(chartData.length, 1);

  const activePoint = hoveredIdx !== null ? chartData[hoveredIdx] : null;

  return (
    <div className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 mb-5">
        <div>
          <h2 className="text-base font-extrabold text-[#0A1068] tracking-tight">
            Sales &amp; Items Comparison Diagram
          </h2>
          <p className="text-xs font-medium text-indigo-900/70 mt-0.5">
            {windowMode === "comparison"
              ? `Today (${todayLabel}) vs. Yesterday (${yesterdayLabel}) in IST`
              : windowMode === "weekly"
              ? "Rolling 7-day daily performance breakdown"
              : "Monthly performance across the current calendar year"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-[#ECE4F9] p-1 rounded-xl">
            {(
              [
                { id: "comparison", label: "Today vs Yesterday" },
                { id: "weekly", label: "Weekly" },
                { id: "yearly", label: "Yearly" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setWindowMode(tab.id);
                  setHoveredIdx(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer min-h-[34px] ${
                  windowMode === tab.id
                    ? "bg-[#0A1068] text-[#CCFF00]"
                    : "text-[#0A1068] hover:bg-white/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="inline-flex bg-indigo-50 p-1 rounded-xl border border-indigo-100">
            {(
              [
                { id: "revenue", label: "Revenue" },
                { id: "items", label: "Food Items" },
                { id: "orders", label: "Orders" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer min-h-[34px] ${
                  metric === m.id
                    ? "bg-white text-[#0A1068] shadow-2xs"
                    : "text-indigo-900/70 hover:text-[#0A1068]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Legend + Live Hover Readout */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 min-h-[28px]">
        <div className="flex items-center gap-4 text-xs font-bold text-[#0A1068]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-[#0A1068] inline-block" />
            <span>{windowMode === "comparison" ? "Today" : "Current Period"}</span>
          </span>
          {windowMode === "comparison" && (
            <span className="inline-flex items-center gap-1.5 text-indigo-900/75">
              <span className="w-3 h-3 rounded-xs bg-[#A5B4FC] inline-block" />
              <span>Yesterday</span>
            </span>
          )}
        </div>

        <div className="text-xs font-bold text-[#0A1068] tabular-nums">
          {activePoint ? (
            <span className="inline-flex items-center gap-2 bg-[#ECE4F9] px-3 py-1 rounded-lg">
              <span>{activePoint.label}:</span>
              <span className="text-[#0A1068]">{formatMetricValue(activePoint.primary, metric)}</span>
              {windowMode === "comparison" && (
                <span className="text-indigo-900/70">
                  vs {formatMetricValue(activePoint.secondary, metric)} yesterday
                </span>
              )}
            </span>
          ) : (
            <span className="text-indigo-900/60 font-medium">
              Hover or tap any bar for exact figures
            </span>
          )}
        </div>
      </div>

      {/* Responsive SVG Chart */}
      <div className="w-full">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Sales comparison diagram"
        >
          {/* Horizontal reference gridlines */}
          {[0, 0.25, 0.5, 0.75, 1].map((step) => {
            const y = padTop + plotH * (1 - step);
            const gridVal = Math.round(maxVal * step);
            return (
              <g key={step}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  stroke="#E0E7FF"
                  strokeWidth="1"
                  strokeDasharray={step === 0 ? undefined : "3 3"}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-indigo-900/70 text-[10px] font-semibold"
                >
                  {metric === "revenue" ? `₹${gridVal}` : gridVal}
                </text>
              </g>
            );
          })}

          {chartData.map((row, idx) => {
            const centerX = padLeft + idx * slotWidth + slotWidth / 2;
            const isDual = windowMode === "comparison";
            const barWidth = isDual
              ? Math.min(20, Math.max(10, slotWidth * 0.3))
              : Math.min(34, Math.max(14, slotWidth * 0.54));

            const hPrimary = (row.primary / maxVal) * plotH;
            const yPrimary = padTop + plotH - hPrimary;

            const hSecondary = (row.secondary / maxVal) * plotH;
            const ySecondary = padTop + plotH - hSecondary;

            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={row.label}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx(idx === hoveredIdx ? null : idx)}
                className="cursor-pointer"
              >
                <rect
                  x={padLeft + idx * slotWidth}
                  y={padTop}
                  width={slotWidth}
                  height={plotH}
                  fill={isHovered ? "#ECE4F9" : "transparent"}
                  opacity={isHovered ? 0.55 : 0}
                  rx="6"
                />

                {isDual ? (
                  <>
                    <rect
                      x={centerX - barWidth - 2}
                      y={Math.min(ySecondary, padTop + plotH - 2)}
                      width={barWidth}
                      height={Math.max(2, hSecondary)}
                      fill="#A5B4FC"
                      rx="4"
                    />
                    <rect
                      x={centerX + 2}
                      y={Math.min(yPrimary, padTop + plotH - 2)}
                      width={barWidth}
                      height={Math.max(2, hPrimary)}
                      fill={isHovered ? "#1E29B8" : "#0A1068"}
                      rx="4"
                    />
                  </>
                ) : (
                  <rect
                    x={centerX - barWidth / 2}
                    y={Math.min(yPrimary, padTop + plotH - 2)}
                    width={barWidth}
                    height={Math.max(2, hPrimary)}
                    fill={isHovered ? "#1E29B8" : "#0A1068"}
                    rx="5"
                  />
                )}

                <text
                  x={centerX}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  className="fill-[#0A1068] text-[10.5px] font-bold"
                >
                  {row.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

interface PaymentBreakdownDonutProps {
  onlineCount: number;
  onlineAmount: number;
  cashCount: number;
  cashAmount: number;
  notDoneCount: number;
  notDoneAmount: number;
  scopeLabel: string;
}

/**
 * Clean circular ring chart visualizing Online Paid vs Cash vs Incomplete/Pending payments.
 */
export function PaymentBreakdownDonut({
  onlineCount,
  onlineAmount,
  cashCount,
  cashAmount,
  notDoneCount,
  notDoneAmount,
  scopeLabel,
}: PaymentBreakdownDonutProps) {
  const total = onlineCount + cashCount + notDoneCount;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { label: "Online Paid (Razorpay)", count: onlineCount, amount: onlineAmount, color: "#0A1068" },
    { label: "Cash (COD)", count: cashCount, amount: cashAmount, color: "#059669" },
    { label: "Not Done / Pending", count: notDoneCount, amount: notDoneAmount, color: "#E11D48" },
  ];

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-32 h-32 flex-shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label="Payment distribution ring">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#ECE4F9" strokeWidth="14" />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.count === 0) return null;
              const segLen = (seg.count / total) * circumference;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segLen;
              return (
                <circle
                  key={seg.label}
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="14"
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-extrabold text-[#0A1068] tabular-nums leading-none">
            {total}
          </span>
          <span className="text-[10px] font-bold text-indigo-900/70 mt-1">{scopeLabel}</span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.count / total) * 100) : 0;
          return (
            <div key={seg.label} className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-xs flex-shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="font-bold text-[#0A1068]">{seg.label}</span>
              </div>
              <div className="font-bold text-[#0A1068] tabular-nums text-right">
                <span>{seg.count}</span>
                <span className="text-indigo-900/60 ml-1.5">
                  (₹{seg.amount.toLocaleString("en-IN")} · {pct}%)
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
