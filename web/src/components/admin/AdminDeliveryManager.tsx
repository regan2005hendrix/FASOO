"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { formatInr, formatIstDateTime } from "@/lib/deliveryWorkflow";

type ManagerSubTab = "dispatch" | "partners" | "cod" | "ratings";

interface AdminPartnerRow {
  id: string;
  user_id: string;
  partner_code: string;
  full_name: string;
  email: string | null;
  phone_number: string;
  avatar_url: string | null;
  city: string;
  pincode: string | null;
  residential_address: string | null;
  vehicle_type: string;
  vehicle_registration: string | null;
  account_status: "active" | "inactive" | "suspended";
  is_online: boolean;
  is_verified: boolean;
  avg_rating: number;
  total_reviews: number;
  completed_deliveries: number;
  created_at: string;
}

interface AdminOrderRow {
  id: string;
  order_number: string;
  delivery_partner_id: string | null;
  status: string;
  delivery_stage: string | null;
  grand_total: number;
  payment_status: string;
  payment_gateway: string;
  created_at: string;
  customerName: string;
  customerEmail: string;
  location: string;
  partnerName: string | null;
  partnerCode: string | null;
}

interface AdminCodRow {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  deliveryPartnerId: string | null;
  partnerName: string;
  partnerCode: string;
  expectedAmount: number;
  collectedAmount: number;
  status: string;
  notes: string;
  collectedAt: string | null;
  reconciledAt: string | null;
  createdAt: string;
}

interface AdminRatingRow {
  id: string;
  order_id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  partnerName: string;
  partnerCode: string;
  rating: number;
  rating_label: string;
  review_text: string | null;
  is_flagged: boolean;
  admin_notes: string | null;
  created_at: string;
}

interface AdminDeliveryPayload {
  partners: AdminPartnerRow[];
  orders: AdminOrderRow[];
  codLedger: AdminCodRow[];
  ratings: AdminRatingRow[];
  codSummary: {
    pendingTotal: number;
    collectedTotal: number;
    unreconciledCount: number;
  };
}

/**
 * Integrated Admin Delivery Management console: Partner onboarding & status governance,
 * live Order assignment/reassignment, COD cash reconciliation, and Ratings moderation.
 */
export function AdminDeliveryManager() {
  const [subTab, setSubTab] = useState<ManagerSubTab>("dispatch");
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [data, setData] = useState<AdminDeliveryPayload | null>(null);

  // Assignment selector state keyed by orderId
  const [selectedPartnerByOrder, setSelectedPartnerByOrder] = useState<Record<string, string>>({});
  const [assigningOrderId, setAssigningOrderId] = useState<string | null>(null);

  // New Partner onboarding modal
  const [showNewPartnerForm, setShowNewPartnerForm] = useState(false);
  const [creatingPartner, setCreatingPartner] = useState(false);
  const [newPartner, setNewPartner] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    password: "",
    city: "Mumbai",
    pincode: "400050",
    residentialAddress: "",
    vehicleType: "Electric Scooter",
    vehicleRegistration: "",
  });

  // COD reconcile busy state
  const [reconcilingOrderId, setReconcilingOrderId] = useState<string | null>(null);

  const fetchDeliveryAdmin = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/delivery", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) {
        if (json.schemaMissing) {
          setSchemaMissing(true);
        }
        setErrorMsg(json.error || "Unable to load delivery operations data.");
      } else {
        setSchemaMissing(false);
        setErrorMsg("");
        setData(json.data);
      }
    } catch {
      setErrorMsg("Network error loading delivery fleet console.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDeliveryAdmin();
  }, [fetchDeliveryAdmin]);

  // Real-time Postgres subscriptions for instant fleet / COD / rating updates
  useEffect(() => {
    if (schemaMissing) return;
    const supabase = createClient();
    const channel = supabase
      .channel("admin-delivery-ops")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        void fetchDeliveryAdmin();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "delivery_partners" }, () => {
        void fetchDeliveryAdmin();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "cod_collections" }, () => {
        void fetchDeliveryAdmin();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "delivery_ratings" }, () => {
        void fetchDeliveryAdmin();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [schemaMissing, fetchDeliveryAdmin]);

  const handleAssignPartner = async (order: AdminOrderRow) => {
    const partnerId = selectedPartnerByOrder[order.id] ?? order.delivery_partner_id ?? "";
    if (!partnerId) {
      setErrorMsg("Select an active delivery partner before assigning.");
      return;
    }
    setAssigningOrderId(order.id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/delivery/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, deliveryPartnerId: partnerId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Assignment failed.");
      } else {
        setSuccessMsg(`Order #${order.order_number} assigned to ${json.partner?.full_name || "partner"}.`);
        await fetchDeliveryAdmin();
      }
    } catch {
      setErrorMsg("Network error assigning partner.");
    } finally {
      setAssigningOrderId(null);
    }
  };

  const handleTogglePartnerStatus = async (partner: AdminPartnerRow) => {
    const nextStatus = partner.account_status === "active" ? "inactive" : "active";
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/delivery/partners", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partnerId: partner.id, accountStatus: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not update partner status.");
      } else {
        setSuccessMsg(`${partner.full_name} marked ${nextStatus}.`);
        await fetchDeliveryAdmin();
      }
    } catch {
      setErrorMsg("Network error updating partner status.");
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingPartner) return;
    setCreatingPartner(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/delivery/partners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPartner),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not onboard delivery partner.");
      } else {
        setSuccessMsg(`Onboarded ${json.partner?.full_name || newPartner.fullName} (${json.partner?.partner_code || "Rider"}).`);
        setShowNewPartnerForm(false);
        setNewPartner({
          fullName: "",
          email: "",
          phoneNumber: "",
          password: "",
          city: "Mumbai",
          pincode: "400050",
          residentialAddress: "",
          vehicleType: "Electric Scooter",
          vehicleRegistration: "",
        });
        await fetchDeliveryAdmin();
      }
    } catch {
      setErrorMsg("Network error onboarding delivery partner.");
    } finally {
      setCreatingPartner(false);
    }
  };

  const handleReconcileCod = async (row: AdminCodRow) => {
    setReconcilingOrderId(row.orderId);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/admin/delivery/cod", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: row.orderId,
          action: "reconcile",
          collectedAmount: row.collectedAmount > 0 ? row.collectedAmount : row.expectedAmount,
          notes: "Verified & settled in Admin Console",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "COD reconciliation failed.");
      } else {
        setSuccessMsg(`COD ledger reconciled for #${row.orderNumber}.`);
        await fetchDeliveryAdmin();
      }
    } catch {
      setErrorMsg("Network error reconciling COD.");
    } finally {
      setReconcilingOrderId(null);
    }
  };

  const handleToggleRatingFlag = async (rating: AdminRatingRow) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const nextFlag = !rating.is_flagged;
      const res = await fetch("/api/admin/delivery/ratings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ratingId: rating.id,
          isFlagged: nextFlag,
          adminNotes: nextFlag ? "Flagged for admin quality follow-up" : "",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not update rating flag.");
      } else {
        setSuccessMsg(`Review on #${rating.orderNumber} ${nextFlag ? "flagged" : "cleared"}.`);
        await fetchDeliveryAdmin();
      }
    } catch {
      setErrorMsg("Network error updating rating review.");
    }
  };

  if (loading) {
    return (
      <div className="rounded-3xl bg-white p-8 border border-[#0A1068]/10 text-center text-sm font-bold text-[#0A1068]">
        Loading Delivery Fleet &amp; COD Operations...
      </div>
    );
  }

  if (schemaMissing) {
    return (
      <div className="max-w-full overflow-hidden rounded-3xl bg-amber-50 border border-amber-300 p-5 sm:p-6 space-y-3">
        <h2 className="text-lg font-black text-amber-950">
          Database Migration Needed for Delivery Fleet Module
        </h2>
        <p className="text-xs text-amber-900 leading-relaxed font-semibold [overflow-wrap:anywhere]">
          {errorMsg ||
            "Run supabase/migrations/20261112_delivery_partner_system.sql in your Supabase SQL Editor to create delivery_partners, order_tracking_events, delivery_ratings, cod_collections, order_messages, and delivery_audit_logs."}
        </p>
        <button
          type="button"
          onClick={() => void fetchDeliveryAdmin()}
          className="px-4 py-2 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-extrabold cursor-pointer"
        >
          Retry Sync After Running Migration
        </button>
      </div>
    );
  }

  const partners = data?.partners || [];
  const orders = data?.orders || [];
  const codLedger = data?.codLedger || [];
  const ratings = data?.ratings || [];
  const activePartners = partners.filter((p) => p.account_status === "active");
  const unassignedActiveOrders = orders.filter(
    (o) => !o.delivery_partner_id && !["delivered", "cancelled", "refunded", "payment_failed"].includes(o.status)
  );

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

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminStatCard
          label="Active Partners"
          value={activePartners.length}
          sub={`${partners.filter((p) => p.is_online).length} currently online`}
        />
        <AdminStatCard
          label="Unassigned Active Orders"
          value={unassignedActiveOrders.length}
          warn={unassignedActiveOrders.length > 0}
        />
        <AdminStatCard
          label="Pending COD Cash"
          value={formatInr(data?.codSummary.pendingTotal || 0)}
          sub="With riders / customer due"
        />
        <AdminStatCard
          label="Awaiting Reconciliation"
          value={data?.codSummary.unreconciledCount || 0}
          sub={`Collected total ${formatInr(data?.codSummary.collectedTotal || 0)}`}
        />
      </div>

      {/* Sub-Section Tab Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "dispatch", label: `Order Assignment (${orders.length})` },
              { id: "partners", label: `Delivery Partners (${partners.length})` },
              { id: "cod", label: `COD Ledger (${codLedger.length})` },
              { id: "ratings", label: `Ratings Monitor (${ratings.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[38px] px-4 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                subTab === t.id
                  ? "bg-[#0A1068] text-[#CCFF00]"
                  : "bg-white text-[#0A1068] border border-[#0A1068]/15 hover:bg-[#ECE4F9]/60"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowNewPartnerForm((prev) => !prev)}
          className="min-h-[38px] px-4 rounded-xl bg-[#CCFF00] text-[#0A1068] text-xs font-black hover:bg-[#b8e600] transition-colors cursor-pointer"
        >
          {showNewPartnerForm ? "Close Onboarding Form" : "+ Onboard Delivery Partner"}
        </button>
      </div>

      {/* New Partner Onboarding Form */}
      {showNewPartnerForm && (
        <form
          onSubmit={handleCreatePartner}
          className="rounded-3xl bg-white border border-[#0A1068]/15 p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <h3 className="text-base font-black text-[#0A1068]">
            Onboard New Verified Delivery Partner
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <InputField
              label="Full Name"
              required
              value={newPartner.fullName}
              onChange={(v) => setNewPartner((p) => ({ ...p, fullName: v }))}
              placeholder="e.g. Rohan Deshmukh"
            />
            <InputField
              label="Email Address"
              type="email"
              required
              value={newPartner.email}
              onChange={(v) => setNewPartner((p) => ({ ...p, email: v }))}
              placeholder="rider@fasoo.in"
            />
            <InputField
              label="Mobile Number"
              required
              value={newPartner.phoneNumber}
              onChange={(v) => setNewPartner((p) => ({ ...p, phoneNumber: v }))}
              placeholder="+91 98200 11223"
            />
            <InputField
              label="Login Password (min 6 chars)"
              type="password"
              value={newPartner.password}
              onChange={(v) => setNewPartner((p) => ({ ...p, password: v }))}
              placeholder="Required for new auth account"
            />
            <InputField
              label="City / Zone"
              value={newPartner.city}
              onChange={(v) => setNewPartner((p) => ({ ...p, city: v }))}
            />
            <InputField
              label="Pincode"
              value={newPartner.pincode}
              onChange={(v) => setNewPartner((p) => ({ ...p, pincode: v }))}
            />
            <InputField
              label="Vehicle Type"
              value={newPartner.vehicleType}
              onChange={(v) => setNewPartner((p) => ({ ...p, vehicleType: v }))}
            />
            <InputField
              label="Vehicle Registration"
              value={newPartner.vehicleRegistration}
              onChange={(v) => setNewPartner((p) => ({ ...p, vehicleRegistration: v }))}
              placeholder="MH-02-FA-4021"
            />
            <InputField
              label="Private Residential Address (Admin/Partner Only)"
              value={newPartner.residentialAddress}
              onChange={(v) => setNewPartner((p) => ({ ...p, residentialAddress: v }))}
              placeholder="Never exposed to customers"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewPartnerForm(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-[#0A1068] text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creatingPartner}
              className="px-5 py-2.5 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-black disabled:opacity-50 cursor-pointer"
            >
              {creatingPartner ? "Creating Rider Account..." : "Create & Activate Partner"}
            </button>
          </div>
        </form>
      )}

      {/* SUBTAB 1: ORDER ASSIGNMENT & REASSIGNMENT */}
      {subTab === "dispatch" && (
        <div className="rounded-3xl bg-white border border-[#0A1068]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#ECE4F9]/60 text-[#0A1068] font-extrabold">
                <tr>
                  <th className="px-4 py-3">Order &amp; Date</th>
                  <th className="px-4 py-3">Customer &amp; Drop</th>
                  <th className="px-4 py-3">Payment / Stage</th>
                  <th className="px-4 py-3">Assigned Rider</th>
                  <th className="px-4 py-3">Assign / Reassign</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A1068]/10">
                {orders.map((ord) => {
                  const isClosed = ["delivered", "cancelled", "refunded", "payment_failed"].includes(ord.status);
                  const currentChoice =
                    selectedPartnerByOrder[ord.id] ?? ord.delivery_partner_id ?? "";
                  return (
                    <tr key={ord.id} className="hover:bg-[#ECE4F9]/20">
                      <td className="px-4 py-3">
                        <span className="font-black text-[#0A1068]">#{ord.order_number}</span>
                        <span className="block text-[10px] text-[#0A1068]/60 mt-0.5">
                          {formatIstDateTime(ord.created_at)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#0A1068]">{ord.customerName}</p>
                        <p className="text-[11px] text-[#0A1068]/65 truncate max-w-xs">
                          {ord.location}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-black tabular-nums">{formatInr(ord.grand_total)}</span>
                        <span className="block text-[10px] font-bold text-[#0A1068]/65">
                          {ord.payment_gateway === "cash_on_delivery" ? "COD" : "Online"} •{" "}
                          {(ord.delivery_stage || ord.status).replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        {ord.partnerName ? (
                          <div>
                            <p className="font-extrabold text-[#0A1068]">{ord.partnerName}</p>
                            <p className="text-[10px] font-bold text-[#0A1068]/60">{ord.partnerCode}</p>
                          </div>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isClosed ? (
                          <span className="text-[11px] font-bold text-slate-400">Closed</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={currentChoice}
                              onChange={(e) =>
                                setSelectedPartnerByOrder((prev) => ({
                                  ...prev,
                                  [ord.id]: e.target.value,
                                }))
                              }
                              className="rounded-lg border border-[#0A1068]/20 px-2.5 py-1.5 text-xs font-bold text-[#0A1068] bg-white max-w-[180px]"
                            >
                              <option value="">Select Rider...</option>
                              {activePartners.map((dp) => (
                                <option key={dp.id} value={dp.id}>
                                  {dp.full_name} ({dp.partner_code}) {dp.is_online ? "●" : "○"}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!currentChoice || assigningOrderId === ord.id}
                              onClick={() => void handleAssignPartner(ord)}
                              className="px-3 py-1.5 rounded-lg bg-[#0A1068] text-[#CCFF00] text-[11px] font-black disabled:opacity-45 cursor-pointer"
                            >
                              {assigningOrderId === ord.id
                                ? "Saving..."
                                : ord.delivery_partner_id
                                ? "Reassign"
                                : "Assign"}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 2: DELIVERY PARTNERS LIST & STATUS GOVERNANCE */}
      {subTab === "partners" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {partners.map((dp) => (
            <div
              key={dp.id}
              className="rounded-2xl bg-white border border-[#0A1068]/15 p-5 space-y-3 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {dp.avatar_url ? (
                    <Image
                      src={dp.avatar_url}
                      alt={dp.full_name}
                      width={44}
                      height={44}
                      className="w-11 h-11 rounded-xl object-cover border border-[#0A1068]/15"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center shrink-0">
                      {dp.full_name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h4 className="font-black text-sm text-[#0A1068] truncate">{dp.full_name}</h4>
                    <p className="text-[11px] font-bold text-[#0A1068]/65">
                      {dp.partner_code} • Rating: {Number(dp.avg_rating || 0).toFixed(1)}/5 ({dp.total_reviews})
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                    dp.account_status === "active"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-red-100 text-red-800"
                  }`}
                >
                  {dp.account_status}
                </span>
              </div>

              <div className="text-xs text-[#0A1068]/80 space-y-1">
                <p>
                  <span className="font-bold">Phone:</span> {dp.phone_number}
                </p>
                <p className="truncate">
                  <span className="font-bold">Email:</span> {dp.email || "—"}
                </p>
                <p>
                  <span className="font-bold">Vehicle:</span> {dp.vehicle_type}{" "}
                  {dp.vehicle_registration ? `(${dp.vehicle_registration})` : ""}
                </p>
                <p>
                  <span className="font-bold">Completed Trips:</span>{" "}
                  <span className="tabular-nums font-black">{dp.completed_deliveries}</span>
                </p>
              </div>

              <button
                type="button"
                onClick={() => void handleTogglePartnerStatus(dp)}
                className={`w-full min-h-[38px] rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                  dp.account_status === "active"
                    ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100"
                    : "bg-[#0A1068] text-[#CCFF00] hover:bg-[#0d1582]"
                }`}
              >
                {dp.account_status === "active" ? "Deactivate Partner" : "Activate Partner"}
              </button>
            </div>
          ))}
        </div>
      )}

      {/* SUBTAB 3: COD COLLECTIONS & RECONCILIATION */}
      {subTab === "cod" && (
        <div className="rounded-3xl bg-white border border-[#0A1068]/10 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#ECE4F9]/60 text-[#0A1068] font-extrabold">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Partner</th>
                  <th className="px-4 py-3">Expected</th>
                  <th className="px-4 py-3">Collected</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0A1068]/10">
                {codLedger.map((row) => (
                  <tr key={row.orderId} className="hover:bg-[#ECE4F9]/20">
                    <td className="px-4 py-3 font-black text-[#0A1068]">#{row.orderNumber}</td>
                    <td className="px-4 py-3 font-semibold">{row.partnerName}</td>
                    <td className="px-4 py-3 tabular-nums font-bold">
                      {formatInr(row.expectedAmount)}
                    </td>
                    <td className="px-4 py-3 tabular-nums font-black">
                      {formatInr(row.collectedAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          row.status === "reconciled"
                            ? "bg-emerald-100 text-emerald-800"
                            : row.status === "collected"
                            ? "bg-indigo-100 text-indigo-800"
                            : row.status === "partial_review"
                            ? "bg-red-100 text-red-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {row.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {row.status !== "reconciled" ? (
                        <button
                          type="button"
                          disabled={reconcilingOrderId === row.orderId}
                          onClick={() => void handleReconcileCod(row)}
                          className="px-3 py-1.5 rounded-lg bg-[#0A1068] text-[#CCFF00] text-[11px] font-black disabled:opacity-45 cursor-pointer"
                        >
                          {reconcilingOrderId === row.orderId ? "Settling..." : "Reconcile & Settle"}
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-emerald-700">
                          Settled {row.reconciledAt ? formatIstDateTime(row.reconciledAt) : ""}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB 4: RATINGS & FEEDBACK MONITORING */}
      {subTab === "ratings" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ratings.length === 0 ? (
            <div className="md:col-span-2 rounded-3xl bg-white p-8 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
              No delivery ratings submitted yet.
            </div>
          ) : (
            ratings.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-white border border-[#0A1068]/15 p-4 space-y-2.5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-black text-xs text-[#0A1068]">
                      #{r.orderNumber} • {r.partnerName}
                    </span>
                    <p className="text-[11px] text-[#0A1068]/65">
                      By {r.customerName} ({r.customerEmail})
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#CCFF00] text-[#0A1068] text-xs font-black tabular-nums">
                    {r.rating}/5 ({r.rating_label})
                  </span>
                </div>

                {r.review_text && (
                  <p className="text-xs text-[#0A1068]/85">&ldquo;{r.review_text}&rdquo;</p>
                )}

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] font-semibold text-[#0A1068]/55">
                    {formatIstDateTime(r.created_at)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleRatingFlag(r)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer ${
                      r.is_flagged
                        ? "bg-red-600 text-white"
                        : "bg-slate-100 text-[#0A1068] hover:bg-slate-200"
                    }`}
                  >
                    {r.is_flagged ? "Flagged • Clear Flag" : "Flag for Quality Audit"}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function AdminStatCard({
  label,
  value,
  sub,
  warn = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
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
      {sub && <p className="mt-0.5 text-[11px] font-semibold text-[#0A1068]/65">{sub}</p>}
    </div>
  );
}

function InputField({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">{label}</label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-[#0A1068]/20 px-3 py-2 text-xs font-bold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
      />
    </div>
  );
}
