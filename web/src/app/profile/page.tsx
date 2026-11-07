"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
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
  applied_coupon_code?: string;
  delivery_otp?: string;
  created_at: string;
  delivery_address_snapshot?: {
    name?: string;
    flat_building?: string;
    area_street?: string;
    landmark?: string;
    city?: string;
    pincode?: string;
    formatted_address?: string;
    address?: string;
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

function IconEdit({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function IconCamera({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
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

const GOURMET_AVATARS = [
  { id: "chef", label: "Executive Chef", icon: "👨‍🍳", url: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop&q=80" },
  { id: "pizza", label: "Sourdough Master", icon: "🍕", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=150&auto=format&fit=crop&q=80" },
  { id: "burger", label: "Smash Connoisseur", icon: "🍔", url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=150&auto=format&fit=crop&q=80" },
  { id: "ramen", label: "Noodle Artisan", icon: "🍜", url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=150&auto=format&fit=crop&q=80" },
  { id: "biryani", label: "Royal Gourmet", icon: "🥘", url: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=150&auto=format&fit=crop&q=80" },
  { id: "dessert", label: "Patisserie Expert", icon: "🍰", url: "https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=150&auto=format&fit=crop&q=80" },
];

export default function UserDashboardPage() {
  const {
    user,
    profile,
    openAuthModal,
    signOut,
    updateProfile,
    updateProfilePic,
    getUserDisplayName,
    getUserInitials,
    getUserPhone,
    getUserAvatarUrl,
  } = useAuth();

  const [supabase] = useState(() => createClient());

  const [activeTab, setActiveTab] = useState<"addresses" | "orders" | "account" | "rewards">("addresses");

  // Address state
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [isAddressFormOpen, setIsAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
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
  const [trackingOrder, setTrackingOrder] = useState<Order | null>(null);

  // Dynamic club savings computed from completed orders discounts
  const totalClubSavings = useMemo(() => {
    return orders.reduce((sum, o) => sum + (Number(o.discount_amount) || 0), 0);
  }, [orders]);

  // Coupons state
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Profile Edit state
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [copiedCoupon, setCopiedCoupon] = useState<string | null>(null);

  // Avatar Modal State
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    document.title = "User Dashboard | FASOO Gourmet Kitchens";
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (
        tabParam === "orders" ||
        tabParam === "addresses" ||
        tabParam === "account" ||
        tabParam === "rewards"
      ) {
        setActiveTab(tabParam);
      }
    }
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

  // Start adding new address
  const handleStartAddAddress = () => {
    setEditingAddressId(null);
    setAddressError(null);
    setAddressForm({
      type: "home",
      flat_building: "",
      area_street: "",
      landmark: "",
      city: "Mumbai",
      pincode: "400050",
      delivery_instructions: "",
      is_default: addresses.length === 0,
    });
    setIsAddressFormOpen(true);
  };

  // Start editing existing address
  const handleStartEditAddress = (addr: Address) => {
    setEditingAddressId(addr.id);
    setAddressError(null);
    setAddressForm({
      type: addr.type,
      flat_building: addr.flat_building,
      area_street: addr.area_street,
      landmark: addr.landmark || "",
      city: addr.city,
      pincode: addr.pincode,
      delivery_instructions: addr.delivery_instructions || "",
      is_default: addr.is_default,
    });
    setIsAddressFormOpen(true);
  };

  // Save address (Create or Update)
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!addressForm.flat_building || !addressForm.area_street || !addressForm.pincode) return;
    setAddressError(null);

    try {
      if (addressForm.is_default) {
        await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
      }

      if (editingAddressId) {
        // UPDATE EXISTING ADDRESS
        const { data, error } = await supabase
          .from("addresses")
          .update({
            type: addressForm.type,
            flat_building: addressForm.flat_building,
            area_street: addressForm.area_street,
            landmark: addressForm.landmark || null,
            city: addressForm.city,
            pincode: addressForm.pincode,
            state: "Maharashtra",
            latitude: 19.0596,
            longitude: 72.8295,
            delivery_instructions: addressForm.delivery_instructions || null,
            is_default: addressForm.is_default,
          })
          .eq("id", editingAddressId)
          .select()
          .single();

        if (error) {
          setAddressError(error.message || "Failed to update address.");
          return;
        }

        if (data) {
          setAddresses((prev) =>
            prev.map((a) => (a.id === editingAddressId ? (data as Address) : a))
          );
          setIsAddressFormOpen(false);
          setEditingAddressId(null);
        }
      } else {
        // INSERT NEW ADDRESS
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

        if (error) {
          setAddressError(error.message || "Failed to save new address.");
          return;
        }

        if (data) {
          setAddresses((prev) => [data as Address, ...prev]);
          setIsAddressFormOpen(false);
        }
      }
    } catch (err: any) {
      setAddressError(err?.message || "An unexpected error occurred while saving address.");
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

  // Handle Save Profile Name and Phone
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

  // Handle Select/Upload Avatar
  const handleSelectAvatar = async (url: string) => {
    setIsSavingAvatar(true);
    setAvatarError(null);
    const { error } = await updateProfilePic(url);
    setIsSavingAvatar(false);
    if (error) {
      setAvatarError(error);
    } else {
      setIsAvatarModalOpen(false);
      setProfileMessage("Profile picture updated!");
      setTimeout(() => setProfileMessage(null), 3000);
    }
  };

  // Handle File Upload Avatar with Automatic Client-Side Compression & Storage Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setAvatarError("Image must be smaller than 5MB.");
      return;
    }

    setIsSavingAvatar(true);
    setAvatarError(null);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const img = new (window as any).Image();
        img.onload = async () => {
          // Downscale to max 128x128 thumbnail using Canvas to guarantee small size (<10KB)
          const canvas = document.createElement("canvas");
          const maxDim = 128;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > maxDim) {
              height = Math.round((height * maxDim) / width);
              width = maxDim;
            }
          } else {
            if (height > maxDim) {
              width = Math.round((width * maxDim) / height);
              height = maxDim;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            setAvatarError("Failed to process image.");
            setIsSavingAvatar(false);
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);

          // Compress to lightweight JPEG thumbnail (~4KB)
          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.75);

          let finalAvatarUrl = compressedDataUrl;
          if (user) {
            try {
              const blob = await (await fetch(compressedDataUrl)).blob();
              const fileName = `${user.id}/${Date.now()}.jpg`;
              const { data: uploadData, error: uploadErr } = await supabase.storage
                .from("avatars")
                .upload(fileName, blob, {
                  contentType: "image/jpeg",
                  upsert: true,
                });
              if (!uploadErr && uploadData?.path) {
                const { data: pubData } = supabase.storage
                  .from("avatars")
                  .getPublicUrl(uploadData.path);
                if (pubData?.publicUrl) {
                  finalAvatarUrl = pubData.publicUrl;
                }
              }
            } catch {
              // fallback to compressed thumbnail
            }
          }

          await handleSelectAvatar(finalAvatarUrl);
        };
        img.onerror = () => {
          setAvatarError("Invalid image file.");
          setIsSavingAvatar(false);
        };
        img.src = reader.result as string;
      } catch {
        setAvatarError("Error processing image file.");
        setIsSavingAvatar(false);
      }
    };
    reader.onerror = () => {
      setAvatarError("Could not read file from device.");
      setIsSavingAvatar(false);
    };
    reader.readAsDataURL(file);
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
                  Manage your profile picture, delivery addresses, and gourmet orders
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
              {/* Profile Avatar Badge */}
              <div className="flex-shrink-0">
                <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-[#CCFF00] text-[#0A1068] font-black text-2xl sm:text-3xl flex items-center justify-center shadow-2xl overflow-hidden border-2 border-white/20">
                  {getUserAvatarUrl() ? (
                    <img
                      src={getUserAvatarUrl()!}
                      alt={getUserDisplayName()}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{user ? getUserInitials() : "F"}</span>
                  )}
                </div>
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
                    ₹{totalClubSavings.toLocaleString("en-IN")}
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
            <IconEdit className="w-4 h-4" />
            <span>Edit Profile &amp; Picture</span>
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
            <IconCrown className="w-4 h-4" />
            <span>Gold Club &amp; Vouchers</span>
          </button>
        </div>

        {/* ================================================================= */}
        {/* TAB 1: SAVED ADDRESSES (WITH EDIT PROVISION)                      */}
        {/* ================================================================= */}
        {activeTab === "addresses" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-black text-[#0A1068]">
                  Delivery Addresses
                </h3>
                <p className="text-xs text-slate-500 font-semibold">
                  Manage, add, and edit locations where your gourmet orders are dispatched
                </p>
              </div>

              {user && !isAddressFormOpen && (
                <button
                  type="button"
                  onClick={handleStartAddAddress}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl shadow-md cursor-pointer transition-all active:scale-95 flex items-center gap-1.5"
                >
                  <span>+</span>
                  <span>Add New Address</span>
                </button>
              )}
            </div>

            {!user ? (
              <div className="bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-3">
                <p className="text-sm font-semibold text-slate-600">
                  Please sign in to save, edit, and manage delivery addresses.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Sign In Now
                </button>
              </div>
            ) : isAddressFormOpen ? (
              <form
                onSubmit={handleSaveAddress}
                className="bg-white rounded-[28px] p-6 shadow-sm border border-purple-200 space-y-4 animate-scale-up"
              >
                <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                  <h4 className="text-sm font-black text-[#0A1068] uppercase tracking-wider">
                    {editingAddressId ? "Edit Delivery Location" : "Add Delivery Location"}
                  </h4>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddressFormOpen(false);
                      setEditingAddressId(null);
                      setAddressError(null);
                    }}
                    className="text-xs font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>

                {addressError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-2xl text-xs font-bold text-rose-700 flex items-center gap-2">
                    <span className="text-base">⚠️</span>
                    <span>{addressError}</span>
                  </div>
                )}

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
                    {editingAddressId ? "Save Updated Address" : "Save New Address"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddressFormOpen(false);
                      setEditingAddressId(null);
                    }}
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
                ) : addresses.length === 0 && !isAddressFormOpen ? (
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

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartEditAddress(addr)}
                            className="text-slate-600 hover:text-[#0A1068] bg-slate-100 hover:bg-slate-200 font-bold text-xs px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                            title="Edit Address"
                          >
                            <IconEdit className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-slate-400 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 transition-colors cursor-pointer p-1.5 rounded-lg"
                            title="Delete Address"
                          >
                            <IconTrash className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* TAB 2: ORDER HISTORY                                              */}
        {/* ================================================================= */}
        {activeTab === "orders" && (
          <section className="space-y-4">
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#0A1068]">
                Your Order History
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Real-time tracking records and past culinary takeaways from FASOO kitchens
              </p>
            </div>

            {!user ? (
              <div className="bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-3">
                <p className="text-sm font-semibold text-slate-600">
                  Please sign in to view your order history and live dispatch status.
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
              <div className="py-8 text-center text-xs font-bold text-slate-400">
                Fetching past orders...
              </div>
            ) : orders.length === 0 ? (
              <div className="bg-white rounded-[28px] p-8 text-center border border-purple-100 space-y-3">
                <p className="text-sm font-bold text-slate-600">No orders placed yet.</p>
                <p className="text-xs text-slate-400">Discover gourmet sourdough pizzas, royal biryanis, and chef special burgers!</p>
                <Link
                  href="/"
                  className="inline-block bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-5 rounded-xl transition-all shadow-md"
                >
                  Browse Menu &amp; Order
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const destAddress =
                    order.delivery_address_snapshot?.formatted_address ||
                    (order.delivery_address_snapshot?.flat_building
                      ? `${order.delivery_address_snapshot.flat_building}, ${order.delivery_address_snapshot.area_street || ""}, ${order.delivery_address_snapshot.city || ""}${order.delivery_address_snapshot.pincode ? " - " + order.delivery_address_snapshot.pincode : ""}`
                      : order.delivery_address_snapshot?.address || "Bandra West, Mumbai");

                  return (
                    <div
                      key={order.id}
                      className="bg-white rounded-[24px] p-5 border border-purple-100 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono font-black text-xs text-[#0A1068] bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100">
                            {order.order_number}
                          </span>
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                              order.status === "delivered"
                                ? "bg-emerald-100 text-emerald-800"
                                : order.status === "preparing"
                                ? "bg-amber-100 text-amber-800"
                                : order.status === "cancelled"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-indigo-100 text-indigo-800"
                            }`}
                          >
                            {order.status.replace(/_/g, " ")}
                          </span>
                          {order.delivery_otp && (
                            <span className="font-mono font-black text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              OTP: {order.delivery_otp}
                            </span>
                          )}
                          <span className="text-xs text-slate-400 font-semibold">
                            • {new Date(order.created_at).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>

                        <div className="text-xs font-semibold text-slate-600 space-y-0.5">
                          <p>
                            Mode: <span className="font-bold text-[#0A1068] capitalize">{order.order_type}</span>
                          </p>
                          <p className="text-slate-700 flex items-center gap-1">
                            <span className="text-slate-400 font-bold">Destination:</span>
                            <span className="font-medium truncate max-w-lg">{destAddress}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 flex-shrink-0">
                        <div className="text-right pr-2">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Total Paid</div>
                          <div className="text-base font-black text-[#0A1068]">
                            ₹{order.grand_total.toLocaleString("en-IN")}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setTrackingOrder(order)}
                          className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-sm"
                        >
                          <span>Track Live Order</span>
                          <span>🛵</span>
                        </button>

                        <Link
                          href="/"
                          className="bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs py-2.5 px-3.5 rounded-xl transition-all"
                        >
                          Reorder
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* TAB 3: EDIT PROFILE & PICTURE                                     */}
        {/* ================================================================= */}
        {activeTab === "account" && (
          <section className="bg-white rounded-[28px] p-6 sm:p-8 shadow-sm border border-purple-100 space-y-6">
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#0A1068]">
                Edit Profile Information
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Update your display name, mobile phone number, and personalized profile picture
              </p>
            </div>

            {profileMessage && (
              <div
                className={`p-3.5 rounded-xl text-xs font-bold ${
                  profileMessage.startsWith("Error")
                    ? "bg-rose-50 text-rose-700 border border-rose-200"
                    : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                }`}
              >
                {profileMessage}
              </div>
            )}

            {!user ? (
              <div className="text-center py-6">
                <p className="text-sm font-semibold text-slate-600 mb-3">
                  Please sign in to view and update your profile details.
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal("signin")}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Profile Picture Section */}
                <div className="p-4 sm:p-5 bg-purple-50/60 rounded-2xl border border-purple-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black text-2xl flex items-center justify-center shadow-md overflow-hidden border-2 border-white">
                      {getUserAvatarUrl() ? (
                        <img
                          src={getUserAvatarUrl()!}
                          alt={getUserDisplayName()}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{getUserInitials()}</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#0A1068]">Profile Avatar</h4>
                      <p className="text-xs text-slate-500 font-semibold">
                        Personalize your FASOO account with a gourmet avatar or custom photo
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAvatarError(null);
                      setIsAvatarModalOpen(true);
                    }}
                    className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl shadow-xs cursor-pointer transition-all active:scale-95 flex items-center gap-2"
                  >
                    <IconCamera className="w-4 h-4" />
                    <span>Change Profile Picture</span>
                  </button>
                </div>

                {/* Name & Phone Form */}
                <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-black uppercase text-slate-500 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Gordon Ramsay"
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
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* TAB 4: REWARDS & COUPONS                                          */}
        {/* ================================================================= */}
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
                {coupons.map((c) => {
                  const matchingOrder = orders.find(
                    (o) => o.applied_coupon_code && o.applied_coupon_code.toUpperCase() === c.code.toUpperCase()
                  );
                  const isUsed = Boolean(matchingOrder);

                  return (
                    <div
                      key={c.id}
                      className={`p-5 rounded-[24px] border shadow-xs flex items-center justify-between gap-4 transition-all ${
                        isUsed
                          ? "bg-slate-50/70 border-slate-200 opacity-60"
                          : "bg-white border-purple-100"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg border ${
                              isUsed
                                ? "bg-slate-200 text-slate-500 border-slate-300 line-through"
                                : "bg-purple-50 text-[#0A1068] border-purple-200"
                            }`}
                          >
                            {c.code}
                          </span>
                          {isUsed ? (
                            <span className="text-[10px] font-black uppercase text-red-700 bg-red-100 px-2 py-0.5 rounded-md">
                              Redeemed
                            </span>
                          ) : (
                            <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                              Verified
                            </span>
                          )}
                        </div>
                        <div
                          className={`font-black text-sm ${
                            isUsed ? "text-slate-400 line-through" : "text-[#0A1068]"
                          }`}
                        >
                          {c.title}
                        </div>
                        <div className="text-xs text-slate-500 font-semibold mt-0.5">
                          {isUsed
                            ? `Redeemed on order ${matchingOrder?.order_number}`
                            : c.description}
                        </div>
                      </div>

                      {isUsed ? (
                        <span className="text-xs font-black py-2 px-3.5 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 flex-shrink-0 cursor-not-allowed">
                          Used
                        </span>
                      ) : (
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
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* =================================================================== */}
      {/* MODAL: LIVE ORDER TRACKING                                          */}
      {/* =================================================================== */}
      {trackingOrder && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in text-[#0A1068]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setTrackingOrder(null);
          }}
        >
          <div className="bg-white rounded-[32px] w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-purple-100 animate-scale-up">
            {/* Modal Header */}
            <div className="p-5 bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141A88] text-white flex items-center justify-between sticky top-0 z-10">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm uppercase tracking-wider text-[#CCFF00]">
                    Live Order Tracking
                  </span>
                  <span className="bg-white/20 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                    {trackingOrder.status.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="text-xs text-indigo-200 font-mono font-bold mt-0.5">
                  Order ID: {trackingOrder.order_number}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTrackingOrder(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer font-black text-sm"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Estimated Arrival / Status Banner */}
              <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-black uppercase text-emerald-800 tracking-wider">
                    {trackingOrder.status === "delivered" ? "Delivered Successfully" : "Estimated Doorstep Arrival"}
                  </p>
                  <p className="text-xl font-black text-[#0A1068] mt-0.5">
                    {trackingOrder.status === "delivered" ? "Delivered at Doorstep" : "18–22 Minutes"}
                  </p>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    {trackingOrder.status === "delivered"
                      ? "Hope you loved your FASOO gourmet experience!"
                      : "Express courier partner dispatched with temperature-controlled thermal carrier"}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center text-2xl flex-shrink-0 shadow-sm">
                  {trackingOrder.status === "delivered" ? "🎉" : "🛵"}
                </div>
              </div>

              {/* Delivery OTP Card */}
              <div className="bg-[#0A1068] text-white rounded-2xl p-4 flex items-center justify-between shadow-md">
                <div>
                  <p className="text-[10px] font-black uppercase text-[#CCFF00] tracking-widest">
                    Doorstep Verification Code
                  </p>
                  <p className="text-xs text-indigo-200 font-semibold mt-0.5">
                    Share this 4-digit OTP with your rider upon arrival
                  </p>
                </div>
                <div className="bg-[#CCFF00] text-[#0A1068] font-mono font-black text-2xl px-4 py-1.5 rounded-xl tracking-widest shadow-inner">
                  {trackingOrder.delivery_otp || "4829"}
                </div>
              </div>

              {/* 4-Stage Visual Progress Stepper */}
              <div className="space-y-4">
                <p className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Live Dispatch Progress
                </p>

                <div className="relative pl-6 space-y-6 before:absolute before:left-3 before:top-2 before:bottom-2 before:w-0.5 before:bg-gradient-to-b before:from-emerald-500 before:via-[#0A1068] before:to-slate-200">
                  {/* Step 1 */}
                  <div className="relative flex items-start gap-3">
                    <div className="absolute -left-6 top-0 w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-black ring-4 ring-white shadow-sm">
                      ✓
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#0A1068]">Order Received &amp; Verified</p>
                      <p className="text-[11px] text-slate-500 font-semibold">Kitchen team confirmed receipt &amp; queued preparation</p>
                    </div>
                  </div>

                  {/* Step 2 */}
                  <div className="relative flex items-start gap-3">
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ring-4 ring-white shadow-sm ${
                        trackingOrder.status === "delivered" ||
                        trackingOrder.status === "preparing" ||
                        trackingOrder.status === "placed"
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-300 text-slate-600"
                      }`}
                    >
                      {trackingOrder.status === "delivered" ? "✓" : "🍳"}
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#0A1068]">Crafted Fresh in Central Kitchen</p>
                      <p className="text-[11px] text-slate-500 font-semibold">Master chef prepared with fresh, gourmet ingredients</p>
                    </div>
                  </div>

                  {/* Step 3 */}
                  <div className="relative flex items-start gap-3">
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ring-4 ring-white shadow-sm ${
                        trackingOrder.status === "delivered"
                          ? "bg-emerald-500 text-white"
                          : "bg-[#0A1068] text-[#CCFF00] animate-pulse"
                      }`}
                    >
                      {trackingOrder.status === "delivered" ? "✓" : "🛵"}
                    </div>
                    <div>
                      <p className="text-xs font-black text-[#0A1068]">Assigned Express Rider Out for Delivery</p>
                      <p className="text-[11px] text-slate-500 font-semibold">Partner Ramesh Kumar en-route with heat-insulated thermal bag</p>
                    </div>
                  </div>

                  {/* Step 4 */}
                  <div className="relative flex items-start gap-3">
                    <div
                      className={`absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ring-4 ring-white shadow-sm ${
                        trackingOrder.status === "delivered"
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-200 text-slate-400"
                      }`}
                    >
                      {trackingOrder.status === "delivered" ? "✓" : "🎉"}
                    </div>
                    <div>
                      <p
                        className={`text-xs font-black ${
                          trackingOrder.status === "delivered" ? "text-emerald-700" : "text-slate-400"
                        }`}
                      >
                        Doorstep Delivery Handover
                      </p>
                      <p className="text-[11px] text-slate-400 font-semibold">Contactless delivery confirmed with secure OTP</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Assigned Delivery Partner Details */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#0A1068] text-[#CCFF00] font-black flex items-center justify-center text-base flex-shrink-0 shadow-sm">
                    RK
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-xs text-[#0A1068]">Ramesh Kumar</span>
                      <span className="text-[10px] font-black bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                        ★ 4.9
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                      Ather 450X (MH-02-EE-4921) • Certified Gourmet Rider
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => alert("Connecting you with delivery partner Ramesh Kumar (+91 98200 44123)...")}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-3.5 py-2 rounded-xl transition-all cursor-pointer flex-shrink-0 active:scale-95"
                >
                  Call Partner
                </button>
              </div>

              {/* Delivery Address Details */}
              <div className="p-4 bg-purple-50/60 rounded-2xl border border-purple-200/60 text-xs space-y-1">
                <p className="text-[10px] font-black uppercase text-indigo-700 tracking-wider">
                  Destination Delivery Address
                </p>
                <p className="font-black text-sm text-[#0A1068]">
                  {trackingOrder.delivery_address_snapshot?.formatted_address ||
                    (trackingOrder.delivery_address_snapshot?.flat_building
                      ? `${trackingOrder.delivery_address_snapshot.flat_building}, ${trackingOrder.delivery_address_snapshot.area_street || ""}, ${trackingOrder.delivery_address_snapshot.city || ""}${trackingOrder.delivery_address_snapshot.pincode ? " - " + trackingOrder.delivery_address_snapshot.pincode : ""}`
                      : trackingOrder.delivery_address_snapshot?.address || "Bandra West, Mumbai")}
                </p>
                <p className="text-[11px] text-slate-500 font-semibold">
                  Recipient: {getUserDisplayName()} • {getUserPhone() || "9876543210"}
                </p>
              </div>

              {/* Summary Footer */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Grand Total</p>
                  <p className="text-base font-black text-[#0A1068]">
                    ₹{trackingOrder.grand_total.toLocaleString("en-IN")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTrackingOrder(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs px-5 py-2.5 rounded-xl transition-all cursor-pointer"
                >
                  Close Tracking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: PROFILE PICTURE AVATAR PICKER                                */}
      {/* =================================================================== */}
      {isAvatarModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAvatarModalOpen(false);
          }}
        >
          <div className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-purple-100 animate-scale-up text-[#0A1068]">
            <div className="p-5 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-white">Choose Profile Picture</h3>
                <p className="text-xs text-indigo-200 font-semibold">Select a culinary avatar or upload your photo</p>
              </div>
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-4">
              {avatarError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs font-bold text-rose-700">
                  {avatarError}
                </div>
              )}

              {/* Curated Gourmet Avatars */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-2">
                  Select Culinary Avatar
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {GOURMET_AVATARS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      disabled={isSavingAvatar}
                      onClick={() => handleSelectAvatar(av.url)}
                      className="p-3 rounded-2xl border border-slate-200 hover:border-[#0A1068] hover:bg-purple-50/50 flex flex-col items-center gap-1.5 transition-all cursor-pointer group active:scale-95"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 flex items-center justify-center text-2xl group-hover:scale-105 transition-transform">
                        <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                      </div>
                      <span className="text-[11px] font-black text-slate-700 text-center leading-tight">
                        {av.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload Own Picture */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-black uppercase text-slate-500 mb-2">
                  Or Upload From Device (Max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  disabled={isSavingAvatar}
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-black file:bg-[#0A1068] file:text-[#CCFF00] hover:file:bg-[#141A88] file:cursor-pointer cursor-pointer disabled:opacity-50"
                />
                {isSavingAvatar && (
                  <p className="text-[11px] font-bold text-indigo-600 mt-1.5 flex items-center gap-1.5 animate-pulse">
                    <span>⏳</span> Processing &amp; optimizing picture...
                  </p>
                )}
              </div>

              {/* Custom Image URL */}
              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-black uppercase text-slate-500 mb-1.5">
                  Or Enter Image URL
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={customAvatarUrl}
                    onChange={(e) => setCustomAvatarUrl(e.target.value)}
                    placeholder="https://example.com/avatar.jpg"
                    className="flex-1 bg-slate-50 text-xs font-semibold p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068]"
                  />
                  <button
                    type="button"
                    disabled={!customAvatarUrl.trim() || isSavingAvatar}
                    onClick={() => handleSelectAvatar(customAvatarUrl.trim())}
                    className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl cursor-pointer disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="mt-auto bg-[#0A1068] text-white py-8 px-6 2xl:px-8 border-t-2 border-[#CCFF00]">
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-semibold text-indigo-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-base">
              F
            </div>
            <div>
              <span className="font-black text-white text-sm">FASOO GOURMET</span> • Live Member Dashboard
            </div>
          </div>
          <div>
            © {new Date().getFullYear()} FASOO Food Technologies Pvt Ltd. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
