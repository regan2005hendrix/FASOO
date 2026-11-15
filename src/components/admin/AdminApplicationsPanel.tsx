"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatIstDateTime } from "@/lib/deliveryWorkflow";
import type { AdminPartnerApplicationItem } from "@/app/api/admin/delivery/applications/route";

type ApplicationTab = "pending" | "approved" | "rejected";

/**
 * Admin Partner Applications section featuring Requests (Pending), Approved, and Rejected tabs
 * with Gourmet Kitchen Partner and Delivery Partner collapsible dropdowns.
 */
export function AdminApplicationsPanel() {
  const [applications, setApplications] = useState<AdminPartnerApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [activeTab, setActiveTab] = useState<ApplicationTab>("pending");
  const [kitchenOpen, setKitchenOpen] = useState(true);
  const [deliveryOpen, setDeliveryOpen] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadApplications = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/delivery/applications", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Unable to fetch partner applications.");
      } else {
        setApplications(json.applications || []);
        setErrorMsg("");
      }
    } catch {
      setErrorMsg("Network error loading applications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  // Real-time stream whenever someone submits or reviews a partner application
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("admin-partner-applications-live")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "delivery_audit_logs" },
        () => {
          void loadApplications();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadApplications]);

  const counts = useMemo(
    () => ({
      pending: applications.filter((a) => a.status === "pending").length,
      approved: applications.filter((a) => a.status === "approved").length,
      rejected: applications.filter((a) => a.status === "rejected").length,
    }),
    [applications]
  );

  const tabApps = useMemo(
    () => applications.filter((a) => a.status === activeTab),
    [applications, activeTab]
  );

  const kitchenApps = useMemo(
    () => tabApps.filter((a) => a.partnerType === "kitchen"),
    [tabApps]
  );

  const deliveryApps = useMemo(
    () => tabApps.filter((a) => a.partnerType === "delivery"),
    [tabApps]
  );

  const handleSetStatus = async (
    app: AdminPartnerApplicationItem,
    status: "approved" | "rejected"
  ) => {
    setUpdatingId(app.id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/delivery/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: app.id, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Could not update status.");
      } else {
        setSuccessMsg(
          `${app.referenceCode} (${app.fullName}) moved to ${
            status === "approved" ? "Approved" : "Rejected"
          }.`
        );
        await loadApplications();
      }
    } catch {
      setErrorMsg("Network error updating application status.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-white p-8 border border-[#0A1068]/10 text-center text-sm font-bold text-[#0A1068]">
        Loading Partner Applications...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-xs font-bold flex items-center justify-between">
          <span>{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg("")} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {successMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-xs font-bold flex items-center justify-between">
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg("")} className="underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryCard label="Total Applications" value={applications.length} />
        <SummaryCard label="Pending Requests" value={counts.pending} warn={counts.pending > 0} />
        <SummaryCard label="Approved" value={counts.approved} />
        <SummaryCard label="Rejected" value={counts.rejected} />
      </div>

      {/* Status Tabs: Requests (Pending) | Approved | Rejected */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Application status tabs">
          {(
            [
              { id: "pending", label: "Requests", count: counts.pending },
              { id: "approved", label: "Approved", count: counts.approved },
              { id: "rejected", label: "Rejected", count: counts.rejected },
            ] as const
          ).map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center gap-2 ${
                  active
                    ? "bg-[#0A1068] text-[#CCFF00]"
                    : "bg-white text-[#0A1068] border border-[#0A1068]/15 hover:bg-[#ECE4F9]/60"
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-[#ECE4F9] text-[#0A1068]"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => void loadApplications()}
          className="min-h-[38px] px-4 rounded-xl bg-white border border-[#0A1068]/15 text-[#0A1068] text-xs font-extrabold hover:bg-[#ECE4F9]/60 cursor-pointer"
        >
          Refresh Applications
        </button>
      </div>

      {/* DROPDOWN 1: GOURMET KITCHEN PARTNER APPLICATIONS */}
      <section className="rounded-3xl bg-white border border-[#0A1068]/15 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setKitchenOpen((o) => !o)}
          className="w-full px-5 py-4 bg-[#ECE4F9]/60 hover:bg-[#ECE4F9] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
          aria-expanded={kitchenOpen}
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4 text-[#CCFF00]">
                <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
                <line x1="6" y1="17" x2="18" y2="17" />
              </svg>
            </span>
            <div>
              <h2 className="text-base font-black text-[#0A1068]">
                Gourmet Kitchen Partner ({kitchenApps.length})
              </h2>
              <p className="text-xs text-[#0A1068]/65">
                {activeTab === "pending"
                  ? "Pending Gourmet Kitchen review requests"
                  : activeTab === "approved"
                  ? "Approved Gourmet Kitchen partners"
                  : "Rejected Gourmet Kitchen applications"}
              </p>
            </div>
          </div>
          <span className="text-sm font-black text-[#0A1068] shrink-0">
            {kitchenOpen ? "▾ Hide" : "▸ Show"}
          </span>
        </button>

        {kitchenOpen && (
          <div className="p-4 sm:p-5 space-y-3">
            {kitchenApps.length === 0 ? (
              <p className="text-center py-6 text-xs font-bold text-[#0A1068]/60">
                No {activeTab} Gourmet Kitchen applications.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {kitchenApps.map((app) => (
                  <ApplicationCard
                    key={app.id}
                    app={app}
                    isBusy={updatingId === app.id}
                    onUpdateStatus={handleSetStatus}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* DROPDOWN 2: DELIVERY PARTNER APPLICATIONS */}
      <section className="rounded-3xl bg-white border border-[#0A1068]/15 overflow-hidden shadow-xs">
        <button
          type="button"
          onClick={() => setDeliveryOpen((o) => !o)}
          className="w-full px-5 py-4 bg-[#ECE4F9]/60 hover:bg-[#ECE4F9] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer"
          aria-expanded={deliveryOpen}
        >
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4 text-[#CCFF00]">
                <circle cx="5.5" cy="17.5" r="3.5" />
                <circle cx="18.5" cy="17.5" r="3.5" />
                <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h3" />
              </svg>
            </span>
            <div>
              <h2 className="text-base font-black text-[#0A1068]">
                Delivery Partner ({deliveryApps.length})
              </h2>
              <p className="text-xs text-[#0A1068]/65">
                {activeTab === "pending"
                  ? "Pending Delivery Partner review requests"
                  : activeTab === "approved"
                  ? "Approved Delivery Partner applications"
                  : "Rejected Delivery Partner applications"}
              </p>
            </div>
          </div>
          <span className="text-sm font-black text-[#0A1068] shrink-0">
            {deliveryOpen ? "▾ Hide" : "▸ Show"}
          </span>
        </button>

        {deliveryOpen && (
          <div className="p-4 sm:p-5 space-y-3">
            {deliveryApps.length === 0 ? (
              <p className="text-center py-6 text-xs font-bold text-[#0A1068]/60">
                No {activeTab} Delivery Partner applications.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {deliveryApps.map((app) => (
                  <ApplicationCard
                    key={app.id}
                    app={app}
                    isBusy={updatingId === app.id}
                    onUpdateStatus={handleSetStatus}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function ApplicationCard({
  app,
  isBusy,
  onUpdateStatus,
}: {
  app: AdminPartnerApplicationItem;
  isBusy: boolean;
  onUpdateStatus: (app: AdminPartnerApplicationItem, s: "approved" | "rejected") => void;
}) {
  const statusStyles =
    app.status === "approved"
      ? "bg-emerald-100 text-emerald-800"
      : app.status === "rejected"
      ? "bg-red-100 text-red-800"
      : "bg-amber-100 text-amber-800";

  return (
    <div className="rounded-2xl border border-[#0A1068]/15 p-4 space-y-2.5 bg-[#ECE4F9]/20">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono font-black text-xs text-[#0A1068]">{app.referenceCode}</span>
          <h3 className="text-sm font-black text-[#0A1068] mt-0.5">{app.fullName}</h3>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${statusStyles}`}>
          {app.status}
        </span>
      </div>

      <div className="text-xs text-[#0A1068]/80 space-y-1">
        <p>
          <span className="font-bold">Email:</span> {app.email} ·{" "}
          <span className="font-bold">Phone:</span> {app.phone}
        </p>
        <p>
          <span className="font-bold">City:</span> {app.city}
        </p>
        {app.partnerType === "kitchen" ? (
          <>
            <p>
              <span className="font-bold">Kitchen / Brand:</span> {app.kitchenName || "—"}
            </p>
            <p>
              <span className="font-bold">FSSAI ID:</span> {app.fssaiNumber || "Pending"}
            </p>
          </>
        ) : (
          <p>
            <span className="font-bold">Vehicle:</span> {app.vehicleType || "Two-Wheeler"}
            {app.vehicleRegistration ? ` (${app.vehicleRegistration})` : ""}
          </p>
        )}
        {app.notes && (
          <p className="italic text-[#0A1068]/70 pt-0.5">&ldquo;{app.notes}&rdquo;</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#0A1068]/10">
        <span className="text-[10px] font-semibold text-[#0A1068]/55">
          {formatIstDateTime(app.reviewedAt || app.submittedAt)}
        </span>

        {/* Action buttons appear ONLY for Pending requests; Approved/Rejected are finalized */}
        {app.status === "pending" && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onUpdateStatus(app, "approved")}
              className="px-3 py-1.5 rounded-lg bg-[#0A1068] text-[#CCFF00] text-[11px] font-black disabled:opacity-45 cursor-pointer"
            >
              Approve
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onUpdateStatus(app, "rejected")}
              className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-extrabold disabled:opacity-45 cursor-pointer"
            >
              Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  warn = false,
}: {
  label: string;
  value: number;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 border shadow-xs ${
        warn ? "bg-amber-50 border-amber-300" : "bg-white border-[#0A1068]/10"
      }`}
    >
      <p className="text-[11px] font-bold uppercase tracking-wide text-[#0A1068]/60">{label}</p>
      <p className="mt-1 text-2xl font-black text-[#0A1068] tabular-nums">{value}</p>
    </div>
  );
}
