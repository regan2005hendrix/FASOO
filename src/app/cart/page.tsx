"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { detectDeliveryLocation } from "@/lib/location/live-location";
import { LocationAttribution } from "@/components/LocationAttribution";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import PaymentModal from "@/components/PaymentModal";

interface CartItemData {
  id: string;
  dishId?: string;
  name: string;
  restaurantName: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  image: string;
  selectedOptions?: string[];
  spice?: string;
}

interface RewardVoucherItem {
  id: string;
  code: string;
  discount_amount: number;
  min_order: number;
  is_used: boolean;
  created_at?: string;
}

interface DisplayCoupon {
  code: string;
  label: string;
  benefit: string;
  minOrder: number;
  isVoucher?: boolean;
  remainingText?: string;
  isExpired?: boolean;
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

function IconPin({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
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

function IconCreditCard({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
      <line x1="1" y1="10" x2="23" y2="10" />
    </svg>
  );
}

function IconBanknote({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="2" />
      <path d="M6 12h.01M18 12h.01" />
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

function IconCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconStar({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" className={className}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export default function CartPage() {
  const { user, openAuthModal, getUserDisplayName, getUserInitials } = useAuth();
  const [cartItems, setCartItems] = useState<CartItemData[]>([]);
  const [cookingInstructions, setCookingInstructions] = useState("");
  const [selectedInstructionTag, setSelectedInstructionTag] = useState<string | null>(null);
  const [isInstructionSaved, setIsInstructionSaved] = useState(false);
  const [selectedTip, setSelectedTip] = useState<number>(30);
  const [isCustomTipOpen, setIsCustomTipOpen] = useState(false);
  const [customTipInput, setCustomTipInput] = useState("");
  const [customTipError, setCustomTipError] = useState<string | null>(null);
  const [showVoucherModal, setShowVoucherModal] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  const handleCopyVoucher = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("FASOO-DINE-300");
    }
    setCopiedVoucher(true);
    setTimeout(() => setCopiedVoucher(false), 2500);
  };
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState<string | null>(null);
  const [confirmedOtp, setConfirmedOtp] = useState<string | null>(null);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [orderType, setOrderType] = useState<"Delivery" | "Pickup">("Delivery");
  const [paymentMethod, setPaymentMethod] = useState<"razorpay" | "cod">("razorpay");
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentModalMode, setPaymentModalMode] = useState<"razorpay_card">("razorpay_card");
  const [confirmedPaymentMethod, setConfirmedPaymentMethod] = useState<string>("Cash on Delivery");

  const [supabase] = useState(() => createClient());
  const [userSavedAddresses, setUserSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [usedCouponCodes, setUsedCouponCodes] = useState<string[]>([]);
  const [pastOrdersCount, setPastOrdersCount] = useState<number>(0);
  const [earnedRewardVouchers, setEarnedRewardVouchers] = useState<RewardVoucherItem[]>([]);
  const [customCouponInput, setCustomCouponInput] = useState("");
  const [customCouponError, setCustomCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [cmsCoupons, setCmsCoupons] = useState<any[]>([]);

  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_coupons");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCmsCoupons(parsed);
        }
      }
    } catch {}

    async function loadCmsCoupons() {
      try {
        const res = await fetch("/api/coupons");
        if (res.ok) {
          const data = await res.json();
          if (data?.coupons && Array.isArray(data.coupons)) {
            setCmsCoupons(data.coupons);
            try {
              localStorage.setItem("fasoo_cached_coupons", JSON.stringify(data.coupons));
            } catch {}
          }
        }
      } catch (err) {
        console.warn("Could not load coupons in cart:", err);
      }
    }
    loadCmsCoupons();
  }, []);

  // Live GPS Geolocation & Address Modal States
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressSaveError, setAddressSaveError] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState({
    type: "home" as "home" | "work" | "other",
    flat_building: "",
    area_street: "",
    landmark: "",
    city: "Mumbai",
    pincode: "400050",
    latitude: 19.0596,
    longitude: 72.8295,
    is_default: true,
  });

  // Load Saved Addresses for authenticated user
  const loadSavedAddresses = useCallback(async () => {
    if (!user) {
      setUserSavedAddresses([]);
      return;
    }
    setIsLoadingAddresses(true);
    try {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && data) {
        setUserSavedAddresses(data);
        if (data.length > 0 && !selectedAddressId) {
          const defaultAddr = data.find((a: any) => a.is_default) || data[0];
          setSelectedAddressId(defaultAddr.id);
        }
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingAddresses(false);
    }
  }, [supabase, user, selectedAddressId]);

  const gpsDetectionRef = useRef<AbortController | null>(null);
  useEffect(() => () => gpsDetectionRef.current?.abort(), []);
  useEffect(() => { if (!isAddressModalOpen) gpsDetectionRef.current?.abort(); }, [isAddressModalOpen]);

  const handleDetectLiveLocationOnCart = async () => {
    gpsDetectionRef.current?.abort();
    const controller = new AbortController();
    gpsDetectionRef.current = controller;
    setIsDetectingLocation(true);
    setAddressSaveError(null);
    try {
      const data = await detectDeliveryLocation({ signal: controller.signal });
      if (controller.signal.aborted) return;
      setAddressForm((prev) => ({ ...prev, area_street: data.area, city: data.city,
        pincode: data.pincode, latitude: data.latitude, longitude: data.longitude }));
      if (!data.pincode) setAddressSaveError("City detected. Please enter and confirm your delivery PIN code.");
    } catch (error) {
      if (!controller.signal.aborted) setAddressSaveError(error instanceof Error ? error.message : "Could not confirm your location. Please enter your address manually.");
    } finally {
      if (gpsDetectionRef.current === controller) {
        gpsDetectionRef.current = null;
        setIsDetectingLocation(false);
        if (!controller.signal.aborted) setIsAddressModalOpen(true);
      }
    }
  };

  // Save new address and select it for current order
  const handleSaveAddressOnCart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal("signin", "Please sign in to save your delivery address.");
      return;
    }

    const flat = addressForm.flat_building.trim();
    const street = addressForm.area_street.trim();
    const city = addressForm.city.trim();
    const pincode = addressForm.pincode.trim();

    if (!flat) {
      setAddressSaveError("Please enter your House / Flat / Building number.");
      return;
    }
    if (!street) {
      setAddressSaveError("Please enter your Street / Area / Locality.");
      return;
    }
    if (!city) {
      setAddressSaveError("Please enter your City.");
      return;
    }
    if (!pincode || pincode.length < 4) {
      setAddressSaveError("Please enter a valid Pincode (at least 4 digits).");
      return;
    }

    setIsSavingAddress(true);
    setAddressSaveError(null);

    try {
      if (addressForm.is_default || userSavedAddresses.length === 0) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const latVal = Number(addressForm.latitude);
      const lngVal = Number(addressForm.longitude);
      const safeLat = !isNaN(latVal) && latVal !== 0 ? latVal : 19.0596;
      const safeLng = !isNaN(lngVal) && lngVal !== 0 ? lngVal : 72.8295;

      const payload = {
        user_id: user.id,
        type: addressForm.type,
        flat_building: flat,
        area_street: street,
        landmark: addressForm.landmark.trim() || null,
        city: city,
        pincode: pincode,
        state: "Maharashtra",
        latitude: safeLat,
        longitude: safeLng,
        is_default: addressForm.is_default || userSavedAddresses.length === 0,
      };

      const { data: inserted, error } = await supabase
        .from("addresses")
        .insert([payload])
        .select()
        .single();

      if (error) throw error;

      await loadSavedAddresses();
      if (inserted?.id) {
        setSelectedAddressId(inserted.id);
      }
      setIsAddressModalOpen(false);
      setOrderError(null);
      setAddressForm({
        type: "home",
        flat_building: "",
        area_street: "",
        landmark: "",
        city: "Mumbai",
        pincode: "400050",
        latitude: 19.0596,
        longitude: 72.8295,
        is_default: false,
      });
    } catch (err: any) {
      setAddressSaveError(err.message || "Failed to save address. Please try again.");
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Load user's past redeemed coupons and prior order count
  const loadPastCoupons = useCallback(async () => {
    if (!user) {
      setUsedCouponCodes([]);
      setPastOrdersCount(0);
      return;
    }
    try {
      const { data } = await supabase
        .from("orders")
        .select("applied_coupon_code, status")
        .eq("user_id", user.id)
        .neq("status", "cancelled");
      if (data) {
        setPastOrdersCount(data.length);
        const used = data
          .map((o) => o.applied_coupon_code)
          .filter(Boolean)
          .map((c: string) => c.toUpperCase());
        setUsedCouponCodes(used);
      }
    } catch {
      // ignore
    }
  }, [supabase, user]);

  // Load user's earned referral reward vouchers
  const loadEarnedVouchers = useCallback(async () => {
    if (!user) {
      setEarnedRewardVouchers([]);
      return;
    }
    try {
      const res = await fetch("/api/referrals/me");
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.vouchers)) {
          setEarnedRewardVouchers(data.vouchers);
        }
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      loadSavedAddresses();
      loadPastCoupons();
      loadEarnedVouchers();
    }
  }, [user, loadSavedAddresses, loadPastCoupons, loadEarnedVouchers]);

  useEffect(() => {
    document.title = "Checkout & Cart | FASOO Gourmet Kitchens";
    try {
      const savedType = localStorage.getItem("fasoo_order_type");
      if (savedType === "Pickup" || savedType === "Delivery") {
        setOrderType(savedType);
      }
    } catch { }
  }, []);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("fasoo_cart");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = parsed.map((item: CartItemData) => ({
            ...item,
            quantity: Math.min(10, Math.max(1, Number(item.quantity) || 1)),
          }));
          setCartItems(sanitized);
          localStorage.setItem("fasoo_cart", JSON.stringify(sanitized));
        } else {
          setCartItems([]);
        }
      } else {
        setCartItems([]);
      }
    } catch {
      setCartItems([]);
    }
  }, []);

  const updateQuantity = (id: string, delta: number) => {
    setCartItems((prev) => {
      const itemToUpdate = prev.find((item) => item.id === id);
      if (itemToUpdate && delta > 0 && itemToUpdate.quantity >= 10) {
        return prev;
      }
      const updated = prev
        .map((item) => {
          if (item.id === id) {
            const newQty = Math.min(10, item.quantity + delta);
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItemData[];
      try {
        localStorage.setItem("fasoo_cart", JSON.stringify(updated));
        window.dispatchEvent(new Event("storage"));
      } catch {
        // ignore
      }
      return updated;
    });
  };

  const itemTotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);

  // Load saved referral code or earned voucher if present
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const refUrl = urlParams.get("ref");
        if (refUrl && refUrl.trim()) {
          localStorage.setItem("fasoo_referral_code", refUrl.trim().toUpperCase());
        }
        const storedRef = localStorage.getItem("fasoo_referral_code");
        if (!storedRef) return;

        const cleanRef = storedRef.trim().toUpperCase();

        // If user is logged in
        if (user) {
          const userSuffix = user.id.replace(/-/g, "").substring(0, 6).toUpperCase();

          // Rule 1: A user can NEVER use their own referral code
          if (cleanRef.includes(userSuffix)) {
            localStorage.removeItem("fasoo_referral_code");
            if (appliedCoupon === cleanRef) setAppliedCoupon(null);
            return;
          }

          // Rule 2: An existing user (who has prior non-cancelled orders) CANNOT use a friend referral code!
          // Referral discounts are strictly for new customers on their 1st order.
          if (pastOrdersCount > 0 && !cleanRef.startsWith("REWARD-150-")) {
            localStorage.removeItem("fasoo_referral_code");
            if (appliedCoupon === cleanRef) setAppliedCoupon(null);
            return;
          }

          // Rule 3: If it's a reward voucher (REWARD-150-*), ONLY apply if user actually earned it from delivered friend order!
          if (cleanRef.startsWith("REWARD-150-")) {
            const hasEarned = (earnedRewardVouchers || []).some(
              (v) => v.code.toUpperCase() === cleanRef && !v.is_used
            );
            if (!hasEarned) {
              localStorage.removeItem("fasoo_referral_code");
              if (appliedCoupon === cleanRef) setAppliedCoupon(null);
              return;
            } else if (!appliedCoupon && itemTotal >= 450) {
              setAppliedCoupon(cleanRef);
              setCustomCouponInput(cleanRef);
            }
            return;
          }
        }

        // New visitor or not yet ordered: populate custom coupon input without force-locking
        if (!appliedCoupon) {
          setCustomCouponInput(cleanRef);
        }
      } catch { }
    }
  }, [user, pastOrdersCount, earnedRewardVouchers, appliedCoupon, itemTotal]);

  // Auto-remove applied coupon if itemTotal drops below minimum order requirement
  useEffect(() => {
    if (!appliedCoupon) return;
    const clean = appliedCoupon.toUpperCase();
    if (clean === "FAMILY500" && itemTotal < 1499) {
      setAppliedCoupon(null);
      setCustomCouponError(`FAMILY500 removed: requires a minimum order of ₹1499.`);
    } else if (clean === "DINNER40" && itemTotal < 499) {
      setAppliedCoupon(null);
      setCustomCouponError(`DINNER40 removed: requires a minimum order of ₹499.`);
    } else if (clean === "FREEDEL" && itemTotal < 399) {
      setAppliedCoupon(null);
      setCustomCouponError(`FREEDEL removed: requires a minimum order of ₹399.`);
    } else if (clean === "FASOO100" && itemTotal < 599) {
      setAppliedCoupon(null);
      setCustomCouponError(`FASOO100 removed: requires a minimum order of ₹599.`);
    } else if (
      (clean.startsWith("FASOO-") || clean.startsWith("REF-") || clean.startsWith("REWARD-150-")) &&
      itemTotal < 450
    ) {
      setAppliedCoupon(null);
      setCustomCouponError(`Coupon ${clean} removed: requires a minimum order of ₹450.`);
    }
  }, [itemTotal, appliedCoupon]);

  const handleApplyCouponCode = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;

    // Check dynamic CMS coupons first
    const matchedCms = cmsCoupons.find(
      (c) => c.code.toUpperCase() === clean && c.isActive !== false
    );
    if (matchedCms) {
      if (matchedCms.isExpired) {
        setCustomCouponError(`Coupon "${clean}" has expired.`);
        return;
      }
      if (itemTotal < matchedCms.minOrder) {
        setCustomCouponError(`${clean} requires a minimum order of ₹${matchedCms.minOrder}. Add ₹${matchedCms.minOrder - itemTotal} more to apply!`);
        return;
      }
      if (matchedCms.isSingleUsePerUser && usedCouponCodes.includes(clean)) {
        setCustomCouponError(`Coupon "${clean}" has already been used on a previous order.`);
        return;
      }
      setAppliedCoupon(clean);
      setCustomCouponInput(clean);
      setCustomCouponError(null);
      return;
    }

    if (clean === "FAMILY500") {
      if (itemTotal < 1499) {
        setCustomCouponError(`FAMILY500 requires a minimum order of ₹1499. Add ₹${1499 - itemTotal} more to apply!`);
        return;
      }
      setAppliedCoupon("FAMILY500");
      setCustomCouponInput("FAMILY500");
      setCustomCouponError(null);
      return;
    }

    if (clean === "DINNER40") {
      if (itemTotal < 499) {
        setCustomCouponError(`DINNER40 requires a minimum order of ₹499. Add ₹${499 - itemTotal} more to apply!`);
        return;
      }
      setAppliedCoupon("DINNER40");
      setCustomCouponInput("DINNER40");
      setCustomCouponError(null);
      return;
    }

    if (clean === "FREEDEL") {
      if (itemTotal < 399) {
        setCustomCouponError(`FREEDEL requires a minimum order of ₹399. Add ₹${399 - itemTotal} more to apply!`);
        return;
      }
      setAppliedCoupon("FREEDEL");
      setCustomCouponInput("FREEDEL");
      setCustomCouponError(null);
      return;
    }

    if (clean === "FIRST20") {
      if (pastOrdersCount > 0) {
        setCustomCouponError("FIRST20 is only valid for new customers on their first order.");
        return;
      }
      setAppliedCoupon("FIRST20");
      setCustomCouponInput("FIRST20");
      setCustomCouponError(null);
      return;
    }

    if (clean === "FASOO100") {
      if (itemTotal < 599) {
        setCustomCouponError(`FASOO100 requires a minimum order of ₹599. Add ₹${599 - itemTotal} more to apply!`);
        return;
      }
      setAppliedCoupon("FASOO100");
      setCustomCouponInput("FASOO100");
      setCustomCouponError(null);
      return;
    }

    setIsValidatingCoupon(true);
    setCustomCouponError(null);

    try {
      const res = await fetch("/api/referrals/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean, itemTotal }),
      });
      const data = await res.json();
      if (data.success && data.valid) {
        setAppliedCoupon(data.code);
        setCustomCouponInput(data.code);
        setCustomCouponError(null);
      } else {
        setCustomCouponError(data.error || `Code "${clean}" is not recognized.`);
      }
    } catch {
      setCustomCouponError("Failed to validate code. Please try again.");
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleApplyCustomCoupon = () => {
    handleApplyCouponCode(customCouponInput);
  };

  const isDinner40Eligible = itemTotal >= 499;
  const isFreedelEligible = itemTotal >= 399;
  const isFamily500Eligible = itemTotal >= 1499;
  const isReferralEligible = itemTotal >= 450;
  const isReferralOrReward = Boolean(
    appliedCoupon && (
      appliedCoupon.startsWith("REWARD-150-") ||
      appliedCoupon.startsWith("REF-") ||
      appliedCoupon.startsWith("FASOO-")
    )
  );

  const matchedDynamicCoupon = cmsCoupons.find(
    (c) => c.code.toUpperCase() === appliedCoupon?.toUpperCase() && c.isActive !== false
  );

  const discount = matchedDynamicCoupon
    ? (itemTotal >= matchedDynamicCoupon.minOrder
        ? (matchedDynamicCoupon.discountType === "percent"
            ? (matchedDynamicCoupon.maxDiscount
                ? Math.min(matchedDynamicCoupon.maxDiscount, Math.round(itemTotal * (matchedDynamicCoupon.discountValue / 100)))
                : Math.round(itemTotal * (matchedDynamicCoupon.discountValue / 100)))
            : matchedDynamicCoupon.discountType === "flat"
              ? Math.min(itemTotal, matchedDynamicCoupon.discountValue)
              : 0)
        : 0)
    : appliedCoupon === "DINNER40"
      ? (isDinner40Eligible ? Math.min(250, Math.round(itemTotal * 0.4)) : 0)
      : appliedCoupon === "FIRST20"
        ? Math.min(150, Math.round(itemTotal * 0.2))
        : appliedCoupon === "FAMILY500"
          ? (isFamily500Eligible ? 500 : 0)
          : isReferralOrReward
            ? (isReferralEligible ? 150 : 0)
            : 0;

  const standardDeliveryFee = orderType === "Pickup" ? 0 : 35;
  const isTrialOrder = cartItems.length > 0 && itemTotal === 1;
  const isFreeDelivery =
    isTrialOrder ||
    (appliedCoupon === "FREEDEL" && isFreedelEligible) ||
    (matchedDynamicCoupon?.discountType === "free_delivery" && itemTotal >= matchedDynamicCoupon.minOrder) ||
    orderType === "Pickup";
  const deliveryFee = isFreeDelivery ? 0 : standardDeliveryFee;
  const platformFee = cartItems.length === 0 || isTrialOrder ? 0 : 5;
  const taxes = cartItems.length === 0 || isTrialOrder ? 0 : Math.round((itemTotal - discount) * 0.05);
  const finalTotal = cartItems.length === 0 ? 0 : itemTotal - discount + deliveryFee + platformFee + taxes + selectedTip;

  const standardCoupons: DisplayCoupon[] = useMemo(() => {
    if (cmsCoupons.length > 0) {
      return cmsCoupons
        .filter((c) => c.isActive !== false)
        .map((c) => ({
          code: c.code,
          label: c.title || c.description,
          benefit: c.badgeText || (c.discountType === "percent" ? `${c.discountValue}% OFF` : c.discountType === "free_delivery" ? "FREE DEL" : `₹${c.discountValue} OFF`),
          minOrder: c.minOrder,
          remainingText: c.remainingText,
          isExpired: c.isExpired,
        }));
    }
    return [
      { code: "DINNER40", label: "40% OFF up to ₹250 on orders above ₹499", benefit: "40% OFF", minOrder: 499 },
      { code: "FIRST20", label: "20% OFF on your very first order (up to ₹150)", benefit: "20% OFF", minOrder: 0 },
      { code: "FREEDEL", label: "Free delivery on orders above ₹399", benefit: "FREE DEL", minOrder: 399 },
      { code: "FAMILY500", label: "Flat ₹500 OFF on Family & Multi-Meal Combos (min order ₹1499)", benefit: "FLAT ₹500", minOrder: 1499 },
    ];
  }, [cmsCoupons]);

  const voucherCoupons: DisplayCoupon[] = useMemo(() => {
    return (earnedRewardVouchers || [])
      .filter((v) => !v.is_used)
      .map((v) => ({
        code: v.code,
        label: `₹${v.discount_amount} Gourmet meal reward (min order ₹${v.min_order})`,
        benefit: `₹${v.discount_amount} OFF`,
        minOrder: v.min_order,
        isVoucher: true,
      }));
  }, [earnedRewardVouchers]);

  const { availableCoupons, redeemedCoupons } = useMemo(() => {
    const allAvailableCodes = new Set([
      ...standardCoupons.map((c) => c.code.toUpperCase()),
      ...voucherCoupons.map((c) => c.code.toUpperCase()),
    ]);

    const extra: DisplayCoupon[] =
      appliedCoupon && !allAvailableCodes.has(appliedCoupon.toUpperCase())
        ? [
            {
              code: appliedCoupon,
              label: appliedCoupon.startsWith("REWARD-150-")
                ? "₹150 Gourmet meal reward (min order ₹450)"
                : "Friend Referral Perk (min order ₹450)",
              benefit: "₹150 OFF",
              minOrder: 450,
              isVoucher: true,
            },
          ]
        : [];

    const combined = [...voucherCoupons, ...standardCoupons, ...extra];

    const available = combined.filter((c) => {
      // If user is an existing customer, do NOT show friend referral codes as available
      if (pastOrdersCount > 0 && (c.code.startsWith("FASOO-") || c.code.startsWith("REF-"))) {
        return false;
      }
      const voucherObj = earnedRewardVouchers.find((v) => v.code.toUpperCase() === c.code.toUpperCase());
      const isUsed = (voucherObj && voucherObj.is_used) || usedCouponCodes.includes(c.code.toUpperCase());
      return !isUsed;
    });

    const redeemed = combined.filter((c) => {
      const voucherObj = earnedRewardVouchers.find((v) => v.code.toUpperCase() === c.code.toUpperCase());
      const isUsed = (voucherObj && voucherObj.is_used) || usedCouponCodes.includes(c.code.toUpperCase());
      return isUsed;
    });

    return { availableCoupons: available, redeemedCoupons: redeemed };
  }, [standardCoupons, voucherCoupons, earnedRewardVouchers, usedCouponCodes, appliedCoupon, pastOrdersCount]);

  const placeFinalOrder = async (paymentDetails: {
    paymentGateway: "cash_on_delivery" | "razorpay";
    paymentStatus: "pending" | "captured";
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    paymentMethodName: string;
  }) => {
    setIsPlacingOrder(true);
    setOrderError(null);

    try {
      let deliveryAddressPayload: Record<string, unknown> | null = null;

      if (orderType === "Delivery") {
        const selectedAddress =
          userSavedAddresses.find((a: any) => a.id === selectedAddressId) ||
          userSavedAddresses.find((a: any) => a.is_default) ||
          userSavedAddresses[0];

        if (!selectedAddress) {
          setIsPlacingOrder(false);
          setOrderError("A delivery address is required to place your order. Please add your address above.");
          setIsAddressModalOpen(true);
          const el = document.getElementById("checkout-address-section");
          if (el) el.scrollIntoView({ behavior: "smooth" });
          return;
        }

        const flat = (selectedAddress.flat_building || "").trim();
        const street = (selectedAddress.area_street || "").trim();
        const city = (selectedAddress.city || "Mumbai").trim();
        const pincode = (selectedAddress.pincode || "400050").trim();

        if (!flat || !street) {
          setIsPlacingOrder(false);
          setOrderError("Please complete your delivery address (flat/house number and street name).");
          setIsAddressModalOpen(true);
          const el = document.getElementById("checkout-address-section");
          if (el) el.scrollIntoView({ behavior: "smooth" });
          return;
        }

        const addrLat = Number(selectedAddress.latitude);
        const addrLng = Number(selectedAddress.longitude);
        deliveryAddressPayload = {
          name: user ? getUserDisplayName() : "FASOO Foodie",
          flat_building: flat,
          area_street: street,
          landmark: (selectedAddress.landmark || "").trim(),
          city: city,
          pincode: pincode,
          formatted_address: `${flat}, ${street}, ${city} - ${pincode}`,
          address: `${flat}, ${street}, ${city} - ${pincode}`,
          latitude: !isNaN(addrLat) && addrLat !== 0 ? addrLat : 19.0596,
          longitude: !isNaN(addrLng) && addrLng !== 0 ? addrLng : 72.8295,
        };
      }

      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems,
          orderType,
          couponCode: appliedCoupon,
          tipAmount: selectedTip,
          deliveryAddress: deliveryAddressPayload,
          cookingInstructions: cookingInstructions || null,
          paymentGateway: paymentDetails.paymentGateway,
          paymentStatus: paymentDetails.paymentStatus,
          razorpayOrderId: paymentDetails.razorpayOrderId || null,
          razorpayPaymentId: paymentDetails.razorpayPaymentId || null,
          razorpaySignature: paymentDetails.razorpaySignature || null,
        }),
      });

      const data = await res.json();
      setIsPlacingOrder(false);
      setIsPaymentModalOpen(false);

      if (data.success && data.order) {
        setConfirmedOrderNumber(data.order.orderNumber);
        setConfirmedTotal(data.order.grandTotal);
        setConfirmedOtp(data.order.deliveryOtp);
        setConfirmedPaymentMethod(paymentDetails.paymentMethodName);
        setOrderPlaced(true);
        if (typeof window !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate([60, 50, 60]);
        }
        try {
          const stockOverridesRaw = localStorage.getItem("fasoo_stock_overrides");
          const stockOverrides: Record<string, number> = stockOverridesRaw ? JSON.parse(stockOverridesRaw) : {};
          cartItems.forEach((ci) => {
            const key = ci.dishId || ci.id;
            const currentStock = typeof stockOverrides[key] === "number" ? stockOverrides[key] : 89;
            stockOverrides[key] = Math.max(0, currentStock - ci.quantity);
          });
          localStorage.setItem("fasoo_stock_overrides", JSON.stringify(stockOverrides));
          window.dispatchEvent(new CustomEvent("fasoo_stock_updated", { detail: stockOverrides }));
        } catch {
          // ignore
        }
        setCartItems([]);
        loadPastCoupons();
        try {
          localStorage.removeItem("fasoo_cart");
          localStorage.setItem("fasoo_cart", JSON.stringify([]));
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new CustomEvent("fasoo_cart_cleared"));
        } catch {
          // ignore
        }
      } else {
        setOrderError(data.error || "Failed to place order. Please check your items and try again.");
      }
    } catch {
      setIsPlacingOrder(false);
      setIsPaymentModalOpen(false);
      setOrderError("Network error. Please verify your connection and try again.");
    }
  };

  const launchRazorpayCheckout = async (methodLabel: string) => {
    if (orderType === "Delivery") {
      const selectedAddress =
        userSavedAddresses.find((a: any) => a.id === selectedAddressId) ||
        userSavedAddresses.find((a: any) => a.is_default) ||
        userSavedAddresses[0];

      if (!selectedAddress || !(selectedAddress.flat_building || "").trim() || !(selectedAddress.area_street || "").trim()) {
        const addrNotice = "Please add or select a delivery address before proceeding to payment.";
        setOrderError(addrNotice);
        setIsAddressModalOpen(true);
        const el = document.getElementById("checkout-address-section");
        if (el) el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    setIsPlacingOrder(true);
    setOrderError(null);
    try {
      const res = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: finalTotal,
          items: cartItems,
          couponCode: appliedCoupon,
          orderType,
          tipAmount: selectedTip,
          currency: "INR",
          receipt: `rcpt_${Date.now()}`,
        }),
      });
      const orderData = await res.json();

      if (!orderData.success || orderData.isTrialSandbox) {
        setIsPlacingOrder(false);
        setPaymentModalMode("razorpay_card");
        setIsPaymentModalOpen(true);
        return;
      }

      const scriptLoaded = await new Promise<boolean>((resolve) => {
        if (typeof window !== "undefined" && (window as unknown as { Razorpay?: unknown }).Razorpay) {
          resolve(true);
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = () => resolve(true);
        script.onerror = () => resolve(false);
        document.body.appendChild(script);
      });

      if (!scriptLoaded || !(window as unknown as { Razorpay?: unknown }).Razorpay) {
        setIsPlacingOrder(false);
        setPaymentModalMode("razorpay_card");
        setIsPaymentModalOpen(true);
        return;
      }

      const RazorpayCtor = (window as unknown as { Razorpay: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "FASOO Gourmet Kitchens",
        description: `Gourmet Order • ${cartItems.length} item(s)`,
        order_id: orderData.orderId,
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_order_id: string;
          razorpay_signature: string;
        }) => {
          setIsPlacingOrder(true);
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (verifyData.success && verifyData.verified) {
              await placeFinalOrder({
                paymentGateway: "razorpay",
                paymentStatus: "captured",
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                paymentMethodName: `${methodLabel} (Verified)`,
              });
            } else {
              setOrderError(verifyData.error || "Payment verification failed.");
              setIsPlacingOrder(false);
            }
          } catch {
            setOrderError("Failed to verify Razorpay signature.");
            setIsPlacingOrder(false);
          }
        },
        prefill: {
          name: user?.user_metadata?.full_name || "FASOO Guest",
          email: user?.email || "guest@fasoofood.com",
          contact: user?.phone || "9876543210",
        },
        theme: {
          color: "#0A1068",
        },
        modal: {
          ondismiss: () => {
            setIsPlacingOrder(false);
          },
        },
      });
      rzp.open();
    } catch {
      setIsPlacingOrder(false);
      setPaymentModalMode("razorpay_card");
      setIsPaymentModalOpen(true);
    }
  };

  const handlePlaceOrder = async () => {
    if (cartItems.length === 0) return;
    if (!user) {
      const signInNotice = "Please sign in or create an account to confirm your delivery address and complete your gourmet order.";
      setOrderError(signInNotice);
      openAuthModal("signin", signInNotice);
      return;
    }

    if (orderType === "Delivery") {
      const selectedAddress =
        userSavedAddresses.find((a: any) => a.id === selectedAddressId) ||
        userSavedAddresses.find((a: any) => a.is_default) ||
        userSavedAddresses[0];

      if (!selectedAddress || !(selectedAddress.flat_building || "").trim() || !(selectedAddress.area_street || "").trim()) {
        const addrNotice = "Please add or select a delivery address before placing your order.";
        setOrderError(addrNotice);
        setIsAddressModalOpen(true);
        const el = document.getElementById("checkout-address-section");
        if (el) el.scrollIntoView({ behavior: "smooth" });
        return;
      }
    }

    if (paymentMethod === "cod") {
      await placeFinalOrder({
        paymentGateway: "cash_on_delivery",
        paymentStatus: "pending",
        paymentMethodName: "Cash on Delivery (Pay upon Handover)",
      });
    } else {
      await launchRazorpayCheckout("Razorpay Online Gateway");
    }
  };

  useEffect(() => {
    if (orderPlaced && confirmedOrderNumber) {
      const redirectTimer = setTimeout(() => {
        window.location.href = `/orders?order=${encodeURIComponent(confirmedOrderNumber)}`;
      }, 1200);
      return () => clearTimeout(redirectTimer);
    }
  }, [orderPlaced, confirmedOrderNumber]);

  if (orderPlaced) {
    return (
      <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-white rounded-[36px] p-8 sm:p-12 max-w-lg w-full shadow-2xl border border-purple-100 flex flex-col items-center animate-pop">
          <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4 shadow-inner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-10 h-10">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h1 className="text-3xl font-black text-[#0A1068] tracking-tight">
            Order Confirmed!
          </h1>
          <p className="text-sm font-bold text-slate-500 mt-2 leading-relaxed max-w-md">
            {orderType === "Pickup"
              ? "Your gourmet takeaway meal is being freshly prepared! Ready for pickup at the kitchen counter in 15–20 minutes."
              : "Your gourmet meal is now being prepared by certified culinary partner kitchens. Estimated delivery in 20–25 minutes!"}
          </p>

          {/* Dining Voucher Reward Card on Order Confirmation */}
          {confirmedTotal >= 500 && (
            <div className="mt-4 p-4 bg-gradient-to-r from-rose-50 via-pink-50 to-purple-50 border border-rose-200 rounded-2xl flex items-center justify-between gap-3 text-left w-full shadow-xs">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600 shrink-0">
                  <IconGift className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <p className="text-xs font-black text-rose-900">₹300 Dining Voucher Unlocked!</p>
                  <p className="text-[11px] font-semibold text-rose-600">Complimentary reward for ordering above ₹500</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowVoucherModal(true)}
                className="bg-rose-600 hover:bg-rose-700 text-white font-black text-xs px-3.5 py-2 rounded-xl whitespace-nowrap transition-all shadow-xs cursor-pointer active:scale-95"
              >
                View Code
              </button>
            </div>
          )}

          <div className="my-6 p-5 bg-slate-50 rounded-2xl w-full border border-slate-200 text-left text-xs sm:text-sm space-y-2">
            <div className="flex justify-between font-bold text-slate-600">
              <span>Order ID:</span>
              <span className="font-mono text-[#0A1068] font-black">{confirmedOrderNumber || "#FASOO-CONFIRMED"}</span>
            </div>
            {confirmedOtp && (
              <div className="flex justify-between font-bold text-slate-600">
                <span>Delivery OTP:</span>
                <span className="font-mono text-emerald-700 font-black tracking-widest">{confirmedOtp}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-600">
              <span>Order Mode:</span>
              <span className="text-[#0A1068] font-black">{orderType === "Pickup" ? "Self-Pickup (Takeaway)" : "Home Delivery"}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-600">
              <span>Payment Mode:</span>
              <span className="text-emerald-700 font-black">{confirmedPaymentMethod}</span>
            </div>
            <div className="flex justify-between font-bold text-slate-600 border-t border-slate-200 pt-2">
              <span>Total Paid:</span>
              <span className="font-black text-base text-[#0A1068]">₹{confirmedTotal.toLocaleString("en-IN")}</span>
            </div>
          </div>

          <div className="w-full space-y-2.5">
            <Link
              href={confirmedOrderNumber ? `/orders?order=${encodeURIComponent(confirmedOrderNumber)}` : "/orders"}
              className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-sm py-4 rounded-2xl shadow-xl transition-all text-center cursor-pointer flex items-center justify-center gap-2"
            >
              <span>View Order &amp; Track Live</span>
              <IconBike className="w-4 h-4 text-[#CCFF00]" />
              <span>→</span>
            </Link>

            <div className="text-center text-xs font-bold text-slate-500 flex items-center justify-center gap-1.5 py-1">
              <div className="w-2.5 h-2.5 border-2 border-[#0A1068] border-t-transparent rounded-full animate-spin" />
              <span>Redirecting to Live Order Tracking in 1 second...</span>
            </div>
            <Link
              href="/"
              onClick={() => {
                try {
                  localStorage.removeItem("fasoo_cart");
                  localStorage.setItem("fasoo_cart", JSON.stringify([]));
                  window.dispatchEvent(new Event("storage"));
                  window.dispatchEvent(new CustomEvent("fasoo_cart_cleared"));
                } catch { }
              }}
              className="w-full bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs py-3 rounded-xl transition-all text-center cursor-pointer block"
            >
              Back to Explore Menus
            </Link>
          </div>
        </div>

        {/* Voucher Modal in Order Confirmed State */}
        {showVoucherModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in text-center">
            <div className="bg-[#1C1F2E] text-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl border border-rose-500/30 animate-pop relative">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mb-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-7 h-7 text-rose-400">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <h3 className="text-lg font-black tracking-tight text-white">
                Dining Voucher Unlocked!
              </h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Enjoy ₹300 off your next dining experience across all partner restaurants!
              </p>
                <div className="my-4 p-3 bg-white/10 rounded-2xl border border-dashed border-rose-400/60 flex items-center justify-between gap-3">
                  <div className="text-left pl-1">
                    <span className="block text-[10px] uppercase font-black tracking-wider text-rose-300/80">Voucher Code</span>
                    <span className="font-mono text-base font-black text-rose-200 tracking-wider">
                      FASOO-DINE-300
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyVoucher}
                    className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-black text-xs cursor-pointer transition-all active:scale-95 shadow-md ${copiedVoucher
                        ? "bg-emerald-500 text-white"
                        : "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068]"
                      }`}
                    title="Copy Coupon Code"
                  >
                    {copiedVoucher ? (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 text-white">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVoucherModal(false)}
                  className="mt-3 w-full bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-3 rounded-xl transition-all cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </div>
        )}
          </div>
        );
  }

        return (
        <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col justify-between w-full max-w-full min-w-0 overflow-x-clip">
          {/* Top Header - Spans Full Width Across Desktop & Mobile */}
          <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white shadow-xl border-b border-indigo-900/30 w-full max-w-full">
            <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-3 sm:px-6 2xl:px-8 py-2.5 sm:py-3.5 min-h-[56px] sm:min-h-[72px] 2xl:min-h-[80px] flex items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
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
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-sm sm:text-lg font-black tracking-tight text-white leading-tight truncate">
                        FASOO Secure Checkout
                      </h1>
                    </div>
                    <p className="hidden sm:block text-[11px] font-semibold text-indigo-200">
                      {orderType === "Pickup"
                        ? "Self-Pickup in 15–20 mins • Direct Kitchen Counter Collection • Zero Fee"
                        : "Delivering hot in 20–30 mins • 100% Hygienic Kitchen Guarantee"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {/* Home Delivery Badge */}
                <div className="hidden sm:flex items-center gap-1.5 py-1.5 px-3 rounded-full bg-white/10 border border-white/15 text-[#CCFF00] font-black text-xs shadow-sm">
                  <IconBike className="w-4 h-4 text-[#CCFF00]" />
                  <span>Home Delivery</span>
                </div>

                <Link
                  href="/"
                  className="bg-white/10 hover:bg-white/20 text-white font-extrabold text-xs sm:text-sm py-2 px-4 rounded-full transition-all border border-white/20 hidden sm:inline-block whitespace-nowrap"
                >
                  + Add Dishes
                </Link>

                {user ? (
                  <div
                    className="bg-white/10 text-white font-bold text-xs py-1.5 px-2.5 sm:px-3 rounded-full border border-white/20 flex items-center gap-1.5 sm:gap-2"
                    title={`Logged in as ${getUserDisplayName()} (${user.email})`}
                  >
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#CCFF00] text-[#0A1068] font-black text-[10px] sm:text-xs flex items-center justify-center shrink-0">
                      {getUserInitials()}
                    </div>
                    <span className="hidden sm:inline max-w-[100px] truncate text-white">
                      {getUserDisplayName().split(" ")[0]}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal("signin")}
                    className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs py-2 px-3.5 rounded-full transition-all shadow-sm cursor-pointer whitespace-nowrap active:scale-95"
                  >
                    Sign In
                  </button>
                )}
              </div>
            </div>
          </header>

          {/* Main Content - Full Width 2-Column Desktop Grid to Eliminate Empty Space */}
          <main className="flex-1 min-w-0 w-full max-w-full mx-auto max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] px-3 sm:px-6 2xl:px-8 py-4 sm:py-8 2xl:py-10 pb-36 lg:pb-10 overflow-x-clip">
            {/* Guest Sign-In Notice Banner */}
            {!user && cartItems.length > 0 && (
              <div className="hidden lg:flex mb-6 bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141A88] text-white p-5 sm:p-6 rounded-[28px] shadow-xl border-2 border-[#CCFF00]/60 flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start sm:items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#CCFF00] text-[#0A1068] flex items-center justify-center flex-shrink-0 font-black shadow-lg">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-6 h-6">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-black text-white tracking-tight">
                        Sign In Required to Complete Your Order
                      </h3>
                      <span className="bg-[#CCFF00] text-[#0A1068] font-black text-[10px] px-2 py-0.5 rounded-full uppercase">
                        Step 1 of 2
                      </span>
                    </div>
                    <p className="text-xs text-indigo-200 font-semibold mt-1 max-w-xl leading-relaxed">
                      Your gourmet dishes are safely saved in your cart! Please sign in or create a FASOO account to choose your delivery address and confirm your order.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openAuthModal("signin", "Please sign in or create an account to confirm your delivery address and complete your gourmet order.")}
                  className="w-full sm:w-auto bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs sm:text-sm py-3 px-6 rounded-2xl shadow-xl transition-all cursor-pointer whitespace-nowrap active:scale-95 flex items-center justify-center gap-2"
                >
                  <span>Sign In to Order</span>
                  <span>→</span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">

              {/* LEFT COLUMN: Order Items, Address, Notes & Gourmet Charter (lg:col-span-7) */}
              <div className="lg:col-span-7 space-y-6">

                {/* Dining Voucher Milestone Reward Banner */}
                {itemTotal >= 600 && (
                  <div className="bg-gradient-to-r from-rose-50 via-pink-50 to-purple-50 border border-rose-200/80 rounded-[24px] p-4 flex flex-col items-stretch gap-3 shadow-xs sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-rose-500/20 text-rose-600 flex items-center justify-center font-black text-base flex-shrink-0">
                        <IconStar className="w-4 h-4 text-rose-600" />
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-black text-rose-950 flex items-center gap-1.5 flex-wrap">
                          <span>₹300 Dining Voucher Unlocked!</span>
                          <span className="bg-rose-500 text-white text-[9px] px-2 py-0.5 rounded-full uppercase font-black tracking-wide">
                            Complimentary
                          </span>
                        </h3>
                        <p className="text-[11px] text-rose-700 font-semibold mt-0.5">
                          Your order qualifies for a ₹300 dining voucher redeemable at partner restaurants.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowVoucherModal(true)}
                      className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-black text-xs px-4 py-2 rounded-xl transition-all shadow-xs cursor-pointer flex-shrink-0 active:scale-95"
                    >
                      View Details
                    </button>
                  </div>
                )}

                {/* Savings Banner */}
                {discount > 0 && (
                  <div className="bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white p-4 rounded-[24px] shadow-md flex items-center justify-between border border-emerald-400/30">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 shadow-inner">
                        <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-[#CCFF00]">
                          <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-xs sm:text-sm font-black tracking-wide">
                          You saved ₹{discount.toLocaleString("en-IN")} on this order with {appliedCoupon}!
                        </h3>
                        <p className="text-[11px] text-emerald-100 font-semibold">
                          Gourmet club pricing unlocked for your delivery address
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-white/20 px-2.5 py-1 rounded-full whitespace-nowrap">
                      Offer Active
                    </span>
                  </div>
                )}

                {/* Cart Items Card */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-4">
                  <div className="flex flex-col items-start gap-2 border-b border-purple-50 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                      <h2 className="text-sm sm:text-base font-black text-[#0A1068] uppercase tracking-wider">
                        Your Order Items ({cartItems.length})
                      </h2>
                      <span className="bg-purple-100 text-purple-800 text-xs font-black px-2.5 py-0.5 rounded-full">
                        {cartItems.reduce((acc, i) => acc + i.quantity, 0)} Total
                      </span>
                    </div>
                    <Link
                      href="/"
                      className="text-xs font-black text-indigo-700 hover:text-indigo-900 transition-colors"
                    >
                      + Add More Items
                    </Link>
                  </div>

                  {cartItems.length === 0 ? (
                    <div className="text-center py-12">
                      <p className="text-base font-bold text-slate-500">Your cart is currently empty.</p>
                      <Link
                        href="/"
                        className="mt-4 inline-block bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] px-6 py-2.5 rounded-full text-xs font-black shadow-md transition-transform hover:scale-105"
                      >
                        Browse Gourmet Kitchens
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-4 divide-y divide-slate-100">
                      {cartItems.map((item) => (
                        <div
                          key={item.id}
                          className="pt-4 first:pt-0 grid grid-cols-[4rem_minmax(0,1fr)] items-start gap-2.5 min-w-0 sm:flex sm:gap-4"
                        >
                          <div className="w-16 h-16 sm:w-20 sm:h-20 relative rounded-2xl bg-[#F7F3FD] p-1.5 flex-shrink-0 overflow-hidden border border-purple-100">
                            <Image
                              src={item.image || "/assets/food-healthy-clean.png"}
                              alt={item.name}
                              fill
                              sizes="80px"
                              className="object-contain p-1"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                              }}
                            />
                          </div>

                          <div className="flex-1 min-w-0">
                            <h3 className="font-black text-sm sm:text-base text-[#0A1068] leading-snug">
                              {item.name}
                            </h3>
                            <p className="text-xs font-semibold text-slate-500 mt-0.5">
                              {item.restaurantName}
                            </p>
                            {item.selectedOptions && item.selectedOptions.length > 0 && (
                              <p className="text-[11px] text-indigo-700 font-bold mt-1 bg-indigo-50/70 inline-block px-2 py-0.5 rounded-md">
                                {item.selectedOptions.join(", ")}
                              </p>
                            )}
                            {item.spice && item.spice !== "Medium" && (
                              <span className="text-[11px] font-extrabold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md ml-1 inline-block">
                                Spice: {item.spice}
                              </span>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              <span className="font-black text-sm text-[#0A1068]">
                                ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                              </span>
                              {item.originalPrice && (
                                <span className="text-xs font-bold text-slate-400 line-through">
                                  ₹{(item.originalPrice * item.quantity).toLocaleString("en-IN")}
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quantity Stepper (Capped at 10 units maximum) */}
                          <div className="col-start-2 justify-self-start flex items-center border border-slate-300 rounded-xl bg-slate-50 p-1 flex-shrink-0 shadow-xs sm:col-auto sm:justify-self-auto">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.id, -1)}
                              className="w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm text-[#0A1068] hover:bg-white cursor-pointer active:scale-95"
                              title="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="w-7 text-center font-black text-xs sm:text-sm text-[#0A1068]">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              disabled={item.quantity >= 10}
                              onClick={() => updateQuantity(item.id, 1)}
                              className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-sm transition-all ${item.quantity >= 10
                                  ? "text-slate-300 cursor-not-allowed bg-slate-100"
                                  : "text-[#0A1068] hover:bg-white cursor-pointer active:scale-95"
                                }`}
                              title={item.quantity >= 10 ? "Maximum limit 10 units" : "Increase quantity"}
                            >
                              +
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Delivery Address Selection Card */}
                <div id="checkout-address-section" className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3.5 scroll-mt-24">
                  <div className="flex flex-col items-start gap-2 border-b border-purple-50 pb-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center text-[#0A1068]">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                          <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                          <circle cx="12" cy="10" r="3" />
                        </svg>
                      </div>
                      <h2 className="text-xs sm:text-sm font-black text-[#0A1068] uppercase tracking-wider">
                        {orderType === "Pickup" ? "Takeaway Kitchen Hub" : "Delivery Address Destination"}
                      </h2>
                    </div>
                    {user && (
                      <Link
                        href="/profile?tab=addresses"
                        className="text-xs font-black text-indigo-700 hover:text-indigo-900 transition-colors"
                      >
                        + Manage Addresses
                      </Link>
                    )}
                  </div>

                  {orderType === "Pickup" ? (
                    <div className="p-3.5 bg-purple-50/70 border border-purple-200/60 rounded-2xl flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-sm flex-shrink-0">
                        <IconPin className="w-5 h-5 text-[#CCFF00]" />
                      </div>
                      <div>
                        <p className="text-xs font-black text-[#0A1068]">FASOO Central Gourmet Kitchen - Bandra West</p>
                        <p className="text-[11px] text-slate-500 font-semibold mt-0.5">Plot 42, Waterfield Road, Bandra West, Mumbai 400050</p>
                        <p className="text-[10px] text-emerald-700 font-bold mt-1">Ready for pickup in 15–20 mins</p>
                      </div>
                    </div>
                  ) : !user ? (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center space-y-2">
                      <p className="text-xs font-bold text-slate-600">Please sign in to choose or add your delivery address.</p>
                      <button
                        type="button"
                        onClick={() => openAuthModal("signin", "Please sign in to confirm your delivery address.")}
                        className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-4 py-2 rounded-xl cursor-pointer"
                      >
                        Sign In to Select Address
                      </button>
                    </div>
                  ) : isLoadingAddresses ? (
                    <div className="py-4 text-center text-xs font-bold text-slate-400">Loading delivery addresses...</div>
                  ) : userSavedAddresses.length === 0 ? (
                    <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50/60 rounded-2xl border-2 border-amber-300 text-center space-y-3 shadow-xs">
                      <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center text-xl font-black">
                        <IconPin className="w-6 h-6 text-amber-700" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-[#0A1068]">No Delivery Address Added</p>
                        <p className="text-xs text-amber-900 font-semibold mt-1">
                          A complete delivery address is required before you can place your food order.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={handleDetectLiveLocationOnCart}
                          disabled={isDetectingLocation}
                          className="w-full sm:w-auto bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer flex items-center justify-center gap-2 shadow-md transition-all active:scale-98 disabled:opacity-60"
                        >
                          {isDetectingLocation ? (
                            <>
                              <svg className="animate-spin h-3.5 w-3.5 text-[#CCFF00]" viewBox="0 0 24 24" fill="none">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                              </svg>
                              <span>Detecting GPS Location...</span>
                            </>
                          ) : (
                            <>
                              <IconPin className="w-4 h-4 text-[#CCFF00]" />
                              <span>Use Live Location (GPS)</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddressSaveError(null);
                            setIsAddressModalOpen(true);
                          }}
                          className="w-full sm:w-auto bg-white hover:bg-slate-50 text-[#0A1068] border border-slate-300 font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer shadow-xs transition-all"
                        >
                          + Enter Address Manually
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {userSavedAddresses.map((addr: any) => {
                          const isSelected = (selectedAddressId || userSavedAddresses[0]?.id) === addr.id;
                          return (
                            <div
                              key={addr.id}
                              onClick={() => setSelectedAddressId(addr.id)}
                              className={`p-3.5 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between ${isSelected
                                  ? "bg-purple-50/80 border-[#0A1068] ring-2 ring-[#0A1068]/20 shadow-xs"
                                  : "bg-slate-50/60 border-slate-200 hover:border-purple-300"
                                }`}
                            >
                              <div>
                                <div className="flex items-center justify-between mb-1.5">
                                  <span className="font-black text-xs uppercase text-[#0A1068] tracking-wider flex items-center gap-1.5">
                                    {addr.type === "home" ? (
                                      <IconHome className="w-3.5 h-3.5 text-[#0A1068]" />
                                    ) : addr.type === "work" ? (
                                      <IconBriefcase className="w-3.5 h-3.5 text-[#0A1068]" />
                                    ) : (
                                      <IconPin className="w-3.5 h-3.5 text-[#0A1068]" />
                                    )}
                                    <span>{addr.type}</span>
                                  </span>
                                  {isSelected && (
                                    <span className="bg-[#0A1068] text-[#CCFF00] text-[9px] font-black px-2 py-0.5 rounded-full uppercase flex items-center gap-1">
                                      <span>Deliver Here</span>
                                      <IconCheck className="w-2.5 h-2.5 text-[#CCFF00]" />
                                    </span>
                                  )}
                                </div>
                                <p className="font-black text-xs text-[#0A1068]">{addr.flat_building}</p>
                                <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{addr.area_street}</p>
                                <p className="text-[10px] text-slate-400 font-bold">{addr.city} - {addr.pincode}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setAddressSaveError(null);
                            setIsAddressModalOpen(true);
                          }}
                          className="text-xs font-black text-[#0A1068] bg-purple-50 hover:bg-purple-100 border border-purple-200 px-3 py-1.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5"
                        >
                          <span>+ Add Another Address</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDetectLiveLocationOnCart}
                          disabled={isDetectingLocation}
                          className="text-xs font-black text-indigo-700 hover:text-indigo-900 bg-white border border-slate-200 hover:border-indigo-300 px-3 py-1.5 rounded-xl cursor-pointer transition-all flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {isDetectingLocation ? (
                            <span>Detecting GPS...</span>
                          ) : (
                            <>
                              <IconPin className="w-3.5 h-3.5 text-indigo-700" />
                              <span>Use Live Location (GPS)</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Cooking Notes & Delivery Preferences Card */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3.5">
                  <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <label className="block text-xs sm:text-sm font-black text-[#0A1068] uppercase tracking-wider">
                      Cooking Instructions &amp; Delivery Notes
                    </label>
                    {isInstructionSaved && (
                      <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full flex items-center gap-1 animate-fade-in">
                        <IconCheck className="w-3 h-3 text-emerald-700" /> Instructions Saved
                      </span>
                    )}
                  </div>

                  {/* Quick Preset Tags */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {["Don't ring the bell", "Leave at door", "Keep extra napkins", "Make it less spicy"].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setSelectedInstructionTag(tag);
                          setCookingInstructions((prev) => (prev ? `${prev}, ${tag}` : tag));
                          setIsInstructionSaved(false);
                        }}
                        className={`text-[11px] font-bold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${selectedInstructionTag === tag
                            ? "bg-[#0A1068] text-white border-[#0A1068]"
                            : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                      >
                        + {tag}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (cookingInstructions.trim()) {
                        setIsInstructionSaved(true);
                      }
                    }}
                    className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:gap-3"
                  >
                    <div className="relative flex-1">
                      <input
                        type="text"
                        aria-label="Cooking instructions or delivery notes"
                        value={cookingInstructions}
                        onChange={(e) => {
                          setCookingInstructions(e.target.value);
                          setIsInstructionSaved(false);
                        }}
                        placeholder="e.g. Ring phone before arriving, less spicy, extra cutleries..."
                        className="w-full bg-slate-50 text-xs sm:text-sm font-semibold text-slate-700 p-3.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all pr-8"
                      />
                      {cookingInstructions && (
                        <button
                          type="button"
                          onClick={() => {
                            setCookingInstructions("");
                            setIsInstructionSaved(false);
                            setSelectedInstructionTag(null);
                          }}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-sm font-bold cursor-pointer"
                          title="Clear instructions"
                        >
                          ×
                        </button>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={!cookingInstructions.trim()}
                      className={`w-full sm:w-auto justify-center px-4 sm:px-5 py-3.5 rounded-xl font-black text-xs transition-all flex items-center gap-1.5 flex-shrink-0 cursor-pointer ${isInstructionSaved
                          ? "bg-emerald-600 text-white"
                          : cookingInstructions.trim()
                            ? "bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] shadow-md active:scale-95"
                            : "bg-slate-200 text-slate-400 cursor-not-allowed"
                        }`}
                    >
                      {isInstructionSaved && <IconCheck className="w-3.5 h-3.5 text-white" />}
                      <span>{isInstructionSaved ? "Saved" : "Submit"}</span>
                    </button>
                  </form>

                  {isInstructionSaved && (
                    <p className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1.5 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-200">
                      <IconCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      <span>Your instructions will be passed directly to the restaurant chef and delivery partner.</span>
                    </p>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: Coupons, Delivery Tip, Bill Details & Checkout CTA (lg:col-span-5) */}
              <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">

                {/* Coupons & Offers Section */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                    <h2 className="text-xs sm:text-sm font-black text-[#0A1068] uppercase tracking-wider">
                      Coupons &amp; Offers
                    </h2>
                    <span className="text-xs font-bold text-indigo-600">
                      {availableCoupons.length} Available
                    </span>
                  </div>

                  {/* Enter Promo or Referral Code */}
                  <div className="space-y-1.5 pt-1 pb-2 border-b border-purple-50">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customCouponInput}
                        onChange={(e) => {
                          setCustomCouponInput(e.target.value);
                          setCustomCouponError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleApplyCustomCoupon();
                          }
                        }}
                        placeholder="Enter Promo or Referral Code (e.g. FASOO150)"
                        className="flex-1 bg-slate-50 text-xs font-black text-[#0A1068] px-3.5 py-2.5 rounded-xl border border-slate-200 uppercase outline-none focus:border-[#0A1068] placeholder:normal-case placeholder:font-normal placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        disabled={!customCouponInput.trim() || isValidatingCoupon}
                        onClick={handleApplyCustomCoupon}
                        className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-4 py-2.5 rounded-xl cursor-pointer transition-all active:scale-95 shadow-xs disabled:opacity-50"
                      >
                        {isValidatingCoupon ? "Checking..." : "Apply"}
                      </button>
                    </div>
                    {customCouponError && (
                      <p className="text-[11px] font-bold text-rose-600 px-1">
                        {customCouponError}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[11px] pt-1 px-1">
                      <span className="text-slate-500 font-medium">Got a friend&apos;s code? Enter above.</span>
                      <Link
                        href="/profile?tab=rewards"
                        className="text-[#0A1068] font-black hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <span className="flex items-center gap-1.5">
                          <IconGift className="w-3.5 h-3.5 text-[#0A1068]" />
                          <span>My Referral Rewards</span>
                        </span>
                        <span>→</span>
                      </Link>
                    </div>
                  </div>

                  {/* Available / Eligible Coupons (Earned Rewards + Standard Coupons Sorted to Top) */}
                  <div className="space-y-2">
                    {availableCoupons.map((c) => {
                      const isApplied = appliedCoupon === c.code;

                      return (
                        <div
                          key={c.code}
                          className={`p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 ${
                            isApplied
                              ? "bg-emerald-50/90 border-emerald-400 shadow-xs"
                              : c.isVoucher
                              ? "bg-amber-50/70 border-amber-300 hover:bg-amber-50"
                              : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/60"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-xs font-mono tracking-wider text-[#0A1068]">
                                {c.code}
                              </span>
                              {c.isVoucher ? (
                                <span className="text-[10px] font-black uppercase bg-emerald-200 text-emerald-950 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <IconGift className="w-3 h-3 text-emerald-950" />
                                  <span>{c.benefit}</span>
                                </span>
                              ) : (
                                <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                                  {c.benefit}
                                </span>
                              )}
                              {c.isVoucher && (
                                <span className="text-[9px] font-black uppercase bg-amber-200 text-amber-900 px-1.5 py-0.5 rounded-full">
                                  Referral Reward
                                </span>
                              )}
                              {c.remainingText && c.remainingText !== "Ongoing Offer" && (
                                <span className="text-[9px] font-bold text-amber-700 bg-amber-100/90 px-2 py-0.5 rounded-full border border-amber-200">
                                  {c.remainingText}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] font-semibold text-slate-500 mt-0.5 truncate">
                              {c.label}
                            </p>
                          </div>

                          {isApplied ? (
                            <button
                              type="button"
                              onClick={() => {
                                setAppliedCoupon(null);
                                setCustomCouponInput("");
                              }}
                              className="text-xs font-black px-3.5 py-1.5 rounded-xl bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 transition-all cursor-pointer flex-shrink-0"
                            >
                              Remove
                            </button>
                          ) : c.minOrder && itemTotal < c.minOrder ? (
                            <button
                              type="button"
                              onClick={() => handleApplyCouponCode(c.code)}
                              className="text-[10.5px] font-black px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-amber-50 text-slate-600 hover:text-amber-700 border border-slate-200 hover:border-amber-200 transition-all cursor-pointer flex-shrink-0"
                              title={`Requires minimum order of ₹${c.minOrder}`}
                            >
                              +Add ₹{c.minOrder - itemTotal}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isValidatingCoupon}
                              onClick={() => handleApplyCouponCode(c.code)}
                              className="text-xs font-black px-3.5 py-1.5 rounded-xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] transition-all cursor-pointer active:scale-95 shadow-xs flex-shrink-0 disabled:opacity-50"
                            >
                              {isValidatingCoupon && customCouponInput === c.code ? "Checking..." : "Apply"}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Redeemed / Used Coupons Section (Sorted to Bottom) */}
                  {redeemedCoupons.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">
                        Already Redeemed ({redeemedCoupons.length})
                      </div>
                      <div className="space-y-1.5 opacity-60">
                        {redeemedCoupons.map((c) => (
                          <div
                            key={c.code}
                            className="p-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-black text-xs font-mono tracking-wider text-slate-400 line-through">
                                  {c.code}
                                </span>
                                <span className="text-[9px] font-black uppercase bg-red-100 text-red-700 px-2 py-0.5 rounded-full">
                                  Redeemed
                                </span>
                              </div>
                              <p className="text-[10.5px] font-semibold text-slate-400 mt-0.5 truncate">
                                Already used on a previous order
                              </p>
                            </div>
                            <span className="text-xs font-black px-3 py-1 rounded-xl bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed flex-shrink-0">
                              Used
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Delivery Partner Tip Selector */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs sm:text-sm font-black text-[#0A1068] uppercase tracking-wider">
                        Tip Your Delivery Partner
                      </h3>
                      <p className="text-[11px] font-medium text-slate-500">
                        100% of the tip goes directly to your delivery partner
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4 text-indigo-700">
                        <circle cx="18.5" cy="17.5" r="3.5" />
                        <circle cx="5.5" cy="17.5" r="3.5" />
                        <circle cx="15" cy="5" r="1" />
                        <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
                      </svg>
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2 pt-1">
                    {[0, 20, 30, 50].map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          setSelectedTip(amount);
                          setIsCustomTipOpen(false);
                          setCustomTipError(null);
                        }}
                        className={`py-2 px-1 rounded-xl font-black text-xs transition-all cursor-pointer active:scale-95 text-center ${selectedTip === amount && !isCustomTipOpen
                            ? "bg-[#0A1068] text-[#CCFF00] shadow-sm"
                            : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                          }`}
                      >
                        {amount === 0 ? "No Tip" : `₹${amount}`}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setIsCustomTipOpen((prev) => !prev);
                        setCustomTipError(null);
                      }}
                      className={`py-2 px-1 rounded-xl font-black text-xs transition-all cursor-pointer active:scale-95 text-center ${isCustomTipOpen || (selectedTip > 0 && ![20, 30, 50].includes(selectedTip))
                          ? "bg-[#0A1068] text-[#CCFF00] shadow-sm"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                        }`}
                    >
                      Custom
                    </button>
                  </div>

                  {isCustomTipOpen && (
                    <div className="pt-2 space-y-2 animate-fade-in border-t border-purple-50">
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-black text-slate-500">
                            ₹
                          </span>
                          <input
                            type="number"
                            aria-label="Enter tip amount in rupees"
                            min="1"
                            max="1000"
                            value={customTipInput}
                            onChange={(e) => {
                              const val = e.target.value;
                              setCustomTipInput(val);
                              const num = Number(val);
                              if (num > 1000) {
                                setCustomTipError("Can't give more than ₹1,000 — this is the maximum allowable tip.");
                              } else {
                                setCustomTipError(null);
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                const num = Number(customTipInput);
                                if (isNaN(num) || num <= 0) {
                                  setCustomTipError("Please enter a valid tip amount above ₹0.");
                                  return;
                                }
                                if (num > 1000) {
                                  setCustomTipError("Can't give more than ₹1,000 — this is the maximum allowable tip.");
                                  return;
                                }
                                setSelectedTip(num);
                                setCustomTipError(null);
                              }
                            }}
                            placeholder="Enter tip (max ₹1,000)"
                            className="w-full bg-slate-50 text-xs sm:text-sm font-black text-[#0A1068] pl-8 pr-3.5 py-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const num = Number(customTipInput);
                            if (isNaN(num) || num <= 0) {
                              setCustomTipError("Please enter a valid tip amount above ₹0.");
                              return;
                            }
                            if (num > 1000) {
                              setCustomTipError("Can't give more than ₹1,000 — this is the maximum allowable tip.");
                              return;
                            }
                            setSelectedTip(num);
                            setCustomTipError(null);
                          }}
                          className="px-4 py-2.5 rounded-xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs transition-all cursor-pointer active:scale-95 flex-shrink-0"
                        >
                          Apply Tip
                        </button>
                      </div>

                      {customTipError && (
                        <div className="text-[11px] font-bold text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-xl flex items-center gap-1.5">
                          <IconAlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>{customTipError}</span>
                        </div>
                      )}

                      {selectedTip > 0 && selectedTip <= 1000 && !customTipError && (
                        <p className="text-[11px] font-bold text-emerald-700 bg-emerald-50 p-2 rounded-xl border border-emerald-200 flex items-center gap-1.5">
                          <IconCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                          <span>Custom tip of ₹{selectedTip} added for your delivery partner!</span>
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Payment Method Selection Card */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3">
                  <div className="flex items-center justify-between border-b border-purple-50 pb-3">
                    <div>
                      <h2 className="text-xs sm:text-sm font-black text-[#0A1068] uppercase tracking-wider">
                        Select Payment Method
                      </h2>
                      <p className="text-[11px] font-semibold text-slate-500">
                        Trial sandbox &amp; live methods available
                      </p>
                    </div>
                    <span className="text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                      100% Secure
                    </span>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    {/* 1. Cards & NetBanking (Razorpay) */}
                    <div
                      onClick={() => setPaymentMethod("razorpay")}
                      className={`p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                        paymentMethod === "razorpay"
                          ? "bg-purple-50/80 border-[#0A1068] shadow-xs"
                          : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/60"
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="razorpay"
                        checked={paymentMethod === "razorpay"}
                        onChange={() => setPaymentMethod("razorpay")}
                        className="mt-1 accent-[#0A1068] cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          <span className="font-black text-xs text-[#0A1068] flex items-center gap-1.5">
                            <IconCreditCard className="w-4 h-4 text-indigo-700 shrink-0" />
                            <span>Razorpay Online Gateway (Cards, NetBanking, Wallets)</span>
                          </span>
                          <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                            100% Encrypted
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                          Official Razorpay Gateway with Secure Card Checkout, NetBanking &amp; Instant Verification
                        </p>
                      </div>
                    </div>

                    {/* 3. Cash on Delivery (COD) */}
                    <div
                      onClick={() => setPaymentMethod("cod")}
                      className={`p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 cursor-pointer ${
                        paymentMethod === "cod"
                          ? "bg-purple-50/80 border-[#0A1068] shadow-xs"
                          : "bg-slate-50/70 border-slate-200 hover:bg-slate-100/60"
                        }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={() => setPaymentMethod("cod")}
                        className="mt-1 accent-[#0A1068] cursor-pointer"
                      />
                      <div className="flex-1">
                        <div className="flex items-center justify-between flex-wrap gap-1">
                          <span className="font-black text-xs text-[#0A1068] flex items-center gap-1.5">
                            <IconBanknote className="w-4 h-4 text-emerald-700 shrink-0" />
                            <span>Cash on Delivery (COD)</span>
                          </span>
                          <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md">
                            Zero Extra Fee
                          </span>
                        </div>
                        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
                          Pay cash or UPI to delivery rider at your doorstep upon handover
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bill Details Breakdown */}
                <div className="bg-white rounded-[28px] p-5 sm:p-6 shadow-sm border border-purple-100 space-y-3 text-xs sm:text-sm font-semibold text-slate-600">
                  <h2 className="text-sm sm:text-base font-black text-[#0A1068] uppercase tracking-wider border-b border-purple-50 pb-3">
                    Bill Details
                  </h2>

                  <div className="flex justify-between">
                    <span>Item Total ({cartItems.reduce((acc, i) => acc + i.quantity, 0)} items)</span>
                    <span className="font-bold text-[#0A1068]">₹{itemTotal.toLocaleString("en-IN")}</span>
                  </div>

                  {appliedCoupon && (
                    <div className="flex justify-between items-center text-emerald-700 font-bold bg-emerald-50/80 px-3 py-2 rounded-xl border border-emerald-200">
                      <span className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-md">
                          {appliedCoupon}
                        </span>
                        <span>Coupon Savings</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCoupon(null);
                            setCustomCouponInput("");
                            setCustomCouponError(null);
                          }}
                          className="text-[11px] font-black text-rose-600 hover:text-rose-700 underline ml-1 cursor-pointer"
                          aria-label="Remove applied coupon"
                        >
                          (Remove)
                        </button>
                      </span>
                      <span className="font-black text-emerald-700">
                        {appliedCoupon === "FREEDEL"
                          ? isFreeDelivery ? "- ₹35" : "Min order ₹399"
                          : (discount > 0 ? `- ₹${discount.toLocaleString("en-IN")}` : "Order min not met")}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between">
                    <span>{orderType === "Pickup" ? "Self-Pickup Fee" : "Delivery Partner Fee"}</span>
                    <span className={deliveryFee === 0 ? "text-emerald-600 font-bold" : "text-[#0A1068] font-bold"}>
                      {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span>Platform Convenience Fee</span>
                    <span className="font-bold text-[#0A1068]">₹{platformFee}</span>
                  </div>

                  <div className="flex justify-between">
                    <span>Govt Taxes &amp; Restaurant Charges (GST 5%)</span>
                    <span className="font-bold text-[#0A1068]">₹{taxes.toLocaleString("en-IN")}</span>
                  </div>

                  {selectedTip > 0 && (
                    <div className="flex justify-between text-indigo-700 font-bold">
                      <span>Delivery Partner Tip</span>
                      <span>₹{selectedTip.toLocaleString("en-IN")}</span>
                    </div>
                  )}

                  <div className="border-t border-slate-200 pt-3 flex justify-between text-base sm:text-lg font-black text-[#0A1068]">
                    <span>To Pay</span>
                    <span className="text-xl sm:text-2xl text-[#0A1068]">₹{finalTotal.toLocaleString("en-IN")}</span>
                  </div>

                  {/* Feedback / Sign In Error Notice */}
                  {orderError && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold flex items-start gap-2.5 animate-shake">
                      <IconAlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="flex-1 leading-snug">
                        <p>{orderError}</p>
                        {!user && (
                          <button
                            type="button"
                            onClick={() => openAuthModal("signin", "Please sign in or create an account to confirm your delivery address and complete your gourmet order.")}
                            className="mt-1 text-indigo-700 hover:underline font-black cursor-pointer inline-block"
                          >
                            Sign in now to proceed →
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Desktop Place Order Button */}
                  <button
                    type="button"
                    disabled={cartItems.length === 0 || isPlacingOrder}
                    onClick={handlePlaceOrder}
                    className={`hidden lg:flex w-full mt-4 font-black text-base py-4 rounded-2xl shadow-xl items-center justify-center gap-2 transition-all ${cartItems.length === 0
                        ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none"
                        : !user
                          ? "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] cursor-pointer hover:scale-[1.01] active:scale-98 border-2 border-[#0A1068]"
                          : "bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] cursor-pointer hover:scale-[1.02] active:scale-98"
                      }`}
                  >
                    {cartItems.length === 0 ? (
                      <span>Cart is Empty</span>
                    ) : isPlacingOrder ? (
                      <span className="flex items-center gap-2">
                        <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        <span>Placing Gourmet Order...</span>
                      </span>
                    ) : !user ? (
                      <>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                        <span>Sign In to Place Order (₹{finalTotal.toLocaleString("en-IN")})</span>
                        <span>→</span>
                      </>
                    ) : (
                      <>
                        <span>{orderType === "Pickup" ? "Confirm & Place Pickup Order" : paymentMethod === "cod" ? "Place Cash on Delivery Order" : "Proceed to Pay with Razorpay"} (₹{finalTotal.toLocaleString("en-IN")})</span>
                        <span>→</span>
                      </>
                    )}
                  </button>
                </div>

              </div>

            </div>
          </main>

          {/* Checkout Page Footer - Desktop Only to Prevent Redundant Gap Behind Mobile Checkout Bar */}
          <footer className="hidden lg:block mt-auto bg-[#0A1068] text-white py-8 px-6 2xl:px-8 border-t-2 border-[#CCFF00]">
            <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-semibold text-indigo-300">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-base">
                  <BrandLogo markOnly decorative className="h-full w-full" />
                </div>
                <div>
                  <span className="font-black text-white text-sm">FASOO GOURMET</span> • Verified Partner Kitchens &amp; Express Hygiene Handover
                </div>
              </div>
              <div className="flex items-center gap-6">
                <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
                <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
                <Link href="/security" className="hover:text-white transition-colors">Security</Link>
              </div>
              <div>
                © {new Date().getFullYear()} FASOO Food Technologies Pvt Ltd.
              </div>
            </div>
          </footer>

          {/* Sticky Bottom Order Bar for Mobile View */}
          {cartItems.length > 0 && (
            <footer className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-purple-100 p-3 sm:p-4 shadow-2xl lg:hidden">
              <div className="max-w-md mx-auto flex items-center justify-between gap-3">
                <div className="shrink-0">
                  <div className="text-[10px] font-black uppercase text-slate-400">Total to Pay</div>
                  <div className="text-lg sm:text-xl font-black text-[#0A1068]">₹{finalTotal.toLocaleString("en-IN")}</div>
                </div>

                <button
                  type="button"
                  disabled={isPlacingOrder}
                  onClick={handlePlaceOrder}
                  className={`flex-1 font-black text-xs sm:text-sm py-3 sm:py-3.5 px-3 sm:px-6 rounded-2xl shadow-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-98 ${!user
                      ? "bg-[#CCFF00] text-[#0A1068] border-2 border-[#0A1068]"
                      : "bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00]"
                    }`}
                >
                  {isPlacingOrder ? (
                    <span>Placing...</span>
                  ) : !user ? (
                    <span>Sign In to Order (₹{finalTotal.toLocaleString("en-IN")}) →</span>
                  ) : (
                    <span>{paymentMethod === "cod" ? "Place COD" : "Pay with Razorpay"} (₹{finalTotal.toLocaleString("en-IN")}) →</span>
                  )}
                </button>
              </div>
            </footer>
          )}

          {/* Dining Voucher Unlocked Modal */}
          {showVoucherModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
              <div className="bg-[#1C1F2E] text-white rounded-[32px] p-6 max-w-sm w-full shadow-2xl border border-rose-500/30 text-center animate-pop relative">
                <div className="w-14 h-14 mx-auto rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mb-3">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-7 h-7 text-rose-400">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>
                <h3 className="text-lg font-black tracking-tight text-white">
                  Dining Voucher Unlocked!
                </h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                  Congratulations! You have received a complimentary FASOO Dining voucher worth ₹300 valid across all gourmet kitchens!
                </p>
                  <div className="my-4 p-3 bg-white/10 rounded-2xl border border-dashed border-rose-400/60 flex items-center justify-between gap-3">
                    <div className="text-left pl-1">
                      <span className="block text-[10px] uppercase font-black tracking-wider text-rose-300/80">Voucher Code</span>
                      <span className="font-mono text-base font-black text-rose-200 tracking-wider">
                        FASOO-DINE-300
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyVoucher}
                      className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl font-black text-xs cursor-pointer transition-all active:scale-95 shadow-md ${copiedVoucher
                          ? "bg-emerald-500 text-white"
                          : "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068]"
                        }`}
                      title="Copy Coupon Code"
                    >
                      {copiedVoucher ? (
                        <>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-4 h-4 text-white">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                          </svg>
                          <span>Copy Code</span>
                        </>
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVoucherModal(false)}
                    className="mt-3 w-full bg-rose-600 hover:bg-rose-700 text-white font-black text-xs py-3 rounded-xl transition-all cursor-pointer"
                  >
                    Got It
                  </button>
                </div>
              </div>
      )}

      {/* Interactive Delivery Address & GPS Location Modal */}
      {isAddressModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddressModalOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-address-modal-title"
            tabIndex={-1}
            className="bg-white rounded-[32px] w-full max-w-lg overflow-hidden shadow-2xl border border-purple-100 animate-scale-up text-[#0A1068] focus:outline-none max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white flex items-center justify-between">
              <div>
                <h2 id="cart-address-modal-title" className="text-base font-black text-white flex items-center gap-2">
                  <IconPin className="w-5 h-5 text-[#CCFF00]" />
                  <span>Set Delivery Address</span>
                </h2>
                <p className="text-xs text-indigo-200 font-semibold mt-0.5">
                  Required so our kitchen &amp; delivery partner can reach you
                </p>
              </div>
              <button
                type="button"
                aria-label="Close address modal"
                onClick={() => setIsAddressModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Body Form */}
            <form onSubmit={handleSaveAddressOnCart} className="p-5 sm:p-6 overflow-y-auto space-y-4">
              {/* 1-Tap GPS Button */}
              <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-black text-[#0A1068]">Quick Auto-Detect via GPS</div>
                  <div className="text-[11px] text-slate-500 font-medium">Find your area, then confirm your address</div>
                </div>
                <button
                  type="button"
                  onClick={handleDetectLiveLocationOnCart}
                  disabled={isDetectingLocation}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-3.5 py-2 rounded-xl cursor-pointer flex-shrink-0 flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-60"
                >
                  {isDetectingLocation ? (
                    <span>Detecting...</span>
                  ) : (
                    <>
                      <IconPin className="w-3.5 h-3.5 text-[#CCFF00]" />
                      <span>Fetch GPS</span>
                    </>
                  )}
                </button>
              </div>

              <LocationAttribution />

              {/* Quick Locality Auto-Completion & Geolocation Pinning */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider">
                  Quick Locality Auto-Complete (1-Tap Pin)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { name: "Bandra West", pincode: "400050", lat: 19.0596, lng: 72.8295 },
                    { name: "Khar West", pincode: "400052", lat: 19.0700, lng: 72.8340 },
                    { name: "Santacruz West", pincode: "400054", lat: 19.0800, lng: 72.8400 },
                    { name: "Juhu", pincode: "400049", lat: 19.1075, lng: 72.8263 },
                    { name: "Andheri West", pincode: "400053", lat: 19.1363, lng: 72.8277 },
                    { name: "BKC", pincode: "400051", lat: 19.0657, lng: 72.8687 },
                  ].map((loc) => (
                    <button
                      key={loc.name}
                      type="button"
                      onClick={() => {
                        setAddressForm((prev) => ({
                          ...prev,
                          area_street: prev.area_street ? `${prev.area_street}, ${loc.name}` : loc.name,
                          city: "Mumbai",
                          pincode: loc.pincode,
                          latitude: loc.lat,
                          longitude: loc.lng,
                        }));
                      }}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-[#0A1068] hover:text-[#CCFF00] text-[#0A1068] text-[11px] font-extrabold transition-all border border-indigo-100 cursor-pointer"
                    >
                      + {loc.name}
                    </button>
                  ))}
                </div>
                {addressForm.latitude && addressForm.longitude ? (
                  <div className="mt-1.5 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-[11px] text-emerald-800 font-bold">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      <span>GPS Pin: {Number(addressForm.latitude).toFixed(4)}° N, {Number(addressForm.longitude).toFixed(4)}° E</span>
                    </span>
                    <span className="text-[9.5px] uppercase font-black bg-emerald-200 text-emerald-900 px-1.5 py-0.5 rounded-md">
                      Pinned
                    </span>
                  </div>
                ) : null}
              </div>

              {addressSaveError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-bold flex items-start gap-2">
                  <IconAlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{addressSaveError}</span>
                </div>
              )}

              {/* Tag Selector */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-400 tracking-wider mb-1.5">
                  Address Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["home", "work", "other"] as const).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setAddressForm((prev) => ({ ...prev, type: tag }))}
                      className={`py-2 px-3 rounded-xl border text-xs font-black capitalize flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        addressForm.type === tag
                          ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068] shadow-xs"
                          : "bg-slate-50 text-slate-600 border-slate-200 hover:border-purple-300"
                      }`}
                    >
                      {tag === "home" ? (
                        <IconHome className="w-3.5 h-3.5" />
                      ) : tag === "work" ? (
                        <IconBriefcase className="w-3.5 h-3.5" />
                      ) : (
                        <IconPin className="w-3.5 h-3.5" />
                      )}
                      <span>{tag}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Flat / Building */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-1">
                  House / Flat / Floor / Building <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.flat_building}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, flat_building: e.target.value }))}
                  placeholder="e.g. Flat 402, Sea Green Apartments"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0A1068] text-xs font-bold text-[#0A1068] outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Street / Area */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-1">
                  Street / Area / Locality <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={addressForm.area_street}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, area_street: e.target.value }))}
                  placeholder="e.g. Waterfield Road, Bandra West"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0A1068] text-xs font-bold text-[#0A1068] outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              {/* Landmark */}
              <div>
                <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={addressForm.landmark}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, landmark: e.target.value }))}
                  placeholder="e.g. Near Mehboob Studio"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0A1068] text-xs font-bold text-[#0A1068] outline-none transition-all placeholder:text-slate-400"
                />
              </div>

              {/* City & Pincode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-1">
                    City <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g. Mumbai"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0A1068] text-xs font-bold text-[#0A1068] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-1">
                    Pincode <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={10}
                    value={addressForm.pincode}
                    onChange={(e) => setAddressForm((prev) => ({ ...prev, pincode: e.target.value }))}
                    placeholder="e.g. 400050"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#0A1068] text-xs font-bold text-[#0A1068] outline-none transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Set as default */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={addressForm.is_default}
                  onChange={(e) => setAddressForm((prev) => ({ ...prev, is_default: e.target.checked }))}
                  className="w-4 h-4 rounded text-[#0A1068] accent-[#0A1068]"
                />
                <span className="text-xs font-bold text-slate-700">Set as my default delivery address</span>
              </label>

              {/* Submit Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-black text-xs cursor-pointer transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingAddress}
                  className="px-5 py-2.5 rounded-xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs cursor-pointer shadow-lg transition-all active:scale-98 flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isSavingAddress ? (
                    <>
                      <svg className="animate-spin h-3.5 w-3.5 text-[#CCFF00]" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                      </svg>
                      <span>Saving Address...</span>
                    </>
                  ) : (
                    <span>Save &amp; Deliver Here</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal for UPI QR & Sandbox Card */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        amount={finalTotal}
        orderNumber={confirmedOrderNumber || `FASOO-${Math.floor(100000 + Math.random() * 900000)}`}
        mode={paymentModalMode}
        userName={user?.user_metadata?.full_name || (user?.email ? user.email.split("@")[0] : "FASOO Gourmet")}
        userEmail={user?.email || "guest@fasoofood.com"}
        onSuccess={async (details) => {
          await placeFinalOrder(details);
        }}
      />
    </div>
  );
}
