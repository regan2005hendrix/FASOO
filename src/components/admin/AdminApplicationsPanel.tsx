"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatIstDateTime } from "@/lib/deliveryWorkflow";
import type { AdminPartnerApplicationItem } from "@/app/api/admin/delivery/applications/route";

/**
 * Admin Partner Applications section featuring two collapsible dropdown tracks
 * (Gourmet Kitchen Partners and Delivery Partners) with live status updates.
 */
export function AdminApplicationsPanel() {
  const [applications, setApplications] = useState<AdminPartnerApplicationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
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

  // Real-time stream whenever someone submits on /partner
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

  const filteredApps = useMemo(() => {
    if (statusFilter === "all") return applications;
    return applications.filter((a) => a.status === statusFilter);
  }, [applications, statusFilter]);

  const kitchenApps = useMemo(
    () => filteredApps.filter((a) => a.partnerType === "kitchen"),
    [filteredApps]
  );

  const deliveryApps = useMemo(
    () => filteredApps.filter((a) => a.partnerType === "delivery"),
    [filteredApps]
  );

  const pendingCount = useMemo(
    () => applications.filter((a) => a.status === "pending").length,
    [applications]
  );

  const handleSetStatus = async (
    app: AdminPartnerApplicationItem,
    status: "approved" | "rejected" | "pending"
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
        setSuccessMsg(`${app.referenceCode} (${app.fullName}) marked ${status}.`);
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
        <SummaryCard
          label="Gourmet Kitchen Requests"
          value={applications.filter((a) => a.partnerType === "kitchen").length}
        />
        <SummaryCard
          label="Delivery Partner Requests"
          value={applications.filter((a) => a.partnerType === "delivery").length}
        />
        <SummaryCard label="Pending Review" value={pendingCount} warn={pendingCount > 0} />
      </div>

      {/* Filter & Refresh Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label htmlFor="admin-app-filter" className="text-xs font-extrabold text-[#0A1068]">
            Filter Status:
          </label>
          <select
            id="admin-app-filter"
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "pending" | "approved" | "rejected")
            }
            className="rounded-xl bg-white border border-[#0A1068]/20 px-3 py-2 text-xs font-bold text-[#0A1068] cursor-pointer"
          >
            <option value="all">All Applications</option>
            <option value="pending">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => void loadApplications()}
          className="min-h-[36px] px-4 rounded-xl bg-white border border-[#0A1068]/15 text-[#0A1068] text-xs font-extrabold hover:bg-[#ECE4F9]/60 cursor-pointer"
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
            <span className="w-9 h-9 rounded-xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center text-sm shrink-0">
              🍳
            </span>
            <div>
              <h2 className="text-base font-black text-[#0A1068]">
                Gourmet Kitchen Partner Applications ({kitchenApps.length})
              </h2>
              <p className="text-xs text-[#0A1068]/65">
                Cloud kitchen brands &amp; FSSAI onboarding submissions from /partner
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
                No Gourmet Kitchen applications match this filter.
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
            <span className="w-9 h-9 rounded-xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center text-sm shrink-0">
              🛵
            </span>
            <div>
              <h2 className="text-base font-black text-[#0A1068]">
                Delivery Partner Applications ({deliveryApps.length})
              </h2>
              <p className="text-xs text-[#0A1068]/65">
                Two-wheeler courier &amp; fleet submissions with registration plate details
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
                No Delivery Partner applications match this filter.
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
  onUpdateStatus: (app: AdminPartnerApplicationItem, s: "approved" | "rejected" | "pending") => void;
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
          {formatIstDateTime(app.submittedAt)}
        </span>
        <div className="flex items-center gap-1.5">
          {app.status !== "approved" && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onUpdateStatus(app, "approved")}
              className="px-3 py-1.5 rounded-lg bg-[#0A1068] text-[#CCFF00] text-[11px] font-black disabled:opacity-45 cursor-pointer"
            >
              Approve
            </button>
          )}
          {app.status !== "rejected" && (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onUpdateStatus(app, "rejected")}
              className="px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-extrabold disabled:opacity-45 cursor-pointer"
            >
              Reject
            </button>
          )}
        </div>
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
