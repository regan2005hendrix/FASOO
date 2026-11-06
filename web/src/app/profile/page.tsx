"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";

interface Address {
  id: string;
  user_id: string;
  type: "home" | "work" | "other";
  flat_building: string;
  landmark: string | null;
  area_street: string;
  city: string;
  state: string;
  pincode: string;
  delivery_instructions: string | null;
  is_default: boolean;
  created_at: string;
}

interface Order {
  id: string;
  order_number: string;
  restaurant_id: string;
  order_type: "delivery" | "pickup";
  status: string;
  grand_total: number;
  item_total: number;
  discount_amount: number;
  created_at: string;
  delivery_address_snapshot: {
    name?: string;
    flat_building?: string;
    area_street?: string;
    city?: string;
  };
}

interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discount_type: "percent" | "flat" | "free_delivery";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
}

function IconHome({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function IconBriefcase({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
    </svg>
  );
}

function IconPin({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function IconCrown({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="2 4 5 20 19 20 22 4 15 11 12 2 9 11 2 4" />
    </svg>
  );
}

function IconTrash({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

function IconCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconClock({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

export default function UserDashboardPage() {
  const { user, profile, openAuthModal, signOut, updateProfile, getUserDisplayName, getUserInitials, getUserPhone } = useAuth();
  const [supabase] = useState(() => createClient());

  const [activeTab, setActiveTab] = useState<"addresses" | "orders" | "account" | "rewards">("addresses");

  // Address state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [addressForm, setAddressForm] = useState({
    type: "home" as "home" | "work" | "other",
    flat_building: "",
    area_street: "",
    landmark: "",
    city: "Mumbai",
    pincode: "400050",
    delivery_instructions: "",
    is_default: false,
  });

  // Orders state
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Coupons state
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Profile Edit state
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  useEffect(() => {
    document.title = "User Dashboard | FASOO Gourmet Kitchens";
    if (user) {
      setEditName(profile?.full_name || user.user_metadata?.full_name || "");
      setEditPhone(profile?.phone_number || user.user_metadata?.phone || "");
    }
  }, [user, profile]);

  // Load Addresses
  const loadAddresses = useCallback(async () => {
    if (!user) return;
    setIsLoadingAddresses(true);
    try {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && data) {
        setAddresses(data as Address[]);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [supabase, user]);

  // Load Orders
  const loadOrders = useCallback(async () => {
    if (!user) return;
    setIsLoadingOrders(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setOrders(data as Order[]);
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingOrders(false);
    }
  }, [supabase, user]);

  // Load Coupons
  const loadCoupons = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("coupons")
        .select("*")
        .eq("is_active", true)
        .order("min_order_amount", { ascending: true });

      if (!error && data) {
        setCoupons(data as Coupon[]);
      }
    } catch {
      // ignore
    }
  }, [supabase]);

  useEffect(() => {
    if (user) {
      loadAddresses();
      loadOrders();
    }
    loadCoupons();
  }, [user, loadAddresses, loadOrders, loadCoupons]);

  // Handle Add Address
  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!addressForm.flat_building || !addressForm.area_street || !addressForm.pincode) return;

    try {
      if (addressForm.is_default) {
        // unset previous defaults
        await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
      }

      const { data, error } = await supabase
        .from("addresses")
        .insert({
          user_id: user.id,
          type: addressForm.type,
          flat_building: addressForm.flat_building,
          area_street: addressForm.area_street,
          landmark: addressForm.landmark || null,
          city: addressForm.city,
          state: "Maharashtra",
          pincode: addressForm.pincode,
          latitude: 19.0596,
          longitude: 72.8295,
          delivery_instructions: addressForm.delivery_instructions || null,
          is_default: addresses.length === 0 ? true : addressForm.is_default,
        })
        .select()
        .single();

      if (!error && data) {
        setAddresses((prev) => [data as Address, ...prev]);
        setIsAddingAddress(false);
        setAddressForm({
          type: "home",
          flat_building: "",
          area_street: "",
          landmark: "",
          city: "Mumbai",
          pincode: "400050",
          delivery_instructions: "",
          is_default: false,
        });
      }
    } catch {
      // ignore
    }
  };

  // Handle Set Default Address
  const handleSetDefaultAddress = async (addressId: string) => {
    if (!user) return;
    try {
      await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
      await supabase.from("addresses").update({ is_default: true }).eq("id", addressId);
      setAddresses((prev) =>
        prev.map((a) => ({
          ...a,
          is_default: a.id === addressId,
        }))
      );
    } catch {
      // ignore
    }
  };

  // Handle Delete Address
  const handleDeleteAddress = async (addressId: string) => {
    if (!user) return;
    try {
      const { error } = await supabase.from("addresses").delete().eq("id", addressId);
      if (!error) {
        setAddresses((prev) => prev.filter((a) => a.id !== addressId));
      }
    } catch {
      // ignore
    }
  };

  // Handle Save Profile
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    setProfileMessage(null);

    const { error } = await updateProfile({
      full_name: editName,
      phone_number: editPhone,
    });

    setIsSavingProfile(false);
    if (error) {
      setProfileMessage(`Error: ${error}`);
    } else {
      setProfileMessage("Profile updated successfully!");
      setTimeout(() => setProfileMessage(null), 3500);
    }
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col justify-between">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white shadow-xl border-b border-indigo-900/30 w-full">
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-4 sm:px-6 2xl:px-8 py-3.5 min-h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer font-black text-base transition-all active:scale-95 shadow-sm"
              title="Return to Menu"
            >
              ←
            </Link>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-lg shadow-sm">
                F
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                  FASOO Member Dashboard
                </h1>
                <p className="text-[11px] font-semibold text-indigo-200">
                  Manage your gourmet delivery addresses, past orders, and club benefits
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              className="bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs sm:text-sm py-2 px-4 rounded-full transition-all border border-white/20 flex items-center gap-2"
            >
              <span>View Cart</span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-xs py-2 px-3.5 rounded-full border border-rose-400/30 transition-all cursor-pointer"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("signin")}
                className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs py-2 px-4 rounded-full shadow-md cursor-pointer transition-all"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] w-full mx-auto px-4 sm:px-6 2xl:px-8 py-6 sm:py-8 space-y-6">
        {/* User Hero Banner */}
        <section className="bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white rounded-[32px] p-6 sm:p-8 shadow-xl relative overflow-hidden">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative z-10">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#CCFF00] text-[#0A1068] font-black text-2xl sm:text-3xl flex items-center justify-center shadow-2xl flex-shrink-0">
                {user ? getUserInitials() : "F"}
              </div>
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    {user ? getUserDisplayName() : "Guest Foodie"}
                  </h2>
                  <span className="bg-[#CCFF00] text-[#0A1068] font-black text-[10px] px-2.5 py-0.5 rounded-full">
                    {user ? "FASOO GOLD MEMBER" : "GUEST"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-indigo-200 font-semibold mt-1">
                  {user ? (user.email ?? "Authenticated User") : "Sign in to track orders & save delivery addresses"}
                </p>
                {user && getUserPhone() && (
                  <p className="text-xs text-indigo-300 font-medium">{getUserPhone()}</p>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            {user ? (
              <div className="flex items-center gap-3 sm:gap-4 w-full md:w-auto">
                <div className="flex-1 md:flex-none bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3 rounded-2xl text-center">
                  <div className="text-lg sm:text-xl font-black text-[#CCFF00]">
                    {orders.length}
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Total Orders
                  </div>
                </div>
                <div className="flex-1 md:flex-none bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3 rounded-2xl text-center">
                  <div className="text-lg sm:text-xl font-black text-[#CCFF00]">
                    {addresses.length}
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Saved Places
                  </div>
                </div>
                <div className="flex-1 md:flex-none bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3 rounded-2xl text-center">
                  <div className="text-lg sm:text-xl font-black text-[#CCFF00]">
                    ₹450
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Club Savings
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("signin")}
                className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-sm px-6 py-3 rounded-2xl shadow-lg cursor-pointer transition-all active:scale-95"
              >
                Sign In or Register
              </button>
            )}
          </div>
        </section>

        {/* Dashboard Tabs Header */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
          <button
            type="button"
            onClick={() => setActiveTab("addresses")}
            className={`py-2.5 px-5 rounded-2xl font-black text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === "addresses"
                ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
            }`}
          >
            <IconPin className="w-4 h-4" />
            <span>Saved Addresses ({addresses.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`py-2.5 px-5 rounded-2xl font-black text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === "orders"
                ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
            }`}
          >
            <IconClock className="w-4 h-4" />
            <span>Order History ({orders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("account")}
            className={`py-2.5 px-5 rounded-2xl font-black text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === "account"
                ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
            }`}
          >
            <span>Edit Profile</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("rewards")}
            className={`py-2.5 px-5 rounded-2xl font-black text-xs transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
              activeTab === "rewards"
                ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
            }`}
          >
            <IconCrown className="w-4 h-4 text-amber-500" />
            <span>Fasoo Gold &amp; Coupons</span>
          </button>
        </div>

        {/* TAB 1: SAVED ADDRESSES */}
        {activeTab === "addresses" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-[#0A1068]">Your Delivery Addresses</h3>
                <p className="text-xs text-slate-500 font-semibold">
                  Saved locations for 20–30 min express gourmet dispatch
                </p>
              </div>

              {user && !isAddingAddress && (
                <button
                  type="button"
                  onClick={() => setIsAddingAddress(true)}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                >
                  + Add New Address
                </button>
              )}
            </div>

            {!user ? (
              <div className="bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-3">
                <p className="text-sm font-semibold text-slate-600">
                  Please sign in to save and manage delivery addresses.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Sign In Now
                </button>
              </div>
            ) : isAddingAddress ? (
              <form
                onSubmit={handleCreateAddress}
                className="bg-white rounded-[28px] p-6 shadow-sm border border-purple-200 space-y-4 animate-scale-up"
              >
                <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                  <h4 className="text-sm font-black text-[#0A1068] uppercase tracking-wider">
                    Add Delivery Location
                  </h4>
                  <button
                    type="button"
                    onClick={() => setIsAddingAddress(false)}
                    className="text-xs font-bold text-slate-400 hover:text-rose-500"
                  >
                    Cancel
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "home" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${
                      addressForm.type === "home"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                        : "border-slate-200 text-slate-700 bg-slate-50"
                    }`}
                  >
                    <IconHome className="w-4 h-4" /> Home
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "work" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${
                      addressForm.type === "work"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                        : "border-slate-200 text-slate-700 bg-slate-50"
                    }`}
                  >
                    <IconBriefcase className="w-4 h-4" /> Work
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "other" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${
                      addressForm.type === "other"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                        : "border-slate-200 text-slate-700 bg-slate-50"
                    }`}
                  >
                    <IconPin className="w-4 h-4" /> Other
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Flat / House No. / Building
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.flat_building}
                      onChange={(e) => setAddressForm({ ...addressForm, flat_building: e.target.value })}
                      placeholder="e.g. 402, Highrise Royale"
                      className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Area / Street / Sector
                    </label>
                    <input
                      type="text"
                      required
                      value={addressForm.area_street}
                      onChange={(e) => setAddressForm({ ...addressForm, area_street: e.target.value })}
                      placeholder="e.g. Sector 9, Bandra West"
                      className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      value={addressForm.landmark}
                      onChange={(e) => setAddressForm({ ...addressForm, landmark: e.target.value })}
                      placeholder="e.g. Near Bandra Gymkhana"
                      className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.city}
                        onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                        className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                        Pincode
                      </label>
                      <input
                        type="text"
                        required
                        value={addressForm.pincode}
                        onChange={(e) => setAddressForm({ ...addressForm, pincode: e.target.value })}
                        className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    Delivery Instructions (Optional)
                  </label>
                  <input
                    type="text"
                    value={addressForm.delivery_instructions}
                    onChange={(e) => setAddressForm({ ...addressForm, delivery_instructions: e.target.value })}
                    placeholder="e.g. Don't ring bell, leave at door"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="set-default"
                    checked={addressForm.is_default}
                    onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })}
                    className="rounded text-[#0A1068] focus:ring-[#0A1068]"
                  />
                  <label htmlFor="set-default" className="text-xs font-bold text-slate-700 cursor-pointer">
                    Set as default delivery address
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3 px-6 rounded-xl shadow-md cursor-pointer transition-all active:scale-95"
                  >
                    Save Address
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingAddress(false)}
                    className="bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs py-3 px-5 rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : null}

            {/* Address List */}
            {user && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {isLoadingAddresses ? (
                  <div className="col-span-full py-8 text-center text-xs font-bold text-slate-400">
                    Loading your saved addresses...
                  </div>
                ) : addresses.length === 0 && !isAddingAddress ? (
                  <div className="col-span-full bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-2">
                    <p className="text-sm font-bold text-slate-600">No saved addresses yet.</p>
                    <p className="text-xs text-slate-400">Add your home or office address for faster checkout!</p>
                  </div>
                ) : (
                  addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="bg-white rounded-[28px] p-5 shadow-xs border border-purple-100 flex flex-col justify-between gap-3 relative hover:shadow-md transition-all"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-[#0A1068]">
                              {addr.type === "home" ? (
                                <IconHome className="w-4 h-4" />
                              ) : addr.type === "work" ? (
                                <IconBriefcase className="w-4 h-4" />
                              ) : (
                                <IconPin className="w-4 h-4" />
                              )}
                            </div>
                            <span className="font-black text-xs uppercase text-[#0A1068] tracking-wider">
                              {addr.type}
                            </span>
                          </div>

                          {addr.is_default && (
                            <span className="text-[10px] font-black bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                              DEFAULT
                            </span>
                          )}
                        </div>

                        <div className="font-black text-sm text-[#0A1068]">
                          {addr.flat_building}
                        </div>
                        <div className="text-xs font-semibold text-slate-500 mt-0.5">
                          {addr.area_street}
                          {addr.landmark ? `, near ${addr.landmark}` : ""}
                        </div>
                        <div className="text-xs font-bold text-slate-400 mt-0.5">
                          {addr.city} • {addr.pincode}
                        </div>

                        {addr.delivery_instructions && (
                          <div className="mt-2 text-[11px] font-semibold text-indigo-700 bg-indigo-50/70 p-2 rounded-lg">
                            Note: {addr.delivery_instructions}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                        {!addr.is_default ? (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultAddress(addr.id)}
                            className="text-xs font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                          >
                            Set as Default
                          </button>
                        ) : (
                          <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                            <IconCheck className="w-3.5 h-3.5" /> Selected Default
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr.id)}
                          className="text-slate-400 hover:text-rose-600 transition-colors cursor-pointer p-1"
                          title="Delete Address"
                        >
                          <IconTrash className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ORDERS */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            <div>
              <h3 className="text-lg font-black text-[#0A1068]">Order History</h3>
              <p className="text-xs text-slate-500 font-semibold">
                Track your active orders and review past gourmet kitchen experiences
              </p>
            </div>

            {!user ? (
              <div className="bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-3">
                <p className="text-sm font-semibold text-slate-600">
                  Please sign in to view your order history.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Sign In Now
                </button>
              </div>
            ) : isLoadingOrders ? (
              <div className="py-12 text-center text-xs font-bold text-slate-400">
                Loading order history...
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-[28px] p-10 text-center border border-purple-100 space-y-3">
                <div className="w-14 h-14 rounded-full bg-purple-50 text-[#0A1068] mx-auto flex items-center justify-center">
                  <IconClock className="w-7 h-7" />
                </div>
                <h4 className="text-base font-black text-[#0A1068]">No orders placed yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Your kitchen journey is just beginning! Explore our artisanal menus and order delicious food delivered hot.
                </p>
                <Link
                  href="/"
                  className="inline-block mt-2 bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3 px-6 rounded-2xl shadow-md transition-all active:scale-95"
                >
                  Explore Menus
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-white rounded-[24px] p-5 shadow-xs border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-black text-xs text-[#0A1068]">
                          {ord.order_number}
                        </span>
                        <span
                          className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                            ord.status === "delivered"
                              ? "bg-emerald-100 text-emerald-800"
                              : ord.status === "cancelled"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {ord.status}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {new Date(ord.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      <div className="text-xs font-semibold text-slate-600 mt-1">
                        Mode: <strong className="text-[#0A1068]">{ord.order_type === "pickup" ? "Self Pickup" : "Home Delivery"}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[10px] font-black uppercase text-slate-400">Paid</div>
                        <div className="text-base font-black text-[#0A1068]">
                          ₹{ord.grand_total.toLocaleString("en-IN")}
                        </div>
                      </div>

                      <Link
                        href="/"
                        className="bg-slate-100 hover:bg-[#0A1068] hover:text-[#CCFF00] text-[#0A1068] font-black text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer"
                      >
                        Reorder
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: EDIT PROFILE */}
        {activeTab === "account" && (
          <section className="bg-white rounded-[28px] p-6 sm:p-8 shadow-sm border border-purple-100 max-w-xl space-y-5">
            <div>
              <h3 className="text-lg font-black text-[#0A1068]">Profile &amp; Account Settings</h3>
              <p className="text-xs text-slate-500 font-semibold">
                Update your contact information for order confirmation and delivery calls
              </p>
            </div>

            {!user ? (
              <div className="py-4 text-center space-y-3">
                <p className="text-xs font-semibold text-slate-600">Please sign in to edit your profile.</p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                {profileMessage && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                    {profileMessage}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                    Registered Email (Read-Only)
                  </label>
                  <input
                    type="email"
                    disabled
                    value={user.email || ""}
                    className="w-full bg-slate-100 text-xs sm:text-sm font-semibold p-3 rounded-xl border border-slate-200 text-slate-500 cursor-not-allowed"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSavingProfile}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3.5 px-6 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                >
                  {isSavingProfile ? "Saving Updates..." : "Save Profile Changes"}
                </button>
              </form>
            )}
          </section>
        )}

        {/* TAB 4: REWARDS & COUPONS */}
        {activeTab === "rewards" && (
          <section className="space-y-6">
            {/* Gold Benefits Banner */}
            <div className="bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 text-white rounded-[28px] p-6 sm:p-8 shadow-lg flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <IconCrown className="w-6 h-6 text-yellow-200" />
                  <h3 className="text-xl font-black text-white">FASOO Gold Gourmet Club</h3>
                </div>
                <p className="text-xs text-amber-100 font-semibold max-w-lg leading-relaxed">
                  Enjoy unlimited ₹0 delivery fees on orders above ₹399, 10% instant reward points on all gourmet partner orders, and chef priority dispatch.
                </p>
              </div>

              <div className="bg-white/20 backdrop-blur-xs px-5 py-2.5 rounded-2xl font-black text-xs text-white border border-white/20 whitespace-nowrap">
                Membership Status: Active
              </div>
            </div>

            {/* Coupons Grid */}
            <div>
              <h4 className="text-base font-black text-[#0A1068] mb-3">
                Active Gourmet Promo Vouchers
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {coupons.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white rounded-[24px] p-5 border border-purple-100 shadow-xs flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono font-black text-xs bg-purple-50 text-[#0A1068] px-2.5 py-1 rounded-lg border border-purple-200">
                          {c.code}
                        </span>
                        <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                          Verified
                        </span>
                      </div>
                      <div className="font-black text-sm text-[#0A1068]">{c.title}</div>
                      <div className="text-xs text-slate-500 font-semibold mt-0.5">
                        {c.description}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyToClipboard(c.code)}
                      className={`text-xs font-black py-2 px-3.5 rounded-xl transition-all cursor-pointer flex-shrink-0 ${
                        copiedCoupon === c.code
                          ? "bg-emerald-600 text-white"
                          : "bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00]"
                      }`}
                    >
                      {copiedCoupon === c.code ? "Copied!" : "Copy Code"}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto bg-[#0A1068] text-white py-6 px-6 border-t-2 border-[#CCFF00]">
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-semibold text-indigo-300">
          <div>
            <span className="font-black text-white">FASOO GOURMET</span> • Member Account &amp; Order Dashboard
          </div>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-white transition-colors">Explore Menus</Link>
            <Link href="/cart" className="hover:text-white transition-colors">Checkout</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
          </div>
          <div>
            © {new Date().getFullYear()} FASOO Food Technologies Pvt Ltd.
          </div>
        </div>
      </footer>
    </div>
  );
}

