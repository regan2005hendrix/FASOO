"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import Image from "next/image";
import { detectDeliveryLocation } from "@/lib/location/live-location";
import { LocationAttribution } from "@/components/LocationAttribution";
import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { createClient } from "@/lib/supabase/client";
import { useFocusTrap } from "@/lib/useFocusTrap";
import dynamic from "next/dynamic";
import { BannerCarousel } from "@/components/banner/BannerCarousel";
const HomeChatbot = dynamic(
  () => import("@/components/chat/HomeChatbot").then((mod) => mod.HomeChatbot),
  { ssr: false }
);
import type { ChatbotDishInput, ChatbotOrderSummary } from "@/lib/chatbot/fasooChatEngine";

const ReferralModal = dynamic(
  () => import("@/components/referrals/ReferralModal").then((mod) => mod.ReferralModal),
  { ssr: false }
);

const HomepageVideoBanner = dynamic(
  () => import("@/components/banner/HomepageVideoBanner").then((mod) => mod.HomepageVideoBanner),
  { ssr: false }
);
import type { HomepageVideo } from "@/lib/homepageVideo";
import type { SanityBannerSlide } from "@/app/api/banners/route";
import type { HomeSectionConfig } from "@/app/api/layout/route";
import type { SanityDishItem } from "@/app/api/dishes/route";
import type { SanityCoupon } from "@/app/api/coupons/route";
import { DEFAULT_BANNER, DEFAULT_COUPONS, DEFAULT_HOME_SECTIONS } from "@/lib/cms-defaults";
import { FoodPriceOverride } from "@/app/api/prices/route";
import {
  slugify,
  getCategorySlug,
  getRestaurantSlug,
  getDishSlug,
  matchCategorySlug,
  matchRestaurantSlug,
  matchDishSlug,
} from "@/lib/slugs";

// =============================================================================
// BESPOKE SVG ICONS (100% EMOJI-FREE DESIGN SYSTEM)
// =============================================================================

function IconEdit({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function IconSearch({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function IconPin({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path fillRule="evenodd" d="M11.54 22.351A24.25 24.25 0 0112 22.5c.166 0 .332-.05.46-.149 2.167-1.674 7.54-6.326 7.54-12.351C20 4.477 16.418 1 12 1S4 4.477 4 10c0 6.025 5.373 10.677 7.54 12.351zM12 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
    </svg>
  );
}

function IconDeliveryBike({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="18.5" cy="17.5" r="3.5" />
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="15" cy="5" r="1.5" />
      <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
    </svg>
  );
}

function IconBag({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z" />
      <line x1="3" y1="6" x2="21" y2="6" />
      <path d="M16 10a4 4 0 01-8 0" />
    </svg>
  );
}

function IconCart({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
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

function IconBike({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="5.5" cy="17.5" r="3.5" />
      <circle cx="18.5" cy="17.5" r="3.5" />
      <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h3" />
    </svg>
  );
}

function IconHeart({ className = "w-4 h-4", filled = false }: { className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
    </svg>
  );
}

function IconStar({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
  );
}

function IconLeaf({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M11 20A7 7 0 019.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
      <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
    </svg>
  );
}

function IconEgg({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22C6.5 22 4 17 4 11.5 4 6 7.5 2 12 2s8 4 8 9.5c0 5.5-2.5 10.5-8 10.5z" />
    </svg>
  );
}

function IconClock({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function IconTicket({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M2 9a3 3 0 010 6v2a2 2 0 002 2h16a2 2 0 002-2v-2a3 3 0 010-6V7a2 2 0 00-2-2H4a2 2 0 00-2 2z" />
      <line x1="12" y1="5" x2="12" y2="19" strokeDasharray="2 2" />
    </svg>
  );
}

function IconTag({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}

function IconCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconClose({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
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

const GOURMET_AVATARS = [
  { id: "chef", label: "Executive Chef", url: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=150&auto=format&fit=crop&q=80" },
  { id: "pizza", label: "Sourdough Master", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=150&auto=format&fit=crop&q=80" },
  { id: "burger", label: "Burger Artisan", url: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=150&auto=format&fit=crop&q=80" },
  { id: "noodles", label: "Ramen Sensei", url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=150&auto=format&fit=crop&q=80" },
  { id: "taco", label: "Taco Legend", url: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?w=150&auto=format&fit=crop&q=80" },
  { id: "coffee", label: "Master Barista", url: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=150&auto=format&fit=crop&q=80" },
];

function IconArrowRight({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function IconArrowLeft({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <polyline points="12 19 5 12 12 5" />
    </svg>
  );
}

function IconShield({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

function IconLightning({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

function IconChat({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  );
}

function IconFlame({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M12 23c-4.4 0-8-3.6-8-8 0-4 3-7.5 5.5-10.5.5-.6 1.5-.4 1.8.3.5 1.3 1.2 2.7 2.2 3.7.3.3.8.3 1 .1 1.5-1.5 2.5-3.5 2.5-5.6 0-.6.7-1 1.2-.6 2.5 2 4.8 5.7 4.8 10.6 0 5.5-4.5 10-11 10z" />
    </svg>
  );
}

function IconDesktop({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
      <line x1="8" y1="21" x2="16" y2="21" />
      <line x1="12" y1="17" x2="12" y2="21" />
    </svg>
  );
}

function IconMobile({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

function IconHome({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  );
}

function IconBriefcase({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
      <path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16" />
    </svg>
  );
}

function IconCompass({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  );
}

function IconStore({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M3 3h18v4H3z" />
      <path d="M3 7l2 14h14l2-14" />
      <path d="M9 11v6" />
      <path d="M15 11v6" />
    </svg>
  );
}

function Sparks({ color = "#CCFF00", className = "w-4 h-4" }: { color?: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" fill={color} />
    </svg>
  );
}

// =============================================================================
// DATA TYPES & DATASETS
// =============================================================================

export interface FoodOption {
  name: string;
  extraPrice: number;
}

export interface FoodItem {
  id: string;
  name: string;
  dishTitle?: string;
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  price: number;
  originalPrice?: number;
  stockCount?: number;
  rating: string;
  ratingCount: string;
  timing: string;
  pickupTiming?: string;
  deliveryFee?: string;
  discountBadge?: string;
  hasOffer?: boolean;
  tagType?: "popular" | "bestseller" | "chef";
  tagLabel?: string;
  image: string;
  mobileImage?: string;
  videoUrl?: string;
  mobileVideoUrl?: string;
  isVeg: boolean;
  hasEgg?: boolean;
  description: string;
  ingredients: string[];
  options?: FoodOption[];
  menuItems?: FoodItem[];
}

const dishSpecificImageById: Record<string, string> = {
  "smash-house-1": "/assets/dish-peri-peri-fries.webp",
  "cold-bar-thumbs-up": "/assets/dish-chilled-cola.webp",
  "foodItem-cold-bar-thumbs-up": "/assets/dish-chilled-cola.webp",
};

const dishSpecificImageByTitle: Record<string, string> = {
  "peri-peri-loaded-saucy-fries": "/assets/dish-peri-peri-fries.webp",
  "saucy-fries": "/assets/dish-peri-peri-fries.webp",
  "thums-up-coke": "/assets/dish-chilled-cola.webp",
  "thums-up-coke-chilled": "/assets/dish-chilled-cola.webp",
  "garlic-herb-sourdough-focaccia": "/assets/dish-focaccia.webp",
  "spicy-pepperoni-jalapeno-sourdough": "/assets/dish-pepperoni-pizza.webp",
  "royal-makhani-paneer-butter-kulcha": "/assets/dish-paneer-curry.webp",
  "royal-makhani-paneer-butter-naan": "/assets/dish-paneer-curry.webp",
  "dal-makhani-charcoal-slow-cooked": "/assets/dish-dal-makhani.webp",
  "dum-gosht-biryani-with-mirchi-salan": "/assets/food-biryani-clean.webp",
  "crispy-paneer-jalapeno-burger": "/assets/dish-paneer-burger.webp",
  "signature-wok-tossed-asian-noodles": "/assets/dish-chicken-chow-mein.webp",
  "steamed-edamame-truffle-dim-sum-6-pcs": "/assets/dish-dim-sum.webp",
  "spicy-teriyaki-glazed-chicken-noodles": "/assets/dish-nori-clean.png",
  "mediterranean-quinoa-avocado-power-bowl": "/assets/food-healthy-clean.png",
  "mediterranean-quinoa-crunch-salad-bowl": "/assets/food-healthy-clean.png",
  "avocado-roasted-chickpea-power-bowl": "/assets/dish-quinoa-bowl.webp",
  "artisanal-strawberry-glazed-cheesecake": "/assets/dish-strawberry-cheesecake.webp",
  "strawberry-glazed-cheesecake": "/assets/dish-strawberry-cheesecake.webp",
  "warm-belgian-dark-chocolate-lava-cake": "/assets/dish-lava-cake.webp",
  "handcrafted-spaghetti-pomodoro-basil": "/assets/dish-spaghetti-pomodoro.webp",
  "creamy-truffle-fettuccine-alfredo": "/assets/dish-fettuccine.webp",
  "fiery-penne-all-arrabbiata": "/assets/dish-arrabbiata.webp",
  "shahi-dum-gosht-biryani": "/assets/food-biryani-clean.webp",
  "awadhi-dum-gosht-biryani": "/assets/food-indian-clean.png",
  "royal-paneer-subz-dum-biryani": "/assets/food-indian-clean.png",
  "fresh-alphonso-mango-smoothie": "/assets/dish-mango-smoothie.webp",
  "zesty-mint-lime-mojito-cooler": "/assets/food-colddrinks-clean.webp",
  "roasted-hazelnut-iced-cold-brew": "/assets/dish-cold-brew.webp",
};

function getDishImageSource(
  dish: {
    id?: string;
    dishId?: string;
    dishTitle?: string;
    name?: string;
    mobileImageUrl?: string;
    mobileImage?: string;
    imageUrl?: string;
    image?: string;
  },
  mobile = false,
) {
  const idImage = (dish.id && dishSpecificImageById[dish.id]) || (dish.dishId && dishSpecificImageById[dish.dishId]);
  const title = (dish.dishTitle || dish.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const titleImage = dishSpecificImageByTitle[title.replace(/-+$/g, "")];

  // Known dish photos take priority over restaurant-level Sanity images. This
  // keeps product identity correct even when the CMS record reuses a cover photo.
  if (idImage || titleImage) return idImage || titleImage;

  return (mobile && (dish.mobileImageUrl || dish.mobileImage)) || dish.imageUrl || dish.image || "/assets/food-pizza-clean.png";
}

export interface Category {
  id: string;
  label: string;
  image: string;
  mobileImage?: string;
  count: string;
  foodItem: FoodItem;
}

export interface LocationItem {
  id: string;
  name: string;
  shortName: string;
  city: string;
  pincode: string;
  eta: string;
  distance: string;
  lat: number;
  lng: number;
}

export interface Coupon {
  code: string;
  title: string;
  description: string;
  discountType: "percent" | "flat" | "free_delivery";
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  remainingText?: string;
  badgeText?: string;
  isExpired?: boolean;
}

export interface CartItem {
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

// Restaurants Dataset
const allRestaurants: FoodItem[] = [
  {
    id: "nori-noodles",
    name: "Nori & Noodles",
    restaurantId: "nori-noodles",
    restaurantName: "Nori & Noodles",
    cuisine: "Asian",
    price: 260,
    originalPrice: 320,
    rating: "4.6",
    ratingCount: "3K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    deliveryFee: "₹0 delivery",
    hasOffer: false,
    tagType: "popular",
    tagLabel: "Popular near you",
    image: "/assets/restaurants/architecture-v2/nori-noodles-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/nori-noodles-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Contemporary Tokyo craft ramen & dim sum bar serving hand-pulled noodles and slow-simmered rich broths.",
    ingredients: ["Fresh hand-pulled noodles", "Toasted sesame oil", "Crisp bok choy", "Roasted nori sheets", "Garlic chili crisp"],
  },
  {
    id: "si-nonnas",
    name: "Si Nonna's",
    restaurantId: "si-nonnas",
    restaurantName: "Si Nonna's",
    cuisine: "Pizza",
    price: 380,
    originalPrice: 480,
    rating: "4.7",
    ratingCount: "2K+",
    timing: "30–40 min",
    pickupTiming: "20–25 min",
    discountBadge: "20% off",
    hasOffer: true,
    image: "/assets/restaurants/architecture-v2/si-nonnas-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/si-nonnas-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Authentic artisanal Neapolitan pizzeria crafting 48-hour fermented sourdough crusts in traditional stone ovens.",
    ingredients: ["48h fermented sourdough", "San Marzano D.O.P. tomatoes", "Fior di latte mozzarella", "Cold-pressed olive oil", "Organic basil"],
  },
  {
    id: "curry-leaf",
    name: "Curry Leaf & Co.",
    restaurantId: "curry-leaf",
    restaurantName: "Curry Leaf & Co.",
    cuisine: "Indian",
    price: 320,
    originalPrice: 390,
    rating: "4.8",
    ratingCount: "4K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    discountBadge: "40% off",
    hasOffer: true,
    image: "/assets/restaurants/architecture-v2/curry-leaf-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/curry-leaf-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Royal Indian heritage kitchen known for charcoal-simmered malai gravies, slow-cooked dal, and tandoori naans.",
    ingredients: ["Farm fresh malai paneer", "Slow-reduced ripe tomatoes", "Churned white butter", "Organic kasuri methi", "Charred butter kulcha"],
  },
  {
    id: "smash-patty",
    name: "The Smash House",
    restaurantId: "smash-patty",
    restaurantName: "The Smash House",
    cuisine: "Burgers",
    price: 290,
    originalPrice: 350,
    rating: "4.5",
    ratingCount: "1.8K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    deliveryFee: "₹0 delivery",
    hasOffer: true,
    tagType: "popular",
    tagLabel: "Popular near you",
    image: "/assets/restaurants/architecture-v2/smash-house-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/smash-house-mobile.webp",
    isVeg: false,
    hasEgg: true,
    description: "Urban craft burger joint specializing in crispy lacy-edge smashed patties, molten cheddar, and toasted brioche.",
    ingredients: ["Glazed brioche bun", "Twin smashed patties", "English cheddar", "Caramelized onions", "Truffle secret sauce"],
  },
  {
    id: "green-bowl",
    name: "Green Theory Salads",
    restaurantId: "green-bowl",
    restaurantName: "Green Theory Salads",
    cuisine: "Healthy",
    price: 240,
    originalPrice: 280,
    rating: "4.6",
    ratingCount: "1.2K+",
    timing: "20–25 min",
    pickupTiming: "10–15 min",
    deliveryFee: "₹0 delivery",
    hasOffer: false,
    tagType: "popular",
    tagLabel: "Popular near you",
    image: "/assets/restaurants/architecture-v2/green-bowl-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/green-bowl-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Clean botanic salad bar & wellness kitchen crafting vibrant superfood bowls, organic quinoa, and fresh greens.",
    ingredients: ["Baby spinach & arugula", "Tri-color quinoa", "Crumbled Greek feta", "Kalamata olives", "Lemon herb vinaigrette"],
  },
  {
    id: "dolce-cheesecake",
    name: "Dolce & Crumb Bakery",
    restaurantId: "dolce-cheesecake",
    restaurantName: "Dolce & Crumb Bakery",
    cuisine: "Dessert",
    price: 220,
    originalPrice: 260,
    rating: "4.9",
    ratingCount: "3.5K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    discountBadge: "15% off",
    hasOffer: true,
    image: "/assets/restaurants/architecture-v2/dolce-crumb-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/dolce-crumb-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Boutique Parisian patisserie and dessert studio creating velvety New York cheesecakes and warm dark lava cakes.",
    ingredients: ["Philadelphia cream cheese", "Graham crust", "Handmade strawberry glaze", "Madagascar vanilla", "Fresh strawberry"],
  },
  {
    id: "pasta-bar",
    name: "Pastificio & Co.",
    restaurantId: "pasta-bar",
    restaurantName: "Pastificio & Co.",
    cuisine: "Pasta",
    price: 280,
    originalPrice: 350,
    rating: "4.9",
    ratingCount: "3.2K+",
    timing: "20–30 min",
    pickupTiming: "10–15 min",
    discountBadge: "25% off",
    hasOffer: true,
    image: "/assets/restaurants/architecture-v2/pasta-bar-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/pasta-bar-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Artisanal handmade fresh pasta laboratory serving bronze-extruded fettuccine, slow-cooked pomodoro, and truffle alfredo.",
    ingredients: ["Bronze-cut spaghetti", "Sicilian cherry tomatoes", "Aged parmigiano reggiano", "Genovese sweet basil", "Garlic infused extra virgin olive oil"],
  },
  {
    id: "behrouz-biryani",
    name: "Royal Biryani House",
    restaurantId: "behrouz-biryani",
    restaurantName: "Royal Biryani House",
    cuisine: "Biryani",
    price: 360,
    originalPrice: 440,
    rating: "4.8",
    ratingCount: "4.5K+",
    timing: "25–35 min",
    pickupTiming: "15–20 min",
    discountBadge: "30% off",
    hasOffer: true,
    image: "/assets/restaurants/architecture-v2/behrouz-biryani-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/behrouz-biryani-mobile.webp",
    isVeg: false,
    hasEgg: true,
    description: "Imperial Mughal royal banquet house slow-cooking fragrant long-grain basmati biryanis with saffron and royal spices.",
    ingredients: ["Aged Daawat basmati rice", "Royal saffron strands", "Caramelized golden onions", "Kewra water", "Clay-pot sealed dum spices"],
  },
  {
    id: "cold-bar-beverages",
    name: "The Chilled Drink Bar",
    restaurantId: "cold-bar-beverages",
    restaurantName: "The Chilled Drink Bar",
    cuisine: "Cold Drinks",
    price: 1,
    originalPrice: 40,
    rating: "4.9",
    ratingCount: "2.4K+",
    timing: "10–15 min",
    pickupTiming: "5–10 min",
    deliveryFee: "₹0 delivery",
    hasOffer: true,
    discountBadge: "Special ₹1 Offer",
    tagType: "popular",
    tagLabel: "₹1 Special Offer",
    image: "/assets/restaurants/architecture-v2/cold-bar-beverages-desktop.webp",
    mobileImage: "/assets/restaurants/architecture-v2/cold-bar-beverages-mobile.webp",
    isVeg: true,
    hasEgg: false,
    description: "Craft cold beverage & botanical cooler lounge serving fresh fruit smoothies, zesty mojitos, and roasted cold brews.",
    ingredients: ["Carbonated water", "Thums Up Coke syrup", "Mountain ice cubes", "Fresh lemon twist"],
    options: [
      { name: "Extra Chilled Ice", extraPrice: 0 },
      { name: "Paper Straw", extraPrice: 0 },
    ],
  },
];

// Special Chef's Hero Dinner Dish
const heroPromoDish: FoodItem = {
  id: "hero-pasta-pomodoro",
  name: "Chef's Spaghetti Pomodoro",
  dishTitle: "Handcrafted Spaghetti Pomodoro & Fresh Basil",
  restaurantId: "si-nonnas",
  restaurantName: "Si Nonna's Trattoria",
  cuisine: "Italian",
  price: 240,
  originalPrice: 400,
  rating: "4.9",
  ratingCount: "5K+",
  timing: "20–30 min",
  pickupTiming: "15–20 min",
  deliveryFee: "₹0 delivery",
  hasOffer: true,
  image: "/assets/hero-dish-clean.png",
  isVeg: true,
  hasEgg: false,
  description: "Al dente bronze-cut Italian spaghetti smothered in slow-cooked Sicilian cherry tomato sauce, fragrant Genovese basil, garlic slivers, and aged parmigiano.",
  ingredients: ["Bronze-cut spaghetti", "Sicilian cherry tomatoes", "Aged parmigiano reggiano", "Genovese sweet basil", "Garlic infused extra virgin olive oil"],
  options: [
    { name: "Extra Aged Parmigiano Shavings", extraPrice: 40 },
    { name: "Garlic Focaccia Toast (2 pcs)", extraPrice: 50 },
    { name: "Sauteed Exotic Mushrooms", extraPrice: 60 },
  ],
};

// Category items
const categories: Category[] = [
  { id: "cat-pizza", label: "Pizza", image: "/assets/food-pizza-clean.webp", count: "", foodItem: allRestaurants[1] },
  { id: "cat-indian", label: "Indian", image: "/assets/category-generated/indian-desktop.webp", mobileImage: "/assets/category-generated/indian-mobile.webp", count: "", foodItem: allRestaurants[2] },
  { id: "cat-burgers", label: "Burgers", image: "/assets/food-burger-clean.webp", count: "", foodItem: allRestaurants[3] },
  { id: "cat-healthy", label: "Healthy", image: "/assets/category-generated/healthy-desktop.webp", mobileImage: "/assets/category-generated/healthy-mobile.webp", count: "", foodItem: allRestaurants[4] },
  { id: "cat-dessert", label: "Dessert", image: "/assets/category-generated/dessert-desktop.webp", mobileImage: "/assets/category-generated/dessert-mobile.webp", count: "", foodItem: allRestaurants[5] },
  { id: "cat-pasta", label: "Pasta", image: "/assets/category-generated/pasta-desktop.webp", mobileImage: "/assets/category-generated/pasta-mobile.webp", count: "", foodItem: allRestaurants[6] },
  { id: "cat-biryani", label: "Biryani", image: "/assets/food-biryani-clean.webp", count: "", foodItem: allRestaurants[7] },
  { id: "cat-cold-drinks", label: "Cold Drinks", image: "/assets/food-colddrinks-clean.webp", count: "", foodItem: allRestaurants[8] },
];

// Restaurant Multi-Dish Menus Dataset (Video Reference Flow)
const restaurantMenus: Record<string, FoodItem[]> = {
  "si-nonnas": [
    {
      id: "si-nonnas-1",
      name: "Neapolitan Wood-Fired Margherita Pizza",
      dishTitle: "Neapolitan Wood-Fired Margherita Pizza",
      restaurantId: "si-nonnas",
      restaurantName: "Si Nonna's",
      cuisine: "Pizza",
      price: 380,
      originalPrice: 480,
      rating: "4.7",
      ratingCount: "2K+",
      timing: "30–40 min",
      deliveryFee: "FREE",
      image: "/assets/food-pizza-clean.png",
      isVeg: true,
      description: "48-hour fermented sourdough crust baked in a 450°C stone oven, topped with San Marzano tomato coulis, fresh fior di latte, and basil leaves.",
      ingredients: ["48h fermented sourdough", "San Marzano D.O.P. tomatoes", "Fior di latte mozzarella", "Cold-pressed olive oil", "Organic basil"],
      options: [
        { name: "Extra Fresh Fior Di Latte", extraPrice: 60 },
        { name: "Spicy Jalapeno & Red Paprika", extraPrice: 40 },
        { name: "Basil Pesto Drizzle", extraPrice: 35 },
      ],
    },
    {
      id: "si-nonnas-2",
      name: "Garlic Herb Sourdough Focaccia",
      dishTitle: "Garlic Herb Sourdough Focaccia",
      restaurantId: "si-nonnas",
      restaurantName: "Si Nonna's",
      cuisine: "Pizza",
      price: 145,
      originalPrice: 180,
      rating: "4.6",
      ratingCount: "1.5K+",
      timing: "20–25 min",
      deliveryFee: "FREE",
      image: "/assets/food-pizza-clean.png",
      isVeg: true,
      description: "Warm, pillowy sourdough focaccia brushed with roasted garlic butter, rosemary sprigs, and Maldon sea salt flakes.",
      ingredients: ["Stoneground wheat flour", "Roasted garlic butter", "Rosemary sprigs", "Maldon sea salt"],
      options: [
        { name: "Creamy Garlic Parmesan Dip", extraPrice: 25 },
        { name: "Melted Mozzarella Top", extraPrice: 45 },
      ],
    },
    {
      id: "si-nonnas-3",
      name: "Spicy Pepperoni & Jalapeno Sourdough",
      dishTitle: "Spicy Pepperoni & Jalapeno Sourdough",
      restaurantId: "si-nonnas",
      restaurantName: "Si Nonna's",
      cuisine: "Pizza",
      price: 440,
      originalPrice: 520,
      rating: "4.8",
      ratingCount: "1.8K+",
      timing: "30–35 min",
      deliveryFee: "FREE",
      image: "/assets/food-pizza-clean.png",
      isVeg: false,
      description: "Artisanal cured pepperoni slices paired with pickled hot jalapenos, smoky chili oil, and melted provolone on our signature crust.",
      ingredients: ["Cured pepperoni", "Pickled jalapenos", "Smoky chili oil", "Aged provolone"],
      options: [
        { name: "Extra Pepperoni Slices", extraPrice: 75 },
        { name: "Hot Honey Drizzle", extraPrice: 35 },
      ],
    },
  ],
  "nori-noodles": [
    {
      id: "nori-noodles-1",
      name: "Signature Wok Tossed Asian Noodles",
      dishTitle: "Signature Wok Tossed Asian Noodles",
      restaurantId: "nori-noodles",
      restaurantName: "Nori & Noodles",
      cuisine: "Asian",
      price: 260,
      originalPrice: 320,
      rating: "4.6",
      ratingCount: "3K+",
      timing: "25–35 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/dish-nori-clean.png",
      isVeg: true,
      description: "Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, crisp bell peppers, and roasted nori flakes.",
      ingredients: ["Fresh hand-pulled noodles", "Toasted sesame oil", "Crisp bok choy", "Roasted nori sheets", "Garlic chili crisp"],
      options: [
        { name: "Extra Bok Choy & Veggies", extraPrice: 35 },
        { name: "Crispy Chili Garlic Crunch", extraPrice: 25 },
        { name: "Silken Tofu Cubes", extraPrice: 45 },
      ],
    },
    {
      id: "nori-noodles-2",
      name: "Steamed Edamame & Truffle Dim Sum (6 pcs)",
      dishTitle: "Steamed Edamame & Truffle Dim Sum",
      restaurantId: "nori-noodles",
      restaurantName: "Nori & Noodles",
      cuisine: "Asian",
      price: 195,
      originalPrice: 240,
      rating: "4.7",
      ratingCount: "1.2K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/dish-nori-clean.png",
      isVeg: true,
      description: "Translucent crystal dumplings stuffed with crushed sweet edamame, water chestnuts, and a delicate white truffle oil infusion.",
      ingredients: ["Sweet edamame beans", "Water chestnuts", "White truffle essence", "Chili scallion dip"],
      options: [
        { name: "House Chili Crisp Dip", extraPrice: 20 },
        { name: "Sesame Scallion Oil", extraPrice: 25 },
      ],
    },
    {
      id: "nori-noodles-3",
      name: "Spicy Teriyaki Glazed Chicken Noodles",
      dishTitle: "Spicy Teriyaki Glazed Chicken Noodles",
      restaurantId: "nori-noodles",
      restaurantName: "Nori & Noodles",
      cuisine: "Asian",
      price: 295,
      originalPrice: 360,
      rating: "4.8",
      ratingCount: "2.5K+",
      timing: "25–30 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/dish-nori-clean.png",
      isVeg: false,
      description: "Tender shredded chicken glazed in house dark teriyaki sauce with wok-seared Asian greens and spicy togarashi crunch.",
      ingredients: ["Shredded chicken breast", "Dark teriyaki reduction", "Bok choy", "Togarashi pepper"],
      options: [
        { name: "Double Chicken Portion", extraPrice: 65 },
        { name: "Soft Boiled Ramen Egg", extraPrice: 30 },
      ],
    },
  ],
  "smash-house": [
    {
      id: "smash-house-1",
      name: "Peri Peri Loaded Saucy Fries",
      dishTitle: "Saucy Fries",
      restaurantId: "smash-house",
      restaurantName: "The Smash House",
      cuisine: "Burgers",
      price: 145,
      originalPrice: 190,
      rating: "4.8",
      ratingCount: "4K+",
      timing: "15–20 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/dish-peri-peri-fries.webp",
      isVeg: true,
      description: "Crispy French Fries, Loads of Cheese, Yum! Qty: 154 gms Sugar: 3 gms Sodium: 555 mg.",
      ingredients: ["Crispy potato fries", "Molten cheese sauce", "Peri peri spice blend", "Spring onion"],
      options: [
        { name: "Peri Peri Spice Mix", extraPrice: 28 },
        { name: "Saucy Jalapeno Dip", extraPrice: 24 },
        { name: "Fiery Hell Dip", extraPrice: 24 },
        { name: "Chocolava Cup", extraPrice: 119 },
        { name: "BK Fusion Sundae (Kit Kat edition)", extraPrice: 129 },
      ],
    },
    {
      id: "smash-house-2",
      name: "Double Truffle Smash Cheeseburger",
      dishTitle: "Double Truffle Smash Cheeseburger",
      restaurantId: "smash-house",
      restaurantName: "The Smash House",
      cuisine: "Burgers",
      price: 290,
      originalPrice: 350,
      rating: "4.5",
      ratingCount: "1.8K+",
      timing: "25–35 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-burger-clean.png",
      isVeg: false,
      description: "Twin smashed crispy-edge patties layered with molten cheddar, caramelized shallots, dill pickles, and black truffle aioli.",
      ingredients: ["Crispy-edge smashed patties", "Sharp yellow cheddar", "Caramelized shallots", "Brioche bun"],
      options: [
        { name: "Extra Sharp Cheddar", extraPrice: 35 },
        { name: "Crispy Bacon Jam", extraPrice: 55 },
      ],
    },
    {
      id: "smash-house-3",
      name: "Crispy Paneer & Jalapeno Burger",
      dishTitle: "Crispy Paneer & Jalapeno Burger",
      restaurantId: "smash-house",
      restaurantName: "The Smash House",
      cuisine: "Burgers",
      price: 240,
      originalPrice: 290,
      rating: "4.6",
      ratingCount: "2.1K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-burger-clean.png",
      isVeg: true,
      description: "Thick panko-crusted cottage cheese patty topped with pickled jalapenos, iceberg shred, and smoked chipotle mayo on potato brioche.",
      ingredients: ["Panko crusted paneer", "Pickled jalapenos", "Chipotle mayo", "Toasted brioche"],
      options: [
        { name: "Extra Melted Cheddar", extraPrice: 35 },
        { name: "Beer Battered Onion Rings", extraPrice: 40 },
      ],
    },
  ],
  "curry-leaf": [
    {
      id: "curry-leaf-1",
      name: "Royal Makhani Paneer & Butter Naan",
      dishTitle: "Royal Makhani Paneer & Butter Garlic Naan",
      restaurantId: "curry-leaf",
      restaurantName: "Curry Leaf & Co.",
      cuisine: "Indian",
      price: 320,
      originalPrice: 380,
      rating: "4.8",
      ratingCount: "4K+",
      timing: "20–30 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-indian-clean.png",
      isVeg: true,
      description: "Silky slow-simmered vine-ripened tomato gravy infused with white butter, kasuri methi, honey, and char-grilled Malai paneer tikka.",
      ingredients: ["Fresh malai paneer", "Kashmiri red chili gravy", "Amul white butter", "Kasuri methi"],
      options: [
        { name: "Extra Malai Paneer Cubes", extraPrice: 50 },
        { name: "Butter Garlic Naan", extraPrice: 40 },
      ],
    },
    {
      id: "curry-leaf-2",
      name: "Dal Makhani Charcoal Slow-Cooked",
      dishTitle: "Dal Makhani Charcoal Slow-Cooked",
      restaurantId: "curry-leaf",
      restaurantName: "Curry Leaf & Co.",
      cuisine: "Indian",
      price: 240,
      originalPrice: 290,
      rating: "4.9",
      ratingCount: "3.2K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-indian-clean.png",
      isVeg: true,
      description: "Black lentils slow-cooked overnight for 16 hours over charcoal embers with fresh cream, churned butter, and ginger juliennes.",
      ingredients: ["Urad dal", "Amul cream", "Ginger juliennes", "Clay-oven spices"],
      options: [
        { name: "Extra White Butter Dollop", extraPrice: 25 },
        { name: "Amritsari Tandoori Roti (2 pcs)", extraPrice: 35 },
      ],
    },
    {
      id: "curry-leaf-3",
      name: "Dum Gosht Biryani with Mirchi Salan",
      dishTitle: "Dum Gosht Biryani with Mirchi Salan",
      restaurantId: "curry-leaf",
      restaurantName: "Curry Leaf & Co.",
      cuisine: "Indian",
      price: 360,
      originalPrice: 440,
      rating: "4.8",
      ratingCount: "2.8K+",
      timing: "30–35 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-indian-clean.png",
      isVeg: false,
      description: "Fragrant long-grain aged basmati rice layered with spiced tender cuts, saffron milk, caramelized onions, and sealed in traditional dum pot.",
      ingredients: ["Aged basmati rice", "Tender marinated meat", "Saffron strands", "Mint raita"],
      options: [
        { name: "Extra Mint Pomegranate Raita", extraPrice: 25 },
        { name: "Double Boiled Egg", extraPrice: 25 },
      ],
    },
  ],
  "green-bowl": [
    {
      id: "green-bowl-1",
      name: "Mediterranean Quinoa Crunch Salad Bowl",
      dishTitle: "Mediterranean Quinoa Crunch Salad Bowl",
      restaurantId: "green-bowl",
      restaurantName: "Green Theory Salads",
      cuisine: "Healthy",
      price: 240,
      originalPrice: 280,
      rating: "4.6",
      ratingCount: "1.2K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-healthy-clean.png",
      isVeg: true,
      description: "Vibrant garden bowl loaded with baby greens, tri-color organic quinoa, kalamata olives, cucumber crunch, sweet cherry tomatoes, and crumbled Greek feta.",
      ingredients: ["Baby spinach & arugula", "Tri-color quinoa", "Crumbled Greek feta", "Kalamata olives", "Lemon herb vinaigrette"],
      options: [
        { name: "Extra Crumbled Feta", extraPrice: 40 },
        { name: "Herb Roasted Chickpeas", extraPrice: 30 },
        { name: "Avocado Slices", extraPrice: 60 },
      ],
    },
    {
      id: "green-bowl-2",
      name: "Avocado & Roasted Chickpea Power Bowl",
      dishTitle: "Avocado & Roasted Chickpea Power Bowl",
      restaurantId: "green-bowl",
      restaurantName: "Green Theory Salads",
      cuisine: "Healthy",
      price: 280,
      originalPrice: 330,
      rating: "4.7",
      ratingCount: "950+",
      timing: "15–20 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-healthy-clean.png",
      isVeg: true,
      description: "Creamy Hass avocado halves, spicy crisp chickpeas, edamame, roasted pumpkin seeds, and tahini lime dressing on fresh kale.",
      ingredients: ["Hass avocado", "Crisp roasted chickpeas", "Baby kale", "Tahini lime drizzle"],
      options: [
        { name: "Extra Avocado Half", extraPrice: 55 },
        { name: "Toasted Hemp Seeds", extraPrice: 30 },
      ],
    },
  ],
  "dolce-crumb": [
    {
      id: "dolce-crumb-1",
      name: "Artisanal Strawberry Glazed Cheesecake",
      dishTitle: "Artisanal Strawberry Glazed Cheesecake",
      restaurantId: "dolce-crumb",
      restaurantName: "Dolce & Crumb Bakery",
      cuisine: "Dessert",
      price: 220,
      originalPrice: 260,
      rating: "4.9",
      ratingCount: "3.5K+",
      timing: "20–30 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-dessert-clean.png",
      isVeg: true,
      description: "Classic velvety New York baked cheesecake with buttery graham cracker crust, crowned with house-made Mahabaleshwar strawberry glaze.",
      ingredients: ["Philadelphia cream cheese", "Graham crust", "Fresh strawberry compote", "Madagascar vanilla"],
      options: [
        { name: "Extra Strawberry Compote", extraPrice: 35 },
        { name: "Vanilla Bean Whipped Cream", extraPrice: 25 },
      ],
    },
    {
      id: "dolce-crumb-2",
      name: "Warm Belgian Dark Chocolate Lava Cake",
      dishTitle: "Warm Belgian Dark Chocolate Lava Cake",
      restaurantId: "dolce-crumb",
      restaurantName: "Dolce & Crumb Bakery",
      cuisine: "Dessert",
      price: 180,
      originalPrice: 210,
      rating: "4.8",
      ratingCount: "2.2K+",
      timing: "15–20 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-dessert-clean.png",
      isVeg: true,
      description: "Decadent single-origin 70% dark chocolate cake with a molten flowing lava center, dusted with Dutch cocoa.",
      ingredients: ["Belgian dark chocolate 70%", "Dutch cocoa", "Pure butter", "Organic cane sugar"],
      options: [
        { name: "Vanilla Bean Gelato Scoop", extraPrice: 40 },
        { name: "Salted Caramel Drizzle", extraPrice: 25 },
      ],
    },
  ],
  "pasta-bar": [
    {
      id: "pasta-bar-1",
      name: "Handcrafted Spaghetti Pomodoro & Basil",
      dishTitle: "Handcrafted Spaghetti Pomodoro & Basil",
      restaurantId: "pasta-bar",
      restaurantName: "Pastificio & Co.",
      cuisine: "Pasta",
      price: 280,
      originalPrice: 350,
      rating: "4.9",
      ratingCount: "3.2K+",
      timing: "20–30 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/hero-dish-clean.png",
      isVeg: true,
      description: "Bronze-cut artisanal spaghetti tossed in sweet San Marzano tomato coulis, cold-pressed olive oil, fresh basil, and aged parmigiano.",
      ingredients: ["Bronze-cut spaghetti", "San Marzano tomatoes", "Sweet basil", "Garlic olive oil"],
      options: [
        { name: "Extra Aged Parmigiano Shavings", extraPrice: 40 },
        { name: "Garlic Focaccia Toast", extraPrice: 50 },
      ],
    },
    {
      id: "pasta-bar-2",
      name: "Creamy Truffle Fettuccine Alfredo",
      dishTitle: "Creamy Truffle Fettuccine Alfredo",
      restaurantId: "pasta-bar",
      restaurantName: "Pastificio & Co.",
      cuisine: "Pasta",
      price: 320,
      originalPrice: 390,
      rating: "4.8",
      ratingCount: "1.9K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/hero-dish-clean.png",
      isVeg: true,
      description: "Silky fettuccine ribbons tossed in a rich parmesan butter reduction with wild forest mushrooms and aromatic black truffle oil.",
      ingredients: ["Fresh egg fettuccine", "Aged parmigiano", "Wild forest mushrooms", "Black truffle oil"],
      options: [
        { name: "Sautéed Wild Mushrooms", extraPrice: 60 },
        { name: "Extra Truffle Drizzle", extraPrice: 45 },
      ],
    },
    {
      id: "pasta-bar-3",
      name: "Fiery Penne All'Arrabbiata",
      dishTitle: "Fiery Penne All'Arrabbiata",
      restaurantId: "pasta-bar",
      restaurantName: "Pastificio & Co.",
      cuisine: "Pasta",
      price: 260,
      originalPrice: 310,
      rating: "4.7",
      ratingCount: "1.4K+",
      timing: "20–25 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/hero-dish-clean.png",
      isVeg: true,
      description: "Ridged penne coated in a spicy crushed Calabrian chili and tomato sauce with roasted garlic and fresh Italian parsley.",
      ingredients: ["Durum wheat penne", "Calabrian chili", "Crushed plum tomatoes", "Italian flat parsley"],
      options: [
        { name: "Extra Spiced Pepper Flakes", extraPrice: 20 },
        { name: "Black Kalamata Olives", extraPrice: 35 },
      ],
    },
  ],
  "behrouz-biryani": [
    {
      id: "behrouz-biryani-1",
      name: "Shahi Dum Gosht Biryani",
      dishTitle: "Shahi Dum Gosht Biryani",
      restaurantId: "behrouz-biryani",
      restaurantName: "Royal Biryani House",
      cuisine: "Biryani",
      price: 390,
      originalPrice: 480,
      rating: "4.9",
      ratingCount: "4.5K+",
      timing: "25–35 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-biryani-clean.png",
      isVeg: false,
      description: "Aged long-grain basmati rice layered with succulent tender cuts, saffron milk, caramelized birista onions, sealed in traditional earthen handi.",
      ingredients: ["Aged basmati rice", "Succulent marinated cuts", "Pure saffron milk", "Crispy birista onions"],
      options: [
        { name: "Extra Mint Burani Raita", extraPrice: 30 },
        { name: "Hyderabadi Mirchi Ka Salan", extraPrice: 35 },
      ],
    },
    {
      id: "behrouz-biryani-2",
      name: "Royal Paneer Subz Dum Biryani",
      dishTitle: "Royal Paneer Subz Dum Biryani",
      restaurantId: "behrouz-biryani",
      restaurantName: "Royal Biryani House",
      cuisine: "Biryani",
      price: 320,
      originalPrice: 380,
      rating: "4.8",
      ratingCount: "3.1K+",
      timing: "20–30 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-biryani-clean.png",
      isVeg: true,
      description: "Char-grilled malai paneer cubes, garden veggies, and fragrant saffron basmati rice cooked on slow charcoal dum.",
      ingredients: ["Farm malai paneer", "Baby beans & carrots", "Kewra water", "Saffron basmati rice"],
      options: [
        { name: "Extra Malai Paneer Cubes", extraPrice: 45 },
        { name: "Pomegranate Raita", extraPrice: 30 },
      ],
    },
  ],
  "cold-bar-beverages": [
    {
      id: "cold-bar-thumbs-up",
      name: "Thums Up Coke",
      dishTitle: "Thums Up Coke (Chilled)",
      restaurantId: "cold-bar-beverages",
      restaurantName: "The Chilled Drink Bar",
      cuisine: "Cold Drinks",
      price: 1,
      originalPrice: 40,
      rating: "4.9",
      ratingCount: "2.4K+",
      timing: "10–15 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/dish-chilled-cola.webp",
      isVeg: true,
      hasEgg: false,
      description: "Crisp, bold, ice-cold fizzy Thums Up Coke. Specially priced at ₹1 for real payment verification and live order testing.",
      ingredients: ["Carbonated water", "Thums Up Coke syrup", "Mountain ice cubes", "Fresh lemon twist"],
      options: [
        { name: "Extra Chilled Ice", extraPrice: 0 },
        { name: "Paper Straw", extraPrice: 0 },
      ],
    },
    {
      id: "cold-bar-1",
      name: "Fresh Alphonso Mango Smoothie",
      dishTitle: "Fresh Alphonso Mango Smoothie",
      restaurantId: "cold-bar-beverages",
      restaurantName: "The Chilled Drink Bar",
      cuisine: "Cold Drinks",
      price: 160,
      originalPrice: 200,
      rating: "4.8",
      ratingCount: "2.1K+",
      timing: "15–20 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-colddrinks-clean.png",
      isVeg: true,
      description: "Pure Ratnagiri Alphonso mango pulp blended with chilled whole milk, yogurt cream, and a splash of wild honey.",
      ingredients: ["Ratnagiri Alphonso mango", "Chilled cream", "Wild blossom honey", "Mountain ice"],
      options: [
        { name: "Chia & Basil Seeds", extraPrice: 20 },
        { name: "Vanilla Ice Cream Scoop", extraPrice: 35 },
      ],
    },
    {
      id: "cold-bar-2",
      name: "Zesty Mint & Lime Mojito Cooler",
      dishTitle: "Zesty Mint & Lime Mojito Cooler",
      restaurantId: "cold-bar-beverages",
      restaurantName: "The Chilled Drink Bar",
      cuisine: "Cold Drinks",
      price: 130,
      originalPrice: 160,
      rating: "4.7",
      ratingCount: "1.5K+",
      timing: "10–15 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-colddrinks-clean.png",
      isVeg: true,
      description: "Freshly muddled mint leaves, tart lime wedges, pure cane sugar syrup, and fizzy sparkling soda poured over crushed ice.",
      ingredients: ["Fresh garden mint", "Lime wedges", "Cane syrup", "Sparkling soda", "Crushed ice"],
      options: [
        { name: "Blue Curacao Citrus Twist", extraPrice: 25 },
        { name: "Extra Mint & Lemon", extraPrice: 15 },
      ],
    },
    {
      id: "cold-bar-3",
      name: "Roasted Hazelnut Iced Cold Brew",
      dishTitle: "Roasted Hazelnut Iced Cold Brew",
      restaurantId: "cold-bar-beverages",
      restaurantName: "The Chilled Drink Bar",
      cuisine: "Cold Drinks",
      price: 180,
      originalPrice: 220,
      rating: "4.9",
      ratingCount: "1.8K+",
      timing: "15–20 min",
      deliveryFee: "₹0 delivery",
      image: "/assets/food-colddrinks-clean.png",
      isVeg: true,
      description: "16-hour slow-steeped Arabica coffee concentrate poured over ice with velvety roasted hazelnut oat milk.",
      ingredients: ["Single-origin Arabica beans", "Roasted hazelnut syrup", "Creamy oat milk", "Ice cubes"],
      options: [
        { name: "Espresso Shot Add-on", extraPrice: 40 },
        { name: "Sweet Vanilla Sweet Cream Cold Foam", extraPrice: 35 },
      ],
    },
  ],
};

// Multi-City Delivery Locations Dataset
const allLocations: LocationItem[] = [
  // MUMBAI (PRIMARY HEADQUARTERS MARKET)
  { id: "bandra-west", name: "Bandra West, Mumbai", shortName: "Bandra West", city: "Mumbai", pincode: "400050", eta: "20–30 min", distance: "1.5 km", lat: 19.0596, lng: 72.8295 },
  { id: "dadar", name: "Dadar, Mumbai", shortName: "Dadar", city: "Mumbai", pincode: "400014", eta: "25–35 min", distance: "2.8 km", lat: 19.0178, lng: 72.8478 },
  { id: "colaba", name: "Colaba, Mumbai", shortName: "Colaba", city: "Mumbai", pincode: "400005", eta: "30–40 min", distance: "4.2 km", lat: 18.9067, lng: 72.8147 },
  { id: "andheri-west", name: "Andheri West, Mumbai", shortName: "Andheri West", city: "Mumbai", pincode: "400058", eta: "25–35 min", distance: "5.0 km", lat: 19.1363, lng: 72.8277 },

  // BENGALURU
  { id: "indiranagar", name: "Indiranagar, Bengaluru", shortName: "Indiranagar", city: "Bengaluru", pincode: "560038", eta: "25–35 min", distance: "1.2 km", lat: 12.9784, lng: 77.6408 },
  { id: "koramangala", name: "Koramangala, Bengaluru", shortName: "Koramangala", city: "Bengaluru", pincode: "560034", eta: "20–30 min", distance: "3.4 km", lat: 12.9352, lng: 77.6245 },
  { id: "hsr", name: "HSR Layout, Bengaluru", shortName: "HSR Layout", city: "Bengaluru", pincode: "560102", eta: "30–40 min", distance: "5.1 km", lat: 12.9121, lng: 77.6446 },
  { id: "whitefield", name: "Whitefield, Bengaluru", shortName: "Whitefield", city: "Bengaluru", pincode: "560066", eta: "35–45 min", distance: "11.2 km", lat: 12.9698, lng: 77.7500 },

  // DELHI NCR
  { id: "connaught-place", name: "Connaught Place, New Delhi", shortName: "Connaught Place", city: "Delhi NCR", pincode: "110001", eta: "20–30 min", distance: "1.8 km", lat: 28.6315, lng: 77.2167 },
  { id: "hauz-khas", name: "Hauz Khas, New Delhi", shortName: "Hauz Khas", city: "Delhi NCR", pincode: "110016", eta: "25–35 min", distance: "3.2 km", lat: 28.5494, lng: 77.2001 },
  { id: "gurugram-cyberhub", name: "Cyber Hub, Gurugram", shortName: "Cyber Hub", city: "Delhi NCR", pincode: "122002", eta: "30–40 min", distance: "6.5 km", lat: 28.4950, lng: 77.0895 },

  // HYDERABAD
  { id: "jubilee-hills", name: "Jubilee Hills, Hyderabad", shortName: "Jubilee Hills", city: "Hyderabad", pincode: "500033", eta: "20–30 min", distance: "2.2 km", lat: 17.4319, lng: 78.4073 },
  { id: "hitec-city", name: "Hitec City, Hyderabad", shortName: "Hitec City", city: "Hyderabad", pincode: "500081", eta: "25–35 min", distance: "4.5 km", lat: 17.4474, lng: 78.3762 },

  // PUNE
  { id: "koregaon-park", name: "Koregaon Park, Pune", shortName: "Koregaon Park", city: "Pune", pincode: "411001", eta: "20–30 min", distance: "2.0 km", lat: 18.5362, lng: 73.8940 },
  { id: "baner", name: "Baner, Pune", shortName: "Baner", city: "Pune", pincode: "411045", eta: "25–35 min", distance: "4.8 km", lat: 18.5597, lng: 73.7799 },
];

// Haversine formula
function getHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) *
    Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function resolveCustomLocation(query: string): LocationItem {
  const clean = query.trim();
  const lower = clean.toLowerCase();

  const direct = allLocations.find(
    (l) =>
      l.name.toLowerCase() === lower ||
      l.shortName.toLowerCase() === lower ||
      l.id.toLowerCase() === lower
  );
  if (direct) return direct;

  if (lower === "mumbai" || lower === "bombay") {
    return allLocations[0];
  }
  if (lower === "delhi" || lower === "new delhi" || lower === "delhi ncr") {
    return {
      id: "delhi-city",
      name: "Delhi NCR, New Delhi",
      shortName: "Delhi NCR",
      city: "Delhi NCR",
      pincode: "110001",
      eta: "20–30 min",
      distance: "2.0 km",
      lat: 28.6139,
      lng: 77.209,
    };
  }
  if (lower === "bengaluru" || lower === "bangalore") {
    return allLocations.find((l) => l.city === "Bengaluru") || allLocations[0];
  }
  if (lower === "pune") {
    return {
      id: "pune-city",
      name: "Pune, Maharashtra",
      shortName: "Pune",
      city: "Pune",
      pincode: "411001",
      eta: "20–30 min",
      distance: "2.0 km",
      lat: 18.5204,
      lng: 73.8567,
    };
  }

  const parts = clean.split(",").map((s) => s.trim());
  const capShort = parts[0]
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(" ");

  const formattedName =
    parts.length > 1
      ? `${capShort}, ${parts[1]
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(" ")}`
      : capShort;

  return {
    id: `custom-${clean.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
    name: formattedName,
    shortName: capShort,
    city: parts.length > 1 ? parts[1] : capShort,
    pincode: "560001",
    eta: "20–30 min",
    distance: "2.0 km",
    lat: 12.9784,
    lng: 77.6408,
  };
}

// Default Fallback Coupons (Dynamic Coupons are loaded from Sanity CMS)
const DEFAULT_COUPONS_LIST: Coupon[] = DEFAULT_COUPONS.map((c) => ({
  code: c.code,
  title: c.title,
  description: c.description,
  discountType: c.discountType,
  discountValue: c.discountValue,
  minOrder: c.minOrder,
  maxDiscount: c.maxDiscount,
  remainingText: c.remainingText,
  badgeText: c.badgeText,
  isExpired: c.isExpired,
}));

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export interface HomePageProps {
  initialCategory?: string;
  initialRestaurant?: string;
  initialDish?: string;
}

export default function HomePage({
  initialCategory,
  initialRestaurant,
  initialDish,
}: HomePageProps = {}) {
  const {
    user,
    openAuthModal,
    signOut,
    getUserDisplayName,
    getUserInitials,
    getUserPhone,
    getUserAvatarUrl,
    updateProfilePic,
  } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<LocationItem>(allLocations[0]);
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    setMounted(true);
    const handleResize = () => {
      if (typeof window !== "undefined") {
        setIsDesktop(window.innerWidth >= 768);
      }
    };
    if (typeof window !== "undefined") {
      setIsDesktop(window.innerWidth >= 768);
      window.addEventListener("resize", handleResize);
    }
    try {
      const savedLoc = localStorage.getItem("fasoo_location");
      if (savedLoc) {
        const parsed = JSON.parse(savedLoc);
        if (parsed && parsed.name) {
          setCurrentLocation(parsed);
        }
      } else {
        localStorage.setItem("fasoo_location", JSON.stringify(allLocations[0]));
      }

      const savedCart = localStorage.getItem("fasoo_cart");
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        if (Array.isArray(parsedCart)) {
          const sanitized = parsedCart
            .map((item: CartItem) => ({
              ...item,
              quantity: Math.min(10, Math.max(1, Number(item.quantity) || 1)),
            }))
            .filter((item: CartItem) => item.quantity > 0);
          setCart(sanitized);
          localStorage.setItem("fasoo_cart", JSON.stringify(sanitized));
        } else {
          setCart([]);
        }
      } else {
        setCart([]);
      }

      const savedFavorites = localStorage.getItem("fasoo_favourites");
      if (savedFavorites) {
        const parsedFavs = JSON.parse(savedFavorites);
        if (Array.isArray(parsedFavs)) {
          setFavoriteIds(parsedFavs.filter((id): id is string => typeof id === "string"));
        }
      }
    } catch {
      // ignore
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", handleResize);
      }
    };
  }, []);

  const [orderType, setOrderType] = useState<"Delivery" | "Pickup">("Delivery");
  const [sanityBanners, setSanityBanners] = useState<SanityBannerSlide[]>([DEFAULT_BANNER]);
  const [homepageVideo, setHomepageVideo] = useState<HomepageVideo | null>(null);
  const [foodCategories, setFoodCategories] = useState<Category[]>(categories);
  const [dynamicRestaurants, setDynamicRestaurants] = useState<FoodItem[]>(allRestaurants);
  const [homeSections, setHomeSections] = useState<HomeSectionConfig[]>(DEFAULT_HOME_SECTIONS);
  const [sanityCuratedDishes, setSanityCuratedDishes] = useState<SanityDishItem[]>([]);
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>(DEFAULT_COUPONS_LIST);
  const [foodPriceOverrides, setFoodPriceOverrides] = useState<Record<string, FoodPriceOverride>>({});
  const [stockOverrides, setStockOverrides] = useState<Record<string, number>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem("fasoo_stock_overrides");
      if (stored) {
        setStockOverrides(JSON.parse(stored));
      }
    } catch { }

    const handleStockUpdate = (e: Event) => {
      try {
        const customEv = e as CustomEvent<Record<string, number>>;
        if (customEv && customEv.detail) {
          setStockOverrides(customEv.detail);
        } else {
          const stored = localStorage.getItem("fasoo_stock_overrides");
          if (stored) setStockOverrides(JSON.parse(stored));
        }
      } catch { }
    };

    window.addEventListener("fasoo_stock_updated", handleStockUpdate);
    window.addEventListener("storage", handleStockUpdate);
    return () => {
      window.removeEventListener("fasoo_stock_updated", handleStockUpdate);
      window.removeEventListener("storage", handleStockUpdate);
    };
  }, []);

  const getDishStock = (dish: any): number => {
    if (!dish) return 50;
    const key = dish.id || dish.dishId;
    if (key && typeof stockOverrides[key] === "number") {
      return stockOverrides[key];
    }
    if (typeof dish.stockCount === "number") {
      return dish.stockCount;
    }
    return 89;
  };

  // Fetch dynamic promotional banners from Sanity CMS with instant cache hydration
  useEffect(() => {
    const controller = new AbortController();
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const timer = setTimeout(() => {
      fetch('/api/video-banner', { signal: controller.signal })
        .then(res => res.ok ? res.json() : null)
        .then(data => { if (data) setHomepageVideo(data.banner || null); })
        .catch(() => { });
    }, isMobileViewport ? 3000 : 1500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    // 1. Instant cache hydration on page reload
    try {
      const cached = localStorage.getItem("fasoo_cached_banners");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSanityBanners(parsed);
        }
      }
    } catch { }

    // 2. Fetch fresh banners from Sanity
    let isSubscribed = true;
    async function loadBanners() {
      try {
        const res = await fetch("/api/banners");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.banners && Array.isArray(data.banners) && data.banners.length > 0) {
            setSanityBanners(data.banners);
            try {
              localStorage.setItem("fasoo_cached_banners", JSON.stringify(data.banners));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic banners from Sanity:", err);
      }
    }
    loadBanners();
    return () => {
      isSubscribed = false;
    };
  }, []);

  // Fetch dynamic food categories from Sanity CMS with instant cache hydration
  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_categories");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const sanitized = parsed.map((item: any) => ({
            ...item,
            count: item.count === "30 Places" ? "" : (item.count || ""),
          }));
          setFoodCategories(sanitized);
        }
      }
    } catch { }

    let isSubscribed = true;
    async function loadCategories() {
      try {
        const res = await fetch("/api/categories");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.categories && Array.isArray(data.categories) && data.categories.length > 0) {
            const mapped: Category[] = data.categories.map((c: any, idx: number) => {
              const matchedRestaurant = allRestaurants.find(
                (r) => r.cuisine?.toLowerCase() === c.name.toLowerCase() || r.name?.toLowerCase().includes(c.name.toLowerCase())
              ) || allRestaurants[idx % allRestaurants.length] || allRestaurants[0];

              return {
                id: c.id || `cat-${c.slug}`,
                label: c.name,
                count: (typeof c.placeCount === "string" && c.placeCount.trim()) ? c.placeCount.trim() : "",
                image: c.imageUrl || "/assets/food-pizza-clean.png",
                mobileImage: c.mobileImageUrl || c.imageUrl || "/assets/food-pizza-clean.png",
                foodItem: matchedRestaurant,
              };
            });

            setFoodCategories(mapped);
            try {
              localStorage.setItem("fasoo_cached_categories", JSON.stringify(mapped));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic categories from Sanity:", err);
      }
    }
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const catTimer = isMobileViewport
      ? setTimeout(() => {
          void loadCategories();
        }, 2200)
      : null;
    if (!isMobileViewport) {
      void loadCategories();
    }
    return () => {
      isSubscribed = false;
      if (catTimer) clearTimeout(catTimer);
    };
  }, []);

  // Fetch dynamic kitchens & restaurants from Sanity CMS with instant cache hydration
  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_restaurants");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setDynamicRestaurants(parsed);
        }
      }
    } catch { }

    let isSubscribed = true;
    async function loadRestaurants() {
      try {
        const res = await fetch("/api/restaurants");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.restaurants && Array.isArray(data.restaurants) && data.restaurants.length > 0) {
            setDynamicRestaurants(data.restaurants);
            try {
              localStorage.setItem("fasoo_cached_restaurants", JSON.stringify(data.restaurants));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic restaurants from Sanity:", err);
      }
    }
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const restTimer = isMobileViewport
      ? setTimeout(() => {
          void loadRestaurants();
        }, 2400)
      : null;
    if (!isMobileViewport) {
      void loadRestaurants();
    }
    return () => {
      isSubscribed = false;
      if (restTimer) clearTimeout(restTimer);
    };
  }, []);

  // Fetch dynamic homepage layout & component ordering from Sanity CMS
  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_home_layout");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setHomeSections(parsed);
        }
      }
    } catch { }

    let isSubscribed = true;
    async function loadLayout() {
      try {
        const res = await fetch("/api/layout");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.sections && Array.isArray(data.sections) && data.sections.length > 0) {
            setHomeSections(data.sections);
            try {
              localStorage.setItem("fasoo_cached_home_layout", JSON.stringify(data.sections));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic layout from Sanity:", err);
      }
    }

    async function loadCuratedDishes() {
      try {
        const res = await fetch("/api/dishes");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.dishes && Array.isArray(data.dishes)) {
            setSanityCuratedDishes(data.dishes);
          }
        }
      } catch (err) {
        console.warn("Could not load curated dishes from Sanity:", err);
      }
    }

    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const layoutTimer = isMobileViewport
      ? setTimeout(() => {
          void loadLayout();
        }, 2600)
      : null;
    if (!isMobileViewport) {
      loadLayout();
    }
    const dishesTimer = setTimeout(() => {
      loadCuratedDishes();
    }, isMobileViewport ? 3200 : 1600);
    return () => {
      isSubscribed = false;
      if (layoutTimer) clearTimeout(layoutTimer);
      clearTimeout(dishesTimer);
    };
  }, []);

  // Fetch dynamic coupons from Sanity CMS with instant cache hydration
  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_coupons");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setAvailableCoupons(parsed);
        }
      }
    } catch { }

    let isSubscribed = true;
    async function loadCoupons() {
      try {
        const res = await fetch("/api/coupons");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.coupons && Array.isArray(data.coupons) && data.coupons.length > 0) {
            setAvailableCoupons(data.coupons);
            try {
              localStorage.setItem("fasoo_cached_coupons", JSON.stringify(data.coupons));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load dynamic coupons from Sanity:", err);
      }
    }
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const couponsTimer = setTimeout(() => {
      loadCoupons();
    }, isMobileViewport ? 3400 : 1800);
    return () => {
      isSubscribed = false;
      clearTimeout(couponsTimer);
    };
  }, []);

  // Fetch dynamic food prices & timed discounts from Sanity CMS with instant cache hydration
  useEffect(() => {
    try {
      const cached = localStorage.getItem("fasoo_cached_food_prices");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === "object") {
          setFoodPriceOverrides(parsed);
        }
      }
    } catch { }

    let isSubscribed = true;
    async function loadPrices() {
      try {
        const res = await fetch("/api/prices");
        if (res.ok) {
          const data = await res.json();
          if (isSubscribed && data?.overrides && typeof data.overrides === "object") {
            setFoodPriceOverrides(data.overrides);
            try {
              localStorage.setItem("fasoo_cached_food_prices", JSON.stringify(data.overrides));
            } catch { }
          }
        }
      } catch (err) {
        console.warn("Could not load food prices from Sanity:", err);
      }
    }
    const isMobileViewport = typeof window !== "undefined" && window.innerWidth < 768;
    const pricesTimer = setTimeout(() => {
      loadPrices();
    }, isMobileViewport ? 3600 : 2000);
    return () => {
      isSubscribed = false;
      clearTimeout(pricesTimer);
    };
  }, []);

  // Helper to resolve authoritative dynamic price and timed discount
  const getEffectiveDishPricing = useCallback(
    (dish: { id?: string; name?: string; dishTitle?: string; price: number; originalPrice?: number }) => {
      const title = dish.dishTitle || dish.name || "";
      const slugKey = title ? title.toLowerCase().replace(/[^a-z0-9]/g, "-") : "";
      const override = (dish.id && foodPriceOverrides[dish.id]) || (slugKey && foodPriceOverrides[slugKey]);

      if (override) {
        return {
          price: override.price,
          originalPrice: override.originalPrice || dish.originalPrice,
          hasActiveDiscount: override.hasActiveDiscount,
          badgeText: override.badgeText,
          remainingText: override.remainingText,
        };
      }
      return {
        price: dish.price,
        originalPrice: dish.originalPrice,
        hasActiveDiscount: Boolean(dish.originalPrice && dish.originalPrice > dish.price),
        badgeText: "",
        remainingText: "",
      };
    },
    [foodPriceOverrides]
  );

  useEffect(() => {
    try {
      const savedType = localStorage.getItem("fasoo_order_type");
      if (savedType === "Delivery" || savedType === "Pickup") {
        setOrderType(savedType);
      }
    } catch { }
  }, []);

  const handleSetOrderType = (type: "Delivery" | "Pickup") => {
    setOrderType(type);
    try {
      localStorage.setItem("fasoo_order_type", type);
      window.dispatchEvent(new Event("storage"));
    } catch { }
  };
  const [activeFilter, setActiveFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isSearchSubmitted, setIsSearchSubmitted] = useState(false);
  const [activeNav, setActiveNav] = useState("Home");

  const [customLocationInput, setCustomLocationInput] = useState("");
  const [locationCityTab, setLocationCityTab] = useState<string>("All");
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);

  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponInputText, setCouponInputText] = useState("");
  const [couponError, setCouponError] = useState<string | null>(null);

  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);

  // Active Modals & Views
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isCartModalOpen, setIsCartModalOpen] = useState(false);
  const [isFavoritesModalOpen, setIsFavoritesModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isSeeAllModalOpen, setIsSeeAllModalOpen] = useState(false);
  const [favoritesActiveTab, setFavoritesActiveTab] = useState<"foods" | "restaurants">("foods");
  const [isDishDetailOpen, setIsDishDetailOpen] = useState(false);

  // Avatar Picker Modal State
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const [isReferralModalOpen, setIsReferralModalOpen] = useState(false);
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);
  const [reopenReferralAfterAuth, setReopenReferralAfterAuth] = useState(false);
  const [customAvatarUrl, setCustomAvatarUrl] = useState("");
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Accessible Focus Traps & ESC Key Handlers (WCAG 2.2 AA Dialog Pattern)
  const dishDetailDialogRef = useFocusTrap({
    isOpen: isDishDetailOpen,
    onClose: closeDishDrawer,
  });
  const cartDrawerDialogRef = useFocusTrap({
    isOpen: isCartModalOpen,
    onClose: () => setIsCartModalOpen(false),
  });
  const favoritesDrawerDialogRef = useFocusTrap({
    isOpen: isFavoritesModalOpen,
    onClose: () => setIsFavoritesModalOpen(false),
  });
  const locationDialogRef = useFocusTrap({
    isOpen: isLocationModalOpen,
    onClose: () => setIsLocationModalOpen(false),
  });
  const profileDialogRef = useFocusTrap({
    isOpen: isProfileModalOpen,
    onClose: () => setIsProfileModalOpen(false),
  });
  const avatarDialogRef = useFocusTrap({
    isOpen: isAvatarModalOpen,
    onClose: () => setIsAvatarModalOpen(false),
  });

  const isSafeAvatarUrl = (url: string): boolean => {
    if (!url) return true;
    if (url.startsWith("/assets/")) return true;
    try {
      return new URL(url).protocol === "https:";
    } catch {
      return false;
    }
  };

  const handleSelectAvatar = async (url: string) => {
    if (!isSafeAvatarUrl(url)) {
      setAvatarError("Please enter a valid HTTPS image URL.");
      return;
    }
    setIsSavingAvatar(true);
    setAvatarError(null);
    const { error } = await updateProfilePic(url);
    setIsSavingAvatar(false);
    if (error) {
      setAvatarError(error);
    } else {
      setIsAvatarModalOpen(false);
      showToast("Profile picture updated!");
    }
  };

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

          const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.75);
          if (!user) {
            setAvatarError("Please sign in to upload a profile picture.");
            setIsSavingAvatar(false);
            return;
          }

          try {
            const blob = await (await fetch(compressedDataUrl)).blob();
            const fd = new FormData();
            fd.append("avatar", new File([blob], "avatar.jpg", { type: "image/jpeg" }));
            const uploadRes = await fetch("/api/profile/avatar", { method: "POST", body: fd });
            const uploadJson = await uploadRes.json();
            if (!uploadRes.ok || !uploadJson?.success || !uploadJson?.avatarUrl) {
              setAvatarError(uploadJson?.error || "Failed to upload avatar.");
              setIsSavingAvatar(false);
              return;
            }
            await handleSelectAvatar(uploadJson.avatarUrl);
          } catch {
            setAvatarError("Network error while uploading avatar.");
            setIsSavingAvatar(false);
          }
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

  // Saved Addresses in Account Panel
  const [supabase] = useState(() => createClient());
  const [userSavedAddresses, setUserSavedAddresses] = useState<any[]>([]);
  const [isAddressEditActive, setIsAddressEditActive] = useState(false);
  const [editingAddressData, setEditingAddressData] = useState({
    id: "",
    type: "home" as "home" | "work" | "other",
    flat_building: "",
    area_street: "",
    landmark: "",
    city: "Mumbai",
    pincode: "400050",
    is_default: true,
  });
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  const loadUserSavedAddresses = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

      if (!error && data) {
        setUserSavedAddresses(data);
      }
    } catch {
      // ignore
    }
  }, [supabase, user]);

  // Proactive cleanup: Prune stale OAuth code-verifier cookies to prevent header bloat (HTTP 494)
  useEffect(() => {
    if (typeof document !== "undefined") {
      try {
        const rawCookies = document.cookie.split(";");
        const verifiers = rawCookies
          .map((c) => c.trim().split("=")[0])
          .filter((name) => name.includes("code-verifier") || name.includes("auth-token-code-verifier"));

        if (verifiers.length > 1) {
          verifiers.slice(0, verifiers.length - 1).forEach((name) => {
            document.cookie = `${name}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT;`;
          });
        }
      } catch { }
    }
  }, []);

  // Inbound Viral Referral Link Listener (?ref=CODE)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);
        const refParam = params.get("ref");
        if (refParam && refParam.trim()) {
          const cleanRef = refParam.trim().toUpperCase();
          localStorage.setItem("fasoo_referral_code", cleanRef);
          showToast(`Referral Code "${cleanRef}" applied! Get ₹150 OFF on orders above ₹450.`);
        }
      } catch { }
    }
  }, []);

  // Auto-reopen Referral Modal when user signs in (after clicking "Sign In to Get Referral Link")
  useEffect(() => {
    if (user) {
      let shouldReopen = reopenReferralAfterAuth;
      if (typeof window !== "undefined") {
        try {
          if (sessionStorage.getItem("fasoo_pending_referral_modal") === "1") {
            sessionStorage.removeItem("fasoo_pending_referral_modal");
            shouldReopen = true;
          }
        } catch { }
      }
      if (shouldReopen) {
        setReopenReferralAfterAuth(false);
        setIsReferralModalOpen(true);
        showToast("Here is your unique referral code & link!");
      }
    }
  }, [user, reopenReferralAfterAuth]);

  // Fetch past orders to track single-use coupons for the signed-in user
  const [userPastOrders, setUserPastOrders] = useState<any[]>([]);

  const loadUserPastOrders = useCallback(async () => {
    if (!user) {
      setUserPastOrders([]);
      return;
    }
    try {
      const { data } = await supabase
        .from("orders")
        .select("id, applied_coupon_code, order_number, status, delivery_stage, grand_total, order_type, delivery_otp, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (data) {
        setUserPastOrders(data);
      }
    } catch {
      // ignore
    }
  }, [supabase, user]);

  useEffect(() => {
    if (user) {
      loadUserSavedAddresses();
      loadUserPastOrders();
    }
  }, [user, loadUserSavedAddresses, loadUserPastOrders]);

  const usedCouponCodes = useMemo(() => {
    return userPastOrders
      .map((o) => o.applied_coupon_code)
      .filter(Boolean)
      .map((c: string) => c.toUpperCase());
  }, [userPastOrders]);

  const chatbotOrders = useMemo<ChatbotOrderSummary[]>(() => {
    return userPastOrders
      .filter((o) => o?.id && o?.order_number)
      .map((o) => ({
        id: String(o.id),
        orderNumber: String(o.order_number),
        status: String(o.status || "placed"),
        deliveryStage: o.delivery_stage ? String(o.delivery_stage) : null,
        grandTotal: Number(o.grand_total || 0),
        orderType: o.order_type ? String(o.order_type) : undefined,
        deliveryOtp: o.delivery_otp ? String(o.delivery_otp) : null,
        createdAt: o.created_at ? String(o.created_at) : "",
      }));
  }, [userPastOrders]);

  useEffect(() => {
    if (user && (isProfileModalOpen || isChatbotOpen)) {
      loadUserSavedAddresses();
      loadUserPastOrders();
    }
  }, [user, isProfileModalOpen, isChatbotOpen, loadUserSavedAddresses, loadUserPastOrders]);

  const handleStartEditAddress = (addr?: any) => {
    if (addr) {
      setEditingAddressData({
        id: addr.id || "",
        type: addr.type || "home",
        flat_building: addr.flat_building || "",
        area_street: addr.area_street || "",
        landmark: addr.landmark || "",
        city: addr.city || "Mumbai",
        pincode: addr.pincode || "400050",
        is_default: Boolean(addr.is_default),
      });
    } else {
      setEditingAddressData({
        id: "",
        type: "home",
        flat_building: "",
        area_street: currentLocation.shortName || currentLocation.name || "Bandra West",
        landmark: "",
        city: currentLocation.city || "Mumbai",
        pincode: currentLocation.pincode || "400050",
        is_default: userSavedAddresses.length === 0,
      });
    }
    setIsAddressEditActive(true);
    setIsProfileModalOpen(true);
  };

  const handleSaveAddressModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setIsSavingAddress(true);
    try {
      if (editingAddressData.is_default) {
        await supabase
          .from("addresses")
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      const payload = {
        user_id: user.id,
        type: editingAddressData.type,
        flat_building: editingAddressData.flat_building.trim(),
        area_street: editingAddressData.area_street.trim(),
        landmark: editingAddressData.landmark ? editingAddressData.landmark.trim() : null,
        city: editingAddressData.city.trim() || "Mumbai",
        pincode: editingAddressData.pincode.trim() || "400050",
        state: "Maharashtra",
        latitude: !isNaN(Number(currentLocation.lat)) && Number(currentLocation.lat) !== 0 ? Number(currentLocation.lat) : 19.0596,
        longitude: !isNaN(Number(currentLocation.lng)) && Number(currentLocation.lng) !== 0 ? Number(currentLocation.lng) : 72.8295,
        is_default: editingAddressData.is_default,
      };

      if (editingAddressData.id) {
        const { error } = await supabase
          .from("addresses")
          .update(payload)
          .eq("id", editingAddressData.id)
          .eq("user_id", user.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("addresses")
          .insert([payload]);
        if (error) throw error;
      }

      const formattedLocName = `${payload.flat_building ? payload.flat_building + ", " : ""}${payload.area_street}, ${payload.city}`;
      const updatedLoc: LocationItem = {
        ...currentLocation,
        id: editingAddressData.id || "loc_custom",
        name: formattedLocName,
        shortName: payload.area_street || payload.city,
        city: payload.city,
        pincode: payload.pincode,
        eta: "25–35 min",
        distance: "1.2 km",
      };
      setCurrentLocation(updatedLoc);
      try {
        localStorage.setItem("fasoo_location", JSON.stringify(updatedLoc));
      } catch { }

      await loadUserSavedAddresses();
      setIsAddressEditActive(false);
      showToast("Delivery address updated successfully!");
    } catch (err: any) {
      showToast(`Failed to save address: ${err?.message || "Please try again"}`);
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Veg Only Toggle Switch (matching video top header and filters)
  const [isVegOnly, setIsVegOnly] = useState(false);
  // Active Restaurant View (like 00:03-00:05 in video)
  const [activeRestaurantMenu, setActiveRestaurantMenu] = useState<FoodItem | null>(null);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("fasoo_location", JSON.stringify(currentLocation));
      window.dispatchEvent(new Event("fasoo_location_updated"));
    } catch {
      // ignore
    }
  }, [currentLocation, mounted]);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("fasoo_cart", JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart, mounted]);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("fasoo_favourites", JSON.stringify(favoriteIds));
    } catch {
      // ignore
    }
  }, [favoriteIds, mounted]);

  // Sync cart & favourites from localStorage across tabs or when order is completed on /cart
  useEffect(() => {
    const syncCartFromStorage = () => {
      try {
        const savedFavs = localStorage.getItem("fasoo_favourites");
        if (savedFavs) {
          const parsedFavs = JSON.parse(savedFavs);
          if (Array.isArray(parsedFavs)) {
            setFavoriteIds(parsedFavs.filter((id): id is string => typeof id === "string"));
          }
        }
      } catch {
        // ignore
      }

      try {
        const savedCart = localStorage.getItem("fasoo_cart");
        if (savedCart) {
          const parsedCart = JSON.parse(savedCart);
          if (Array.isArray(parsedCart) && parsedCart.length > 0) {
            const sanitized = parsedCart
              .map((item: CartItem) => ({
                ...item,
                quantity: Math.min(10, Math.max(1, Number(item.quantity) || 1)),
              }))
              .filter((item: CartItem) => item.quantity > 0);
            setCart(sanitized);
            return;
          }
        }
        setCart([]);
      } catch {
        setCart([]);
      }
    };

    window.addEventListener("storage", syncCartFromStorage);
    window.addEventListener("focus", syncCartFromStorage);
    window.addEventListener("fasoo_cart_cleared", syncCartFromStorage);
    return () => {
      window.removeEventListener("storage", syncCartFromStorage);
      window.removeEventListener("focus", syncCartFromStorage);
      window.removeEventListener("fasoo_cart_cleared", syncCartFromStorage);
    };
  }, []);

  // Selected Food Item for Horizontal Showcase Customizer
  const [selectedFoodItem, setSelectedFoodItem] = useState<FoodItem | null>(heroPromoDish);
  const [itemQuantity, setItemQuantity] = useState(1);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [selectedSpice, setSelectedSpice] = useState<"Mild" | "Medium" | "Fire">("Medium");

  // References for Smooth Horizontal Scrolling
  const desktopHorizontalScrollRef = useRef<HTMLDivElement>(null);
  const mobileHorizontalScrollRef = useRef<HTMLDivElement>(null);
  const desktopShowcaseRef = useRef<HTMLElement>(null);
  const mobileShowcaseRef = useRef<HTMLElement>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [cartAnimation, setCartAnimation] = useState(false);
  const [isPlacingDrawerOrder, setIsPlacingDrawerOrder] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const handleDrawerPlaceOrder = async () => {
    if (cart.length === 0) return;
    if (!user) {
      setIsCartModalOpen(false);
      openAuthModal("signin", "Please sign in or create an account to confirm your delivery address and complete your gourmet order.");
      showToast("Sign in required: Please sign in or create an account to place your order.");
      return;
    }

    // For Delivery orders: strictly require that a real address exists
    if (orderType !== "Pickup") {
      const primaryAddress = userSavedAddresses.find((a: any) => a.is_default) || userSavedAddresses[0];
      const flat = (primaryAddress?.flat_building || "").trim();
      const street = (primaryAddress?.area_street || "").trim();

      if (!primaryAddress || !flat || !street) {
        showToast("Please add your delivery address (flat/house no. & street) to proceed.");
        handleStartEditAddress();
        return;
      }
    }

    setIsPlacingDrawerOrder(true);
    try {
      let deliveryAddressPayload: Record<string, unknown> | null = null;

      if (orderType !== "Pickup") {
        const primaryAddress = userSavedAddresses.find((a: any) => a.is_default) || userSavedAddresses[0];
        const flat = (primaryAddress?.flat_building || "").trim();
        const street = (primaryAddress?.area_street || "").trim();
        const city = (primaryAddress?.city || currentLocation.city || "Mumbai").trim();
        const pincode = (primaryAddress?.pincode || currentLocation.pincode || "400050").trim();

        deliveryAddressPayload = {
          name: user ? getUserDisplayName() : "FASOO Foodie",
          flat_building: flat,
          area_street: street,
          landmark: (primaryAddress?.landmark || "").trim(),
          city: city,
          pincode: pincode,
          formatted_address: `${flat}, ${street}, ${city} - ${pincode}`,
          address: `${flat}, ${street}, ${city} - ${pincode}`,
          latitude: primaryAddress?.latitude || currentLocation.lat || null,
          longitude: primaryAddress?.longitude || currentLocation.lng || null,
        };
      }

      const res = await fetch("/api/orders/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          orderType,
          couponCode: appliedCoupon?.code || null,
          tipAmount: 0,
          deliveryAddress: deliveryAddressPayload,
          cookingInstructions: null,
        }),
      });

      const data = await res.json();
      setIsPlacingDrawerOrder(false);

      if (data.success && data.order) {
        showToast(
          orderType === "Pickup"
            ? `Order #${data.order.orderNumber} confirmed! Ready in 15 mins.`
            : `Order #${data.order.orderNumber} placed! Delivery OTP: ${data.order.deliveryOtp}`
        );
        setCart([]);
        setAppliedCoupon(null);
        setIsCartModalOpen(false);
        loadUserPastOrders();
        try {
          localStorage.removeItem("fasoo_cart");
          localStorage.setItem("fasoo_cart", JSON.stringify([]));
          window.dispatchEvent(new Event("storage"));
          window.dispatchEvent(new CustomEvent("fasoo_cart_cleared"));
        } catch { }
      } else {
        showToast(data.error || "Failed to place order. Please try again.");
      }
    } catch {
      setIsPlacingDrawerOrder(false);
      showToast("Network error. Please try again.");
    }
  };

  const gpsDetectionRef = useRef<AbortController | null>(null);
  useEffect(() => () => gpsDetectionRef.current?.abort(), []);
  useEffect(() => {
    if (!isLocationModalOpen && !isProfileModalOpen) gpsDetectionRef.current?.abort();
  }, [isLocationModalOpen, isProfileModalOpen]);

  const handleDetectRealLocation = async () => {
    gpsDetectionRef.current?.abort();
    const controller = new AbortController();
    gpsDetectionRef.current = controller;
    setIsDetectingLocation(true);
    showToast("Finding a fresh, precise location...");
    try {
      const data = await detectDeliveryLocation({ signal: controller.signal });
      if (controller.signal.aborted) return;
      const detectedLoc: LocationItem = {
        id: `real-gps-${Date.now()}`, name: data.label, shortName: data.city,
        city: data.city, pincode: data.pincode, eta: "20–30 min", distance: "1.2 km",
        lat: data.latitude, lng: data.longitude,
      };
      setCurrentLocation(detectedLoc);
      setEditingAddressData((prev) => ({ ...prev, area_street: data.area, city: data.city, pincode: data.pincode }));
      showToast(`Location detected: ${data.label}. ${data.pincode ? "Confirm your delivery address before ordering." : "Please enter and confirm your delivery PIN code."}`);
      setIsLocationModalOpen(false);
    } catch (error) {
      if (!controller.signal.aborted) showToast(error instanceof Error ? error.message : "Could not confirm your location. Please select your area manually.");
    } finally {
      if (gpsDetectionRef.current === controller) {
        gpsDetectionRef.current = null;
        setIsDetectingLocation(false);
      }
    }
  };

  const toggleFavorite = (id: string, name: string) => {
    setFavoriteIds((prev) => {
      const exists = prev.includes(id);
      const updated = exists ? prev.filter((item) => item !== id) : [...prev, id];
      showToast(exists ? `Removed ${name} from favourites` : `Added ${name} to favourites!`);
      return updated;
    });
  };

  const handleCardKeyDown = (action: () => void) => (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      action();
    }
  };

  // Add item to cart with composite key (dishId + sorted addons + spice) and addon pricing
  const addToCart = (
    item: FoodItem,
    quantity = 1,
    addons: string[] = [],
    spice: "Mild" | "Medium" | "Fire" = "Medium"
  ) => {
    // Mid haptic vibration on product add
    if (typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(40); } catch { }
    }

    const selectedAddonsSorted = [...addons].sort();
    const addonsExtraPrice = (item.options || [])
      .filter((opt) => selectedAddonsSorted.includes(opt.name))
      .reduce((sum, opt) => sum + opt.extraPrice, 0);

    const pricing = getEffectiveDishPricing(item);
    const unitPrice = pricing.price + addonsExtraPrice;
    const addonKey = selectedAddonsSorted.length > 0 ? selectedAddonsSorted.join("|") : "default";
    const compositeId = `${item.id}__${addonKey}__${spice}`;

    setCart((prev) => {
      const existing = prev.find((ci) => ci.id === compositeId);
      if (existing) {
        if (existing.quantity >= 10) {
          showToast("Maximum quantity limit: 10 units per item");
          return prev;
        }
        const nextQty = Math.min(10, existing.quantity + quantity);
        return prev.map((ci) =>
          ci.id === compositeId ? { ...ci, quantity: nextQty, price: unitPrice } : ci
        );
      }
      return [
        ...prev,
        {
          id: compositeId,
          dishId: item.id,
          name: item.dishTitle || item.name,
          restaurantName: item.restaurantName,
          price: unitPrice,
          originalPrice: pricing.originalPrice ? pricing.originalPrice + addonsExtraPrice : undefined,
          quantity: Math.min(10, Math.max(1, quantity)),
          image: item.image,
          selectedOptions: selectedAddonsSorted,
          spice,
        },
      ];
    });

    setCartAnimation(true);
    setTimeout(() => setCartAnimation(false), 400);
  };

  const updateCartQty = (id: string, delta: number) => {
    if (delta > 0 && typeof window !== "undefined" && "vibrate" in navigator) {
      try { navigator.vibrate(40); } catch { }
    }
    setCart((prev) => {
      const itemToUpdate = prev.find((item) => item.id === id);
      if (itemToUpdate && delta > 0 && itemToUpdate.quantity >= 10) {
        showToast("Maximum quantity limit: 10 units per item");
        return prev;
      }
      return prev
        .map((item) => {
          if (item.id === id) {
            const newQty = Math.min(10, item.quantity + delta);
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[];
    });
  };

  const cartSubtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  const baseDeliveryFee = orderType === "Pickup" ? 0 : 35;
  const isFreeDeliveryCoupon = appliedCoupon?.code === "FREEDEL" && cartSubtotal >= appliedCoupon.minOrder;
  const deliveryFee = isFreeDeliveryCoupon ? 0 : baseDeliveryFee;

  const discountAmount = useMemo(() => {
    if (!appliedCoupon) return 0;
    if (cartSubtotal < appliedCoupon.minOrder) return 0;

    if (appliedCoupon.discountType === "percent") {
      const raw = Math.round(cartSubtotal * (appliedCoupon.discountValue / 100));
      return appliedCoupon.maxDiscount ? Math.min(appliedCoupon.maxDiscount, raw) : raw;
    }
    if (appliedCoupon.discountType === "flat") {
      return Math.min(cartSubtotal, appliedCoupon.discountValue);
    }
    return 0;
  }, [appliedCoupon, cartSubtotal]);

  const taxes = Math.round((cartSubtotal - discountAmount) * 0.05);
  const platformFee = 5;
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + deliveryFee + platformFee + taxes);
  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleApplyCoupon = (coupon: Coupon) => {
    if (usedCouponCodes.includes(coupon.code.toUpperCase())) {
      setCouponError(`Coupon "${coupon.code}" has already been used on a previous order.`);
      showToast(`Coupon "${coupon.code}" already redeemed.`);
      return;
    }
    if (cartSubtotal < coupon.minOrder) {
      setCouponError(`Add ₹${coupon.minOrder - cartSubtotal} more to unlock "${coupon.code}"!`);
      return;
    }
    setAppliedCoupon(coupon);
    setCouponInputText("");
    showToast(`Coupon "${coupon.code}" applied successfully!`);
  };

  const handleApplyCustomCouponInput = () => {
    const code = couponInputText.trim().toUpperCase();
    if (!code) return;

    if (usedCouponCodes.includes(code)) {
      setCouponError(`Coupon "${code}" has already been used on a previous order.`);
      showToast(`Coupon "${code}" already redeemed.`);
      return;
    }

    const matched = availableCoupons.find((c) => c.code.toUpperCase() === code);
    if (!matched) {
      setCouponError(`Invalid coupon "${code}". Try FIRST20, FREEDEL, or DINNER40!`);
      return;
    }
    if (matched.isExpired) {
      setCouponError(`Coupon "${code}" has expired.`);
      return;
    }
    if (cartSubtotal < matched.minOrder) {
      setCouponError(`Add ₹${matched.minOrder - cartSubtotal} more to use "${matched.code}"!`);
      return;
    }
    setAppliedCoupon(matched);
    setCouponInputText("");
    showToast(`Coupon "${matched.code}" applied!`);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
    showToast("Coupon removed");
  };

  // Dynamic restaurant menus synced from Sanity CMS with instant fallback to static menus
  const dynamicRestaurantMenus = useMemo<Record<string, FoodItem[]>>(() => {
    const menus: Record<string, FoodItem[]> = { ...restaurantMenus };
    dynamicRestaurants.forEach((rest: any) => {
      if (Array.isArray(rest.menuItems) && rest.menuItems.length > 0) {
        const fullDishes: FoodItem[] = rest.menuItems.map((dish: any) => ({
          id: dish.id,
          name: dish.name || '',
          dishTitle: dish.dishTitle || dish.name || '',
          restaurantId: dish.restaurantId || rest.id,
          restaurantName: dish.restaurantName || rest.name,
          cuisine: dish.cuisine || rest.cuisine || 'Gourmet',
          price: typeof dish.price === 'number' ? dish.price : 0,
          originalPrice: dish.originalPrice,
          rating: dish.rating || rest.rating || '4.7',
          ratingCount: dish.ratingCount || rest.ratingCount || '2K+',
          timing: dish.timing || rest.timing || '25–35 min',
          pickupTiming: dish.pickupTiming || rest.pickupTiming || '15–20 min',
          deliveryFee: dish.deliveryFee || rest.deliveryFee || '₹0 delivery',
          discountBadge: dish.discountBadge,
          hasOffer: Boolean(dish.originalPrice && dish.originalPrice > dish.price),
          image: getDishImageSource({ ...dish, image: dish.image || rest.image || '/assets/dish-nori-clean.png' }),
          mobileImage: getDishImageSource({ ...dish, mobileImage: dish.mobileImage || dish.image || rest.mobileImage || rest.image || '/assets/dish-nori-clean.png' }, true),
          videoUrl: dish.videoUrl || rest.videoUrl,
          isVeg: Boolean(dish.isVeg),
          hasEgg: Boolean(dish.hasEgg),
          description: dish.description || '',
          ingredients: dish.ingredients || [],
          options: dish.options || [],
        }));
        menus[rest.id] = fullDishes;
        if (rest.restaurantId && rest.restaurantId !== rest.id) {
          menus[rest.restaurantId] = fullDishes;
        }
      }
    });
    return menus;
  }, [dynamicRestaurants]);

  // Comprehensive catalog of all available dishes across all menus
  const allAvailableDishes = useMemo(() => {
    const list: FoodItem[] = [];
    const seenIds = new Set<string>();

    if (heroPromoDish?.id) {
      seenIds.add(heroPromoDish.id);
      list.push(heroPromoDish);
    }

    Object.values(dynamicRestaurantMenus).forEach((menu) => {
      menu.forEach((dish) => {
        if (!seenIds.has(dish.id)) {
          seenIds.add(dish.id);
          list.push(dish);
        }
      });
    });

    return list;
  }, [heroPromoDish, dynamicRestaurantMenus]);

  const chatbotDishes = useMemo<ChatbotDishInput[]>(() => {
    return allAvailableDishes.map((dish) => {
      const pricing = getEffectiveDishPricing(dish);
      const stockCount =
        dish.id && typeof stockOverrides[dish.id] === "number"
          ? stockOverrides[dish.id]
          : typeof dish.stockCount === "number"
            ? dish.stockCount
            : 89;
      return {
        id: dish.id,
        name: dish.name,
        dishTitle: dish.dishTitle,
        restaurantId: dish.restaurantId,
        restaurantName: dish.restaurantName,
        cuisine: dish.cuisine,
        price: pricing.price,
        originalPrice: pricing.originalPrice,
        stockCount,
        rating: dish.rating,
        timing: orderType === "Pickup" ? (dish.pickupTiming || dish.timing) : dish.timing,
        pickupTiming: dish.pickupTiming,
        image: getDishImageSource(dish, !isDesktop),
        isVeg: dish.isVeg,
        hasEgg: dish.hasEgg,
        description: dish.description,
        ingredients: dish.ingredients,
        badgeText: pricing.badgeText || dish.discountBadge || dish.tagLabel,
      };
    });
  }, [allAvailableDishes, getEffectiveDishPricing, stockOverrides, orderType, isDesktop]);

  // Multi-attribute live search index
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        matchedRestaurants: [] as FoodItem[],
        matchedDishes: [] as FoodItem[],
        totalCount: 0,
        isActive: false,
      };
    }

    const isVegActive = isVegOnly || activeFilter === "Veg Only";

    const matchedDishes = allAvailableDishes.filter((dish) => {
      if (isVegActive && !dish.isVeg) return false;
      const matchName = dish.name.toLowerCase().includes(q);
      const matchTitle = (dish.dishTitle || "").toLowerCase().includes(q);
      const matchCuisine = dish.cuisine.toLowerCase().includes(q);
      const matchDesc = (dish.description || "").toLowerCase().includes(q);
      const matchRest = (dish.restaurantName || "").toLowerCase().includes(q);
      const matchIng = (dish.ingredients || []).some((ing) => ing.toLowerCase().includes(q));
      return matchName || matchTitle || matchCuisine || matchDesc || matchRest || matchIng;
    });

    const matchedRestaurants = allRestaurants.filter((rest) => {
      if (isVegActive && !rest.isVeg) return false;
      const matchName = rest.name.toLowerCase().includes(q);
      const matchCuisine = rest.cuisine.toLowerCase().includes(q);
      const matchDesc = (rest.description || "").toLowerCase().includes(q);
      const menu = dynamicRestaurantMenus[rest.id] || [];
      const matchMenu = menu.some(
        (d) =>
          (!isVegActive || d.isVeg) &&
          (d.name.toLowerCase().includes(q) ||
            (d.dishTitle || "").toLowerCase().includes(q) ||
            (d.ingredients || []).some((ing) => ing.toLowerCase().includes(q)))
      );
      return matchName || matchCuisine || matchDesc || matchMenu;
    });

    return {
      matchedRestaurants,
      matchedDishes,
      totalCount: matchedRestaurants.length + matchedDishes.length,
      isActive: true,
    };
  }, [searchQuery, isVegOnly, activeFilter, allAvailableDishes, dynamicRestaurantMenus]);

  const filteredRestaurants = useMemo(() => {
    const list = dynamicRestaurants.length > 0 ? dynamicRestaurants : allRestaurants;
    return list.filter((rest) => {
      if (isVegOnly && !rest.isVeg) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = rest.name.toLowerCase().includes(q);
        const matchCuisine = rest.cuisine.toLowerCase().includes(q);
        const matchDish = (rest.dishTitle || rest.name).toLowerCase().includes(q);
        const menu = dynamicRestaurantMenus[rest.id] || [];
        const matchMenu = menu.some(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            (d.dishTitle || "").toLowerCase().includes(q) ||
            (d.ingredients || []).some((ing) => ing.toLowerCase().includes(q))
        );
        if (!matchName && !matchCuisine && !matchDish && !matchMenu) return false;
      }
      if (activeFilter === "Veg Only" && !rest.isVeg) return false;
      if (activeFilter === "Egg" && !rest.hasEgg) return false;
      if (activeFilter === "Offers" && !rest.hasOffer && !rest.discountBadge) return false;
      if (activeFilter === "Top Rated" && parseFloat(rest.rating) < 4.6) return false;

      // Category / Cuisine matching for food categories (e.g. Pasta, Burgers, Pizza, Indian, Biryani, Dessert, Healthy)
      if (
        activeFilter &&
        activeFilter !== "All" &&
        activeFilter !== "Veg Only" &&
        activeFilter !== "Egg" &&
        activeFilter !== "Offers" &&
        activeFilter !== "Top Rated"
      ) {
        const filterSlug = slugify(activeFilter);
        const cuisineSlug = slugify(rest.cuisine || "");
        const nameSlug = slugify(rest.name || "");
        const dishSlug = slugify(rest.dishTitle || "");

        const matches =
          cuisineSlug === filterSlug ||
          cuisineSlug.includes(filterSlug) ||
          filterSlug.includes(cuisineSlug) ||
          nameSlug.includes(filterSlug) ||
          dishSlug.includes(filterSlug) ||
          (filterSlug === "burger" && cuisineSlug === "burgers") ||
          (filterSlug === "burgers" && cuisineSlug === "burgers") ||
          (filterSlug === "pizza" && cuisineSlug === "pizza") ||
          (filterSlug === "pizzas" && cuisineSlug === "pizza");

        if (!matches) return false;
      }

      return true;
    });
  }, [searchQuery, activeFilter, isVegOnly, dynamicRestaurants, dynamicRestaurantMenus]);

  // Live Instant Search Dropdown
  const renderSearchDropdown = (isMobile = false) => {
    if (!isSearchFocused || !searchQuery.trim()) return null;

    return (
      <div
        className={`absolute top-full left-0 right-0 mt-2 z-50 bg-white rounded-3xl shadow-[0_16px_40px_rgba(10,16,104,0.18)] border-2 border-purple-100 p-4 overflow-y-auto no-scrollbar animate-slide-up ${isMobile ? "max-h-[380px]" : "max-h-[460px]"
          }`}
      >
        <div className="flex items-center justify-between pb-2 mb-3 border-b border-purple-100">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-black uppercase text-[#0A1068] tracking-wider">
              {searchResults.totalCount} {searchResults.totalCount === 1 ? "result" : "results"} for &ldquo;{searchQuery}&rdquo;
            </span>
            {(isVegOnly || activeFilter === "Veg Only") && (
              <span className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full">
                VEG ONLY
              </span>
            )}
          </div>
        </div>

        {/* Matched Dishes */}
        {searchResults.matchedDishes.length > 0 && (
          <div className="mb-4">
            <div className="text-[11px] font-black uppercase text-indigo-700 tracking-wider mb-2 flex items-center gap-1.5">
              <span>Dishes ({searchResults.matchedDishes.length})</span>
            </div>
            <div className="space-y-1.5">
              {searchResults.matchedDishes.slice(0, 5).map((dish) => (
                <div
                  key={dish.id}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSelectedFoodItem(dish);
                    setItemQuantity(1);
                    setSelectedAddons([]);
                    setSelectedSpice("Medium");
                    setIsDishDetailOpen(true);
                    setIsSearchFocused(false);
                  }}
                  className="flex items-center justify-between p-2 rounded-2xl hover:bg-[#F7F2FD] cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className="w-11 h-11 relative rounded-xl bg-purple-50 flex-shrink-0 overflow-hidden p-0.5 border border-purple-100/60">
                      <Image src={getDishImageSource(dish)} alt={dish.name} fill sizes="44px" className="object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-xs text-[#0A1068] truncate group-hover:text-indigo-600">
                        {dish.dishTitle || dish.name}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 truncate">
                        {dish.restaurantName} • {dish.cuisine}
                      </div>
                      <div className="text-xs font-black text-[#0A1068]">₹{dish.price}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] text-[11px] font-black px-2.5 py-1 rounded-xl shadow-xs cursor-pointer flex-shrink-0"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Matched Kitchens */}
        {searchResults.matchedRestaurants.length > 0 && (
          <div>
            <div className="text-[11px] font-black uppercase text-indigo-700 tracking-wider mb-2 flex items-center gap-1.5">
              <span>Kitchens &amp; Restaurants ({searchResults.matchedRestaurants.length})</span>
            </div>
            <div className="space-y-1.5">
              {searchResults.matchedRestaurants.slice(0, 4).map((rest) => (
                <div
                  key={rest.id}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setActiveRestaurantMenu(rest);
                    setIsSearchFocused(false);
                  }}
                  className="flex items-center justify-between p-2 rounded-2xl hover:bg-[#F7F2FD] cursor-pointer transition-colors group"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className="w-11 h-11 relative rounded-xl bg-purple-50 flex-shrink-0 overflow-hidden p-0.5 border border-purple-100/60">
                      <Image src={rest.image} alt={rest.name} fill sizes="44px" className="object-contain" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-xs text-[#0A1068] truncate group-hover:text-indigo-600">
                        {rest.name}
                      </div>
                      <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1">
                        <span>{rest.cuisine} • {rest.timing} •</span>
                        <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold">
                          <IconStar className="w-2.5 h-2.5 fill-amber-400" />
                          <span>{rest.rating}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-black text-indigo-700 group-hover:translate-x-0.5 transition-transform flex-shrink-0">
                    View Menu →
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* View All Results in Page Button */}
        {searchResults.totalCount > 0 && (
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              setIsSearchSubmitted(true);
              setIsSearchFocused(false);
            }}
            className="w-full mt-3 py-2 px-3 rounded-2xl bg-purple-50 hover:bg-[#0A1068] text-[#0A1068] hover:text-[#CCFF00] font-black text-xs text-center transition-all cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>View all {searchResults.totalCount} results in page</span>
            <span>→</span>
          </button>
        )}

        {/* Empty State */}
        {searchResults.totalCount === 0 && (
          <div className="text-center py-5">
            <p className="text-xs font-bold text-slate-600">No dishes or kitchens found for &ldquo;{searchQuery}&rdquo;</p>
            <p className="text-[11px] text-slate-400 mt-1">Try one of our popular dishes:</p>
            <div className="flex items-center justify-center gap-1.5 flex-wrap mt-2.5">
              {["Noodles", "Pizza", "Burgers", "Healthy", "Dessert", "Pasta"].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSearchQuery(tag);
                    setIsSearchSubmitted(true);
                    setIsSearchFocused(false);
                  }}
                  className="text-[11px] font-black bg-purple-50 hover:bg-[#0A1068] hover:text-[#CCFF00] text-[#0A1068] px-2.5 py-1 rounded-full cursor-pointer transition-all"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // Dedicated In-Page Search Results View (Replaces Hero Banner when query is active)
  const renderSearchResultsSection = (isMobile = false) => {
    return (
      <section className={`${isMobile ? "px-3.5 mt-3" : "max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 pt-6 2xl:pt-8 pb-4"} animate-fade-in`}>
        <div className="bg-white rounded-[32px] p-5 lg:p-8 shadow-[0_12px_36px_rgba(10,16,104,0.06)] border border-purple-100">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-purple-100">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-[#0A1068] text-[#CCFF00] text-[10px] lg:text-xs font-black uppercase px-3 py-1 rounded-full mb-1.5">
                <IconSearch className="w-3.5 h-3.5" />
                <span>Search Results</span>
                {(isVegOnly || activeFilter === "Veg Only") && (
                  <span className="bg-emerald-500 text-white text-[9px] font-black px-2 py-0.5 rounded-full ml-1">
                    VEG ONLY
                  </span>
                )}
              </div>
              <h2 className="text-xl lg:text-2xl font-black text-[#0A1068] tracking-tight">
                {searchResults.totalCount} {searchResults.totalCount === 1 ? "result" : "results"} found for &ldquo;{searchQuery}&rdquo;
              </h2>
            </div>
          </div>

          {/* Matching Dishes */}
          {searchResults.matchedDishes.length > 0 && (
            <div className="mt-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs lg:text-sm font-black uppercase text-[#0A1068] tracking-wider flex items-center gap-2">
                  <span>Matching Dishes ({searchResults.matchedDishes.length})</span>
                </h3>
                <span className="text-[11px] font-extrabold text-slate-700">
                  Tap any dish to customize recipe &amp; add-ons
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 2xl:gap-4.5">
                {searchResults.matchedDishes.map((dish) => (
                  <div
                    key={dish.id}
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown(() => {
                      setSelectedFoodItem(dish);
                      setItemQuantity(1);
                      setSelectedAddons([]);
                      setSelectedSpice("Medium");
                      setIsDishDetailOpen(true);
                    })}
                    onClick={() => {
                      setSelectedFoodItem(dish);
                      setItemQuantity(1);
                      setSelectedAddons([]);
                      setSelectedSpice("Medium");
                      setIsDishDetailOpen(true);
                    }}
                    className="bg-[#FBF9FE] hover:bg-white rounded-2xl p-3.5 border border-purple-100/80 shadow-xs hover:shadow-md hover:border-purple-300 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="w-16 h-16 relative rounded-xl bg-purple-50 flex-shrink-0 overflow-hidden p-1 border border-purple-100/60">
                      <Image
                        src={getDishImageSource(dish)}
                        alt={dish.name}
                        fill
                        sizes="64px"
                        className="object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-3 h-3 border-2 ${dish.isVeg ? "border-emerald-600" : "border-rose-600"} p-0.5 flex items-center justify-center rounded-xs flex-shrink-0`}>
                          <span className={`w-1 h-1 rounded-full ${dish.isVeg ? "bg-emerald-600" : "bg-rose-600"}`}></span>
                        </span>
                        <h4 className="font-black text-sm text-[#0A1068] truncate group-hover:text-indigo-600 transition-colors">
                          {dish.dishTitle || dish.name}
                        </h4>
                      </div>

                      <p className="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                        {dish.restaurantName} • {dish.cuisine}
                      </p>

                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-black text-[#0A1068]">₹{dish.price}</span>
                        {dish.originalPrice && (
                          <span className="text-[10px] font-bold text-slate-600 line-through">
                            ₹{dish.originalPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFoodItem(dish);
                        setItemQuantity(1);
                        setSelectedAddons([]);
                        setSelectedSpice("Medium");
                        setIsDishDetailOpen(true);
                      }}
                      className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] text-xs font-black px-3.5 py-1.5 rounded-xl shadow-xs cursor-pointer flex-shrink-0 active:scale-95 transition-all"
                    >
                      + Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Matching Kitchens & Restaurants */}
          {searchResults.matchedRestaurants.length > 0 && (
            <div className="mt-8">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs lg:text-sm font-black uppercase text-[#0A1068] tracking-wider flex items-center gap-2">
                  <span>Matching Kitchens &amp; Restaurants ({searchResults.matchedRestaurants.length})</span>
                </h3>
                <span className="text-[11px] font-extrabold text-slate-700">
                  Tap to explore kitchen menu
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-3.5 2xl:gap-4.5">
                {searchResults.matchedRestaurants.map((rest) => (
                  <div
                    key={rest.id}
                    role="button"
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown(() => setActiveRestaurantMenu(rest))}
                    onClick={() => setActiveRestaurantMenu(rest)}
                    className="bg-[#FBF9FE] hover:bg-white rounded-2xl p-3.5 border border-purple-100/80 shadow-xs hover:shadow-md hover:border-purple-300 transition-all flex items-center justify-between gap-3 cursor-pointer group"
                  >
                    <div className="w-16 h-16 relative rounded-xl bg-purple-50 flex-shrink-0 overflow-hidden p-1 border border-purple-100/60">
                      <Image
                        src={rest.image}
                        alt={rest.name}
                        fill
                        sizes="64px"
                        className="object-contain group-hover:scale-105 transition-transform"
                      />
                    </div>

                    <div className="flex-1 min-w-0 pr-1">
                      <h4 className="font-black text-sm text-[#0A1068] truncate group-hover:text-indigo-600 transition-colors">
                        {rest.name}
                      </h4>
                      <p className="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                        {rest.cuisine} • {orderType === "Pickup" ? rest.pickupTiming : rest.timing}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-black text-amber-600 flex items-center gap-0.5">
                          <IconStar className="w-3 h-3 text-amber-500" />
                          <span>{rest.rating}</span>
                        </span>
                        <span className="text-[11px] text-slate-400">•</span>
                        <span className="text-[11px] font-bold text-emerald-600">
                          {rest.deliveryFee || "FREE Delivery"}
                        </span>
                      </div>
                    </div>

                    <span className="text-xs font-black text-indigo-700 group-hover:text-indigo-900 group-hover:translate-x-0.5 transition-all flex-shrink-0">
                      View Menu →
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty State */}
          {searchResults.totalCount === 0 && (
            <div className="text-center py-12">
              <div className="w-14 h-14 mx-auto rounded-full bg-purple-50 flex items-center justify-center text-[#0A1068] mb-3">
                <IconSearch className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-[#0A1068]">No Dishes or Kitchens Found</h3>
              <p className="text-xs font-semibold text-slate-500 mt-1 max-w-sm mx-auto">
                We couldn&apos;t find any items matching &ldquo;{searchQuery}&rdquo;. Try noodles, pizza, pasta, burger, healthy bowl, or dessert!
              </p>
              <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
                {["Noodles", "Pizza", "Burgers", "Healthy", "Dessert", "Pasta"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setSearchQuery(term)}
                    className="bg-purple-100 hover:bg-[#0A1068] text-[#0A1068] hover:text-[#CCFF00] font-black text-xs px-3.5 py-1.5 rounded-full transition-all cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  };

  const filteredLocationSuggestions = useMemo(() => {
    return allLocations.filter((loc) => {
      if (locationCityTab !== "All" && loc.city !== locationCityTab) {
        return false;
      }
      if (customLocationInput.trim()) {
        const q = customLocationInput.toLowerCase().trim();
        const matchName = loc.name.toLowerCase().includes(q);
        const matchCity = loc.city.toLowerCase().includes(q);
        const matchShort = loc.shortName.toLowerCase().includes(q);
        const matchPin = loc.pincode.includes(q);
        return matchName || matchCity || matchShort || matchPin;
      }
      return true;
    });
  }, [customLocationInput, locationCityTab]);

  const allDishesList = useMemo(() => [heroPromoDish, ...allRestaurants], []);

  // ===========================================================================
  // DISH SELECTOR & DRAWER OPENER (WITH HORIZONTAL SCROLL FOCUS)
  // ===========================================================================
  const handleSelectDishWithHorizontalScroll = (
    dish: FoodItem,
    isMobileContext = false,
    openDrawer = true
  ) => {
    setSelectedFoodItem(dish);
    setItemQuantity(1);
    setSelectedAddons([]);
    setSelectedSpice("Medium");

    if (openDrawer) {
      setIsDishDetailOpen(true);
      if (typeof window !== "undefined") {
        const catSlug = getCategorySlug(dish.cuisine || activeFilter || "menu");
        const rest = allRestaurants.find((r) => r.id === dish.restaurantId) || activeRestaurantMenu;
        const restName = rest?.restaurantName || rest?.name || dish.restaurantName || "kitchen";
        const restSlug = slugify(restName);
        const dishSlug = getDishSlug(dish);
        window.history.pushState(null, "", `/${catSlug}/${restSlug}/${dishSlug}`);
      }
    }

    const showcaseEl = isMobileContext ? mobileShowcaseRef.current : desktopShowcaseRef.current;
    if (showcaseEl) {
      showcaseEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    setTimeout(() => {
      const container = isMobileContext ? mobileHorizontalScrollRef.current : desktopHorizontalScrollRef.current;
      const targetCard = document.getElementById(`${isMobileContext ? "m-" : "d-"}dish-card-${dish.id}`);
      if (container && targetCard) {
        const leftPos = targetCard.offsetLeft - container.offsetWidth / 2 + targetCard.offsetWidth / 2;
        container.scrollTo({ left: Math.max(0, leftPos), behavior: "smooth" });
      }
    }, 60);

    showToast(`Viewing ${dish.dishTitle || dish.name}`);
  };

  function closeDishDrawer() {
    setIsDishDetailOpen(false);
    if (typeof window !== "undefined") {
      if (activeRestaurantMenu) {
        const catSlug = getCategorySlug(activeRestaurantMenu.cuisine || activeFilter || "kitchen");
        const restSlug = getRestaurantSlug(activeRestaurantMenu);
        window.history.pushState(null, "", `/${catSlug}/${restSlug}`);
      } else {
        window.history.pushState(null, "", "/");
      }
    }
  }

  function openRestaurantMenu(restaurant: FoodItem) {
    setActiveRestaurantMenu(restaurant);
    if (typeof window !== "undefined") {
      const catSlug = getCategorySlug(restaurant.cuisine || activeFilter || "kitchen");
      const restSlug = getRestaurantSlug(restaurant);
      window.history.pushState(null, "", `/${catSlug}/${restSlug}`);
    }
  }

  function closeRestaurantMenu() {
    setActiveRestaurantMenu(null);
    setActiveFilter("All");
    if (typeof window !== "undefined") {
      window.history.pushState(null, "", "/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function handleCategorySelect(categoryLabel: string, updateHistory = true) {
    const matched = matchCategorySlug(categoryLabel, foodCategories);
    const label = matched ? matched.label : (categoryLabel.charAt(0).toUpperCase() + categoryLabel.slice(1));
    setActiveFilter(label);
    setActiveRestaurantMenu(null);
    setIsDishDetailOpen(false);

    if (updateHistory && typeof window !== "undefined") {
      if (label === "All") {
        window.history.pushState(null, "", "/");
      } else {
        window.history.pushState(null, "", `/${getCategorySlug(label)}`);
      }
      setTimeout(() => {
        const target = document.getElementById("all-restaurants") || document.getElementById("categories-section");
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        }
      }, 50);
    }
  }

  // Dynamic Slug Initializer (URL deep linking e.g. /burger/the-smash-house/double-truffle-smash-cheeseburger)
  useEffect(() => {
    if (initialCategory) {
      const matchedCat = matchCategorySlug(initialCategory, foodCategories);
      if (matchedCat) {
        setActiveFilter(matchedCat.label);
      } else {
        const pretty = initialCategory.charAt(0).toUpperCase() + initialCategory.slice(1);
        setActiveFilter(pretty.endsWith("s") ? pretty : `${pretty}s`);
      }

      if (!initialRestaurant && !initialDish && typeof window !== "undefined") {
        setTimeout(() => {
          const target = document.getElementById("all-restaurants") || document.getElementById("categories-section");
          if (target) {
            target.scrollIntoView({ behavior: "smooth" });
          }
        }, 100);
      }
    }

    if (initialRestaurant) {
      const matchedRest = matchRestaurantSlug(initialRestaurant, allRestaurants);
      if (matchedRest) {
        setActiveRestaurantMenu(matchedRest);
        if (typeof window !== "undefined") {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }
    }

    if (initialDish) {
      const matchedDish = matchDishSlug(initialDish, allAvailableDishes);
      if (matchedDish) {
        handleSelectDishWithHorizontalScroll(matchedDish, isDesktop ? false : true, true);
      }
    }
  }, [initialCategory, initialRestaurant, initialDish, foodCategories, allAvailableDishes, isDesktop]);

  // Window Popstate Listener (Synchronize browser Back & Forward navigation)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handlePopState = () => {
      const path = window.location.pathname;
      if (path === "/" || path === "") {
        setIsDishDetailOpen(false);
        setActiveRestaurantMenu(null);
        setActiveFilter("All");
        return;
      }

      const segments = path.split("/").filter(Boolean);
      if (segments.length >= 1) {
        const catMatch = matchCategorySlug(segments[0], foodCategories);
        if (catMatch) setActiveFilter(catMatch.label);
      }
      if (segments.length >= 2) {
        const restMatch = matchRestaurantSlug(segments[1], allRestaurants);
        if (restMatch) setActiveRestaurantMenu(restMatch);
      } else {
        setActiveRestaurantMenu(null);
      }
      if (segments.length >= 3) {
        const dishMatch = matchDishSlug(segments[2], allAvailableDishes);
        if (dishMatch) {
          setSelectedFoodItem(dishMatch);
          setIsDishDetailOpen(true);
        }
      } else {
        setIsDishDetailOpen(false);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [foodCategories, allAvailableDishes]);

  const scrollTrack = (direction: "left" | "right", isMobileContext = false) => {
    const container = isMobileContext ? mobileHorizontalScrollRef.current : desktopHorizontalScrollRef.current;
    if (container) {
      const delta = direction === "left" ? -280 : 280;
      container.scrollBy({ left: delta, behavior: "smooth" });
    }
  };

  // Inbound Deep Links & Parameter Listener (?ref=CODE, ?q=BURGER, ?category=PIZZA, ?dish=SPAGHETTI)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        const params = new URLSearchParams(window.location.search);

        // 1. Referral Code
        const refParam = params.get("ref");
        if (refParam && refParam.trim()) {
          const cleanRef = refParam.trim().toUpperCase();
          localStorage.setItem("fasoo_referral_code", cleanRef);
          showToast(`Referral Code "${cleanRef}" applied! Get ₹150 OFF on orders above ₹450.`);
        }

        // 2. Search Query (e.g. ?q=burger or ?search=pizza)
        const qParam = params.get("q") || params.get("search");
        if (qParam && qParam.trim()) {
          setSearchQuery(qParam.trim());
          setIsSearchSubmitted(true);
          setIsSearchFocused(false);
        }

        // 3. Category Filter (e.g. ?category=Pizza or ?category=Biryani)
        const catParam = params.get("category");
        if (catParam && catParam.trim()) {
          setActiveFilter(catParam.trim());
        }

        // 4. Dish Drawer (e.g. ?dish=hero-pasta-pomodoro or ?dish=spaghetti or ?dish=smash-patty)
        const dishParam = params.get("dish");
        if (dishParam && dishParam.trim()) {
          const cleanDishParam = dishParam.trim().toLowerCase();
          const matchedDish = allAvailableDishes.find((d) =>
            d.id.toLowerCase() === cleanDishParam ||
            d.name.toLowerCase().includes(cleanDishParam) ||
            (d.dishTitle && d.dishTitle.toLowerCase().includes(cleanDishParam))
          );
          if (matchedDish) {
            handleSelectDishWithHorizontalScroll(matchedDish, isDesktop ? false : true, true);
          }
        }
      } catch { }
    }
  }, [allAvailableDishes, isDesktop]);

  const handleOpenDishByQuery = (dishQuery: string) => {
    if (!dishQuery) return;
    const clean = dishQuery.trim();
    // 1. Try slug match
    const matchedSlug = matchDishSlug(clean, allAvailableDishes);
    // 2. Fallback to name, title or id match
    const matched =
      matchedSlug ||
      allAvailableDishes.find((d) => {
        const c = clean.toLowerCase();
        const n = (d.name || "").toLowerCase();
        const dt = (d.dishTitle || "").toLowerCase();
        const id = (d.id || "").toLowerCase();
        return (
          id === c ||
          n === c ||
          dt === c ||
          n.includes(c) ||
          dt.includes(c) ||
          c.includes(slugify(n)) ||
          c.includes(slugify(dt))
        );
      });

    if (matched) {
      // If the dish belongs to a specific kitchen, open that restaurant
      const parentRest = allRestaurants.find((r) => r.id === matched.restaurantId);
      if (parentRest) {
        setActiveRestaurantMenu(parentRest);
      }
      handleSelectDishWithHorizontalScroll(matched, isDesktop ? false : true, true);
    }
  };

  const handleOpenRestaurantByQuery = (restQuery: string) => {
    if (!restQuery) return;
    const clean = restQuery.trim();
    // 1. Try slug match
    const matchedSlug = matchRestaurantSlug(clean, allRestaurants);
    // 2. Fallback to name or id match
    const matched =
      matchedSlug ||
      allRestaurants.find((r) => {
        const c = clean.toLowerCase();
        const n = (r.name || "").toLowerCase();
        const rn = (r.restaurantName || "").toLowerCase();
        const id = (r.id || "").toLowerCase();
        return (
          id === c ||
          n === c ||
          rn === c ||
          n.includes(c) ||
          rn.includes(c) ||
          c.includes(slugify(n)) ||
          c.includes(slugify(rn))
        );
      });

    if (matched) {
      setActiveRestaurantMenu(matched);
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  // ===========================================================================
  // RESTAURANT MENU VIEW (VIDEO REFERENCE AT 00:03 - 00:17)
  // ===========================================================================
  const renderRestaurantMenuView = (restaurant: FoodItem) => {
    const rawList = dynamicRestaurantMenus[restaurant.id] || dynamicRestaurantMenus[restaurant.restaurantId || ""] || restaurantMenus[restaurant.id] || [restaurant];
    const menuItems = rawList.filter((item) => {
      if (isVegOnly && !item.isVeg) return false;
      return true;
    });

    return (
      <div className="w-full max-w-full min-w-0 min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col pb-28 animate-fade-in overflow-x-clip">
        {/* Sticky Header - Spans Full Width Across Desktop and Mobile */}
        <nav aria-label="Restaurant Header" className="sticky top-0 z-40 bg-gradient-to-r from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white shadow-xl border-b border-indigo-900/30 w-full">
          <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-3 sm:px-6 2xl:px-8 py-2 h-14 sm:h-16 2xl:h-18 flex items-center justify-between gap-2">
            {/* Left: Back Button & Kitchen Identity */}
            <div className="flex items-center gap-2 sm:gap-3.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={closeRestaurantMenu}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-all active:scale-95 flex-shrink-0 shadow-sm"
                title="Back to all restaurants"
              >
                <IconArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
              </button>

              <div className="relative w-9 h-9 rounded-xl bg-white/10 p-1 hidden sm:flex items-center justify-center flex-shrink-0 overflow-hidden border border-white/20">
                <Image
                  src={restaurant.image}
                  alt={restaurant.name}
                  fill
                  sizes="36px"
                  className="object-contain p-0.5"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                  }}
                />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm sm:text-base font-black text-white leading-tight truncate">
                    <span className="sm:hidden">FASOO</span>
                    <span className="hidden sm:inline">{restaurant.name}</span>
                  </span>
                  <span className="bg-[#CCFF00] text-[#0A1068] font-black text-[9px] sm:text-[10px] px-1.5 py-0.2 rounded-full uppercase flex-shrink-0 shadow-xs">
                    Verified
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-semibold text-indigo-200 truncate hidden xs:block mt-0.5">
                  {restaurant.cuisine} • {restaurant.timing} • {restaurant.deliveryFee || "FREE Delivery"}
                </p>
              </div>
            </div>

            {/* Right: Veg Toggle Slider, Favourites, and Cart Shortcut - Single Row Always */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
              {/* Veg Toggle Slider */}
              <button
                type="button"
                role="switch"
                aria-checked={isVegOnly}
                aria-label="Toggle Pure Veg Only"
                onClick={() => {
                  setIsVegOnly((v) => {
                    const next = !v;
                    showToast(next ? "100% Pure Veg Mode Enabled" : "Showing All Items");
                    return next;
                  });
                }}
                className={`hidden sm:flex cursor-pointer items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full border transition-all select-none shadow-xs ${isVegOnly
                  ? "bg-emerald-950/90 border-emerald-400 text-emerald-300 ring-1 ring-emerald-400/50"
                  : "bg-white/10 border-white/20 hover:bg-white/15 text-white"
                  }`}
                title="Toggle Pure Veg Only"
              >
                <span className="w-3 h-3 border border-emerald-400 rounded-xs flex items-center justify-center p-0.5 bg-white">
                  <span className="w-1 h-1 rounded-full bg-emerald-600"></span>
                </span>
                <span className="text-[10px] sm:text-[11px] font-black tracking-wider uppercase">
                  VEG
                </span>
                <div
                  className={`w-5 sm:w-6 h-3 rounded-full p-0.5 transition-colors duration-200 flex items-center ${isVegOnly ? "bg-emerald-400 justify-end" : "bg-white/30 justify-start"
                    }`}
                >
                  <div className="w-2 h-2 rounded-full bg-white shadow-xs"></div>
                </div>
              </button>

              {/* Refer & Earn Button */}
              <button
                type="button"
                onClick={() => setIsReferralModalOpen(true)}
                className="hidden sm:flex bg-gradient-to-r from-[#CCFF00] to-lime-300 hover:brightness-105 text-[#0A1068] px-2.5 sm:px-3 py-1 rounded-full font-black text-[11px] sm:text-xs items-center gap-1 transition-all active:scale-95 cursor-pointer flex-shrink-0 shadow-sm"
                title="Refer Friends & Earn ₹150 Vouchers"
              >
                <IconGift className="w-3.5 h-3.5 text-[#0A1068]" />
                <span className="hidden xs:inline">Earn ₹150</span>
              </button>

              {/* Favourites Button */}
              <button
                type="button"
                onClick={() => toggleFavorite(restaurant.id, restaurant.name)}
                className="hidden sm:flex w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/10 hover:bg-white/20 items-center justify-center text-white border border-white/20 cursor-pointer transition-transform active:scale-95 flex-shrink-0"
                title="Save Kitchen"
              >
                <IconHeart className="w-4 h-4" filled={favoriteIds.includes(restaurant.id)} />
              </button>

              {/* Cart Button */}
              <Link
                href="/cart"
                className="relative flex items-center gap-1.5 bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-full font-black text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer flex-shrink-0"
              >
                <IconCart className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#0A1068]" />
                <span className="bg-[#0A1068] text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                  {totalCartCount}
                </span>
                {totalCartCount > 0 && (
                  <span className="font-black text-xs hidden sm:inline ml-0.5 whitespace-nowrap">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </nav>

        {/* Restaurant Hero Banner - Compact on Mobile, Spacious on Desktop */}
        <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] w-full mx-auto px-3.5 sm:px-6 2xl:px-8 pt-3 sm:pt-5 2xl:pt-7 pb-2">
          <div className="bg-gradient-to-br from-[#0306CA] via-[#0A1068] to-[#12198C] text-white rounded-2xl sm:rounded-[32px] 2xl:rounded-[40px] p-3.5 sm:p-8 2xl:p-10 shadow-xl relative overflow-hidden flex flex-row items-center justify-between gap-3 sm:gap-6 border border-white/10">
            <div className="flex-1 min-w-0 space-y-1.5 sm:space-y-3 z-10">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 bg-[#CCFF00] text-[#0A1068] font-black text-[10px] sm:text-xs px-2 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider shadow-xs">
                  <span>Verified Gourmet</span>
                  <IconStar className="w-3 h-3 text-amber-500 fill-amber-400" />
                </span>
                <span className="bg-white/15 backdrop-blur-xs text-white text-[10px] sm:text-xs font-bold px-2 sm:px-3 py-0.5 sm:py-1 rounded-full">
                  {restaurant.cuisine}
                </span>
                <span className="bg-emerald-500/25 text-emerald-300 border border-emerald-400/40 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black hidden xs:inline-block">
                  Up to 50% OFF
                </span>
              </div>

              <h2 className="text-lg sm:text-3xl lg:text-4xl font-black tracking-tight text-white leading-tight truncate">
                {restaurant.name}
              </h2>

              <p className="text-[11px] sm:text-xs lg:text-sm text-indigo-100 font-medium line-clamp-2 leading-relaxed max-w-2xl">
                {restaurant.description}
              </p>

              <div className="flex items-center gap-1.5 sm:gap-2.5 text-[10px] sm:text-xs font-bold pt-0.5 flex-wrap">
                <span className="bg-white/15 px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                  <IconStar className="w-3 h-3 text-amber-400" />
                  <span className="text-white font-black">{restaurant.rating}</span>
                  <span className="text-indigo-200 hidden xs:inline">({restaurant.ratingCount})</span>
                </span>
                <span className="bg-white/15 px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                  <IconClock className="w-3 h-3 text-indigo-200" />
                  <span>{restaurant.timing}</span>
                </span>
                <span className="bg-white/15 px-2 sm:px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs hidden xs:flex">
                  <IconDeliveryBike className="w-3 h-3 text-[#CCFF00]" />
                  <span>{restaurant.deliveryFee || "FREE"}</span>
                </span>
                <span className="bg-white/15 px-2 sm:px-2.5 py-1 rounded-full items-center gap-1 shadow-xs hidden sm:flex">
                  <IconShield className="w-3 h-3 text-emerald-300" />
                  <span>100% Hygienic</span>
                </span>
              </div>
            </div>

            <div className="relative w-20 h-20 xs:w-24 xs:h-24 sm:w-40 sm:h-40 md:w-48 md:h-48 rounded-xl sm:rounded-3xl overflow-hidden flex-shrink-0 bg-white/10 backdrop-blur-xs p-1.5 sm:p-3 border border-white/20 shadow-lg flex items-center justify-center">
              <Image
                src={restaurant.image}
                alt={restaurant.name}
                fill
                sizes="(max-width: 640px) 96px, 192px"
                className="object-contain p-1 drop-shadow-xl hover:scale-105 transition-transform"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                }}
              />
            </div>
          </div>
        </div>

        {/* Menu Items Section - Responsive Grid on Desktop to Fill Space Elegantly */}
        <main className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] w-full mx-auto px-4 sm:px-6 2xl:px-8 py-6 2xl:py-8">
          <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
            <div>
              <h3 className="text-xl sm:text-2xl 2xl:text-3xl font-black text-[#0A1068] tracking-tight">
                Recommended Menu Items ({menuItems.length})
              </h3>
              <p className="text-xs 2xl:text-sm font-bold text-slate-500 mt-0.5">
                Freshly prepared to order • Click any item to customize recipe &amp; add-ons
              </p>
            </div>

            {isVegOnly && (
              <span className="bg-emerald-100 text-emerald-800 text-xs 2xl:text-sm font-black px-3 py-1 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
                Filtering: Pure Veg Menu Only
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-5 2xl:gap-6">
            {menuItems.map((item) => {
              const matchingCartItems = cart.filter((c) => c.dishId === item.id || c.id === item.id);
              const totalItemQty = matchingCartItems.reduce((sum, c) => sum + c.quantity, 0);
              const isItemInCart = totalItemQty > 0;
              const itemStock = getDishStock(item);
              const isOutOfStock = itemStock <= 0;

              return (
                <div
                  key={item.id}
                  tabIndex={0}
                  onKeyDown={handleCardKeyDown(() => {
                    setSelectedFoodItem(item);
                    setItemQuantity(1);
                    setSelectedAddons([]);
                    setSelectedSpice("Medium");
                    setIsDishDetailOpen(true);
                  })}
                  onClick={() => {
                    setSelectedFoodItem(item);
                    setItemQuantity(1);
                    setSelectedAddons([]);
                    setSelectedSpice("Medium");
                    setIsDishDetailOpen(true);
                  }}
                  className="bg-white rounded-[24px] p-4 sm:p-5 border border-purple-100 shadow-[0_4px_16px_rgba(10,16,104,0.04)] hover:shadow-[0_8px_24px_rgba(10,16,104,0.08)] transition-all flex items-start justify-between gap-4 cursor-pointer group"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className={`w-3.5 h-3.5 border-2 ${item.isVeg ? "border-green-600" : "border-red-600"} rounded-xs flex items-center justify-center p-0.5 bg-white`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.isVeg ? "bg-green-600" : "bg-red-600"}`}></span>
                      </span>
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {item.isVeg ? "Veg" : "Non-Veg"}
                      </span>
                    </div>

                    <h4 className="font-black text-sm sm:text-base text-[#0A1068] group-hover:text-indigo-600 transition-colors leading-tight">
                      {item.dishTitle || item.name}
                    </h4>

                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-black text-sm text-[#0A1068]">
                        ₹{item.price}
                      </span>
                      {item.originalPrice && (
                        <span className="text-xs font-bold text-slate-600 line-through">
                          ₹{item.originalPrice}
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-semibold text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {item.options && item.options.length > 0 && (
                        <span className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider bg-indigo-50 px-2 py-0.5 rounded-md">
                          Customisable
                        </span>
                      )}
                      {isOutOfStock ? (
                        <span className="text-[10px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md uppercase">
                          Sold Out
                        </span>
                      ) : itemStock <= 10 ? (
                        <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-md animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Few left! Hurry order now ({itemStock})</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-slate-500">
                          {itemStock} in stock
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-center flex-shrink-0">
                    <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-gradient-to-br from-[#F7F3FD] to-[#EDE7F6] overflow-hidden p-1 border border-purple-100/70 shadow-xs flex items-center justify-center">
                      <Image
                        src={getDishImageSource(item)}
                        alt={item.name}
                        fill
                        sizes="112px"
                        className="object-contain p-1 group-hover:scale-105 transition-transform"
                      />
                    </div>

                    {isItemInCart ? (
                      <div
                        onClick={(e) => e.stopPropagation()}
                        className="mt-2 flex items-center border border-emerald-500 rounded-xl bg-white shadow-xs p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const targetItem = matchingCartItems[matchingCartItems.length - 1];
                            if (targetItem) updateCartQty(targetItem.id, -1);
                          }}
                          className="w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center font-black text-xs text-emerald-800">
                          {totalItemQty}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const targetItem = matchingCartItems[matchingCartItems.length - 1];
                            if (targetItem) updateCartQty(targetItem.id, 1);
                          }}
                          className="w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    ) : isOutOfStock ? (
                      <button
                        type="button"
                        disabled
                        className="mt-2 py-1.5 px-3 bg-slate-100 text-slate-400 border border-slate-200 rounded-xl text-xs font-black cursor-not-allowed"
                      >
                        Sold Out
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedFoodItem(item);
                          setItemQuantity(1);
                          setSelectedAddons([]);
                          setSelectedSpice("Medium");
                          setIsDishDetailOpen(true);
                        }}
                        className="mt-2 py-1.5 px-4 bg-white hover:bg-slate-50 border-2 border-[#0A1068] text-[#0A1068] rounded-xl text-xs font-black shadow-xs hover:shadow-md transition-all cursor-pointer active:scale-95 flex items-center gap-1"
                      >
                        <span>ADD</span>
                        <span className="text-[#0A1068] font-bold">+</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </main>

        {/* Floating Bottom Cart Bar */}
        {totalCartCount > 0 && (
          <div className="fixed bottom-5 inset-x-4 max-w-lg mx-auto z-40 bg-[#0A1068] text-white p-3.5 rounded-2xl shadow-2xl flex items-center justify-between border-2 border-[#CCFF00] animate-slide-up">
            <div className="flex items-center gap-2 font-black text-sm text-white">
              <span className="bg-[#CCFF00] text-[#0A1068] text-xs font-black px-2.5 py-0.5 rounded-full shadow-xs">
                {totalCartCount}
              </span>
              <span>
                {totalCartCount} {totalCartCount === 1 ? "Item" : "Items"} · ₹{grandTotal.toLocaleString("en-IN")}
              </span>
            </div>

            <Link
              href="/cart"
              className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs py-2 px-4 rounded-xl shadow-md flex items-center gap-1.5 transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            >
              <span>View Cart</span>
              <span className="text-sm font-black">→</span>
            </Link>
          </div>
        )}
      </div>
    );
  };

  // ===========================================================================
  // DYNAMIC HOMEPAGE COMPONENT BUILDER & SECTION RENDERERS
  // ===========================================================================
  const renderMobileSection = (sectionId: string, customTitle?: string, config: Partial<HomeSectionConfig> = {}) => {
    const visibleCategories = foodCategories.slice(0, config.mobileItemLimit);
    const visibleRestaurants = filteredRestaurants.slice(0, config.mobileItemLimit);
    const visibleDishes = (sanityCuratedDishes.length > 0 ? sanityCuratedDishes : allAvailableDishes).slice(0, config.mobileItemLimit ?? (sanityCuratedDishes.length > 0 ? undefined : 6));
    switch (sectionId) {
      case "videoBanner":
        return <HomepageVideoBanner key="m-video-banner" banner={homepageVideo} isDesktop={false} heading={customTitle} />;
      case "banners":
        return (
          <BannerCarousel
            key="m-banners"
            banners={sanityBanners.slice(0, config.mobileItemLimit)}
            isDesktop={false}
            orderType={orderType}
            locationShortName={currentLocation.shortName}
            onSelectHeroDish={() => handleSelectDishWithHorizontalScroll(heroPromoDish, true)}
            onFilterSearch={(query) => {
              setSearchQuery(query);
              setIsSearchSubmitted(true);
              setIsSearchFocused(false);
            }}
            onSelectCategory={handleCategorySelect}
            onSelectDish={handleOpenDishByQuery}
            onSelectRestaurant={handleOpenRestaurantByQuery}
            onOpenCart={() => setIsCartModalOpen(true)}
          />
        );

      case "categories":
        return (
          <section key="m-categories" className="mt-4 px-3.5">
            <div className="flex items-center justify-between">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <h2 className="text-[20px] font-black text-[#0A1068] tracking-tight">
                  {customTitle || "What are you hungry for?"}
                </h2>
                {config.showItemCount === true && <span className="rounded-full bg-[#0A1068] px-2 py-1 text-[10px] font-bold text-[#CCFF00]">{visibleCategories.length} Categories</span>}
              </div>
              <span className="text-[10px] font-black text-slate-800 tracking-wide">Tap to scroll</span>
            </div>

            <div className="mt-2.5 flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-1 px-1 overscroll-x-contain touch-pan-x">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    handleCategorySelect(cat.label);
                    handleSelectDishWithHorizontalScroll(cat.foodItem, true, true);
                  }}
                  className="flex flex-col items-center group shrink-0 w-[64px] active:scale-95 transition-transform cursor-pointer"
                  title={`Tap to customize ${cat.label}`}
                >
                  <div className="w-[62px] h-[52px] relative transition-transform group-hover:scale-105 rounded-[16px] bg-[#F7F2FD] p-1 border border-purple-100 flex items-center justify-center">
                    <Image
                      src={cat.mobileImage || cat.image}
                      alt={cat.label}
                      fill
                      sizes="62px"
                      loading="lazy"
                      decoding="async"
                      className="object-contain rounded-[12px]"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                      }}
                    />
                  </div>
                  <span className="font-extrabold text-[12px] text-[#0A1068] mt-1 tracking-tight text-center truncate w-full">
                    {cat.label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        );

      case "restaurants":
        return (
          <section key="m-restaurants" className="mt-4">
            <div className="px-3.5 flex items-center justify-between">
              <h2 className="text-[20px] font-black text-[#0A1068] tracking-tight">
                {customTitle || "Restaurants near you"}
                {config.showItemCount !== false && <span className="ml-2 inline-block rounded-full bg-[#0A1068] px-2 py-1 align-middle text-[10px] font-bold text-[#CCFF00]">{visibleRestaurants.length} Kitchens</span>}
              </h2>
              <button
                type="button"
                onClick={() => setIsSeeAllModalOpen(true)}
                className="min-h-[36px] px-2 text-[#991B1B] hover:text-[#EA384D] font-black text-[13px] flex items-center gap-1 hover:underline active:scale-95 transition-all cursor-pointer"
              >
                <span>See all</span>
                <IconArrowRight className="w-3.5 h-3.5 text-[#991B1B]" />
              </button>
            </div>

            {/* Filter Chips with SVGs (NO EMOJIS!) */}
            <div className="px-3.5 mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 overscroll-x-contain touch-pan-x">
              {["All", "Egg", "Offers", "Top Rated"].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    const next = activeFilter === chip ? "All" : chip;
                    setActiveFilter(next);
                    if (typeof window !== "undefined" && next === "All") {
                      window.history.pushState(null, "", "/");
                    }
                  }}
                  className={`min-h-[36px] py-1.5 px-3.5 rounded-full font-black text-[12px] transition-all shadow-sm flex-shrink-0 active:scale-95 cursor-pointer flex items-center gap-1 ${activeFilter === chip
                    ? "bg-[#0A1068] text-white"
                    : "bg-white text-[#0A1068] border border-purple-200/50"
                    }`}
                >
                  {chip === "Egg" && <IconEgg className="w-3.5 h-3.5 text-amber-500" />}
                  {chip === "Offers" && <IconTicket className="w-3.5 h-3.5 text-indigo-500" />}
                  {chip === "Top Rated" && <IconStar className="w-3.5 h-3.5 text-amber-500" />}
                  <span>{chip}</span>
                </button>
              ))}
            </div>

            {/* Mobile Restaurant Cards */}
            <div className="px-3.5 mt-2.5 space-y-2.5">
              {visibleRestaurants.map((restaurant) => {
                const inCartItem = cart.find((c) => c.id === restaurant.id);
                const override = foodPriceOverrides[restaurant.id] || foodPriceOverrides[restaurant.name.toLowerCase().replace(/[^a-z0-9]/g, '-')];
                return (
                  <div
                    key={restaurant.id}
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown(() => openRestaurantMenu(restaurant))}
                    onClick={() => openRestaurantMenu(restaurant)}
                    className="bg-white rounded-[24px] p-2.5 shadow-[0_4px_14px_rgba(10,16,104,0.04)] border border-purple-100/50 flex items-center justify-between gap-2.5 cursor-pointer hover:shadow-[0_6px_20px_rgba(10,16,104,0.08)] active:scale-[0.99] transition-all relative overflow-hidden group"
                  >
                    <div className="w-[72px] h-[72px] relative flex-shrink-0 rounded-[20px] bg-[#F5EEFD] p-1 border border-purple-100/60 overflow-hidden flex items-center justify-center">
                      {(override?.mobileVideoUrl || override?.videoUrl || restaurant.mobileVideoUrl || restaurant.videoUrl) ? (
                        <video
                          src={override?.mobileVideoUrl || override?.videoUrl || restaurant.mobileVideoUrl || restaurant.videoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover rounded-[16px]"
                        />
                      ) : (
                        <Image
                          src={override?.mobileImageUrl || override?.imageUrl || restaurant.mobileImage || restaurant.image}
                          alt={restaurant.name}
                          fill
                          sizes="72px"
                          loading="lazy"
                          decoding="async"
                          className="object-cover rounded-[16px] group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "/assets/restaurants/architecture-v2/nori-noodles-mobile.webp";
                          }}
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-black text-[15px] text-[#0A1068] tracking-tight leading-tight truncate">
                          {restaurant.name}
                        </h3>
                      </div>

                      <div className="text-[12px] font-bold text-[#595E73] flex items-center gap-1 mt-0.5 flex-wrap">
                        <span>{restaurant.cuisine}</span>
                        <span>•</span>
                        <span className="text-[#0A1068] font-black">From ₹{restaurant.price}</span>
                        <span>•</span>
                        <span className="font-extrabold text-[#0A1068] flex items-center gap-0.5">
                          <span>{restaurant.rating}</span>
                          <IconStar className="w-2.5 h-2.5 text-amber-500" />
                        </span>
                        <span className="text-slate-600 font-semibold">({restaurant.ratingCount})</span>
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11.5px] font-bold text-[#595E73]">
                          {orderType === "Pickup" ? restaurant.pickupTiming : restaurant.timing}
                        </span>
                        {restaurant.discountBadge && (
                          <span className="bg-[#CCFF00] text-[#0A1068] font-black text-[10.5px] px-2 py-0.5 rounded-full">
                            {restaurant.discountBadge}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex-shrink-0 flex flex-col items-end justify-center pr-1 gap-1.5">
                      <span className="bg-[#0A1068] text-white text-[11px] font-black px-2.5 py-1.5 rounded-xl shadow-xs flex items-center gap-1 group-hover:bg-[#141A88] transition-colors">
                        <span>Menu</span>
                        <IconArrowRight className="w-3 h-3 text-[#CCFF00]" />
                      </span>
                      {restaurant.tagType === "popular" && (
                        <span className="text-[9px] font-black uppercase tracking-wider text-amber-950 bg-amber-100 px-1.5 py-0.5 rounded-md border border-amber-300">
                          Popular
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "curatedDishes":
        return (
          <section key="m-curatedDishes" className="mt-5 px-3.5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <h2 className="text-[20px] font-black text-[#0A1068] tracking-tight">
                  {customTitle || "Curated Gourmet Specials"}
                </h2>
                {config.showItemCount === true && <span className="rounded-full bg-[#0A1068] px-2 py-1 text-[10px] font-bold text-[#CCFF00]">{visibleDishes.length} Dishes</span>}
                <Sparks color="#CCFF00" className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto no-scrollbar scroll-smooth pb-2 pt-1 touch-pan-x">
              {visibleDishes.map((dish: any) => {
                const pricing = getEffectiveDishPricing(dish);
                const dishStock = getDishStock(dish);
                const isOutOfStock = dishStock <= 0;
                return (
                  <div
                    key={dish.id}
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown(() => handleOpenDishByQuery(dish.dishTitle || dish.name))}
                    onClick={() => handleOpenDishByQuery(dish.dishTitle || dish.name)}
                    className="w-[190px] shrink-0 bg-white rounded-2xl p-2.5 shadow-[0_4px_16px_rgba(10,16,104,0.06)] border border-purple-100 flex flex-col justify-between cursor-pointer active:scale-95 transition-all group"
                  >
                    <div className="w-full h-28 relative rounded-xl bg-[#F7F2FD] overflow-hidden p-1 flex items-center justify-center">
                      {(dish.mobileVideoUrl || dish.videoUrl) ? (
                        <video
                          src={dish.mobileVideoUrl || dish.videoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <Image
                          src={getDishImageSource(dish, true)}
                          alt={dish.dishTitle || dish.name}
                          fill
                          sizes="190px"
                          className="object-contain rounded-lg group-hover:scale-105 transition-transform"
                        />
                      )}
                      {(pricing.badgeText || dish.badgeText) && (
                        <span className="absolute top-1.5 left-1.5 bg-[#0A1068] text-[#CCFF00] font-black text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs max-w-[85%] truncate">
                          {pricing.badgeText || dish.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="mt-2">
                      <h3 className="font-black text-xs text-[#0A1068] line-clamp-1 leading-snug">
                        {dish.dishTitle || dish.name}
                      </h3>
                      <p className="text-[10px] font-bold text-slate-500 truncate mt-0.5">
                        {dish.restaurantName}
                      </p>
                      {isOutOfStock ? (
                        <span className="text-[8.5px] font-black text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded-md mt-0.5 inline-block uppercase">
                          Sold Out
                        </span>
                      ) : dishStock <= 10 ? (
                        <span className="inline-flex items-center gap-1 text-[8.5px] font-black text-amber-800 bg-amber-50 border border-amber-300 px-1.5 py-0.5 rounded-md mt-0.5 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                          <span>Few left! Hurry ({dishStock})</span>
                        </span>
                      ) : (
                        <span className="text-[8.5px] font-bold text-slate-400 mt-0.5 inline-block">
                          {dishStock} available
                        </span>
                      )}
                      <div className="flex items-center justify-between mt-2 pt-1 border-t border-purple-50">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-xs text-[#0A1068]">₹{pricing.price}</span>
                            {pricing.originalPrice && pricing.originalPrice > pricing.price && (
                              <span className="text-[10px] text-slate-600 line-through font-bold">₹{pricing.originalPrice}</span>
                            )}
                          </div>
                          {pricing.remainingText && pricing.remainingText !== "Ongoing Offer" && (
                            <span className="text-[8.5px] font-bold text-amber-600 truncate mt-0.5">
                              {pricing.remainingText}
                            </span>
                          )}
                        </div>
                        {isOutOfStock ? (
                          <button disabled className="bg-slate-100 text-slate-400 font-bold text-[10px] px-2.5 py-1 rounded-lg cursor-not-allowed">
                            Sold Out
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(dish);
                              showToast(`Added ${dish.dishTitle || dish.name} to cart!`);
                            }}
                            className="min-h-[34px] bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer active:scale-95 transition-transform"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "referral":
        return (
          <section key="m-referral" className="px-3.5 mt-4">
            <button
              type="button"
              onClick={() => setIsReferralModalOpen(true)}
              className="w-full text-left bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141B88] rounded-2xl p-3.5 text-white flex items-center justify-between shadow-lg border border-purple-200/20 cursor-pointer active:scale-98 transition-all"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#CCFF00] flex items-center justify-center text-[#0A1068] font-black text-base shadow-sm">
                  <IconGift className="w-4 h-4 text-[#0A1068]" />
                </div>
                <div>
                  <h4 className="font-black text-xs text-white">
                    {customTitle || "Refer Friends, Get ₹150 OFF"}
                  </h4>
                  <p className="text-[10px] text-purple-200 font-medium">Earn ₹150 vouchers on their first order</p>
                </div>
              </div>
              <span className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs px-3 py-2 rounded-xl shadow-xs">
                Invite
              </span>
            </button>
          </section>
        );

      default:
        return null;
    }
  };

  const renderDesktopSection = (sectionId: string, customTitle?: string, config: Partial<HomeSectionConfig> = {}) => {
    const visibleCategories = foodCategories.slice(0, config.desktopItemLimit);
    const visibleRestaurants = filteredRestaurants.slice(0, config.desktopItemLimit);
    const visibleDishes = (sanityCuratedDishes.length > 0 ? sanityCuratedDishes : allAvailableDishes).slice(0, config.desktopItemLimit ?? (sanityCuratedDishes.length > 0 ? undefined : 4));
    switch (sectionId) {
      case "videoBanner":
        return <HomepageVideoBanner key="d-video-banner" banner={homepageVideo} isDesktop={true} heading={customTitle} />;
      case "banners":
        return (
          <BannerCarousel
            key="d-banners"
            banners={sanityBanners.slice(0, config.desktopItemLimit)}
            isDesktop={true}
            orderType={orderType}
            locationShortName={currentLocation.shortName}
            onSelectHeroDish={() => {
              const target = allRestaurants[0];
              openRestaurantMenu(target);
            }}
            onFilterSearch={(query) => {
              setSearchQuery(query);
              setIsSearchSubmitted(true);
              setIsSearchFocused(false);
            }}
            onSelectCategory={handleCategorySelect}
            onSelectDish={handleOpenDishByQuery}
            onSelectRestaurant={handleOpenRestaurantByQuery}
            onOpenCart={() => setIsCartModalOpen(true)}
          />
        );

      case "categories":
        return (
          <section key="d-categories" className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 py-4 2xl:py-7">
            <div className="flex items-center justify-between mb-4 2xl:mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl 2xl:text-3xl font-black text-[#0A1068] tracking-tight">
                  {customTitle || "What are you hungry for?"}
                </h2>
                {config.showItemCount === true && <span className="rounded-full bg-[#0A1068] px-3 py-1 text-xs font-bold text-[#CCFF00]">{visibleCategories.length} Categories</span>}
              </div>
            </div>

            <div className="w-full grid grid-cols-4 sm:grid-cols-4 lg:grid-cols-8 gap-3 sm:gap-4 2xl:gap-5">
              {visibleCategories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    const target =
                      allRestaurants.find(
                        (r) =>
                          r.cuisine.toLowerCase() === cat.label.toLowerCase() ||
                          r.id === cat.foodItem.id
                      ) || allRestaurants[0];
                    handleCategorySelect(cat.label, false);
                    openRestaurantMenu(target);
                  }}
                  className="w-full bg-white rounded-[24px] 2xl:rounded-[30px] p-4 2xl:p-5 flex flex-col items-center justify-center border border-purple-100/60 shadow-[0_6px_20px_rgba(10,16,104,0.04)] hover:shadow-[0_12px_28px_rgba(10,16,104,0.1)] hover:-translate-y-1 transition-all group cursor-pointer"
                >
                  <div className="w-20 h-16 2xl:w-26 2xl:h-22 relative transition-transform group-hover:scale-110 rounded-[18px] 2xl:rounded-[22px] bg-[#F7F2FD] p-1.5 2xl:p-2 overflow-hidden flex items-center justify-center">
                    <Image
                      src={cat.image}
                      alt={cat.label}
                      fill
                      sizes="(min-width: 1536px) 110px, 80px"
                      className="object-contain rounded-[14px]"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                      }}
                    />
                  </div>
                  <span className="font-black text-base 2xl:text-lg text-[#0A1068] mt-2 2xl:mt-2.5 group-hover:text-indigo-600 transition-colors">
                    {cat.label}
                  </span>
                  {cat.count && cat.count.trim() ? (
                    <span className="text-[11px] 2xl:text-xs font-bold text-slate-600 mt-0.5">
                      {cat.count}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </section>
        );

      case "restaurants":
        return (
          <section key="d-restaurants" className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-4 sm:px-6 2xl:px-8 py-6 2xl:py-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 2xl:mb-8">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-2xl 2xl:text-3xl font-black text-[#0A1068] tracking-tight">
                  {customTitle || "Restaurants near you"}
                </h2>
                {config.showItemCount !== false && <span className="bg-[#0A1068] text-[#CCFF00] font-black text-xs 2xl:text-sm px-3 2xl:px-3.5 py-1 rounded-full whitespace-nowrap shadow-xs">
                  {visibleRestaurants.length} Kitchens
                </span>}
              </div>

              {/* Desktop Filter Chips with SVGs (NO EMOJIS!) */}
              <div className="flex items-center gap-2 2xl:gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setIsFavoritesModalOpen(true)}
                  className="py-1.5 2xl:py-2 px-3.5 2xl:px-4 rounded-full font-black text-xs 2xl:text-sm transition-all shadow-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap bg-white text-[#EA384D] border border-rose-200 hover:border-rose-400 hover:bg-rose-50/50 hover:scale-105"
                  title="View Saved Dishes & Restaurants"
                >
                  <IconHeart className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-[#EA384D]" filled={favoriteIds.length > 0} />
                  <span>Favourites {favoriteIds.length > 0 ? `(${favoriteIds.length})` : ""}</span>
                </button>
                {["All", "Egg", "Offers", "Top Rated"].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      const next = activeFilter === chip ? "All" : chip;
                      setActiveFilter(next);
                      if (typeof window !== "undefined" && next === "All") {
                        window.history.pushState(null, "", "/");
                      }
                    }}
                    className={`py-1.5 2xl:py-2 px-3.5 2xl:px-4 rounded-full font-black text-xs 2xl:text-sm transition-all shadow-xs cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${activeFilter === chip
                      ? "bg-[#0A1068] text-white shadow-md scale-102"
                      : "bg-white text-[#0A1068] border border-purple-200 hover:border-purple-300"
                      }`}
                  >
                    {chip === "Egg" && <IconEgg className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-amber-500" />}
                    {chip === "Offers" && <IconTicket className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-indigo-500" />}
                    {chip === "Top Rated" && <IconStar className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-amber-500" />}
                    <span>{chip}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 3-Column on Standard Desktop, 4-Column on Big Screens (2xl / 1536px+) */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 min-[1800px]:grid-cols-4 gap-6 2xl:gap-7">
              {visibleRestaurants.map((restaurant) => {
                const inCartItem = cart.find((ci) => ci.id === restaurant.id);
                const isOrdered = !!inCartItem;
                const override = foodPriceOverrides[restaurant.id] || foodPriceOverrides[restaurant.name.toLowerCase().replace(/[^a-z0-9]/g, '-')];
                const desktopImg = override?.imageUrl || restaurant.image;
                const desktopVideo = override?.videoUrl || restaurant.videoUrl;

                return (
                  <div
                    key={restaurant.id}
                    className={`bg-white rounded-[28px] 2xl:rounded-[32px] p-5 2xl:p-6 shadow-[0_6px_22px_rgba(10,16,104,0.05)] border transition-all flex flex-col justify-between group ${isOrdered
                      ? "border-emerald-300 ring-2 ring-emerald-400/40 shadow-emerald-100"
                      : "border-purple-100/50 hover:shadow-[0_14px_34px_rgba(10,16,104,0.12)] hover:-translate-y-1"
                      }`}
                  >
                    <div
                      tabIndex={0}
                      onKeyDown={handleCardKeyDown(() => openRestaurantMenu(restaurant))}
                      onClick={() => openRestaurantMenu(restaurant)}
                      className="relative w-full h-44 2xl:h-48 rounded-[22px] 2xl:rounded-[26px] bg-[#F7F3FD] overflow-hidden flex items-center justify-center p-3 cursor-pointer border border-purple-100/40"
                    >
                      {desktopVideo ? (
                        <video
                          src={desktopVideo}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <Image
                          src={desktopImg}
                          alt={restaurant.name}
                          fill
                          sizes="(min-width: 1536px) 360px, 300px"
                          loading="lazy"
                          decoding="async"
                          className="object-cover group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = "/assets/restaurants/architecture-v2/nori-noodles-desktop.webp";
                          }}
                        />
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-2 z-10">
                        {isOrdered ? (
                          <span className="bg-emerald-600 text-white font-black text-xs px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                            <IconCheck className="w-3 h-3 text-white" />
                            <span>IN CART ({inCartItem.quantity})</span>
                          </span>
                        ) : restaurant.discountBadge ? (
                          <span className="bg-[#CCFF00] text-[#0A1068] font-black text-xs px-3 py-1 rounded-full shadow-sm">
                            {restaurant.discountBadge}
                          </span>
                        ) : null}

                        {orderType === "Pickup" ? (
                          <span className="bg-green-600 text-white font-black text-[10px] px-2.5 py-1 rounded-full">
                            PICKUP READY
                          </span>
                        ) : restaurant.deliveryFee === "₹0 delivery" && (
                          <span className="bg-[#0A1068] text-white font-black text-[10px] px-2.5 py-1 rounded-full">
                            FREE DELIVERY
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        aria-label="Toggle favourite"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(restaurant.id, restaurant.name);
                        }}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center text-[#EA384D] shadow-sm hover:scale-110 active:scale-95 transition-all z-20 cursor-pointer"
                      >
                        <IconHeart className="w-4.5 h-4.5 text-[#EA384D]" filled={favoriteIds.includes(restaurant.id)} />
                      </button>
                    </div>

                    <div
                      role="button"
                      tabIndex={0}
                      onKeyDown={handleCardKeyDown(() => openRestaurantMenu(restaurant))}
                      className="mt-4 flex-1 cursor-pointer"
                      onClick={() => openRestaurantMenu(restaurant)}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-black text-xl text-[#0A1068] tracking-tight group-hover:text-indigo-600 transition-colors truncate">
                          {restaurant.name}
                        </h3>
                        <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full flex-shrink-0">
                          <IconStar className="w-3.5 h-3.5 text-amber-500" />
                          <span className="font-extrabold text-xs text-amber-900">{restaurant.rating}</span>
                        </div>
                      </div>

                      <p className="text-xs font-semibold text-slate-500 mt-1 line-clamp-2 min-h-[32px]">
                        {restaurant.description || `${restaurant.cuisine} Gourmet Kitchen`}
                      </p>

                      <div className="mt-3 pt-3 border-t border-purple-50 flex items-center justify-between text-xs font-bold text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <span className="bg-purple-100 text-[#0A1068] px-2 py-0.5 rounded-md font-extrabold text-[11px]">{restaurant.cuisine}</span>
                          <span>•</span>
                          <span className="text-[#0A1068] font-black">From ₹{restaurant.price}</span>
                        </span>
                        <span className="text-indigo-900 font-extrabold flex items-center gap-1">
                          <IconClock className="w-3.5 h-3.5 text-indigo-700" />
                          <span>{orderType === "Pickup" ? restaurant.pickupTiming : restaurant.timing}</span>
                        </span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <button
                        type="button"
                        onClick={() => openRestaurantMenu(restaurant)}
                        className={`w-full py-2.5 2xl:py-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-sm cursor-pointer flex items-center justify-center gap-2 ${isOrdered
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white border border-emerald-500"
                          : "bg-[#0A1068] hover:bg-[#141A88] text-white active:scale-[0.98]"
                          }`}
                      >
                        {isOrdered ? (
                          <>
                            <IconCheck className="w-4 h-4" />
                            <span>Ordered ({inCartItem.quantity}) • View Menu</span>
                          </>
                        ) : (
                          <>
                            <span>View Menu & Order</span>
                            <IconArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "curatedDishes":
        return (
          <section key="d-curatedDishes" className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 py-6 2xl:py-8">
            <div className="flex items-center justify-between mb-4 2xl:mb-6">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl 2xl:text-3xl font-black text-[#0A1068] tracking-tight">
                  {customTitle || "Curated Gourmet Specials"}
                </h2>
                {config.showItemCount === true && <span className="rounded-full bg-[#0A1068] px-3 py-1 text-xs font-bold text-[#CCFF00]">{visibleDishes.length} Dishes</span>}
                <Sparks color="#CCFF00" className="w-5 h-5 2xl:w-6 2xl:h-6" />
              </div>
              <span className="text-xs 2xl:text-sm font-bold text-slate-500">
                Chef&apos;s Signature Dishes Handcrafted Daily
              </span>
            </div>

            <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-4 2xl:gap-6">
              {visibleDishes.map((dish: any) => {
                const pricing = getEffectiveDishPricing(dish);
                const dishStock = getDishStock(dish);
                const isOutOfStock = dishStock <= 0;
                return (
                  <div
                    key={dish.id}
                    tabIndex={0}
                    onKeyDown={handleCardKeyDown(() => handleOpenDishByQuery(dish.dishTitle || dish.name))}
                    onClick={() => handleOpenDishByQuery(dish.dishTitle || dish.name)}
                    className="bg-white rounded-[24px] 2xl:rounded-[30px] p-4 2xl:p-5 flex flex-col justify-between border border-purple-100/60 shadow-[0_6px_20px_rgba(10,16,104,0.04)] hover:shadow-[0_12px_28px_rgba(10,16,104,0.1)] hover:-translate-y-1 transition-all group cursor-pointer"
                  >
                    <div className="w-full h-40 2xl:h-48 relative rounded-2xl bg-[#F7F2FD] overflow-hidden p-2 flex items-center justify-center">
                      {dish.videoUrl ? (
                        <video
                          src={dish.videoUrl}
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover rounded-xl"
                        />
                      ) : (
                        <Image
                          src={getDishImageSource(dish)}
                          alt={dish.dishTitle || dish.name}
                          fill
                          sizes="(min-width: 1536px) 300px, 240px"
                          className="object-contain rounded-xl group-hover:scale-105 transition-transform"
                        />
                      )}
                      {(pricing.badgeText || dish.badgeText) && (
                        <span className="absolute top-2.5 left-2.5 bg-[#0A1068] text-[#CCFF00] font-black text-[10px] 2xl:text-xs px-2.5 py-1 rounded-full uppercase tracking-wider shadow-xs">
                          {pricing.badgeText || dish.badgeText}
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="font-black text-sm 2xl:text-base text-[#0A1068] line-clamp-1 group-hover:text-indigo-600 transition-colors">
                          {dish.dishTitle || dish.name}
                        </h3>
                        <p className="text-xs font-bold text-slate-500 truncate mt-0.5">
                          {dish.restaurantName}
                        </p>
                        {isOutOfStock ? (
                          <span className="text-[10px] font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md mt-1 inline-block uppercase">
                            Sold Out
                          </span>
                        ) : dishStock <= 10 ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-300 px-2 py-0.5 rounded-md mt-1 animate-pulse">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                            <span>Few left! Hurry ({dishStock})</span>
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400 mt-1 inline-block">
                            {dishStock} available
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2 border-t border-purple-100/60">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-1.5">
                            <span className="font-black text-sm 2xl:text-base text-[#0A1068]">₹{pricing.price}</span>
                            {pricing.originalPrice && pricing.originalPrice > pricing.price && (
                              <span className="text-xs text-slate-600 line-through font-bold">₹{pricing.originalPrice}</span>
                            )}
                          </div>
                          {pricing.remainingText && pricing.remainingText !== "Ongoing Offer" && (
                            <span className="text-[10px] font-bold text-amber-600 truncate mt-0.5">
                              {pricing.remainingText}
                            </span>
                          )}
                        </div>
                        {isOutOfStock ? (
                          <button disabled className="bg-slate-100 text-slate-400 font-bold text-xs px-3.5 py-1.5 rounded-xl cursor-not-allowed">
                            Sold Out
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(dish);
                              showToast(`Added ${dish.dishTitle || dish.name} to order!`);
                            }}
                            className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs px-3.5 py-1.5 rounded-xl shadow-xs transition-transform active:scale-95 cursor-pointer"
                          >
                            + Add to Order
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case "referral":
        return (
          <section key="d-referral" className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 py-4">
            <button
              type="button"
              onClick={() => setIsReferralModalOpen(true)}
              className="w-full text-left bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141B88] rounded-[28px] p-6 2xl:p-8 text-white flex items-center justify-between shadow-xl border border-purple-200/20 cursor-pointer hover:shadow-2xl hover:scale-[1.01] active:scale-[0.99] transition-all group"
            >
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-[#CCFF00] flex items-center justify-center text-[#0A1068] font-black shadow-md group-hover:rotate-6 transition-transform">
                  <IconGift className="w-7 h-7 text-[#0A1068]" />
                </div>
                <div>
                  <h3 className="text-xl 2xl:text-2xl font-black text-white tracking-tight">
                    {customTitle || "Invite Friends, Get ₹150 OFF Every Order"}
                  </h3>
                  <p className="text-xs 2xl:text-sm text-purple-200 font-medium mt-1">
                    Share your unique referral link. When your friends order, you both get ₹150 off instantly!
                  </p>
                </div>
              </div>
              <span className="bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-sm px-6 py-3 rounded-2xl shadow-lg transition-transform group-hover:scale-105 active:scale-95">
                Refer &amp; Earn ₹150
              </span>
            </button>
          </section>
        );

      default:
        return null;
    }
  };

  // ===========================================================================
  // MOBILE VIEW
  // ===========================================================================
  const renderMobileView = () => {
    if (activeRestaurantMenu) {
      return renderRestaurantMenuView(activeRestaurantMenu);
    }

    return (
      <div className="w-full max-w-[430px] mx-auto min-h-screen bg-[#ECE4F9] relative overflow-x-clip min-w-0 flex flex-col pb-0 select-none">

        {/* Mobile Header */}
        <header className="bg-gradient-to-b from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white pt-4 pb-5 px-3.5 rounded-b-[32px] shadow-lg relative z-40">
          <div className="flex items-center justify-between gap-1 relative">
            <BrandLogo markOnly eager className="mr-2 h-9 w-9" />
            <div className="flex-1 min-w-0 pr-1">
              <p className="text-[10px] font-black tracking-[0.16em] text-[#8692E6] uppercase mb-0.5">
                Delivering to
              </p>
              <button
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                className="min-h-[36px] py-1 flex items-center gap-1.5 text-left group cursor-pointer max-w-full"
                title="Tap to change location"
              >
                <span className="text-[#CCFF00] flex-shrink-0">
                  <IconPin className="w-4 h-4 text-[#CCFF00]" />
                </span>
                <span className="font-extrabold text-[15px] leading-tight text-white group-hover:text-[#CCFF00] transition-colors truncate">
                  {currentLocation.name}
                </span>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3.5 h-3.5 text-indigo-300 flex-shrink-0">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => setIsChatbotOpen((prev) => !prev)}
                aria-expanded={isChatbotOpen}
                aria-label={isChatbotOpen ? "Close FAS-AI" : "Open FAS-AI"}
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-[#CCFF00]/75 flex items-center justify-center text-[#CCFF00] shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer"
                title="FAS-AI — Menu, Offers & Support"
              >
                <IconChat className="w-4.5 h-4.5 text-[#CCFF00]" />
              </button>
              <button
                type="button"
                onClick={() => setIsFavoritesModalOpen(true)}
                aria-label="View Favourite Foods"
                className="w-9 h-9 rounded-full bg-[#CCFF00] flex items-center justify-center text-[#0A1068] shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer relative"
                title="View Favourite Foods"
              >
                <IconHeart className="w-4.5 h-4.5 text-[#0A1068]" filled={favoriteIds.length > 0} />
                {favoriteIds.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EA384D] text-white font-black text-[9px] flex items-center justify-center">
                    {favoriteIds.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Search Input */}
          <div className="mt-3 relative z-30">
            <div className="w-full bg-white rounded-full py-2 px-3.5 flex items-center gap-2.5 shadow-[0_4px_14px_rgba(0,0,0,0.12)] focus-within:ring-2 focus-within:ring-[#CCFF00]">
              <span className="text-[#0A0FD7] flex-shrink-0">
                <IconSearch className="w-4.5 h-4.5 text-[#0A0FD7]" />
              </span>
              <input
                type="text"
                value={searchQuery}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck="false"
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 250)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchFocused(true);
                  if (!e.target.value.trim()) {
                    setIsSearchSubmitted(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchQuery.trim()) {
                    e.preventDefault();
                    setIsSearchSubmitted(true);
                    setIsSearchFocused(false);
                  }
                }}
                placeholder="Search restaurants, dishes or cuisines"
                aria-label="Search restaurants, dishes or cuisines"
                className="w-full bg-transparent text-[#0A1068] placeholder-[#595E73] text-[13.5px] font-medium outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setIsSearchFocused(false);
                    setIsSearchSubmitted(false);
                  }}
                  className="text-gray-400 hover:text-gray-600 text-xs font-bold cursor-pointer p-0.5"
                >
                  <IconClose className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>
            {renderSearchDropdown(true)}
          </div>
        </header>

        {/* Mobile Header Controls: Refer & Earn ₹150 + Pure Veg Switch (Hidden on Active Search Results) */}
        {!(isSearchSubmitted && searchQuery.trim()) && (
          <section className="px-3.5 mt-3 flex items-center justify-between gap-2 animate-fade-in">
            {/* Mobile Refer & Earn Button */}
            <button
              type="button"
              onClick={() => setIsReferralModalOpen(true)}
              className="min-h-[36px] flex items-center gap-1.5 bg-gradient-to-r from-[#CCFF00] to-lime-300 hover:brightness-105 text-[#0A1068] px-3.5 py-2 rounded-full font-black text-xs shadow-md active:scale-95 transition-all cursor-pointer"
              title="Refer Friends & Earn ₹150"
            >
              <IconGift className="w-3.5 h-3.5 text-[#0A1068]" />
              <span>Earn ₹150</span>
            </button>

            {/* Mobile VEG Slider Switch (Matching Video at 00:00 & Image 3) */}
            <button
              type="button"
              role="switch"
              aria-checked={isVegOnly}
              aria-label="Toggle Pure Veg Only"
              onClick={() => {
                setIsVegOnly((prev) => {
                  const next = !prev;
                  showToast(next ? "100% Pure Veg Mode Enabled" : "Showing All Menus");
                  return next;
                });
              }}
              className={`min-h-[36px] cursor-pointer flex items-center gap-1.5 px-3 py-2 rounded-full border transition-all select-none shadow-xs ${isVegOnly
                ? "bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-400/40 text-emerald-300"
                : "bg-white text-slate-700 border-purple-200 hover:border-purple-300"
                }`}
              title="Toggle Pure Veg Only"
            >
              <span className="w-3 h-3 border-2 border-emerald-500 rounded-xs flex items-center justify-center p-0.5 bg-white">
                <span className="w-1 h-1 rounded-full bg-emerald-600"></span>
              </span>
              <span className={`text-[11px] font-black tracking-wider uppercase ${isVegOnly ? "text-emerald-300" : "text-[#0A1068]"}`}>
                VEG
              </span>
              <div
                className={`w-7 h-3.5 rounded-full p-0.5 transition-colors duration-200 flex items-center ${isVegOnly ? "bg-emerald-400 justify-end" : "bg-slate-300 justify-start"
                  }`}
              >
                <div className="w-2.5 h-2.5 rounded-full bg-white shadow-xs"></div>
              </div>
            </button>
          </section>
        )}

        {/* Mobile Main Content */}
        <main id="main-content" className="flex-1 w-full">
          {/* Search Results Feed or Dynamic Reordered Homepage Sections */}
          {isSearchSubmitted && searchQuery.trim() ? (
            <>
              {renderSearchResultsSection(true)}
              {renderMobileSection("restaurants")}
            </>
          ) : (
            <>
              {homeSections
                .map((sec, index) => ({ ...sec, position: sec.mobileOrder ?? index + 1 }))
                .sort((a, b) => a.position - b.position)
                .filter((sec) => sec.enabled !== false)
                .map((sec) => renderMobileSection(sec.sectionId, sec.customTitle, sec))}
            </>
          )}
        </main>

        {/* Mobile Modern Full-Width Footer */}
        <footer
          style={{ contentVisibility: "auto", containIntrinsicSize: "520px" }}
          className="mt-8 pt-8 pb-24 px-5 bg-gradient-to-b from-[#070CA6] via-[#0A1068] to-[#04084F] rounded-t-[32px] text-white space-y-4 shadow-2xl border-t-2 border-[#CCFF00]/40 w-full"
        >
          <div className="flex items-center gap-3">
            <div>
              <div className="font-black text-base tracking-tight flex items-center gap-2 flex-wrap">
                <BrandLogo className="h-12 w-12" />
                <span className="text-[9px] bg-[#CCFF00] text-[#0A1068] font-extrabold uppercase px-1.5 py-0.5 rounded-full">
                  Verified
                </span>
              </div>
              <div className="text-[11px] text-indigo-200">
                Speed, Freshness &amp; Highest Culinary Hygiene
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold text-indigo-100">
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2">
              <IconLightning className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>20–30m Express</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2">
              <IconShield className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>100% Hygienic</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2">
              <IconChat className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>9 AM–1 AM Support</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-xl flex items-center gap-2">
              <IconLeaf className="w-3.5 h-3.5 text-[#CCFF00]" />
              <span>Zero Preservatives</span>
            </div>
          </div>

          <p className="text-[11px] text-indigo-200/90 leading-relaxed">
            Delivering hot, freshly-prepared gourmet meals directly from certified artisanal cloud kitchens with strict culinary hygiene protocols and verified delivery partners.
          </p>

          <div className="pt-2 border-t border-indigo-900/60 flex flex-col gap-2 text-[11px] text-indigo-300">
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <Link href="/privacy" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Privacy</Link>
              <Link href="/terms" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Terms</Link>
              <Link href="/hygiene" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Hygiene</Link>
              <Link href="/refunds" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Refunds</Link>
              <Link href="/support" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Support</Link>
              <Link href="/partner" className="min-h-[34px] py-2 px-1 hover:text-white underline inline-flex items-center justify-center">Partners</Link>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] text-indigo-400">
              <span>© 2026 FASOO Gourmet</span>
              <div className="flex items-center gap-1 text-[#CCFF00]">
                <IconShield className="w-3 h-3" />
                <span>Sanitized Fleet</span>
              </div>
            </div>
          </div>
        </footer>

        {/* Sticky Cart Floating Bar on Mobile Storefront */}
        {totalCartCount > 0 && (
          <div className="fixed bottom-18 inset-x-0 max-w-[430px] mx-auto px-4 z-30 animate-slide-up">
            <button
              type="button"
              onClick={() => setIsCartModalOpen(true)}
              className="w-full bg-[#0A1068] hover:bg-[#060B68] text-white py-3 px-4 rounded-2xl shadow-2xl flex items-center justify-between border-2 border-[#CCFF00] cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <div className="flex items-center gap-2 font-black text-sm text-white">
                <span className="w-6 h-6 rounded-lg bg-[#CCFF00] text-[#0A1068] flex items-center justify-center text-xs font-black shadow-xs">
                  {totalCartCount}
                </span>
                <span>
                  {totalCartCount} {totalCartCount === 1 ? "Item" : "Items"} · ₹{grandTotal.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="flex items-center gap-1.5 bg-[#CCFF00] text-[#0A1068] font-black text-xs py-1.5 px-3.5 rounded-xl shadow-sm">
                <span>View Cart</span>
                <span className="text-sm font-black">→</span>
              </div>
            </button>
          </div>
        )}

        {/* Mobile Fixed Bottom Navigation */}
        <nav
          aria-label="Bottom Navigation"
          className="fixed bottom-0 inset-x-0 max-w-[430px] mx-auto bg-[#070CA6] text-white py-1.5 px-2 rounded-t-[22px] shadow-[0_-8px_25px_rgba(0,0,0,0.3)] flex items-center justify-around z-20 border-t border-white/10"
        >
          <button
            type="button"
            onClick={() => {
              setActiveNav("Home");
              setSearchQuery("");
              setActiveFilter("All");
            }}
            className={`flex flex-col items-center justify-center transition-all cursor-pointer ${activeNav === "Home"
              ? "bg-[#CCFF00] text-[#0A1068] rounded-full px-4 py-1 shadow-md scale-100"
              : "text-white/80 hover:text-white px-2.5 py-1"
              }`}
          >
            <IconHome className="w-4.5 h-4.5" />
            <span className="text-[10px] font-black tracking-tight mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveNav("Search");
              window.scrollTo({ top: 0, behavior: "smooth" });
              const input = document.querySelector<HTMLInputElement>("input[type='text']");
              input?.focus();
            }}
            className={`flex flex-col items-center justify-center px-2.5 py-1 transition-all cursor-pointer ${activeNav === "Search"
              ? "bg-[#CCFF00] text-[#0A1068] rounded-full px-4 py-1 shadow-md"
              : "text-white/80 hover:text-white"
              }`}
          >
            <IconSearch className="w-4.5 h-4.5" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5">Search</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveNav("Favourites");
              setIsFavoritesModalOpen(true);
            }}
            className={`flex flex-col items-center justify-center px-2.5 py-1 transition-all relative cursor-pointer ${activeNav === "Favourites"
              ? "bg-[#CCFF00] text-[#0A1068] rounded-full px-4 py-1 shadow-md"
              : "text-white/80 hover:text-white"
              }`}
          >
            <IconHeart className="w-4.5 h-4.5" filled={favoriteIds.length > 0} />
            {favoriteIds.length > 0 && (
              <span className="absolute top-0 right-1 w-2 h-2 rounded-full bg-[#CCFF00]" />
            )}
            <span className="text-[10px] font-bold tracking-tight mt-0.5">Favourites</span>
          </button>

          <Link
            href="/orders"
            onClick={() => {
              setActiveNav("Orders");
            }}
            className={`flex flex-col items-center justify-center px-2.5 py-1 transition-all cursor-pointer ${activeNav === "Orders"
              ? "bg-[#CCFF00] text-[#0A1068] rounded-full px-4 py-1 shadow-md"
              : "text-white/80 hover:text-white"
              }`}
          >
            <IconBag className="w-4.5 h-4.5" />
            <span className="text-[10px] font-bold tracking-tight mt-0.5">Orders</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setActiveNav("Profile");
              if (user) {
                setIsProfileModalOpen(true);
              } else {
                openAuthModal("signin");
              }
            }}
            className={`flex flex-col items-center justify-center px-2.5 py-1 transition-all cursor-pointer ${activeNav === "Profile"
              ? "bg-[#CCFF00] text-[#0A1068] rounded-full px-4 py-1 shadow-md"
              : "text-white/80 hover:text-white"
              }`}
          >
            {user ? (
              <div className="w-5 h-5 rounded-full bg-[#CCFF00] text-[#0A1068] font-black text-[10px] flex items-center justify-center border border-[#0A1068]">
                {getUserInitials()}
              </div>
            ) : (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="w-4.5 h-4.5">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            )}
            <span className="text-[10px] font-bold tracking-tight mt-0.5">{user ? "Account" : "Sign In"}</span>
          </button>
        </nav>
      </div>
    );
  };

  // ===========================================================================
  // DESKTOP VIEW
  // ===========================================================================
  const renderDesktopView = () => {
    if (activeRestaurantMenu) {
      return renderRestaurantMenuView(activeRestaurantMenu);
    }

    return (
      <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col">

        {/* Desktop Header - Rock Solid Responsive, Never Breaks */}
        <nav aria-label="Desktop Navigation" className="sticky top-0 z-40 bg-[#070CA6] text-white shadow-xl">
          <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-3 sm:px-4 lg:px-6 2xl:px-8 py-2 xl:py-2.5 2xl:py-3.5 min-h-[64px] lg:min-h-[70px] 2xl:min-h-[80px] flex items-center justify-between gap-2 lg:gap-2.5 xl:gap-3.5 2xl:gap-8 flex-wrap lg:flex-nowrap">

            {/* Left: Logo & Location */}
            <div className="flex items-center gap-2 lg:gap-3 flex-shrink-0">
              <button
                type="button"
                aria-label="FASOO Home"
                onClick={() => {
                  setSearchQuery("");
                  setActiveFilter("All");
                  setActiveRestaurantMenu(null);
                  setSelectedFoodItem(null);
                  setIsDishDetailOpen(false);
                  if (typeof window !== "undefined") {
                    window.history.pushState(null, "", "/");
                  }
                }}
                className="flex items-center gap-2 cursor-pointer group"
              >
                <BrandLogo eager className="h-10 w-10 2xl:h-12 2xl:w-12" />
              </button>

              <button
                type="button"
                onClick={() => setIsLocationModalOpen(true)}
                className="hidden md:flex items-center gap-1.5 xl:gap-2 bg-white/10 hover:bg-white/20 px-2.5 xl:px-3.5 py-1.5 rounded-full border border-white/15 transition-all text-left cursor-pointer flex-shrink-0 max-w-[130px] lg:max-w-[150px] xl:max-w-[200px] 2xl:max-w-[240px]"
                title="Change Delivery Location"
              >
                <IconPin className="w-3.5 h-3.5 text-[#CCFF00] flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="hidden xl:block text-[8px] 2xl:text-[8.5px] font-black uppercase tracking-wider text-indigo-200 leading-none mb-0.5">
                    Delivering to
                  </div>
                  <div className="text-[11px] xl:text-xs font-black text-white flex items-center gap-1">
                    <span className="truncate">{currentLocation.name}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-3 h-3 text-indigo-300 flex-shrink-0">
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </div>
                </div>
              </button>
            </div>

            {/* Center: Search Bar */}
            <div className="flex-1 min-w-[140px] max-w-sm lg:max-w-md xl:max-w-lg 2xl:max-w-xl min-[1800px]:max-w-2xl order-last lg:order-none w-full lg:w-auto relative z-30">
              <div className="w-full bg-white rounded-full py-1.5 xl:py-2 2xl:py-2.5 px-3.5 xl:px-4 2xl:px-5 flex items-center gap-2 xl:gap-2.5 shadow-md focus-within:ring-2 focus-within:ring-[#CCFF00] transition-all">
                <IconSearch className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-[#0A0FD7] flex-shrink-0" />
                <input
                  type="text"
                  value={searchQuery}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck="false"
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setTimeout(() => setIsSearchFocused(false), 250)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setIsSearchFocused(true);
                    if (!e.target.value.trim()) {
                      setIsSearchSubmitted(false);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && searchQuery.trim()) {
                      e.preventDefault();
                      setIsSearchSubmitted(true);
                      setIsSearchFocused(false);
                    }
                  }}
                  placeholder="Search dishes, restaurants..."
                  aria-label="Search dishes, restaurants or cuisines"
                  className="w-full bg-transparent text-[#0A1068] placeholder-slate-400 text-xs xl:text-sm font-semibold outline-none truncate"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setIsSearchFocused(false);
                      setIsSearchSubmitted(false);
                    }}
                    className="text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer flex-shrink-0"
                  >
                    <IconClose className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {renderSearchDropdown(false)}
            </div>

            {/* Right Controls: Veg Switch, Delivery Toggle, Favourites, Track Orders, Cart, Profile */}
            <div className="flex items-center gap-1.5 lg:gap-2 xl:gap-2.5 2xl:gap-3 flex-shrink-0">
              {/* Desktop VEG Slider Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={isVegOnly}
                aria-label="Toggle Pure Veg Only"
                onClick={() => {
                  setIsVegOnly((prev) => {
                    const next = !prev;
                    showToast(next ? "100% Pure Veg Mode Enabled" : "Showing All Menus");
                    return next;
                  });
                }}
                className={`cursor-pointer flex items-center gap-1.5 xl:gap-2 px-2.5 xl:px-3 py-1.5 rounded-full border transition-all select-none shadow-sm flex-shrink-0 ${isVegOnly
                  ? "bg-emerald-950/80 border-emerald-400 ring-2 ring-emerald-400/40 text-emerald-300"
                  : "bg-white/10 hover:bg-white/15 text-white border-white/20"
                  }`}
                title="Toggle Pure Veg Only"
              >
                <span className="w-3.5 h-3.5 border-2 border-emerald-500 rounded-xs flex items-center justify-center p-0.5 bg-white flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                </span>
                <span className={`text-[11px] xl:text-xs font-black tracking-wider uppercase ${isVegOnly ? "text-emerald-300" : "text-white"}`}>
                  VEG
                </span>
                <div
                  className={`hidden xl:flex w-6 xl:w-7 h-3.5 xl:h-4 rounded-full p-0.5 transition-colors duration-200 items-center ${isVegOnly ? "bg-emerald-400 justify-end" : "bg-white/30 justify-start"
                    }`}
                >
                  <div className="w-2.5 xl:w-3 h-2.5 xl:h-3 rounded-full bg-white shadow-xs"></div>
                </div>
              </button>

              {/* Refer & Earn Button (placed in navbar to prevent overlap with category cards at 1366x768) */}
              <button
                type="button"
                onClick={() => setIsReferralModalOpen(true)}
                className="hidden lg:flex items-center gap-1.5 bg-[#CCFF00]/15 hover:bg-[#CCFF00]/25 text-[#CCFF00] border border-[#CCFF00]/35 px-2.5 xl:px-3 py-1.5 lg:py-2 rounded-full font-black text-xs transition-all hover:scale-105 cursor-pointer flex-shrink-0 whitespace-nowrap"
                title="Refer Friends & Earn ₹150 Vouchers"
              >
                <IconGift className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="hidden xl:inline">Refer &amp; Earn</span>
                <span className="xl:hidden">₹150</span>
              </button>

              {/* Cart Button */}
              <button
                type="button"
                onClick={() => setIsCartModalOpen(true)}
                className={`bg-white/10 hover:bg-white/20 px-2.5 lg:px-3 xl:px-4 py-1.5 lg:py-2 rounded-full font-bold text-xs flex items-center gap-1.5 xl:gap-2 transition-all hover:scale-105 cursor-pointer flex-shrink-0 whitespace-nowrap min-w-0 ${cartAnimation ? "animate-pop bg-[#CCFF00] text-[#0A1068]" : "text-white"
                  }`}
              >
                <IconCart className="w-4 h-4 flex-shrink-0" />
                <span className="whitespace-nowrap">Cart ({totalCartCount})</span>
                {totalCartCount > 0 && (
                  <span className="hidden xl:inline-block bg-[#CCFF00] text-[#0A1068] font-black text-[11px] px-2 py-0.5 rounded-full whitespace-nowrap">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </span>
                )}
              </button>

              {/* Rightmost: Auth Buttons (Log In & Sign Up) or User Profile */}
              {user ? (
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(true)}
                  className="h-8 lg:h-9 xl:h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center gap-2 text-white border border-white/20 px-3 transition-all cursor-pointer flex-shrink-0 shadow-sm hover:scale-105"
                  title={`${getUserDisplayName()} (My Account)`}
                >
                  <div className="w-5 h-5 xl:w-6 xl:h-6 rounded-full bg-[#CCFF00] text-[#0A1068] font-black text-[11px] xl:text-xs flex items-center justify-center flex-shrink-0">
                    {getUserInitials()}
                  </div>
                  <span className="text-xs font-black hidden xl:inline max-w-[110px] truncate text-white">
                    {getUserDisplayName().split(" ")[0]}
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-1.5 xl:gap-2 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => openAuthModal("signin")}
                    className="h-8 lg:h-9 xl:h-10 px-3 xl:px-4 rounded-full text-white/90 hover:text-white font-black text-xs xl:text-sm transition-all hover:bg-white/10 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                    title="Sign In to your FASOO account"
                  >
                    <span>Log In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal("signup")}
                    className="h-8 lg:h-9 xl:h-10 px-3.5 xl:px-4 rounded-full bg-[#CCFF00] hover:bg-lime-300 text-[#0A1068] font-black text-xs xl:text-sm shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                    title="Create a new account"
                  >
                    <span>Sign Up</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Desktop Main Content Landmark */}
        <main id="main-content" className="flex-1 w-full">
          {/* Desktop Search Results Feed or Dynamic Reordered Homepage Sections */}
          {isSearchSubmitted && searchQuery.trim() ? (
            <>
              {renderSearchResultsSection(false)}
              {renderDesktopSection("restaurants")}
            </>
          ) : (
            <>
              {homeSections
                .map((sec, index) => ({ ...sec, position: sec.desktopOrder ?? index + 1 }))
                .sort((a, b) => a.position - b.position)
                .filter((sec) => sec.enabled !== false)
                .map((sec) => renderDesktopSection(sec.sectionId, sec.customTitle, sec))}
            </>
          )}
        </main>

        {/* Comprehensive Premium Gourmet Footer */}
        <footer className="mt-16 bg-gradient-to-b from-[#0A1068] via-[#070CA6] to-[#04084F] text-white pt-12 pb-7 px-6 sm:px-10 2xl:px-12 border-t-4 border-[#CCFF00]">
          <div className="max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto space-y-7">

            {/* Row 1: Brand Header & Trust Highlights */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 pb-6 border-b border-indigo-900/60">
              <div className="flex items-center gap-3.5">
                <div>
                  <div className="text-2xl font-black tracking-tight text-white flex items-center gap-2 flex-wrap">
                    <BrandLogo className="h-14 w-14" />
                    <span className="text-[10px] bg-[#CCFF00] text-[#0A1068] font-extrabold uppercase px-2 py-0.5 rounded-full">
                      Verified Kitchens
                    </span>
                  </div>
                  <div className="text-xs text-indigo-200 font-semibold mt-0.5">
                    Speed, Freshness &amp; Highest Culinary Hygiene Standards
                  </div>
                </div>
              </div>

              {/* 4 Feature Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-bold text-indigo-100">
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-2xl">
                  <IconLightning className="w-4 h-4 text-[#CCFF00] flex-shrink-0" />
                  <span>20–30 min Express</span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-2xl">
                  <IconShield className="w-4 h-4 text-[#CCFF00] flex-shrink-0" />
                  <span>100% Hygienic</span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-2xl">
                  <IconChat className="w-4 h-4 text-[#CCFF00] flex-shrink-0" />
                  <span>9 AM–1 AM Support</span>
                </div>
                <div className="flex items-center gap-2.5 bg-white/5 border border-white/10 px-3.5 py-2.5 rounded-2xl">
                  <IconLeaf className="w-4 h-4 text-[#CCFF00] flex-shrink-0" />
                  <span>Zero Preservatives</span>
                </div>
              </div>
            </div>

            {/* Row 2: 4-Column Balanced Navigation & Customer Care Architecture */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">

              {/* Col 1: Brand & Contact Info */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#CCFF00]">
                  About FASOO
                </h4>
                <p className="text-indigo-200/90 leading-relaxed text-[11.5px]">
                  FASOO operates dedicated culinary cloud kitchens crafting artisanal, fresh-to-order gourmet meals across metropolitan India with pure ingredients and strict hygiene protocols.
                </p>
                <div className="text-[11px] text-indigo-300 space-y-1.5 pt-1">
                  <div>Corporate HQ: Highrise Royale, Sector 9, Bandra West, Mumbai — 400050</div>
                  <div>Support: <a href="mailto:regan2005hendrix@gmail.com" className="text-white hover:text-[#CCFF00] underline font-bold">regan2005hendrix@gmail.com</a></div>
                </div>
              </div>

              {/* Col 2: Interactive Gourmet Cuisines */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#CCFF00]">
                  Gourmet Cuisines
                </h4>
                <ul className="space-y-1 text-indigo-100">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Pizza");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Wood-Fired Neapolitan Pizza
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Ramen");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Hand-Pulled Asian Ramen
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Biryani");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Slow-Cooked Awadhi Biryani
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Burger");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Artisanal Smash Burgers
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Healthy");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Farm-Fresh Organic Bowls
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("Dessert");
                        setIsSearchSubmitted(true);
                        setIsSearchFocused(false);
                        setActiveFilter("All");
                        window.scrollTo({ top: 400, behavior: "smooth" });
                      }}
                      className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors cursor-pointer text-left text-[13px] font-semibold flex items-center min-h-[44px]"
                    >
                      Handcrafted French Patisserie
                    </button>
                  </li>
                </ul>
              </div>

              {/* Col 3: Operations, Customer Care & Trust */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#CCFF00]">
                  Customer Care
                </h4>
                <ul className="space-y-1 text-indigo-100">
                  <li>
                    <Link href="/hygiene" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Food Hygiene Charter</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/refunds" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Refund &amp; Cancellation Policy</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/privacy" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Privacy &amp; Data Security</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/terms" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Terms of Service</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/support" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Live Order Assistance</span>
                    </Link>
                  </li>
                  <li>
                    <Link href="/partner" className="w-full py-2.5 px-2 hover:text-[#CCFF00] hover:bg-white/5 rounded-lg transition-colors flex items-center gap-2 text-[13px] font-semibold min-h-[44px]">
                      <span className="text-[#CCFF00] text-xs font-black">›</span>
                      <span>Kitchen &amp; Delivery Partner Program</span>
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Col 4: Partner With FASOO & Delivery Fleet */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-[#CCFF00]">
                  Want to Join FASOO?
                </h4>
                <p className="text-[11.5px] text-indigo-200/90 leading-relaxed">
                  Partner your cloud kitchen with us or earn with our fast-growing delivery fleet across high-volume dining corridors.
                </p>

                <div className="pt-1 space-y-3">
                  <Link
                    href="/partner"
                    className="inline-flex items-center justify-center gap-2 w-full bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs px-4 py-2.5 rounded-xl transition-transform active:scale-95 shadow-sm min-h-[40px]"
                  >
                    <span>Apply as Partner</span>
                    <span className="text-sm font-black">→</span>
                  </Link>

                  <div className="pt-2 border-t border-white/10 space-y-1.5">
                    <p className="text-[11px] text-indigo-200/80 font-medium">
                      Already joined as a delivery partner?
                    </p>
                    <Link
                      href="/delivery"
                      className="inline-flex items-center justify-center gap-1.5 w-full bg-white/10 hover:bg-white/20 text-[#CCFF00] font-bold text-xs px-3.5 py-2 rounded-xl transition-colors min-h-[38px] border border-white/10"
                    >
                      <span>Delivery Partner Portal Login</span>
                      <span className="text-xs font-black">›</span>
                    </Link>
                  </div>
                </div>
              </div>

            </div>

            {/* Row 3: Verified Delivery Partners & Food Hygiene Standards */}
            <div className="pt-6 border-t border-indigo-900/60">
              <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row items-center justify-between gap-4">
                {/* Left: Verified Delivery Fleet */}
                <div className="flex flex-col sm:flex-row items-center gap-3 text-center sm:text-left">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00] shrink-0 shadow-sm">
                    <IconShield className="w-5 h-5 text-[#CCFF00]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                      <span className="text-white font-black text-sm tracking-wide">
                        Verified Delivery Fleet
                      </span>
                      <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        100% Sanitized
                      </span>
                    </div>
                    <p className="text-indigo-200/80 text-xs font-medium mt-0.5 max-w-sm sm:max-w-none">
                      Temperature-controlled thermal carriers for fresh, hot doorstep delivery
                    </p>
                  </div>
                </div>

                {/* Right: Certified Standards & Hygiene Badges */}
                <div className="flex items-center gap-2 text-[11px] font-bold text-indigo-100 flex-wrap justify-center md:justify-end">
                  <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 whitespace-nowrap shadow-xs">
                    FSSAI Certified
                  </span>
                  <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 whitespace-nowrap shadow-xs">
                    Tamper-Proof Double Seal
                  </span>
                  <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 whitespace-nowrap shadow-xs">
                    Contactless Handover
                  </span>
                  <span className="bg-white/10 px-3 py-1.5 rounded-xl border border-white/10 whitespace-nowrap shadow-xs">
                    Daily Health Audits
                  </span>
                </div>
              </div>
            </div>

            {/* Row 4: Centered Legal & Copyright Footer */}
            <div className="pt-5 border-t border-indigo-900/40 flex items-center justify-center text-center text-xs font-semibold text-indigo-400">
              <p>© {new Date().getFullYear()} FASOO Food Technologies Pvt Ltd. All rights reserved.</p>
            </div>

          </div>
        </footer>

        {/* Desktop Sticky Floating Bottom Cart Bar (Mirroring Video Flow) */}
        {totalCartCount > 0 && (
          <aside aria-label="Desktop Cart Sticky Bar" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 w-full max-w-md xl:max-w-lg px-4 animate-slide-up">
            <Link
              href="/cart"
              className="w-full bg-[#070CA6] text-white p-3.5 px-6 rounded-full shadow-[0_12px_36px_rgba(7,12,166,0.35)] border-2 border-[#CCFF00] flex items-center justify-between hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[#CCFF00] text-[#0A1068] flex items-center justify-center font-black text-xs">
                  {totalCartCount}
                </div>
                <div>
                  <div className="text-xs font-bold text-indigo-200">
                    {totalCartCount} {totalCartCount === 1 ? "item" : "items"} added
                  </div>
                  <div className="text-base font-black text-[#CCFF00]">
                    ₹{grandTotal.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 font-black text-sm text-white group-hover:text-[#CCFF00] transition-colors">
                <span>Continue to Checkout</span>
                <IconArrowRight className="w-4 h-4 text-[#CCFF00]" />
              </div>
            </Link>
          </aside>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#ECE4F9]">
      <h1 className="sr-only">
        {activeRestaurantMenu
          ? `${activeRestaurantMenu.name} — Handcrafted Gourmet Cloud Kitchen Menu | FASOO`
          : "FASOO — Handcrafted Gourmet Cloud Kitchens & On-Demand Food Delivery in Mumbai"}
      </h1>

      {/* Viewport Render */}
      {(!mounted || !isDesktop) && (
        <div className="md:hidden">
          {renderMobileView()}
        </div>
      )}

      {mounted && isDesktop && (
        <div className="hidden md:block">
          {renderDesktopView()}
        </div>
      )}

      {/* =======================================================================
          MODAL: FOOD DETAIL & RECIPE CUSTOMIZER (PROPERLY ALIGNED & NEVER CLIPPED)
         ======================================================================= */}
      {isDishDetailOpen && selectedFoodItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDishDrawer();
          }}
        >
          <div
            ref={dishDetailDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-detail-title"
            tabIndex={-1}
            className="relative w-full max-w-lg bg-white rounded-[32px] shadow-2xl flex flex-col max-h-[88vh] overflow-hidden my-auto animate-pop border border-purple-100 focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Banner Image with Close Button, Heart Button & Badges */}
            <div className="relative w-full h-48 sm:h-52 bg-gradient-to-br from-[#F5EFFF] to-[#EAE0F8] flex items-center justify-center flex-shrink-0">
              {((isDesktop ? selectedFoodItem.videoUrl : (selectedFoodItem.mobileVideoUrl || selectedFoodItem.videoUrl))) ? (
                <video
                  src={isDesktop ? selectedFoodItem.videoUrl : (selectedFoodItem.mobileVideoUrl || selectedFoodItem.videoUrl)}
                  autoPlay
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              ) : (
                <Image
                  src={(isDesktop ? selectedFoodItem.image : (selectedFoodItem.mobileImage || selectedFoodItem.image))}
                  alt={selectedFoodItem.dishTitle || selectedFoodItem.name}
                  fill
                  sizes="500px"
                  className="object-contain p-4 drop-shadow-md"
                />
              )}
              {/* Close Button at Top Right - Always accessible & fully in viewport */}
              <button
                type="button"
                onClick={closeDishDrawer}
                className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#0A1068] shadow-md flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                title="Close dialog"
                aria-label="Close dish details"
              >
                <IconClose className="w-4 h-4" />
              </button>
              {/* Heart Favourite Button at Top Left */}
              <button
                type="button"
                onClick={() =>
                  toggleFavorite(
                    selectedFoodItem.id,
                    selectedFoodItem.dishTitle || selectedFoodItem.name
                  )
                }
                className="absolute top-3 left-3 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-rose-500 shadow-md flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                title="Save to Favourites"
                aria-label="Save to favourites"
              >
                <IconHeart className="w-4 h-4 text-rose-500" filled={favoriteIds.includes(selectedFoodItem.id)} />
              </button>
              {/* Cuisine & Rating Badges */}
              <div className="absolute bottom-3 left-3 z-10 flex items-center gap-2">
                <span className="bg-[#0A1068] text-[#CCFF00] text-[11px] font-black uppercase px-2.5 py-1 rounded-full shadow-xs">
                  {selectedFoodItem.cuisine}
                </span>
                <span className="bg-amber-400 text-[#0A1068] text-[11px] font-black px-2 py-1 rounded-full shadow-xs flex items-center gap-1">
                  <IconStar className="w-3 h-3 text-[#0A1068]" />
                  <span>{selectedFoodItem.rating}</span>
                </span>
                <span className="bg-white/90 text-slate-700 text-[11px] font-bold px-2.5 py-1 rounded-full shadow-xs flex items-center gap-1">
                  <IconClock className="w-3 h-3 text-slate-600" />
                  <span>{selectedFoodItem.timing}</span>
                </span>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div className="flex-1 overflow-y-auto no-scrollbar p-5 sm:p-6 space-y-4">
              {/* Title, Restaurant & Price */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-black text-indigo-700 uppercase tracking-wider">
                    {selectedFoodItem.restaurantName}
                  </div>
                  <h2 id="dish-detail-title" className="text-xl sm:text-2xl font-black text-[#0A1068] tracking-tight leading-snug mt-0.5">
                    {selectedFoodItem.dishTitle || selectedFoodItem.name}
                  </h2>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-2xl font-black text-[#0A1068]">
                    ₹{selectedFoodItem.price}
                  </div>
                  {selectedFoodItem.originalPrice && (
                    <div className="text-xs font-bold text-slate-600 line-through">
                      ₹{selectedFoodItem.originalPrice}
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <p className="text-xs sm:text-sm font-semibold text-slate-600 leading-relaxed">
                {selectedFoodItem.description}
              </p>

              {/* Kitchen Stock & Real-time Availability Alert */}
              {(() => {
                const detailStock = getDishStock(selectedFoodItem);
                const isDetailOutOfStock = detailStock <= 0;
                if (isDetailOutOfStock) {
                  return (
                    <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs font-black flex items-center justify-between">
                      <span>Currently Sold Out</span>
                      <span className="text-[10px] uppercase bg-rose-200 text-rose-900 px-2 py-0.5 rounded-md">Restocking Soon</span>
                    </div>
                  );
                }
                if (detailStock <= 10) {
                  return (
                    <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-amber-900 text-xs font-black flex items-center justify-between animate-pulse">
                      <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" />
                        <span>Few left! Hurry order now</span>
                      </span>
                      <span className="text-[10px] font-extrabold bg-amber-200 text-amber-900 px-2 py-0.5 rounded-md">
                        Only {detailStock} left
                      </span>
                    </div>
                  );
                }
                return (
                  <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-xs font-bold flex items-center justify-between">
                    <span>Kitchen Availability</span>
                    <span className="text-[10px] font-black text-[#0A1068] bg-white border border-slate-200 px-2 py-0.5 rounded-md">
                      {detailStock} in stock
                    </span>
                  </div>
                );
              })()}

              {/* Fresh Ingredients */}
              {selectedFoodItem.ingredients && selectedFoodItem.ingredients.length > 0 && (
                <div>
                  <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider mb-2">
                    Fresh Ingredients
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedFoodItem.ingredients.map((ing) => (
                      <span
                        key={ing}
                        className="bg-[#F3EDFB] text-[#0A1068] text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-purple-200/60"
                      >
                        <IconCheck className="w-3 h-3 text-indigo-600 flex-shrink-0" />
                        <span>{ing}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Spice Level */}
              <div>
                <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider mb-2">
                  Spice Level
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(["Mild", "Medium", "Fire"] as const).map((spice) => (
                    <button
                      key={spice}
                      type="button"
                      onClick={() => setSelectedSpice(spice)}
                      className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer flex items-center justify-center gap-1.5 ${selectedSpice === spice
                        ? "bg-[#0A1068] text-white border-[#0A1068] shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                        }`}
                    >
                      {spice === "Mild" && <IconLeaf className="w-3.5 h-3.5 text-emerald-500" />}
                      {spice === "Medium" && <IconFlame className="w-3.5 h-3.5 text-amber-500" />}
                      {spice === "Fire" && <IconFlame className="w-3.5 h-3.5 text-red-500" />}
                      <span>{spice}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Popular Add-ons */}
              {selectedFoodItem.options && selectedFoodItem.options.length > 0 && (
                <div>
                  <p className="text-[11px] font-black uppercase text-slate-400 tracking-wider mb-2">
                    Popular Add-ons
                  </p>
                  <div className="space-y-2">
                    {selectedFoodItem.options.map((opt) => {
                      const isChecked = selectedAddons.includes(opt.name);
                      return (
                        <label
                          key={opt.name}
                          className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${isChecked
                            ? "bg-[#F7F3FD] border-[#0A1068]/40 shadow-xs"
                            : "bg-white border-slate-200 hover:border-slate-300"
                            }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setSelectedAddons((prev) =>
                                  isChecked ? prev.filter((a) => a !== opt.name) : [...prev, opt.name]
                                );
                              }}
                              className="w-4 h-4 rounded border-slate-300 text-[#0A1068] focus:ring-[#0A1068] cursor-pointer"
                            />
                            <span className="text-xs font-bold text-[#0A1068]">{opt.name}</span>
                          </div>
                          <span className="text-xs font-black text-indigo-700">
                            +₹{opt.extraPrice}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Bottom Footer: Quantity Stepper & Add to Cart */}
            <div className="p-4 sm:p-5 bg-white border-t border-purple-100 flex items-center justify-between gap-3 flex-shrink-0 shadow-lg">
              <div className="flex items-center border-2 border-slate-200 rounded-2xl bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => setItemQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 rounded-xl flex items-center justify-center font-black text-base text-[#0A1068] hover:bg-white cursor-pointer active:scale-95 transition-all"
                >
                  -
                </button>
                <span className="w-8 text-center font-black text-sm text-[#0A1068]">
                  {itemQuantity}
                </span>
                <button
                  type="button"
                  disabled={itemQuantity >= 10}
                  onClick={() => {
                    setItemQuantity((q) => {
                      if (q >= 10) {
                        showToast("Maximum quantity limit: 10 units per item");
                        return 10;
                      }
                      return q + 1;
                    });
                  }}
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-base transition-all ${itemQuantity >= 10
                    ? "text-slate-300 bg-slate-200 cursor-not-allowed"
                    : "text-[#0A1068] hover:bg-white cursor-pointer active:scale-95"
                    }`}
                  title={itemQuantity >= 10 ? "Maximum limit 10 units" : "Increase quantity"}
                >
                  +
                </button>
              </div>

              {getDishStock(selectedFoodItem) <= 0 ? (
                <button
                  type="button"
                  disabled
                  className="flex-1 bg-slate-200 text-slate-400 font-black text-sm py-3.5 px-6 rounded-2xl cursor-not-allowed"
                >
                  Sold Out • Currently Unavailable
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    addToCart(selectedFoodItem, itemQuantity, selectedAddons, selectedSpice);
                    closeDishDrawer();
                  }}
                  className="flex-1 bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-sm py-3.5 px-6 rounded-2xl shadow-xl flex items-center justify-between transition-all cursor-pointer active:scale-98"
                >
                  <span>Add to Cart</span>
                  <span className="text-white font-extrabold">
                    ₹{(() => {
                      const basePrice = selectedFoodItem.price * itemQuantity;
                      const addonsPrice = (selectedFoodItem.options || [])
                        .filter((opt) => selectedAddons.includes(opt.name))
                        .reduce((sum, opt) => sum + opt.extraPrice * itemQuantity, 0);
                      return basePrice + addonsPrice;
                    })()}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 1: INTERACTIVE CART DRAWER (OFFERS & COUPONS SECTION)
         ======================================================================= */}
      {isCartModalOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCartModalOpen(false);
          }}
        >
          <div
            ref={cartDrawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            tabIndex={-1}
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-slide-right focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="p-5 bg-[#070CA6] text-white flex items-center justify-between">
              <div>
                <h2 id="cart-drawer-title" className="text-xl font-black tracking-tight flex items-center gap-2">
                  <IconCart className="w-5 h-5 text-[#CCFF00]" />
                  <span>Your Order Cart</span>
                  <span className="bg-[#CCFF00] text-[#0A1068] text-xs px-2 py-0.5 rounded-full font-black">
                    {totalCartCount} items
                  </span>
                </h2>
                <p className="text-xs text-indigo-200 mt-0.5">
                  {orderType === "Pickup"
                    ? `Self-Pickup from ${currentLocation.shortName} in ${currentLocation.eta}`
                    : `Delivering to ${currentLocation.shortName} in ${currentLocation.eta}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/orders"
                  onClick={() => setIsCartModalOpen(false)}
                  className="bg-white/10 hover:bg-white/20 text-[#CCFF00] font-black text-xs px-3 py-1.5 rounded-full border border-white/20 transition-all flex items-center gap-1.5 shadow-sm"
                  title="Track Live Orders & View History"
                >
                  <IconBike className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span className="hidden sm:inline">Orders</span>
                </Link>
                <button
                  type="button"
                  aria-label="Close cart drawer"
                  onClick={() => setIsCartModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <IconClose className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-10">
                  <div className="w-16 h-16 mx-auto rounded-full bg-indigo-50 flex items-center justify-center text-slate-400 mb-3">
                    <IconBag className="w-8 h-8 text-indigo-900" />
                  </div>
                  <h3 className="text-lg font-black text-[#0A1068]">Your Cart is Empty</h3>
                  <p className="text-xs font-semibold text-slate-500 mt-1 max-w-xs mx-auto">
                    Add handcrafted dishes from your favorite local kitchens to get started.
                  </p>

                  {/* Quick Order Tracking Action for User Convenience */}
                  <div className="mt-8 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-purple-50 to-emerald-50 border border-indigo-200/80 text-left shadow-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center shadow-sm flex-shrink-0">
                        <IconBike className="w-5 h-5 text-[#CCFF00]" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-[#0A1068]">Track Your Food Orders</p>
                        <p className="text-[11px] font-semibold text-slate-500 truncate">Live dispatch progress &amp; order history</p>
                      </div>
                    </div>
                    <Link
                      href="/orders"
                      onClick={() => setIsCartModalOpen(false)}
                      className="mt-3 w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-2.5 px-4 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <span>View Orders &amp; Track Live</span>
                        <IconBike className="w-4 h-4 text-[#CCFF00]" />
                      </span>
                      <span>→</span>
                    </Link>
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="bg-slate-50 rounded-2xl p-3 border border-slate-200/80 flex items-center justify-between gap-3"
                      >
                        <div className="w-12 h-12 relative rounded-xl bg-white p-1 border border-purple-100 flex-shrink-0">
                          <Image
                            src={getDishImageSource(item)}
                            alt={item.name}
                            fill
                            sizes="48px"
                            className="object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                            }}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <h4 className="font-black text-xs text-[#0A1068] truncate">
                            {item.name}
                          </h4>
                          <p className="text-[10.5px] text-slate-500 font-semibold truncate">
                            {item.restaurantName}
                          </p>
                          {item.selectedOptions && item.selectedOptions.length > 0 && (
                            <p className="text-[10px] text-indigo-700 font-bold truncate">
                              +{item.selectedOptions.join(", ")}
                            </p>
                          )}
                          {item.spice && item.spice !== "Medium" && (
                            <span className="text-[9.5px] font-extrabold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded mr-1">
                              {item.spice}
                            </span>
                          )}
                          <div className="text-xs font-black text-[#0A1068] mt-0.5">
                            ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                          </div>
                        </div>

                        <div className="flex items-center border border-slate-300 rounded-xl bg-white p-0.5">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, -1)}
                            className="w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs text-[#0A1068] hover:bg-slate-100 cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-black text-xs text-[#0A1068]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= 10}
                            onClick={() => updateCartQty(item.id, 1)}
                            className={`w-6 h-6 rounded-lg flex items-center justify-center font-black text-xs transition-all ${item.quantity >= 10
                              ? "text-slate-300 cursor-not-allowed bg-slate-100"
                              : "text-[#0A1068] hover:bg-slate-100 cursor-pointer"
                              }`}
                            title={item.quantity >= 10 ? "Maximum limit 10 units" : "Increase quantity"}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Offers & Coupons Section */}
                  <div className="pt-2 border-t border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-[#0A1068] flex items-center gap-1.5">
                        <IconTicket className="w-4 h-4 text-indigo-700" />
                        <span>Coupons & Offers</span>
                      </h4>
                      {appliedCoupon && (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-black px-2 py-0.5 rounded-full">
                          1 Active
                        </span>
                      )}
                    </div>

                    {appliedCoupon ? (
                      <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/15 to-green-500/10 border-2 border-emerald-500 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <IconCheck className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                          <div>
                            <div className="font-black text-xs text-emerald-950">
                              Coupon &ldquo;{appliedCoupon.code}&rdquo; Applied
                            </div>
                            <div className="text-[11px] font-bold text-emerald-700">
                              You save ₹{discountAmount} on this order!
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          className="text-xs font-black text-red-600 hover:underline px-2 py-1 cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 border border-slate-300 rounded-2xl px-3 py-2 bg-white focus-within:border-[#0A1068] transition-all">
                          <IconTag className="w-4 h-4 text-slate-400" />
                          <input
                            type="text"
                            value={couponInputText}
                            onChange={(e) => {
                              setCouponInputText(e.target.value);
                              setCouponError(null);
                            }}
                            placeholder="Enter coupon code (e.g. FIRST20, FREEDEL)"
                            className="w-full bg-transparent text-xs font-bold text-[#0A1068] outline-none uppercase placeholder:normal-case placeholder:text-slate-400"
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleApplyCustomCouponInput();
                            }}
                          />
                          <button
                            type="button"
                            onClick={handleApplyCustomCouponInput}
                            disabled={!couponInputText.trim()}
                            className="bg-[#0A1068] disabled:bg-slate-300 text-[#CCFF00] font-black text-xs px-3.5 py-1.5 rounded-xl cursor-pointer hover:bg-[#060B68] transition-all flex-shrink-0"
                          >
                            Apply
                          </button>
                        </div>
                        {couponError && (
                          <p className="text-[11px] text-red-600 font-bold px-1">
                            {couponError}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Available Offers List */}
                    <div className="space-y-2 pt-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Available Offers for you
                      </p>
                      {availableCoupons.map((coupon) => {
                        const isUsed = usedCouponCodes.includes(coupon.code.toUpperCase());
                        const isCurrentlyApplied = appliedCoupon?.code === coupon.code;
                        const isEligible = cartSubtotal >= coupon.minOrder && !isUsed;

                        return (
                          <div
                            key={coupon.code}
                            className={`p-2.5 rounded-2xl border text-xs flex items-center justify-between transition-all ${isUsed
                              ? "bg-slate-50 border-slate-200 opacity-60"
                              : isCurrentlyApplied
                                ? "bg-emerald-50 border-emerald-400"
                                : "bg-white border-slate-200 hover:border-purple-300"
                              }`}
                          >
                            <div className="flex-1 min-w-0 pr-2">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`font-black text-[10px] px-2 py-0.5 rounded-md ${isUsed
                                    ? "bg-slate-200 text-slate-500 line-through"
                                    : "bg-[#CCFF00] text-[#0A1068]"
                                    }`}
                                >
                                  {coupon.code}
                                </span>
                                {isUsed && (
                                  <span className="bg-red-100 text-red-600 font-black text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider">
                                    Redeemed
                                  </span>
                                )}
                                <span
                                  className={`font-extrabold truncate ${isUsed ? "text-slate-600 line-through" : "text-[#0A1068]"
                                    }`}
                                >
                                  {coupon.title}
                                </span>
                                {coupon.remainingText && coupon.remainingText !== "Ongoing Offer" && (
                                  <span className="text-[9px] font-bold text-amber-700 bg-amber-100/90 px-1.5 py-0.5 rounded-full border border-amber-200 shrink-0">
                                    {coupon.remainingText}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10.5px] text-slate-500 mt-0.5">
                                {isUsed ? "Already used on a previous order" : coupon.description}
                              </p>
                            </div>

                            {isCurrentlyApplied ? (
                              <button
                                type="button"
                                onClick={handleRemoveCoupon}
                                className="text-[11px] font-black text-red-600 hover:underline px-2 py-1 cursor-pointer flex-shrink-0"
                              >
                                Remove
                              </button>
                            ) : isUsed ? (
                              <span className="text-[10px] font-extrabold text-slate-400 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-xl flex-shrink-0 cursor-not-allowed">
                                Used
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleApplyCoupon(coupon)}
                                className={`font-black text-[11px] px-3 py-1 rounded-xl cursor-pointer transition-all flex-shrink-0 ${isEligible
                                  ? "bg-[#0A1068] text-[#CCFF00] hover:scale-105 active:scale-95"
                                  : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                                  }`}
                              >
                                {isEligible ? "APPLY" : `Add ₹${coupon.minOrder - cartSubtotal}`}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bill Summary */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs font-semibold">
                    <div className="flex justify-between text-slate-600">
                      <span>Item Total</span>
                      <span>₹{cartSubtotal.toLocaleString("en-IN")}</span>
                    </div>

                    {appliedCoupon && (
                      <div className="flex justify-between items-center text-emerald-700 font-bold bg-emerald-50/80 px-2.5 py-1.5 rounded-xl border border-emerald-200/70">
                        <span className="flex items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-1.5 py-0.5 rounded-md">
                            {appliedCoupon.code}
                          </span>
                          <span>Coupon Savings</span>
                        </span>
                        <span className="font-black text-emerald-700">
                          {appliedCoupon.code === "FREEDEL"
                            ? isFreeDeliveryCoupon
                              ? "- ₹35"
                              : "Orders below ₹399"
                            : `- ₹${discountAmount.toLocaleString("en-IN")}`}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-600">
                      <span>{orderType === "Pickup" ? "Self-Pickup Fee" : "Delivery Partner Fee"}</span>
                      <span className={deliveryFee === 0 ? "text-emerald-600 font-black" : "text-slate-800 font-bold"}>
                        {deliveryFee === 0 ? "FREE" : `₹${deliveryFee}`}
                      </span>
                    </div>

                    <div className="flex justify-between text-slate-600">
                      <span>Platform Fee</span>
                      <span>₹{platformFee}</span>
                    </div>

                    <div className="flex justify-between text-slate-600">
                      <span>Govt Taxes & Charges (5%)</span>
                      <span>₹{taxes.toLocaleString("en-IN")}</span>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-[#0A1068]">
                      <span>To Pay</span>
                      <span>₹{grandTotal.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-white">
                <Link
                  href="/checkout"
                  onClick={() => setIsCartModalOpen(false)}
                  className="w-full bg-[#0A1068] hover:bg-[#060B68] text-white p-3.5 rounded-2xl font-black text-sm flex items-center justify-between shadow-lg cursor-pointer transition-all active:scale-[0.98]"
                >
                  <div className="text-left">
                    <div className="text-[10px] text-indigo-200 uppercase font-bold">Total to Pay</div>
                    <div className="text-base font-black text-[#CCFF00]">₹{grandTotal.toLocaleString("en-IN")}</div>
                  </div>
                  <div className="flex items-center gap-1.5 bg-[#CCFF00] hover:bg-[#d6ff33] text-[#0A1068] px-4 py-2 rounded-xl font-black text-xs transition-colors">
                    <span>Open Checkout</span>
                    <IconArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              </div>
            )}

          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 2: FAVOURITES DRAWER
         ======================================================================= */}
      {isFavoritesModalOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsFavoritesModalOpen(false);
          }}
        >
          <div
            ref={favoritesDrawerDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="favorites-drawer-title"
            tabIndex={-1}
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-slide-right focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="p-5 bg-gradient-to-r from-[#EA384D] to-[#FF5C77] text-white flex items-center justify-between">
              <div>
                <h2 id="favorites-drawer-title" className="text-xl font-black tracking-tight flex items-center gap-2">
                  <IconHeart className="w-5 h-5 text-white" filled />
                  <span>Your Favourites</span>
                  <span className="bg-white text-[#EA384D] text-xs px-2 py-0.5 rounded-full font-black">
                    {favoriteIds.length}
                  </span>
                </h2>
                <p className="text-xs text-white/90 mt-0.5">
                  Saved foods & restaurants for fast 1-tap ordering
                </p>
              </div>
              <button
                type="button"
                aria-label="Close favourites drawer"
                onClick={() => setIsFavoritesModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="flex border-b border-purple-100 bg-purple-50/50 p-1.5">
              <button
                type="button"
                onClick={() => setFavoritesActiveTab("foods")}
                className={`flex-1 py-2 rounded-xl font-black text-xs transition-all cursor-pointer ${favoritesActiveTab === "foods"
                  ? "bg-[#0A1068] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0A1068]"
                  }`}
              >
                Favourite Foods
              </button>
              <button
                type="button"
                onClick={() => setFavoritesActiveTab("restaurants")}
                className={`flex-1 py-2 rounded-xl font-black text-xs transition-all cursor-pointer ${favoritesActiveTab === "restaurants"
                  ? "bg-[#0A1068] text-white shadow-sm"
                  : "text-slate-600 hover:text-[#0A1068]"
                  }`}
              >
                Restaurants
              </button>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar p-5 space-y-3.5">
              {favoritesActiveTab === "foods" ? (
                allDishesList.filter((d) => favoriteIds.includes(d.id)).length === 0 ? (
                  <div className="text-center py-20">
                    <div className="w-16 h-16 mx-auto rounded-full bg-red-50 flex items-center justify-center text-red-400 mb-3">
                      <IconHeart className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black text-[#0A1068]">No Favourite Foods Yet</h3>
                    <p className="text-xs font-semibold text-slate-500 mt-1 max-w-xs mx-auto">
                      Tap the heart icon on any dish to save it here for fast re-ordering.
                    </p>
                  </div>
                ) : (
                  allDishesList
                    .filter((d) => favoriteIds.includes(d.id))
                    .map((food) => (
                      <div
                        key={food.id}
                        className="bg-white rounded-2xl p-3 border border-purple-100/80 shadow-xs flex items-center justify-between gap-3 hover:shadow-md transition-all"
                      >
                        <div
                          onClick={() => {
                            handleSelectDishWithHorizontalScroll(food, false);
                            setIsFavoritesModalOpen(false);
                          }}
                          className="w-14 h-14 relative rounded-xl bg-[#F7F3FD] p-1 border border-purple-100 flex-shrink-0 cursor-pointer"
                        >
                          <Image
                            src={food.image}
                            alt={food.name}
                            fill
                            sizes="56px"
                            className="object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                            }}
                          />
                        </div>

                        <div
                          onClick={() => {
                            handleSelectDishWithHorizontalScroll(food, false);
                            setIsFavoritesModalOpen(false);
                          }}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <h4 className="font-black text-xs text-[#0A1068] truncate">
                            {food.dishTitle || food.name}
                          </h4>
                          <p className="text-[11px] font-semibold text-slate-500 truncate">
                            {food.restaurantName}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="font-black text-xs text-[#0A1068]">
                              ₹{food.price}
                            </span>
                            <span className="text-[10px] font-bold text-amber-600 flex items-center gap-0.5">
                              <IconStar className="w-3 h-3 text-amber-500" />
                              <span>{food.rating}</span>
                            </span>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(food.id, food.name)}
                          className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 cursor-pointer"
                          title="Remove from favourites"
                        >
                          <IconClose className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                )
              ) : (
                allRestaurants.filter((r) => favoriteIds.includes(r.id)).length === 0 ? (
                  <div className="text-center py-20">
                    <div className="w-16 h-16 mx-auto rounded-full bg-red-50 flex items-center justify-center text-red-400 mb-3">
                      <IconStore className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-black text-[#0A1068]">No Favourite Restaurants</h3>
                    <p className="text-xs font-semibold text-slate-500 mt-1 max-w-xs mx-auto">
                      Save favorite dining spots to quickly browse their menus.
                    </p>
                  </div>
                ) : (
                  allRestaurants
                    .filter((r) => favoriteIds.includes(r.id))
                    .map((res) => (
                      <div
                        key={res.id}
                        className="bg-white rounded-2xl p-3 border border-purple-100/80 shadow-xs flex items-center justify-between gap-3 hover:shadow-md transition-all"
                      >
                        <div
                          onClick={() => {
                            handleSelectDishWithHorizontalScroll(res, false);
                            setIsFavoritesModalOpen(false);
                          }}
                          className="w-14 h-14 relative rounded-xl bg-[#F7F3FD] p-1 border border-purple-100 flex-shrink-0 cursor-pointer"
                        >
                          <Image
                            src={res.image}
                            alt={res.name}
                            fill
                            sizes="56px"
                            className="object-contain"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                            }}
                          />
                        </div>

                        <div
                          onClick={() => {
                            handleSelectDishWithHorizontalScroll(res, false);
                            setIsFavoritesModalOpen(false);
                          }}
                          className="flex-1 min-w-0 cursor-pointer"
                        >
                          <h4 className="font-black text-sm text-[#0A1068] truncate">
                            {res.name}
                          </h4>
                          <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                            <span>{res.cuisine}</span>
                            <span>•</span>
                            <span className="flex items-center gap-0.5 text-amber-600">
                              <IconStar className="w-3 h-3 text-amber-500" />
                              <span>{res.rating}</span>
                            </span>
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(res.id, res.name)}
                          className="w-8 h-8 rounded-full bg-red-50 text-red-500 flex items-center justify-center hover:bg-red-100 cursor-pointer"
                        >
                          <IconClose className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                )
              )}
            </div>

          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 3: LOCATION SELECTOR & REAL GPS DETECTOR
         ======================================================================= */}
      {isLocationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsLocationModalOpen(false);
          }}
        >
          <div
            ref={locationDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-modal-title"
            tabIndex={-1}
            className="bg-white rounded-[32px] w-full max-w-lg overflow-hidden shadow-2xl animate-slide-up flex flex-col max-h-[85vh] focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="p-5 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white flex items-center justify-between">
              <div>
                <h2 id="location-modal-title" className="text-xl font-black tracking-tight flex items-center gap-2">
                  <IconPin className="w-5 h-5 text-[#CCFF00]" />
                  <span>Select Delivery Location</span>
                </h2>
                <p className="text-xs text-indigo-200 mt-0.5">
                  Menus, discounts & delivery times adapt to your neighborhood
                </p>
              </div>
              <button
                type="button"
                aria-label="Close location selector"
                onClick={() => setIsLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 flex-1 overflow-y-auto no-scrollbar">

              {/* City Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 overscroll-x-contain touch-pan-x">
                {["All", "Bengaluru", "Mumbai", "Delhi NCR", "Hyderabad", "Pune"].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setLocationCityTab(city)}
                    className={`py-1 px-3 rounded-full text-xs font-black transition-all cursor-pointer flex-shrink-0 ${locationCityTab === city
                      ? "bg-[#0A1068] text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                  >
                    {city === "All" ? "All Cities" : city}
                  </button>
                ))}
              </div>

              {/* Location Search Bar */}
              <div className="flex items-center gap-2 bg-slate-100 px-3.5 py-2.5 rounded-2xl border border-slate-200 focus-within:border-[#0A1068] transition-all">
                <IconSearch className="w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={customLocationInput}
                  onChange={(e) => setCustomLocationInput(e.target.value)}
                  placeholder="Search area (e.g. Bandra, Dadar, Indiranagar)..."
                  aria-label="Search area or locality"
                  className="w-full bg-transparent text-xs font-bold text-[#0A1068] outline-none placeholder:text-slate-400"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && customLocationInput.trim()) {
                      const newLoc = resolveCustomLocation(customLocationInput);
                      setCurrentLocation(newLoc);
                      showToast(`Delivery location set to ${newLoc.name}!`);
                      setIsLocationModalOpen(false);
                    }
                  }}
                />
                {customLocationInput && (
                  <button
                    type="button"
                    onClick={() => setCustomLocationInput("")}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <IconClose className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (customLocationInput.trim()) {
                      const newLoc = resolveCustomLocation(customLocationInput);
                      setCurrentLocation(newLoc);
                      showToast(`Delivery location set to ${newLoc.name}!`);
                      setIsLocationModalOpen(false);
                    }
                  }}
                  className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-3 py-1 rounded-xl cursor-pointer hover:bg-[#060B68] transition-all flex-shrink-0"
                >
                  Set
                </button>
              </div>

              {/* Real GPS Detection Button */}
              <button
                type="button"
                onClick={handleDetectRealLocation}
                disabled={isDetectingLocation}
                className="w-full p-3.5 rounded-2xl bg-[#CCFF00]/25 border-2 border-[#CCFF00] flex items-center gap-3 hover:bg-[#CCFF00]/40 transition-all cursor-pointer shadow-xs active:scale-[0.99]"
              >
                <div className={`w-9 h-9 rounded-full bg-[#0A1068] flex items-center justify-center text-[#CCFF00] text-base font-bold ${isDetectingLocation ? "animate-spin" : ""}`}>
                  <IconCompass className="w-5 h-5 text-[#CCFF00]" />
                </div>
                <div className="text-left flex-1">
                  <div className="font-black text-xs text-[#0A1068] flex items-center gap-1.5">
                    <span>{isDetectingLocation ? "Detecting your real GPS position..." : "Use My Current Location"}</span>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-700">
                    {isDetectingLocation ? "Communicating with browser GPS coordinates..." : "Find your city and area; confirm your delivery address"}
                  </div>
                </div>
                <span className="text-[10px] font-black uppercase text-indigo-950 bg-white/80 px-2 py-0.5 rounded-md shadow-xs">
                  {isDetectingLocation ? "DETECTING" : "DETECT GPS"}
                </span>
              </button>

              <LocationAttribution />

              {/* Delivery Hubs List */}
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2 flex items-center justify-between">
                  <span>Available Delivery Hubs</span>
                  <span className="text-[11px] text-indigo-900 font-bold">{filteredLocationSuggestions.length} areas</span>
                </p>

                <div className="space-y-1.5 max-h-52 overflow-y-auto no-scrollbar pr-1">
                  {filteredLocationSuggestions.map((loc) => {
                    const isSelected = currentLocation.id === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        onClick={() => {
                          setCurrentLocation(loc);
                          showToast(`Delivery location set to ${loc.name}!`);
                          setIsLocationModalOpen(false);
                        }}
                        className={`w-full p-2.5 rounded-2xl border flex items-center justify-between text-left transition-all cursor-pointer ${isSelected
                          ? "bg-[#0A1068] text-white border-[#0A1068] shadow-md scale-[1.01]"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                          }`}
                      >
                        <div>
                          <div className={`font-black text-xs ${isSelected ? "text-white" : "text-[#0A1068]"}`}>
                            {loc.name}
                          </div>
                          <div className={`text-[10.5px] font-semibold ${isSelected ? "text-indigo-200" : "text-slate-500"}`}>
                            {loc.city} • Pincode {loc.pincode} • {loc.distance} away
                          </div>
                        </div>

                        <div className="text-right">
                          <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-full ${isSelected ? "bg-[#CCFF00] text-[#0A1068]" : "bg-purple-100 text-[#0A1068]"
                            }`}>
                            {loc.eta}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 4: PROFILE & ORDERS MODAL
         ======================================================================= */}
      {isProfileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsProfileModalOpen(false);
          }}
        >
          <div
            ref={profileDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
            tabIndex={-1}
            className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl animate-scale-up focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="p-6 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white relative">
              <button
                type="button"
                aria-label="Close profile modal"
                onClick={() => setIsProfileModalOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3.5">
                <div className="relative group flex-shrink-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black text-2xl flex items-center justify-center shadow-lg overflow-hidden border border-white/20">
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
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 id="profile-modal-title" className="text-xl font-black truncate">{user ? getUserDisplayName() : "FASOO Foodie"}</h2>
                    {user && (
                      <button
                        type="button"
                        onClick={() => {
                          setAvatarError(null);
                          setIsAvatarModalOpen(true);
                        }}
                        className="text-[10px] text-[#CCFF00] font-black hover:underline cursor-pointer flex items-center gap-1 whitespace-nowrap"
                        title="Change Profile Picture"
                      >
                        <IconEdit className="w-2.5 h-2.5 inline" />
                        <span>Edit Pic</span>
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-indigo-200 font-semibold truncate">
                    {user ? (getUserPhone() || user.email) : "Sign in to access saved addresses & orders"}
                  </p>
                  <span className="inline-block mt-1 bg-[#CCFF00] text-[#0A1068] text-[9.5px] font-black px-2 py-0.5 rounded-full">
                    {user ? "VERIFIED ACCOUNT" : "GUEST ACCOUNT"}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {user ? (
                isAddressEditActive ? (
                  /* ======================================================== */
                  /* SUB-VIEW: PRECISE ADDRESS EDITOR                         */
                  /* ======================================================== */
                  <div className="space-y-3.5 animate-scale-up">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                      <button
                        type="button"
                        onClick={() => setIsAddressEditActive(false)}
                        className="text-xs font-black text-[#0A1068] flex items-center gap-1.5 hover:underline cursor-pointer"
                      >
                        <span>←</span>
                        <span>Back</span>
                      </button>
                      <h4 className="text-xs font-black uppercase text-[#0A1068] tracking-wider">
                        {editingAddressData.id ? "Edit Address Details" : "Add Address Details"}
                      </h4>
                    </div>

                    <form onSubmit={handleSaveAddressModal} className="space-y-3">
                      {/* 1-Tap GPS Auto-Detect */}
                      <div className="p-2.5 bg-purple-50/80 rounded-xl border border-purple-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-black text-[#0A1068] block">Auto-Detect via GPS</span>
                          <span className="text-[10px] text-slate-500 font-semibold block truncate">Pre-fills street, city &amp; pincode</span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await handleDetectRealLocation();
                          }}
                          disabled={isDetectingLocation}
                          className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-[11px] px-3 py-1.5 rounded-lg cursor-pointer flex items-center gap-1.5 transition-all flex-shrink-0 disabled:opacity-60"
                        >
                          <IconPin className="w-3.5 h-3.5 text-[#CCFF00]" />
                          <span>{isDetectingLocation ? "Detecting..." : "Fetch GPS"}</span>
                        </button>
                      </div>

                      <LocationAttribution />

                      {/* Quick Locality Auto-Completion & Pinning */}
                      <div className="space-y-1">
                        <label className="block text-[10px] font-black uppercase text-slate-400 tracking-wider">
                          Quick Locality (1-Tap Pin)
                        </label>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { name: "Bandra West", pincode: "400050" },
                            { name: "Khar West", pincode: "400052" },
                            { name: "Santacruz West", pincode: "400054" },
                            { name: "Juhu", pincode: "400049" },
                            { name: "Andheri West", pincode: "400053" },
                            { name: "BKC", pincode: "400051" },
                          ].map((loc) => (
                            <button
                              key={loc.name}
                              type="button"
                              onClick={() => {
                                setEditingAddressData((prev) => ({
                                  ...prev,
                                  area_street: prev.area_street ? `${prev.area_street}, ${loc.name}` : loc.name,
                                  city: "Mumbai",
                                  pincode: loc.pincode,
                                }));
                              }}
                              className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-[#0A1068] hover:text-[#CCFF00] text-[#0A1068] text-[10px] font-extrabold transition-all border border-indigo-100 cursor-pointer"
                            >
                              + {loc.name}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Address Type Selector */}
                      <div className="grid grid-cols-3 gap-2">
                        {(["home", "work", "other"] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setEditingAddressData({ ...editingAddressData, type: t })}
                            className={`py-2 px-2.5 rounded-xl border text-xs font-black capitalize flex items-center justify-center gap-1.5 cursor-pointer transition-all ${editingAddressData.type === t
                              ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068]"
                              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                              }`}
                          >
                            {t === "home" ? (
                              <IconHome className="w-3.5 h-3.5" />
                            ) : t === "work" ? (
                              <IconBriefcase className="w-3.5 h-3.5" />
                            ) : (
                              <IconPin className="w-3.5 h-3.5" />
                            )}
                            <span>{t}</span>
                          </button>
                        ))}
                      </div>

                      {/* Flat / Building */}
                      <div>
                        <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                          Flat / House No. / Building
                        </label>
                        <input
                          type="text"
                          required
                          value={editingAddressData.flat_building}
                          onChange={(e) => setEditingAddressData({ ...editingAddressData, flat_building: e.target.value })}
                          placeholder="e.g. 402, Highrise Tower"
                          className="w-full bg-slate-50 text-xs font-bold text-[#0A1068] p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white"
                        />
                      </div>

                      {/* Area / Street */}
                      <div>
                        <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                          Area / Street / Sector
                        </label>
                        <input
                          type="text"
                          required
                          value={editingAddressData.area_street}
                          onChange={(e) => setEditingAddressData({ ...editingAddressData, area_street: e.target.value })}
                          placeholder="e.g. Hill Road, Bandra West"
                          className="w-full bg-slate-50 text-xs font-bold text-[#0A1068] p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white"
                        />
                      </div>

                      {/* Landmark */}
                      <div>
                        <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                          Landmark (Optional)
                        </label>
                        <input
                          type="text"
                          value={editingAddressData.landmark}
                          onChange={(e) => setEditingAddressData({ ...editingAddressData, landmark: e.target.value })}
                          placeholder="e.g. Near St. Andrews Church"
                          className="w-full bg-slate-50 text-xs font-bold text-[#0A1068] p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white"
                        />
                      </div>

                      {/* City & Pincode */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                            City
                          </label>
                          <input
                            type="text"
                            required
                            value={editingAddressData.city}
                            onChange={(e) => setEditingAddressData({ ...editingAddressData, city: e.target.value })}
                            className="w-full bg-slate-50 text-xs font-bold text-[#0A1068] p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-black uppercase text-slate-500 mb-1">
                            Pincode
                          </label>
                          <input
                            type="text"
                            required
                            value={editingAddressData.pincode}
                            onChange={(e) => setEditingAddressData({ ...editingAddressData, pincode: e.target.value })}
                            className="w-full bg-slate-50 text-xs font-bold text-[#0A1068] p-2.5 rounded-xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white"
                          />
                        </div>
                      </div>

                      {/* Submit */}
                      <div className="pt-1 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setIsAddressEditActive(false)}
                          className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-all cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingAddress}
                          className="flex-1 py-2.5 rounded-xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-md disabled:opacity-50"
                        >
                          {isSavingAddress ? (
                            <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <>
                              <span>Save Address</span>
                              <IconCheck className="w-3.5 h-3.5 text-[#CCFF00]" />
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                ) : (
                  <>
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider">
                          Saved Addresses
                        </h4>
                        <button
                          type="button"
                          onClick={() => handleStartEditAddress()}
                          className="text-[11px] font-black text-indigo-700 hover:text-[#0A1068] flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <span>+ Add Address</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {userSavedAddresses.length > 0 ? (
                          userSavedAddresses.map((addr) => (
                            <div
                              key={addr.id}
                              className="p-3 rounded-2xl border border-purple-100 bg-[#FAF7FD] flex items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                {addr.type === "work" ? (
                                  <IconBriefcase className="w-5 h-5 text-[#0A1068] flex-shrink-0" />
                                ) : addr.type === "other" ? (
                                  <IconPin className="w-5 h-5 text-[#0A1068] flex-shrink-0" />
                                ) : (
                                  <IconHome className="w-5 h-5 text-[#0A1068] flex-shrink-0" />
                                )}
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-black text-xs text-[#0A1068] capitalize">{addr.type}</span>
                                    {addr.is_default && (
                                      <span className="text-[9px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                                        DEFAULT
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                                    {addr.flat_building ? `${addr.flat_building}, ` : ""}{addr.area_street}, {addr.city}
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleStartEditAddress(addr)}
                                className="flex-shrink-0 py-1.5 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[#0A1068] font-black text-xs flex items-center gap-1 cursor-pointer transition-all shadow-xs hover:border-[#0A1068]"
                                title="Edit address precisely"
                              >
                                <IconEdit className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                            </div>
                          ))
                        ) : (
                          <div className="p-3 rounded-2xl border border-purple-100 bg-[#FAF7FD] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <IconHome className="w-5 h-5 text-[#0A1068] flex-shrink-0" />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-black text-xs text-[#0A1068]">Delivery Location</span>
                                  <span className="text-[9px] font-black bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                                    CURRENT
                                  </span>
                                </div>
                                <div className="text-[11px] font-semibold text-slate-500 truncate">
                                  {currentLocation.name}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleStartEditAddress()}
                              className="flex-shrink-0 py-1.5 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[#0A1068] font-black text-xs flex items-center gap-1 cursor-pointer transition-all shadow-xs hover:border-[#0A1068]"
                              title="Edit address precisely"
                            >
                              <IconEdit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Viral Referrals & Rewards Card */}
                    <div className="rounded-2xl p-4 bg-gradient-to-br from-[#070CA6] via-[#0A1068] to-[#141A88] text-white space-y-2.5 border border-[#CCFF00]/30 shadow-md relative overflow-hidden">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                          <IconGift className="w-3 h-3 text-[#0A1068]" />
                          <span>Give ₹150, Get ₹150</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#CCFF00]">
                          Viral Rewards
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-black text-white">
                          Invite Friends &amp; Eat for Free
                        </h4>
                        <p className="text-xs text-white/80 mt-0.5 leading-relaxed">
                          Friends get <span className="text-[#CCFF00] font-black">₹150 OFF</span> above ₹450, and you earn <span className="text-[#CCFF00] font-black">₹150</span> when they order!
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsProfileModalOpen(false);
                            setIsReferralModalOpen(true);
                          }}
                          className="flex-1 py-2.5 px-3 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                        >
                          <IconGift className="w-3.5 h-3.5 text-[#0A1068]" />
                          <span>View My Referral Code</span>
                        </button>
                        <Link
                          href="/profile?tab=rewards"
                          onClick={() => setIsProfileModalOpen(false)}
                          className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center justify-center border border-white/20 transition-all cursor-pointer"
                        >
                          <span>Rewards Hub →</span>
                        </Link>
                      </div>
                    </div>

                    <Link
                      href="/orders"
                      onClick={() => setIsProfileModalOpen(false)}
                      className="w-full py-3 rounded-xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-md"
                    >
                      <IconBike className="w-4 h-4 text-[#CCFF00]" />
                      <span>Track Orders &amp; Past Receipts</span>
                      <IconArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <Link
                      href="/profile"
                      onClick={() => setIsProfileModalOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Manage Delivery Addresses</span>
                      <IconArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={async () => {
                        await signOut();
                        setIsProfileModalOpen(false);
                        showToast("Signed out successfully. See you again soon!");
                      }}
                      className="w-full py-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                        <polyline points="16 17 21 12 16 7" />
                        <line x1="21" y1="12" x2="9" y2="12" />
                      </svg>
                      <span>Sign Out of FASOO</span>
                    </button>
                  </>
                )
              ) : (
                <div className="py-4 text-center space-y-4">
                  <p className="text-xs text-slate-500 font-semibold leading-relaxed">
                    Sign in to your account to track orders in real-time, view past orders, and manage saved delivery addresses.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileModalOpen(false);
                      openAuthModal("signin");
                    }}
                    className="w-full py-3.5 rounded-2xl bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs shadow-lg transition-all cursor-pointer active:scale-98"
                  >
                    Sign In or Create Account
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs transition-all cursor-pointer"
              >
                Close Account Panel
              </button>
            </div>

          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL: AVATAR PICKER MODAL (From Account Panel)
         ======================================================================= */}
      {isAvatarModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAvatarModalOpen(false);
          }}
        >
          <div
            ref={avatarDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-modal-title"
            tabIndex={-1}
            className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-purple-100 animate-scale-up text-[#0A1068] focus:outline-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white flex items-center justify-between">
              <div>
                <h2 id="avatar-modal-title" className="text-base font-black text-white">Choose Profile Picture</h2>
                <p className="text-xs text-indigo-200 font-semibold">Select a culinary avatar or upload your photo</p>
              </div>
              <button
                type="button"
                aria-label="Close avatar picker"
                onClick={() => setIsAvatarModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <IconClose className="w-4 h-4 text-white" />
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
                  <div className="mt-2.5 p-2 bg-[#0A1068]/5 border border-[#0A1068]/15 rounded-xl flex items-center gap-2 text-xs font-black text-[#0A1068] animate-pulse">
                    <svg className="animate-spin h-3.5 w-3.5 text-[#0A1068]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Uploading image...</span>
                  </div>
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

              {/* Reset Avatar Option */}
              {getUserAvatarUrl() && (
                <div className="pt-2 border-t border-slate-100 text-center">
                  <button
                    type="button"
                    disabled={isSavingAvatar}
                    onClick={() => handleSelectAvatar("")}
                    className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:underline cursor-pointer"
                  >
                    Remove profile picture (use initials)
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          MODAL 5: SEE ALL RESTAURANTS MODAL
         ======================================================================= */}
      {isSeeAllModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs animate-fade-in p-4">
          <div className="bg-white rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl animate-scale-up flex flex-col max-h-[85vh]">

            <div className="p-5 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white flex items-center justify-between">
              <div>
                <h3 className="text-xl font-black">All Partner Kitchens & Restaurants</h3>
                <p className="text-xs text-indigo-200">
                  Showing all {allRestaurants.length} gourmet kitchens serving {currentLocation.shortName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSeeAllModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <IconClose className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto no-scrollbar space-y-3">
              {allRestaurants.map((res) => (
                <div
                  key={res.id}
                  onClick={() => {
                    handleSelectDishWithHorizontalScroll(res, false);
                    setIsSeeAllModalOpen(false);
                  }}
                  className="p-3.5 rounded-2xl border border-purple-100 hover:border-purple-300 bg-white flex items-center justify-between gap-4 cursor-pointer hover:shadow-md transition-all group"
                >
                  <div className="w-14 h-14 relative rounded-xl bg-[#F7F3FD] p-1 border border-purple-100 flex-shrink-0">
                    <Image
                      src={res.image}
                      alt={res.name}
                      fill
                      sizes="56px"
                      className="object-contain"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src = "/assets/food-healthy-clean.png";
                      }}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-black text-sm text-[#0A1068] group-hover:text-indigo-600 transition-colors">
                        {res.name}
                      </h4>
                      <span className="text-amber-500 font-bold text-xs flex items-center gap-0.5">
                        <IconStar className="w-3 h-3 text-amber-500" />
                        <span>{res.rating}</span>
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 line-clamp-1 mt-0.5">
                      {res.description}
                    </p>
                    <div className="text-[11px] font-bold text-slate-400 mt-1 flex items-center gap-3">
                      <span>{res.cuisine}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <IconClock className="w-3 h-3 text-slate-400" />
                        <span>{orderType === "Pickup" ? res.pickupTiming : res.timing}</span>
                      </span>
                      <span>•</span>
                      <span className="text-[#0A1068] font-black">₹{res.price}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="bg-[#0A1068] text-[#CCFF00] font-black text-xs px-3.5 py-1.5 rounded-xl group-hover:scale-105 transition-all flex-shrink-0"
                  >
                    View
                  </button>
                </div>
              ))}
            </div>

          </div>
        </div>
      )}

      {/* Referral & Rewards Modal ("Give ₹150, Get ₹150") */}
      {isReferralModalOpen && (
        <ReferralModal
          isOpen={isReferralModalOpen}
          onClose={() => setIsReferralModalOpen(false)}
          user={user}
          onOpenAuth={() => {
            setReopenReferralAfterAuth(true);
            try {
              sessionStorage.setItem("fasoo_pending_referral_modal", "1");
            } catch { }
            openAuthModal("signin", "Sign in to access your unique ₹150 referral link & code");
          }}
        />
      )}

      {/* Persistent Floating Homepage Chatbot (On mobile, chunk loads on demand when user taps FAS-AI) */}
      {mounted && (isDesktop || isChatbotOpen) && (
        <HomeChatbot
          dishes={chatbotDishes}
          coupons={availableCoupons}
          cart={cart}
          cartSubtotal={cartSubtotal}
          totalCartCount={totalCartCount}
          appliedCouponCode={appliedCoupon?.code || null}
          usedCouponCodes={usedCouponCodes}
          isVegOnly={isVegOnly}
          orderType={orderType}
          location={currentLocation}
          isSignedIn={Boolean(user)}
          orders={chatbotOrders}
          isDesktop={isDesktop}
          hasActiveRestaurantMenu={Boolean(activeRestaurantMenu)}
          isOpen={isChatbotOpen}
          onOpenChange={setIsChatbotOpen}
          onOpenDish={(dishId) => {
            const target = allAvailableDishes.find((d) => d.id === dishId);
            if (target) {
              handleSelectDishWithHorizontalScroll(target, !isDesktop, true);
            }
          }}
          onQuickAddDish={(dishId) => {
            const target = allAvailableDishes.find((d) => d.id === dishId);
            if (target) {
              addToCart(target);
              showToast(`Added ${target.dishTitle || target.name} to cart!`);
            }
          }}
          onQuickRemoveDish={(dishId) => {
            const defaultCompositeId = `${dishId}__default__Medium`;
            const targetItem =
              cart.find((ci) => ci.id === defaultCompositeId) ||
              [...cart].reverse().find((ci) => ci.dishId === dishId || ci.id.startsWith(`${dishId}__`));
            if (targetItem) {
              updateCartQty(targetItem.id, -1);
              showToast(`Removed 1 ${targetItem.name} from cart`);
            }
          }}
          onApplyPromoCode={(code) => {
            const matched = availableCoupons.find((c) => c.code.toUpperCase() === code.toUpperCase());
            if (matched) {
              handleApplyCoupon(matched);
            }
          }}
          onOpenCart={() => {
            setIsChatbotOpen(false);
            setIsCartModalOpen(true);
          }}
          onOpenAuth={() => {
            setIsChatbotOpen(false);
            openAuthModal("signin", "Sign in to view your FASOO orders and live tracking status.");
          }}
          onOpenReferral={() => {
            setIsChatbotOpen(false);
            setIsReferralModalOpen(true);
          }}
          onSwitchPickup={() => handleSetOrderType("Pickup")}
          onDisableVegOnly={() => {
            setIsVegOnly(false);
            showToast("Showing All Menus");
          }}
          onBrowseAll={() => {
            setSearchQuery("");
            setIsSearchSubmitted(false);
            setActiveFilter("All");
            setActiveRestaurantMenu(null);
            setTimeout(() => {
              const target = document.getElementById("all-restaurants") || document.getElementById("categories-section");
              target?.scrollIntoView({ behavior: "smooth" });
            }, 60);
          }}
          onShowToast={showToast}
        />
      )}

      {/* Global Toast Notification */}
      {toastMessage && (
        <div role="status" aria-live="polite" aria-atomic="true" style={{ bottom: `calc(${isDesktop ? (cart.length > 0 ? 6.25 : 1.5) : cart.length > 0 ? 11.5 : 7.25}rem + env(safe-area-inset-bottom, 0px))` }} className="fixed left-1/2 -translate-x-1/2 z-[100] w-max max-w-[calc(100vw-2rem)] bg-[#0A1068] text-white px-5 py-2.5 rounded-2xl shadow-2xl border-2 border-[#CCFF00] font-black text-xs flex items-center gap-2 animate-fade-in pointer-events-none">
          <span className="w-2 h-2 shrink-0 rounded-full bg-[#CCFF00] inline-block animate-ping"></span>
          <span>{toastMessage}</span>
        </div>
      )}

    </div>
  );
}
