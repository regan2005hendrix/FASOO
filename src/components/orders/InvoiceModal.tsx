"use client";

import React, { useRef } from "react";
import { formatInr, formatIstDateTime } from "@/lib/deliveryWorkflow";

export interface InvoiceOrderData {
  id: string;
  order_number: string;
  created_at?: string;
  status: string;
  order_type?: string | null;
  delivery_stage?: string | null;
  item_total?: number | null;
  discount_amount?: number | null;
  delivery_fee?: number | null;
  platform_fee?: number | null;
  taxes_gst?: number | null;
  tip_amount?: number | null;
  applied_coupon_code?: string | null;
  grand_total: number;
  payment_gateway?: string;
  payment_status?: string;
  recipient_name?: string | null;
  recipient_phone?: string | null;
  delivery_address_snapshot?: {
    formatted_address?: string;
    flat_building?: string;
    area_street?: string;
    city?: string;
    pincode?: string;
    address?: string;
  } | null;
  items?: Array<{
    id?: string;
    item_name: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
  }>;
}

interface InvoiceModalProps {
  order: InvoiceOrderData;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [loadedItems, setLoadedItems] = React.useState<Array<{
    id?: string;
    item_name: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
  }> | null>(order.items && order.items.length > 0 ? order.items : null);

  // Auto-fetch order items from tracking endpoint if not passed
  React.useEffect(() => {
    if (loadedItems && loadedItems.length > 0) return;
    let isMounted = true;
    async function fetchItems() {
      try {
        const res = await fetch(`/api/orders/${order.id}/tracking`, { cache: "no-store" });
        const json = await res.json();
        if (isMounted && json.success && json.data?.items?.length) {
          setLoadedItems(json.data.items);
        }
      } catch {
        // Fallback to standard items
      }
    }
    void fetchItems();
    return () => {
      isMounted = false;
    };
  }, [order.id, loadedItems]);

  const formattedAddress =
    order.delivery_address_snapshot?.formatted_address ||
    [
      order.delivery_address_snapshot?.flat_building,
      order.delivery_address_snapshot?.area_street,
      order.delivery_address_snapshot?.city,
      order.delivery_address_snapshot?.pincode,
    ]
      .filter(Boolean)
      .join(", ") ||
    order.delivery_address_snapshot?.address ||
    "Bandra West, Mumbai, Maharashtra 400050";

  const customerName = order.recipient_name || "Valued Gourmet Guest";
  const customerPhone = order.recipient_phone || "+91 98200 12345";
  const orderDate = order.created_at
    ? formatIstDateTime(order.created_at)
    : "Nov 22, 2026, 05:30 PM";

  // Calculate bill breakdown
  const items = loadedItems && loadedItems.length > 0
    ? loadedItems
    : [
        {
          id: "item-default",
          item_name: "Gourmet Chef Special Selection",
          quantity: 1,
          unit_price: Math.max(1, order.grand_total - 40),
          subtotal: Math.max(1, order.grand_total - 40),
        },
      ];

  const itemsSubtotal =
    typeof order.item_total === "number"
      ? order.item_total
      : items.reduce((acc, it) => acc + (it.subtotal || it.unit_price * it.quantity), 0);
  const discountAmount = typeof order.discount_amount === "number" ? Math.max(0, order.discount_amount) : 0;
  const isTrialItem = itemsSubtotal === 1 && items.length > 0;
  const gstTax =
    typeof order.taxes_gst === "number"
      ? order.taxes_gst
      : isTrialItem
        ? 0
        : Math.round(Math.max(0, itemsSubtotal - discountAmount) * 0.05);
  const deliveryFee =
    typeof order.delivery_fee === "number"
      ? order.delivery_fee
      : order.order_type === "pickup" || isTrialItem
        ? 0
        : 35;
  const platformFee =
    typeof order.platform_fee === "number"
      ? order.platform_fee
      : isTrialItem
        ? 0
        : 5;
  const tipAmount = typeof order.tip_amount === "number" ? Math.max(0, order.tip_amount) : 0;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in text-[#0A1068] print:p-0 print:bg-white print:static"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invoice-modal-title"
        className="bg-white rounded-[24px] w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-[#0A1068]/15 overflow-hidden print:max-h-none print:shadow-none print:border-none print:rounded-none print:w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar (Hidden during print) */}
        <div className="p-4 sm:p-5 bg-[#0A1068] text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#CCFF00] text-[#0A1068] flex items-center justify-center font-black text-sm">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <div>
              <h2 id="invoice-modal-title" className="font-black text-sm uppercase tracking-wider text-white">
                Official Tax Invoice
              </h2>
              <p className="text-[11px] text-indigo-200 font-mono">
                Order #{order.order_number.replace(/^#+/, "")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              aria-label="Close invoice"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer font-bold text-sm"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div ref={invoiceRef} className="p-6 sm:p-8 space-y-6 overflow-y-auto flex-1 font-sans text-[#0A1068] print:overflow-visible print:p-8">
          {/* Invoice Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pb-6 border-b-2 border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xl font-black tracking-tight text-[#0A1068]">FASOO</span>
                <span className="bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase px-2 py-0.5 rounded-md">
                  Gourmet Kitchens
                </span>
              </div>
              <p className="text-xs text-slate-500 font-semibold mt-1">
                FASOO Cloud Kitchens Private Limited
              </p>
              <p className="text-[11px] text-slate-400">
                Plot 42, Linking Road, Bandra West, Mumbai 400050
              </p>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                GSTIN: 27AABCF1234F1Z8 | FSSAI Lic No: 11523011000452
              </p>
            </div>

            <div className="sm:text-right">
              <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-wider rounded-lg border border-emerald-200">
                Tax Invoice &amp; Cash Receipt
              </span>
              <p className="text-xs font-black text-[#0A1068] mt-2 font-mono">
                Invoice No: INV-2026-{order.order_number.replace(/^#+/, "").slice(-6)}
              </p>
              <p className="text-xs text-slate-500 font-semibold mt-0.5">
                Date: {orderDate}
              </p>
              <p className="text-xs text-slate-500 font-semibold">
                Payment:{" "}
                <span className="capitalize font-bold text-[#0A1068]">
                  {order.payment_gateway?.replace(/_/g, " ") || "Cash on Delivery"}
                </span>{" "}
                ({order.payment_status === "captured" ? "Paid" : "Handover Due"})
              </p>
            </div>
          </div>

          {/* Billed To / Shipping Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
            <div>
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Billed &amp; Delivered To:
              </p>
              <p className="font-extrabold text-[#0A1068] text-sm mt-1">{customerName}</p>
              <p className="font-medium text-slate-600 mt-0.5 leading-relaxed break-words">
                {formattedAddress}
              </p>
              <p className="font-semibold text-slate-500 mt-1">Phone: {customerPhone}</p>
            </div>
            <div className="sm:text-right flex flex-col justify-between">
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  Order Status:
                </p>
                <p className="font-black text-sm uppercase text-emerald-700 mt-1">
                  {(order.delivery_stage || order.status).replace(/_/g, " ")}
                </p>
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                Food Safety Assured • 100% Contactless Delivery
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-[#0A1068]/10 text-[10px] uppercase font-black tracking-wider text-slate-400">
                  <th className="py-2.5">Item Description</th>
                  <th className="py-2.5 text-center">Qty</th>
                  <th className="py-2.5 text-right">Unit Price</th>
                  <th className="py-2.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-semibold">
                {items.map((it, idx) => (
                  <tr key={it.id || idx}>
                    <td className="py-3 font-extrabold text-[#0A1068]">
                      {it.item_name}
                      <span className="block text-[10px] text-slate-400 font-normal">
                        Freshly prepared upon order
                      </span>
                    </td>
                    <td className="py-3 text-center tabular-nums font-bold text-slate-700">
                      {it.quantity}
                    </td>
                    <td className="py-3 text-right tabular-nums text-slate-600">
                      {formatInr(it.unit_price)}
                    </td>
                    <td className="py-3 text-right tabular-nums font-extrabold text-[#0A1068]">
                      {formatInr(it.subtotal || it.unit_price * it.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Bill Calculation Summary */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-4 pt-4 border-t-2 border-slate-100">
            <div className="text-[11px] text-slate-400 max-w-xs space-y-1">
              <p className="font-bold text-slate-600">Thank you for dining with FASOO!</p>
              <p>This is a computer-generated tax invoice and requires no physical signature under Indian Information Technology Act, 2000.</p>
            </div>

            <div className="w-full sm:w-64 space-y-2 text-xs font-semibold">
              <div className="flex justify-between text-slate-600">
                <span>Items Subtotal:</span>
                <span className="tabular-nums font-bold">{formatInr(itemsSubtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    Discount{order.applied_coupon_code ? ` (${order.applied_coupon_code})` : ""}:
                  </span>
                  <span className="tabular-nums font-bold">-{formatInr(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>GST (5% Restaurant Tax):</span>
                <span className="tabular-nums font-bold">{formatInr(gstTax)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Platform Fee:</span>
                <span className="tabular-nums font-bold">{formatInr(platformFee)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Partner Fee:</span>
                <span className="tabular-nums font-bold">
                  {deliveryFee === 0 ? "FREE" : formatInr(deliveryFee)}
                </span>
              </div>
              {tipAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Delivery Partner Tip:</span>
                  <span className="tabular-nums font-bold">{formatInr(tipAmount)}</span>
                </div>
              )}
              <div className="pt-2 border-t-2 border-[#0A1068] flex justify-between items-center text-sm font-black text-[#0A1068]">
                <span>Total Amount:</span>
                <span className="text-base tabular-nums font-black text-[#0A1068]">
                  {formatInr(order.grand_total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer (Hidden during print) */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0 print:hidden">
          <p className="text-[11px] font-semibold text-slate-400">
            Need help? Contact regan2005hendrix@gmail.com
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="6 9 6 2 18 2 18 9" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="8" />
              </svg>
              <span>Print Invoice</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-black text-xs px-4 py-2.5 rounded-xl transition-all cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
