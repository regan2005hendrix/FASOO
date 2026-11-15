"use client";

import React, { useState, useMemo } from "react";

interface DailyStat {
  label: string;
  completed: number;
  codCollected: number;
}

interface MonthlyStat {
  label: string;
  completed: number;
  codCollected: number;
}

interface DeliveryChartsProps {
  dailyLast7: DailyStat[];
  monthlyTrend: MonthlyStat[];
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  totalReviews: number;
}

/**
 * Interactive SVG performance charts for delivery partners (Daily/Weekly, Monthly, Ratings, COD).
 */
export function DeliveryCharts({
  dailyLast7,
  monthlyTrend,
  ratingBreakdown,
  totalReviews,
}: DeliveryChartsProps) {
  const [period, setPeriod] = useState<"daily" | "monthly">("daily");
  const [metric, setMetric] = useState<"completed" | "cod">("completed");

  const series = useMemo(() => {
    const src = period === "daily" ? dailyLast7 : monthlyTrend;
    return src.map((d) => ({
      label: d.label,
      value: metric === "completed" ? d.completed : d.codCollected,
    }));
  }, [period, metric, dailyLast7, monthlyTrend]);

  const maxVal = useMemo(() => {
    const highest = series.reduce((m, s) => (s.value > m ? s.value : m), 0);
    return highest > 0 ? highest : 5;
  }, [series]);

  const svgWidth = 600;
  const svgHeight = 200;
  const padLeft = 44;
  const padRight = 12;
  const padTop = 16;
  const padBottom = 30;
  const plotW = svgWidth - padLeft - padRight;
  const plotH = svgHeight - padTop - padBottom;
  const slotW = plotW / Math.max(series.length, 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Deliveries & COD Performance Bar Chart */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-indigo-100 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-4">
          <div>
            <h3 className="text-sm font-extrabold text-[#0A1068]">
              Delivery &amp; COD Performance Trend
            </h3>
            <p className="text-[11px] font-medium text-indigo-900/70">
              Calculated live from verified Supabase records
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <div className="inline-flex bg-[#ECE4F9] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPeriod("daily")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  period === "daily" ? "bg-[#0A1068] text-[#CCFF00]" : "text-[#0A1068]"
                }`}
              >
                7 Days
              </button>
              <button
                type="button"
                onClick={() => setPeriod("monthly")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  period === "monthly" ? "bg-[#0A1068] text-[#CCFF00]" : "text-[#0A1068]"
                }`}
              >
                Monthly
              </button>
            </div>

            <div className="inline-flex bg-indigo-50 p-1 rounded-xl border border-indigo-100">
              <button
                type="button"
                onClick={() => setMetric("completed")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  metric === "completed" ? "bg-white text-[#0A1068]" : "text-indigo-900/70"
                }`}
              >
                Deliveries
              </button>
              <button
                type="button"
                onClick={() => setMetric("cod")}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  metric === "cod" ? "bg-white text-[#0A1068]" : "text-indigo-900/70"
                }`}
              >
                COD ₹
              </button>
            </div>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto"
          role="img"
          aria-label="Delivery performance chart"
        >
          {[0, 0.5, 1].map((step) => {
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
                  x={padLeft - 6}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-indigo-900/70 text-[10px] font-semibold"
                >
                  {metric === "cod" ? `₹${gridVal}` : gridVal}
                </text>
              </g>
            );
          })}

          {series.map((pt, idx) => {
            const centerX = padLeft + idx * slotW + slotW / 2;
            const barW = Math.min(28, Math.max(12, slotW * 0.52));
            const h = (pt.value / maxVal) * plotH;
            const y = padTop + plotH - h;
            return (
              <g key={pt.label}>
                <rect
                  x={centerX - barW / 2}
                  y={Math.min(y, padTop + plotH - 2)}
                  width={barW}
                  height={Math.max(2, h)}
                  fill={metric === "cod" ? "#059669" : "#0A1068"}
                  rx="4"
                />
                {pt.value > 0 && (
                  <text
                    x={centerX}
                    y={Math.max(padTop + 10, y - 4)}
                    textAnchor="middle"
                    className="fill-[#0A1068] text-[9.5px] font-bold"
                  >
                    {metric === "cod" ? `₹${pt.value}` : pt.value}
                  </text>
                )}
                <text
                  x={centerX}
                  y={svgHeight - 8}
                  textAnchor="middle"
                  className="fill-[#0A1068] text-[9.5px] font-bold"
                >
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Customer Rating Distribution Chart */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-indigo-100 p-4 sm:p-5 flex flex-col justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-[#0A1068]">
            Customer Rating Distribution
          </h3>
          <p className="text-[11px] font-medium text-indigo-900/70 mb-4">
            Breakdown of {totalReviews} verified delivery review{totalReviews === 1 ? "" : "s"}
          </p>

          <div className="space-y-3">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = ratingBreakdown[star] || 0;
              const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={star} className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="w-12 font-extrabold text-[#0A1068] flex-shrink-0">
                    {star} Stars
                  </span>
                  <div className="flex-1 h-2.5 bg-[#ECE4F9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        star >= 4
                          ? "bg-emerald-500"
                          : star === 3
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-16 text-right font-bold text-[#0A1068]">
                    {count} <span className="text-indigo-900/55">({pct}%)</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-[11px] font-semibold text-indigo-900/65 mt-4 pt-3 border-t border-indigo-100">
          Ratings are locked and read-only; calculated directly from delivered customer orders.
        </p>
      </div>
    </div>
  );
}
