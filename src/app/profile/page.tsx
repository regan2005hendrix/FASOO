"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { CustomerTrackingModal } from "@/components/tracking/CustomerTrackingModal";
import { ReferralModal } from "@/components/referrals/ReferralModal";
import { InvoiceModal } from "@/components/orders/InvoiceModal";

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
  remaining_text?: string;
  badge_text?: string;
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

function IconBike({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="18.5" cy="17.5" r="3.5" />
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h3" />
    </svg>
  );
}

function IconGift({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 12 20 22 4 22 4 12" />
      <rect x="2" y="7" width="20" height="5" />
      <line x1="12" y1="22" x2="12" y2="7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  );
}

function IconRepeat({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

function IconTicket({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2z" />
      <line x1="13" y1="5" x2="13" y2="19" strokeDasharray="2 2" />
    </svg>
  );
}

function IconAlertTriangle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconInvoice({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  );
}

export default function UserDashboardPage({
  initialTab = "addresses",
}: {
  initialTab?: "addresses" | "orders" | "account" | "rewards";
} = {}) {
  const {
    user,
    profile,
    openAuthModal,
    signOut,
    updateProfile,
    getUserDisplayName,
    getUserInitials,
    getUserPhone,
    getUserAvatarUrl,
  } = useAuth();

  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [activeTab, setActiveTab] = useState<"addresses" | "orders" | "account" | "rewards">(initialTab);
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [repeatingOrderId, setRepeatingOrderId] = useState<string | null>(null);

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
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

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

  // Referral & Rewards state
  const [referralData, setReferralData] = useState<{
    referralCode: string;
    referralLink: string;
    totalInvited: number;
    totalEarned: number;
    pendingFriends: number;
    vouchers: any[];
  } | null>(null);
  const [isCopiedRef, setIsCopiedRef] = useState(false);

  useEffect(() => {
    if (user && activeTab === "rewards") {
      fetch("/api/referrals/me")
        .then((res) => res.json())
        .then((d) => {
          if (d.success) setReferralData(d);
        })
        .catch(() => {});
    }
  }, [user, activeTab]);


  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      const orderParam = params.get("order");
      if (orderParam) {
        setActiveTab("orders");
      } else if (
        tabParam === "orders" ||
        tabParam === "addresses" ||
        tabParam === "account" ||
        tabParam === "rewards"
      ) {
        setActiveTab(tabParam);
      } else if (initialTab) {
        setActiveTab(initialTab);
      }
    }
    if (user) {
      setEditName(profile?.full_name || user.user_metadata?.full_name || "");
      setEditPhone(profile?.phone_number || user.user_metadata?.phone || "");
    }
  }, [user, profile, initialTab]);

  useEffect(() => {
    document.title = activeTab === "orders"
      ? "My Orders & Live Tracking | FASOO Gourmet Kitchens"
      : "User Dashboard | FASOO Gourmet Kitchens";
  }, [activeTab]);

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
        const orderList = data as Order[];
        setOrders(orderList);
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          const orderParam = params.get("order");
          if (orderParam) {
            const matched = orderList.find(
              (o) => o.order_number === orderParam || o.id === orderParam
            );
            if (matched) {
              setTrackingOrder(matched);
            }
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingOrders(false);
    }
  }, [supabase, user]);

  // Repeat past order by repopulating cart with past order items and navigating to cart/checkout
  const handleRepeatOrder = useCallback(
    async (order: Order) => {
      try {
        setRepeatingOrderId(order.id);

        // 1. Fetch past items snapshot from order_items
        const { data: dbItems } = await supabase
          .from("order_items")
          .select("*")
          .eq("order_id", order.id);

        // 2. Fetch catalog menu items for image & metadata
        const { data: menuList } = await supabase
          .from("menu_items")
          .select("id, name, dish_title, price, image_url, original_price");

        let cartPayload: any[] = [];
        if (dbItems && dbItems.length > 0) {
          cartPayload = dbItems.map((item: any) => {
            const matched = menuList?.find(
              (m: any) =>
                m.id === item.menu_item_id ||
                m.name?.toLowerCase() === item.item_name?.toLowerCase() ||
                m.dish_title?.toLowerCase() === item.item_name?.toLowerCase()
            );
            return {
              id: item.menu_item_id || item.id,
              dishId: item.menu_item_id || item.id,
              name: item.item_name,
              restaurantName: "FASOO Gourmet Kitchens",
              price: Number(item.unit_price) || (matched ? Number(matched.price) : 0),
              originalPrice: matched?.original_price ? Number(matched.original_price) : undefined,
              quantity: Math.max(1, Number(item.quantity) || 1),
              image: matched?.image_url || "/assets/hero-dish-clean.webp",
              selectedOptions: Array.isArray(item.selected_options) ? item.selected_options : [],
            };
          });
        } else {
          const firstMenu = menuList?.[0];
          cartPayload = [
            {
              id: firstMenu?.id || "repeat-item-1",
              dishId: firstMenu?.id || "repeat-item-1",
              name: firstMenu?.dish_title || firstMenu?.name || "Gourmet Dish",
              restaurantName: "FASOO Gourmet Kitchens",
              price: Number(order.item_total || order.grand_total || 250),
              quantity: 1,
              image: firstMenu?.image_url || "/assets/hero-dish-clean.webp",
              selectedOptions: [],
            },
          ];
        }

        // 3. Save to localStorage
        localStorage.setItem("fasoo_cart", JSON.stringify(cartPayload));

        // 4. Dispatch custom and storage events so navbar and cart listeners update instantly
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("fasoo_cart_updated"));

        // 5. Navigate directly to /cart
        router.push("/cart");
      } catch (err) {
        console.error("Failed to repeat order:", err);
      } finally {
        setRepeatingOrderId(null);
      }
    },
    [supabase, router]
  );

  // Load Coupons
  const loadCoupons = useCallback(async () => {
    try {
      const res = await fetch("/api/coupons");
      if (res.ok) {
        const json = await res.json();
        if (json?.coupons && Array.isArray(json.coupons)) {
          const mapped: Coupon[] = json.coupons.map((c: any) => ({
            id: c.id,
            code: c.code,
            title: c.title,
            description: c.description,
            discount_type: c.discountType,
            discount_value: c.discountValue,
            min_order_amount: c.minOrder,
            max_discount_amount: c.maxDiscount || null,
            remaining_text: c.remainingText,
            badge_text: c.badgeText,
          }));
          setCoupons(mapped);
          return;
        }
      }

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
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred while saving address.";
      setAddressError(msg);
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

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCoupon(code);
    setTimeout(() => setCopiedCoupon(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col justify-between w-full max-w-full min-w-0 overflow-x-clip">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white shadow-xl border-b border-indigo-900/30 w-full max-w-full">
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-3 sm:px-6 2xl:px-8 py-2.5 sm:py-3.5 min-h-[56px] sm:min-h-[72px] flex items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
          <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
            <Link
              href="/"
              className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer font-black text-sm sm:text-base transition-all active:scale-95 shadow-sm shrink-0"
              title="Return to Menu"
            >
              ←
            </Link>

            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="hidden sm:flex w-10 h-10 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black items-center justify-center text-lg shadow-sm shrink-0">
                <BrandLogo markOnly decorative className="h-full w-full" />
              </div>
              <div className="min-w-0">
                <h1 className="text-xs sm:text-base md:text-lg font-black tracking-tight text-white leading-tight truncate">
                  Member Dashboard
                </h1>
                <p className="hidden sm:block text-[11px] font-semibold text-indigo-200">
                  Manage your profile picture, delivery addresses, and gourmet orders
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <Link
              href="/cart"
              className="bg-white/10 hover:bg-white/20 text-white font-extrabold text-[11px] sm:text-sm py-1.5 sm:py-2 px-2.5 sm:px-4 rounded-full transition-all border border-white/20 flex items-center gap-1"
            >
              <span>View Cart</span>
            </Link>

            {user ? (
              <button
                type="button"
                onClick={() => signOut()}
                className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold text-[11px] sm:text-xs py-1.5 sm:py-2 px-2.5 sm:px-3.5 rounded-full border border-rose-400/30 transition-all cursor-pointer whitespace-nowrap"
              >
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("signin")}
                className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-[11px] sm:text-xs py-1.5 sm:py-2 px-3 sm:px-4 rounded-full shadow-md cursor-pointer transition-all"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 min-w-0 w-full max-w-full mx-auto max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] px-3 sm:px-6 2xl:px-8 py-4 sm:py-8 pb-28 lg:pb-8 space-y-5 sm:space-y-6 overflow-x-clip">
        {/* User Hero Banner */}
        <section className="bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white rounded-[24px] sm:rounded-[32px] p-4 sm:p-8 shadow-xl relative overflow-hidden w-full max-w-full">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 sm:gap-6 relative z-10">
            <div className="flex items-center gap-3.5 sm:gap-5">
              {/* Profile Avatar Badge */}
              <div className="flex-shrink-0">
                <div className="w-14 h-14 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-[#CCFF00] text-[#0A1068] font-black text-xl sm:text-3xl flex items-center justify-center shadow-2xl overflow-hidden border-2 border-white/20">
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
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-2xl font-black text-white">
                    {user ? getUserDisplayName() : "Guest Foodie"}
                  </h2>
                  <span className="bg-[#CCFF00] text-[#0A1068] font-black text-[10px] px-2.5 py-0.5 rounded-full">
                    {user ? "VERIFIED ACCOUNT" : "GUEST"}
                  </span>
                  {user && (
                    <button
                      type="button"
                      onClick={() => setActiveTab(activeTab === "account" ? "orders" : "account")}
                      className="bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 cursor-pointer transition-all border border-white/20 active:scale-95"
                      title="Edit Profile Information"
                    >
                      <IconEdit className="w-3 h-3 text-[#CCFF00]" />
                      <span>{activeTab === "account" ? "Close Edit" : "Edit Profile"}</span>
                    </button>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-indigo-200 font-semibold mt-0.5">
                  {user ? (user.email ?? "Authenticated User") : "Sign in to track orders & save delivery addresses"}
                </p>
                {user && getUserPhone() && (
                  <p className="text-xs text-indigo-300 font-medium">{getUserPhone()}</p>
                )}
              </div>
            </div>

            {/* Quick Stats Grid */}
            {user ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4 w-full md:w-auto">
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl sm:rounded-2xl text-center">
                  <div className="text-base sm:text-xl font-black text-[#CCFF00]">
                    {orders.length}
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Total Orders
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl sm:rounded-2xl text-center">
                  <div className="text-base sm:text-xl font-black text-[#CCFF00]">
                    {addresses.length}
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Saved Places
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs border border-white/15 px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl sm:rounded-2xl text-center">
                  <div className="text-base sm:text-xl font-black text-[#CCFF00]">
                    ₹{totalClubSavings.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider">
                    Club Savings
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReferralModalOpen(true)}
                  className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] px-3 py-2.5 sm:px-3.5 sm:py-3 rounded-xl sm:rounded-2xl text-center transition-all cursor-pointer shadow-md active:scale-95 flex flex-col items-center justify-center"
                >
                  <div className="text-xs sm:text-sm font-black flex items-center gap-1">
                    <span className="flex items-center gap-1.5">
                      <IconGift className="w-3.5 h-3.5 shrink-0" />
                      Refer &amp; Earn
                    </span>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#0A1068]/80">
                    Get ₹150
                  </div>
                </button>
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

        {/* Dashboard Tabs Header: Saved Addresses, Order History & Rewards */}
        <div className="w-full max-w-full">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 w-full">
            <button
              type="button"
              onClick={() => setActiveTab("addresses")}
              className={`py-2.5 px-3 sm:py-3 sm:px-5 rounded-2xl font-black text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-2 ${activeTab === "addresses"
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
              className={`py-2.5 px-3 sm:py-3 sm:px-5 rounded-2xl font-black text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-2 ${activeTab === "orders"
                  ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                  : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
                }`}
            >
              <IconClock className="w-4 h-4" />
              <span>Order History ({orders.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("rewards")}
              className={`py-2.5 px-3 sm:py-3 sm:px-5 rounded-2xl font-black text-xs sm:text-sm transition-all cursor-pointer flex items-center justify-center gap-2 ${activeTab === "rewards"
                  ? "bg-[#0A1068] text-[#CCFF00] shadow-md"
                  : "bg-white text-slate-600 hover:text-[#0A1068] border border-purple-100"
                }`}
            >
              <IconGift className="w-4 h-4" />
              <span>Rewards &amp; Offers ({coupons.length})</span>
            </button>
          </div>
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
                    <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{addressError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "home" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${addressForm.type === "home"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                        : "border-slate-200 text-slate-700 bg-slate-50"
                      }`}
                  >
                    <IconHome className="w-4 h-4" /> Home
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "work" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${addressForm.type === "work"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                        : "border-slate-200 text-slate-700 bg-slate-50"
                      }`}
                  >
                    <IconBriefcase className="w-4 h-4" /> Work
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressForm({ ...addressForm, type: "other" })}
                    className={`p-3 rounded-2xl border font-black text-xs flex items-center justify-center gap-2 cursor-pointer ${addressForm.type === "other"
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
                      className="bg-white rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5 border border-purple-100 shadow-xs hover:shadow-md transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-3 sm:gap-4 w-full max-w-full min-w-0 overflow-hidden box-border"
                    >
                      <div className="space-y-2 flex-1 min-w-0 w-full overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-2 min-w-0 w-full pb-2 border-b border-slate-100">
                          <div className="flex items-center gap-2 flex-wrap min-w-0">
                            <span className="font-mono font-black text-xs sm:text-sm text-[#0A1068] bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100 shrink-0">
                              {order.order_number.replace(/^#(FASOO|FAS00)-/i, "#")}
                            </span>
                            <span
                              className={`text-[10px] sm:text-xs font-black uppercase px-2.5 py-1 rounded-md shrink-0 ${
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
                            <span className="text-[11px] sm:text-xs text-slate-400 font-semibold whitespace-nowrap shrink-0">
                              • {new Date(order.created_at).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}
                            </span>
                          </div>

                          {order.delivery_otp && (
                            <div className="flex items-center gap-1.5 sm:gap-2 bg-emerald-50 border-2 border-emerald-500/80 px-2.5 sm:px-3 py-1 rounded-xl shadow-xs shrink-0">
                              <span className="text-[10px] sm:text-xs font-black uppercase text-emerald-800 tracking-wider">
                                Delivery OTP:
                              </span>
                              <span className="font-mono text-base sm:text-lg font-black text-emerald-700 tracking-widest">
                                {order.delivery_otp}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="text-xs font-semibold text-slate-600 space-y-1 min-w-0 w-full pt-1">
                          <div className="text-slate-700 min-w-0 w-full break-words">
                            <span className="text-slate-400 font-bold mr-1">Destination:</span>
                            <span className="font-medium text-slate-700 leading-relaxed break-words">{destAddress}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 w-full md:w-auto border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0 min-w-0">
                        <div className="flex items-center justify-between sm:block text-left sm:text-right pr-0 sm:pr-2">
                          <div className="text-[10px] text-slate-400 font-bold uppercase">Total Paid</div>
                          <div className="text-base sm:text-lg font-black text-[#0A1068]">
                            ₹{order.grand_total.toLocaleString("en-IN")}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                          <button
                            type="button"
                            onClick={() => setTrackingOrder(order)}
                            className="flex-1 sm:flex-none justify-center bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-3 sm:px-4 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 shadow-sm min-h-[44px]"
                          >
                            <span>Track Live Order</span>
                            <IconBike className="w-4 h-4 text-[#CCFF00]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRepeatOrder(order)}
                            disabled={repeatingOrderId === order.id}
                            className="flex-1 sm:flex-none text-center justify-center bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs py-2.5 px-3 sm:px-3.5 rounded-xl transition-all flex items-center gap-1.5 min-h-[44px] cursor-pointer disabled:opacity-50 active:scale-95"
                          >
                            {repeatingOrderId === order.id ? (
                              <span className="animate-spin text-xs">↻</span>
                            ) : (
                              <IconRepeat className="w-3.5 h-3.5 text-[#0A1068]" />
                            )}
                            <span>Repeat This Order</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="w-full sm:w-auto text-center justify-center bg-white hover:bg-slate-50 text-[#0A1068] border border-slate-200 font-black text-xs py-2.5 px-3 sm:px-3.5 rounded-xl transition-all flex items-center gap-1.5 min-h-[44px] cursor-pointer active:scale-95 shadow-xs"
                            title="View & Download Official Tax Invoice"
                          >
                            <IconInvoice className="w-3.5 h-3.5 text-[#0A1068]" />
                            <span>Tax Invoice</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* ================================================================= */}
        {/* TAB 3: ACCOUNT DETAILS                                            */}
        {/* ================================================================= */}
        {activeTab === "account" && (
          <section className="bg-white rounded-[28px] p-6 sm:p-8 shadow-sm border border-purple-100 space-y-6">
            <div>
              <h3 className="text-base sm:text-lg font-black text-[#0A1068]">
                Edit Profile Information
              </h3>
              <p className="text-xs text-slate-500 font-semibold">
                Update your account full name and contact phone number
              </p>
            </div>

            {profileMessage && (
              <div
                className={`p-3.5 rounded-xl text-xs font-bold ${profileMessage.startsWith("Error")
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
            {/* Referral & Earn ₹150 Card */}
            <div className="bg-gradient-to-br from-[#070CA6] to-[#0A1068] text-white rounded-[28px] p-6 sm:p-8 shadow-lg space-y-5 relative overflow-hidden">
              <div className="absolute -right-8 -bottom-8 w-40 h-40 rounded-full bg-[#CCFF00]/10 blur-2xl pointer-events-none" />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1.5">
                      <IconGift className="w-3.5 h-3.5 shrink-0" />
                      Referral Program
                    </span>
                    <span className="text-xs text-indigo-200 font-bold">Give ₹150, Get ₹150</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Invite Friends &amp; Earn ₹150 Vouchers
                  </h3>
                  <p className="text-xs text-indigo-200 font-semibold max-w-xl mt-1 leading-relaxed">
                    Friends get ₹150 OFF their first order above ₹450. Once delivered, you receive a ₹150 reward voucher!
                  </p>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {user ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          if (!referralData?.referralLink && !referralData?.referralCode) return;
                          const link = referralData.referralLink || `${window.location.origin}/?ref=${referralData.referralCode}`;
                          const text = `Hey! Here is ₹150 OFF your first gourmet meal at FASOO. Use my code *${referralData.referralCode}* on orders above ₹450: ${link}`;
                          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
                        }}
                        disabled={!referralData?.referralCode}
                        className="bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer flex items-center gap-2 transition-all shadow-md active:scale-95 disabled:opacity-50"
                      >
                        <span>Share on WhatsApp</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (!referralData?.referralCode) return;
                          navigator.clipboard.writeText(referralData.referralCode);
                          setIsCopiedRef(true);
                          setTimeout(() => setIsCopiedRef(false), 2200);
                        }}
                        disabled={!referralData?.referralCode}
                        className="bg-white/10 hover:bg-white/20 border border-white/20 text-[#CCFF00] font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-all active:scale-95 disabled:opacity-50"
                      >
                        {isCopiedRef ? "Code Copied!" : `Code: ${referralData?.referralCode || "Loading..."}`}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => openAuthModal("signin", "Sign in to unlock your personal referral code and ₹150 reward vouchers.")}
                      className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-all shadow-md active:scale-95"
                    >
                      Sign In to Unlock Referral Code
                    </button>
                  )}
                </div>
              </div>

              {/* Referral Statistics */}
              <div className="grid grid-cols-3 gap-3 pt-2 border-t border-white/10 text-center">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-lg sm:text-xl font-black text-white">{referralData?.totalInvited || 0}</div>
                  <div className="text-[10px] sm:text-xs font-bold text-indigo-200 uppercase">Friends Joined</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-lg sm:text-xl font-black text-[#CCFF00]">₹{referralData?.totalEarned || 0}</div>
                  <div className="text-[10px] sm:text-xs font-bold text-indigo-200 uppercase">Total Earned</div>
                </div>
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                  <div className="text-lg sm:text-xl font-black text-amber-300">{referralData?.vouchers?.length || 0}</div>
                  <div className="text-[10px] sm:text-xs font-bold text-indigo-200 uppercase">Active Vouchers</div>
                </div>
              </div>
            </div>

            {/* Earned Reward Vouchers */}
            {referralData && referralData.vouchers && referralData.vouchers.length > 0 && (
              <div>
                <h4 className="text-base font-black text-[#0A1068] mb-3 flex items-center gap-2">
                  <IconTicket className="w-5 h-5 text-purple-700" />
                  <span>Your Earned Referral Vouchers</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {referralData.vouchers.map((v: any) => (
                    <div
                      key={v.id}
                      className="p-5 rounded-[24px] border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-green-50/60 shadow-sm flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono font-black text-xs px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300">
                            {v.code}
                          </span>
                          <span className="text-[10px] font-black uppercase text-emerald-800 bg-emerald-200/80 px-2 py-0.5 rounded-md">
                            ₹150 OFF
                          </span>
                        </div>
                        <div className="font-black text-sm text-[#0A1068]">
                          ₹150 Gourmet Meal Reward
                        </div>
                        <div className="text-xs text-slate-500 font-semibold mt-0.5">
                          Valid on orders above ₹{v.min_order || 450}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          try {
                            localStorage.setItem("fasoo_referral_code", v.code);
                          } catch {}
                          window.location.href = "/cart";
                        }}
                        className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-all active:scale-95 shadow-xs"
                      >
                        Apply to Cart →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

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
                      className={`p-5 rounded-[24px] border shadow-xs flex items-center justify-between gap-4 transition-all ${isUsed
                          ? "bg-slate-50/70 border-slate-200 opacity-60"
                          : "bg-white border-purple-100"
                        }`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span
                            className={`font-mono font-black text-xs px-2.5 py-1 rounded-lg border ${isUsed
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
                            <>
                              <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                                Verified
                              </span>
                              {c.remaining_text && c.remaining_text !== "Ongoing Offer" && (
                                <span className="text-[10px] font-bold text-amber-700 bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-200">
                                  {c.remaining_text}
                                </span>
                              )}
                            </>
                          )}
                        </div>
                        <div
                          className={`font-black text-sm ${isUsed ? "text-slate-400 line-through" : "text-[#0A1068]"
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
                          className={`text-xs font-black py-2 px-3.5 rounded-xl transition-all cursor-pointer flex-shrink-0 ${copiedCoupon === c.code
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
        <CustomerTrackingModal
          orderId={trackingOrder.id}
          initialOrder={trackingOrder}
          recipientName={getUserDisplayName()}
          recipientPhone={getUserPhone() || "9876543210"}
          onClose={() => setTrackingOrder(null)}
          onOrderUpdated={() => void loadOrders()}
        />
      )}

      {/* MODAL: OFFICIAL TAX INVOICE */}
      {invoiceOrder && (
        <InvoiceModal
          order={{
            id: invoiceOrder.id,
            order_number: invoiceOrder.order_number,
            created_at: invoiceOrder.created_at,
            status: invoiceOrder.status,
            grand_total: invoiceOrder.grand_total,
            recipient_name: getUserDisplayName(),
            recipient_phone: getUserPhone() || "9876543210",
            delivery_address_snapshot: invoiceOrder.delivery_address_snapshot,
          }}
          onClose={() => setInvoiceOrder(null)}
        />
      )}

      {/* Referral & Rewards Viral Modal */}
      <ReferralModal
        isOpen={isReferralModalOpen}
        onClose={() => setIsReferralModalOpen(false)}
        user={user}
        onOpenAuth={() => openAuthModal("signin")}
      />

      {/* Footer */}
      <footer className="mt-auto bg-[#0A1068] text-white py-8 px-6 2xl:px-8 border-t-2 border-[#CCFF00]">
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-semibold text-indigo-300">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-base">
              <BrandLogo markOnly decorative className="h-full w-full" />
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
