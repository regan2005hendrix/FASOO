"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { SanityBannerSlide } from "@/app/api/banners/route";

interface BannerCarouselProps {
  banners: SanityBannerSlide[];
  isDesktop?: boolean;
  orderType?: "Delivery" | "Pickup";
  locationShortName?: string;
  onSelectHeroDish?: () => void;
  onFilterSearch?: (query: string) => void;
  onSelectCategory?: (category: string) => void;
  onSelectDish?: (dishQuery: string) => void;
  onSelectRestaurant?: (restaurantQuery: string) => void;
  onOpenCart?: () => void;
}

function SparksIcon({ className = "w-3 h-3", color = "#CCFF00" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill={color} className={className}>
      <path d="M12 0l2.5 8.5L23 11l-8.5 2.5L12 22l-2.5-8.5L1 11l8.5-2.5z" />
    </svg>
  );
}

function ArrowRightIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

function StarIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function ChevronLeftIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

function ChevronRightIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// Map text position to flex & alignment classes
function getTextPositionClasses(pos?: string) {
  switch (pos) {
    case "top-left":
      return {
        container: "justify-start items-start text-left",
        row: "justify-start",
      };
    case "bottom-left":
      return {
        container: "justify-end items-start text-left",
        row: "justify-start",
      };
    case "center":
      return {
        container: "justify-center items-center text-center mx-auto",
        row: "justify-center",
      };
    case "top-center":
      return {
        container: "justify-start items-center text-center mx-auto",
        row: "justify-center",
      };
    case "bottom-center":
      return {
        container: "justify-end items-center text-center mx-auto",
        row: "justify-center",
      };
    case "center-right":
      return {
        container: "justify-center items-end text-right ml-auto",
        row: "justify-end",
      };
    case "top-right":
      return {
        container: "justify-start items-end text-right ml-auto",
        row: "justify-end",
      };
    case "bottom-right":
      return {
        container: "justify-end items-end text-right ml-auto",
        row: "justify-end",
      };
    case "center-left":
    default:
      return {
        container: "justify-center items-start text-left",
        row: "justify-start",
      };
  }
}

// Dynamic button shape, size & color resolver
function getButtonStyles(slide: SanityBannerSlide, defaultThemeBtn: { btnClass: string; btnIconColor: string }) {
  // Shape
  let shapeClass = "rounded-full";
  if (slide.btnStyle === "rounded") shapeClass = "rounded-xl 2xl:rounded-2xl";
  if (slide.btnStyle === "square") shapeClass = "rounded-md";
  const isTextOnly = slide.btnStyle === "textOnly";

  // Size
  let sizeClass = "px-7 2xl:px-9 py-3.5 2xl:py-4 text-sm 2xl:text-base";
  let iconSize = "w-4 h-4 2xl:w-5 2xl:h-5";
  if (slide.btnSize === "sm") {
    sizeClass = "px-4 py-2 text-xs";
    iconSize = "w-3 h-3 2xl:w-3.5 2xl:h-3.5";
  } else if (slide.btnSize === "lg") {
    sizeClass = "px-9 2xl:px-11 py-4 2xl:py-5 text-base 2xl:text-lg font-black";
    iconSize = "w-5 h-5 2xl:w-6 2xl:h-6";
  }

  // Text-only link
  if (isTextOnly) {
    return {
      className: `group/btn font-black hover:opacity-80 transition-all flex items-center gap-2 cursor-pointer underline underline-offset-4 decoration-2 ${slide.textColor === "white" ? "text-white" : "text-[#0A1068]"}`,
      iconClass: `${iconSize} ${slide.textColor === "white" ? "text-[#CCFF00]" : "text-[#0A1068]"}`,
      inlineStyle: {},
      isTextOnly: true,
    };
  }

  // Color theme
  let colorClass = defaultThemeBtn.btnClass;
  let iconColor = defaultThemeBtn.btnIconColor;
  let inlineStyle: React.CSSProperties = {};

  if (slide.btnColor === "lime") {
    colorClass = "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0B0C10] shadow-lime-900/40";
    iconColor = "text-[#0B0C10]";
  } else if (slide.btnColor === "navy") {
    colorClass = "bg-[#0A1068] hover:bg-[#060B68] text-white shadow-indigo-950/40";
    iconColor = "text-[#CCFF00]";
  } else if (slide.btnColor === "white") {
    colorClass = "bg-white hover:bg-slate-100 text-black shadow-black/20";
    iconColor = "text-black";
  } else if (slide.btnColor === "dark") {
    colorClass = "bg-[#111827] hover:bg-black text-white shadow-black/40";
    iconColor = "text-[#CCFF00]";
  } else if (slide.btnColor === "red") {
    colorClass = "bg-[#DC2626] hover:bg-[#B91C1C] text-white shadow-red-950/30";
    iconColor = "text-white";
  } else if (slide.btnColor === "orange") {
    colorClass = "bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-orange-950/30";
    iconColor = "text-white";
  } else if (slide.btnColor === "custom" && slide.btnCustomBgColor) {
    colorClass = "shadow-lg";
    inlineStyle = {
      backgroundColor: slide.btnCustomBgColor,
      color: slide.btnCustomTextColor || "#FFFFFF",
    };
    iconColor = "text-inherit";
  }

  return {
    className: `group/btn relative overflow-hidden ${colorClass} ${shapeClass} ${sizeClass} font-black shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 cursor-pointer flex items-center gap-2.5`,
    iconClass: `${iconSize} ${iconColor}`,
    inlineStyle,
    isTextOnly: false,
  };
}

export function BannerCarousel({
  banners,
  isDesktop = false,
  orderType = "Delivery",
  locationShortName = "Bandra West",
  onSelectHeroDish,
  onFilterSearch,
  onSelectCategory,
  onSelectDish,
  onSelectRestaurant,
  onOpenCart,
}: BannerCarouselProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isHoveredRef = useRef(false);

  const slides = banners.length > 0 ? banners : [];

  // Update active dot index on scroll
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el || slides.length === 0) return;
    const scrollLeft = el.scrollLeft;
    const slideWidth = el.offsetWidth;
    const newIdx = Math.round(scrollLeft / slideWidth);
    if (newIdx >= 0 && newIdx < slides.length && newIdx !== activeIndex) {
      setActiveIndex(newIdx);
    }
  }, [slides.length, activeIndex]);

  // Smooth scroll to target slide
  const scrollToSlide = (idx: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const targetIdx = Math.max(0, Math.min(idx, slides.length - 1));
    el.scrollTo({
      left: targetIdx * el.offsetWidth,
      behavior: "smooth",
    });
    setActiveIndex(targetIdx);
  };

  const handlePrev = () => {
    scrollToSlide(activeIndex === 0 ? slides.length - 1 : activeIndex - 1);
  };

  const handleNext = () => {
    scrollToSlide(activeIndex === slides.length - 1 ? 0 : activeIndex + 1);
  };

  // Auto-rotation every 7 seconds
  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      if (!isHoveredRef.current) {
        handleNext();
      }
    }, 7000);
    return () => clearInterval(timer);
  }, [slides.length, activeIndex]);

  // Click Handler for CTA actions & Deep links
  const handleSlideClick = (slide: SanityBannerSlide) => {
    let raw = (slide.ctaLink || "").trim();

    if (!raw || raw === "/" || raw === "#") {
      if (onSelectHeroDish) {
        onSelectHeroDish();
      }
      return;
    }

    // 1. Strip domain/origin if an absolute URL was entered (e.g. https://fasoofood.vercel.app/burger/the-smash-house)
    let pathname = raw;
    let search = "";

    if (raw.startsWith("http://") || raw.startsWith("https://")) {
      try {
        const parsed = new URL(raw);
        const host = parsed.hostname.toLowerCase();
        const isInternal =
          host.includes("fasoo") ||
          host.includes("vercel.app") ||
          host === "localhost" ||
          host === "127.0.0.1" ||
          (typeof window !== "undefined" && parsed.origin === window.location.origin);

        if (isInternal) {
          pathname = parsed.pathname;
          search = parsed.search;
        } else {
          // Genuinely external destination
          if (typeof window !== "undefined") {
            window.open(raw, "_blank", "noopener,noreferrer");
          }
          return;
        }
      } catch {
        pathname = raw;
      }
    } else if (raw.includes("?")) {
      const parts = raw.split("?");
      pathname = parts[0] || "/";
      search = "?" + parts[1];
    }

    // 2. Query param dispatchers (?q=..., ?category=..., ?dish=..., ?restaurant=...)
    if (search) {
      try {
        const sp = new URLSearchParams(search);
        const query = sp.get("q") || sp.get("search");
        if (query && onFilterSearch) {
          onFilterSearch(query);
          return;
        }
        const cat = sp.get("category");
        if (cat && onSelectCategory) {
          onSelectCategory(cat);
          return;
        }
        const dishParam = sp.get("dish");
        if (dishParam && onSelectDish) {
          onSelectDish(dishParam);
          return;
        }
        const restParam = sp.get("restaurant") || sp.get("kitchen");
        if (restParam && onSelectRestaurant) {
          onSelectRestaurant(restParam);
          return;
        }
      } catch { }
    }

    if (pathname === "/cart" && onOpenCart) {
      onOpenCart();
      return;
    }

    // 3. Hierarchical slug path handling (/category/restaurant/dish, /category/restaurant, /category)
    const segments = pathname.split("/").filter(Boolean);

    if (segments.length === 3) {
      // /category/restaurant/dish -> Open restaurant and dish modal without pushing intermediate category history
      if (onSelectRestaurant) onSelectRestaurant(segments[1]);
      if (onSelectDish) onSelectDish(segments[2]);
      if (typeof window !== "undefined") {
        window.history.pushState(null, "", `/${segments[0]}/${segments[1]}/${segments[2]}`);
      }
      return;
    }

    if (segments.length === 2) {
      // /category/restaurant -> Open restaurant view directly without pushing intermediate category history
      if (onSelectRestaurant) onSelectRestaurant(segments[1]);
      if (typeof window !== "undefined") {
        window.history.pushState(null, "", `/${segments[0]}/${segments[1]}`);
      }
      return;
    }

    if (segments.length === 1 && segments[0] !== "" && segments[0] !== "cart") {
      const single = segments[0];
      // Try opening as restaurant or category
      if (onSelectRestaurant) onSelectRestaurant(single);
      if (onSelectCategory) onSelectCategory(single);
      if (typeof window !== "undefined") {
        window.history.pushState(null, "", `/${single}`);
      }
      return;
    }

    if (pathname.includes("dish=spaghetti") || pathname === "/" || pathname === "") {
      if (onSelectHeroDish) {
        onSelectHeroDish();
        return;
      }
    }

    router.push(pathname);
  };

  // Theme styling & Colors
  const getThemeStyles = (slide: SanityBannerSlide) => {
    if (slide.customBgColor && slide.customBgColor.trim()) {
      const isWhiteText = slide.textColor !== "dark";
      return {
        containerClass: "border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.35)]",
        badgeClass: isWhiteText ? "bg-white text-black" : "bg-[#0A1068] text-white",
        badgeSparkColor: isWhiteText ? "#0A1068" : "#CCFF00",
        titleClass: isWhiteText ? "text-white" : "text-[#0A1068]",
        subClass: isWhiteText ? "text-white/85" : "text-[#141A66]/90",
        btnClass: isWhiteText ? "bg-white hover:bg-slate-100 text-black shadow-black/20" : "bg-[#0A1068] hover:bg-[#060B68] text-white shadow-indigo-950/30",
        btnIconColor: isWhiteText ? "text-black" : "text-[#CCFF00]",
        ratingPillClass: isWhiteText ? "text-white bg-white/20 backdrop-blur-xs" : "text-[#0A1068] bg-black/10 backdrop-blur-xs",
        dotsActive: isWhiteText ? "bg-white" : "bg-[#0A1068]",
        inlineStyle: { backgroundColor: slide.customBgColor.trim() },
      };
    }

    switch (slide.theme) {
      case "black":
      case "dark":
        return {
          containerClass: "bg-gradient-to-r from-[#0B0C10] via-[#12141A] to-[#1A1D26] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]",
          badgeClass: "bg-[#CCFF00] text-[#0B0C10] font-black",
          badgeSparkColor: "#0B0C10",
          titleClass: "text-white",
          subClass: "text-slate-300",
          btnClass: "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0B0C10] font-black shadow-lime-900/40",
          btnIconColor: "text-[#0B0C10]",
          ratingPillClass: "text-white bg-white/15 backdrop-blur-xs border border-white/10",
          dotsActive: "bg-[#CCFF00]",
          inlineStyle: {},
        };
      case "navy":
        return {
          containerClass: "bg-gradient-to-r from-[#0A1068] via-[#141A66] to-[#0D1540] shadow-[0_16px_40px_rgba(10,16,104,0.35)]",
          badgeClass: "bg-[#CCFF00] text-[#0A1068] font-black",
          badgeSparkColor: "#0A1068",
          titleClass: "text-white",
          subClass: "text-white/85",
          btnClass: "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black shadow-indigo-950/40",
          btnIconColor: "text-[#0A1068]",
          ratingPillClass: "text-white bg-white/15 backdrop-blur-xs border border-white/10",
          dotsActive: "bg-[#CCFF00]",
          inlineStyle: {},
        };
      case "crimson":
        return {
          containerClass: "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#B91C1C] shadow-[0_16px_40px_rgba(220,38,38,0.35)]",
          badgeClass: "bg-[#FFCC00] text-[#7F1D1D] font-black",
          badgeSparkColor: "#7F1D1D",
          titleClass: "text-white",
          subClass: "text-white/90",
          btnClass: "bg-white hover:bg-slate-100 text-[#991B1B] font-black shadow-red-950/30",
          btnIconColor: "text-[#DC2626]",
          ratingPillClass: "text-white bg-white/20 backdrop-blur-xs border border-white/15",
          dotsActive: "bg-white",
          inlineStyle: {},
        };
      case "emerald":
        return {
          containerClass: "bg-gradient-to-r from-[#064E3B] via-[#059669] to-[#047857] shadow-[0_16px_40px_rgba(5,150,105,0.35)]",
          badgeClass: "bg-white text-[#064E3B] font-black",
          badgeSparkColor: "#064E3B",
          titleClass: "text-white",
          subClass: "text-white/90",
          btnClass: "bg-white hover:bg-slate-100 text-[#064E3B] font-black shadow-emerald-950/30",
          btnIconColor: "text-[#059669]",
          ratingPillClass: "text-white bg-white/20 backdrop-blur-xs border border-white/15",
          dotsActive: "bg-white",
          inlineStyle: {},
        };
      case "orange":
        return {
          containerClass: "bg-gradient-to-r from-[#C2410C] via-[#EA580C] to-[#F97316] shadow-[0_16px_40px_rgba(234,88,12,0.35)]",
          badgeClass: "bg-white text-[#C2410C] font-black",
          badgeSparkColor: "#C2410C",
          titleClass: "text-white",
          subClass: "text-white/90",
          btnClass: "bg-white hover:bg-slate-100 text-[#C2410C] font-black shadow-orange-950/30",
          btnIconColor: "text-[#EA580C]",
          ratingPillClass: "text-white bg-white/20 backdrop-blur-xs border border-white/15",
          dotsActive: "bg-white",
          inlineStyle: {},
        };
      case "purple":
        return {
          containerClass: "bg-gradient-to-r from-[#3B0764] via-[#581C87] to-[#6B21A8] shadow-[0_16px_40px_rgba(88,28,135,0.35)]",
          badgeClass: "bg-[#CCFF00] text-[#3B0764] font-black",
          badgeSparkColor: "#3B0764",
          titleClass: "text-white",
          subClass: "text-white/85",
          btnClass: "bg-[#CCFF00] hover:bg-[#b8e600] text-[#3B0764] font-black shadow-purple-950/30",
          btnIconColor: "text-[#3B0764]",
          ratingPillClass: "text-white bg-white/15 backdrop-blur-xs border border-white/10",
          dotsActive: "bg-[#CCFF00]",
          inlineStyle: {},
        };
      case "gold":
      default:
        return {
          containerClass: "bg-gradient-to-r from-[#FFCC00] via-[#FDCD09] to-[#FFB703] shadow-[0_16px_40px_rgba(253,205,9,0.3)]",
          badgeClass: "bg-[#0A1068] text-white",
          badgeSparkColor: "#CCFF00",
          titleClass: "text-[#0A1068]",
          subClass: "text-[#141A66]/90",
          btnClass: "bg-[#0A1068] hover:bg-[#060B68] text-white shadow-amber-950/20",
          btnIconColor: "text-[#CCFF00]",
          ratingPillClass: "text-[#0A1068] bg-white/60 backdrop-blur-xs",
          dotsActive: "bg-[#0A1068]",
          inlineStyle: {},
        };
    }
  };

  // Image Blending Styles
  const renderBlendedImage = (slide: SanityBannerSlide, isDesktopMode: boolean) => {
    const blendMode = slide.imageBlendMode || "feather";
    const imgUrl = (isDesktopMode ? slide.imageUrl : slide.mobileImageUrl) || "/assets/hero-dish-clean.webp";

    if (!isDesktopMode) {
      return (
        <Image
          src={imgUrl}
          alt={slide.title || "Offer"}
          fill
          unoptimized
          sizes="(max-width: 767px) 45vw, 220px"
          className="object-contain object-center"
          onError={(event) => {
            event.currentTarget.src = "/assets/hero-dish-clean.webp";
          }}
        />
      );
    }

    if (blendMode === "ambient") {
      return (
        <div className="relative w-full h-full flex items-center justify-center">
          <div
            className="absolute inset-0 scale-110 blur-3xl opacity-60 pointer-events-none rounded-3xl"
            style={{
              backgroundImage: `url(${imgUrl})`,
              backgroundPosition: "center",
              backgroundSize: "cover",
            }}
          />
          <div className="relative w-full h-full z-10 flex items-center justify-center">
            <Image
              src={imgUrl}
              alt={slide.title || "Offer"}
              fill
              unoptimized
              sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
              className="object-cover md:object-contain object-center drop-shadow-[0_16px_28px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      );
    }

    if (blendMode === "screen") {
      return (
        <div className="relative w-full h-full flex items-center justify-center">
          <Image
            src={imgUrl}
            alt={slide.title || "Offer"}
            fill
            unoptimized
            sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
            className="object-cover md:object-contain object-center mix-blend-screen"
          />
        </div>
      );
    }

    if (blendMode === "multiply") {
      return (
        <div className="relative w-full h-full flex items-center justify-center">
          <Image
            src={imgUrl}
            alt={slide.title || "Offer"}
            fill
            unoptimized
            sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
            className="object-cover md:object-contain object-center mix-blend-multiply"
          />
        </div>
      );
    }

    if (blendMode === "framed") {
      return (
        <div className="relative w-full h-full max-h-[330px] rounded-2xl lg:rounded-3xl overflow-hidden p-2 bg-white/10 backdrop-blur-md border border-white/20 shadow-2xl flex items-center justify-center">
          <div className="relative w-full h-full rounded-xl lg:rounded-2xl overflow-hidden">
            <Image
              src={imgUrl}
              alt={slide.title || "Offer"}
              fill
              unoptimized
              sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
              className="object-cover md:object-contain object-center"
            />
          </div>
        </div>
      );
    }

    // Default "feather" (Soft feathered vignette mask melting edges into the card)
    if (blendMode === "feather") {
      return (
        <div
          className="relative w-full h-full max-h-[340px] flex items-center justify-center"
          style={{
            maskImage: "radial-gradient(ellipse 95% 88% at center, black 65%, transparent 100%)",
            WebkitMaskImage: "radial-gradient(ellipse 95% 88% at center, black 65%, transparent 100%)",
          }}
        >
          <Image
            src={imgUrl}
            alt={slide.title || "Offer"}
            fill
            unoptimized
            sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
            className="object-cover md:object-contain object-center"
          />
        </div>
      );
    }

    // Clean standard "none"
    return (
      <div className="relative w-full h-full max-h-[330px] rounded-2xl lg:rounded-3xl overflow-hidden shadow-2xl border border-white/10 bg-black/20 flex items-center justify-center">
        <Image
          src={imgUrl}
          alt={slide.title || "Offer"}
          fill
          unoptimized
          sizes={isDesktopMode ? "(max-width: 767px) 0px, 720px" : "220px"}
          className="object-cover md:object-contain object-center"
        />
      </div>
    );
  };

  // ---------------------------------------------------------------------------
  // ZERO LAYOUT SHIFT SKELETON
  // ---------------------------------------------------------------------------
  if (slides.length === 0) {
    if (isDesktop) {
      return (
        <section className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 pt-5 pb-3">
          <div className="w-full min-h-[300px] lg:min-h-[350px] 2xl:min-h-[380px] rounded-[36px] 2xl:rounded-[44px] bg-gradient-to-r from-[#0B0C10] via-[#141722] to-[#1C2030] p-8 lg:p-12 2xl:p-14 relative overflow-hidden flex items-center justify-between animate-pulse">
            <div className="w-[50%] space-y-4">
              <div className="w-28 h-6 bg-white/10 rounded-full" />
              <div className="w-3/4 h-12 bg-white/10 rounded-2xl" />
              <div className="w-1/2 h-5 bg-white/5 rounded-lg" />
              <div className="w-40 h-12 bg-white/15 rounded-full mt-4" />
            </div>
            <div className="w-[45%] h-[280px] bg-white/5 rounded-3xl" />
          </div>
        </section>
      );
    }
    return (
      <section className="px-3.5 mt-3">
        <div className="w-full min-h-[175px] xs:min-h-[190px] rounded-[28px] bg-gradient-to-r from-[#0B0C10] via-[#141722] to-[#1C2030] p-4 relative overflow-hidden flex items-center justify-between animate-pulse">
          <div className="w-[55%] space-y-2">
            <div className="w-20 h-4 bg-white/10 rounded-full" />
            <div className="w-36 h-6 bg-white/10 rounded-lg" />
            <div className="w-28 h-3 bg-white/5 rounded-md" />
            <div className="w-24 h-7 bg-white/15 rounded-full mt-2" />
          </div>
          <div className="w-[40%] h-[120px] bg-white/5 rounded-2xl" />
        </div>
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // DESKTOP CAROUSEL
  // ---------------------------------------------------------------------------
  if (isDesktop) {
    return (
      <section
        className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 pt-5 pb-3 relative group"
        onMouseEnter={() => { isHoveredRef.current = true; }}
        onMouseLeave={() => { isHoveredRef.current = false; }}
      >
        {/* Horizontal Scroll Snap Container */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="w-full flex overflow-x-auto scrollbar-none snap-x snap-mandatory rounded-[36px] 2xl:rounded-[44px] scroll-smooth"
        >
          {slides.map((slide, idx) => {
            const theme = getThemeStyles(slide);
            const pos = getTextPositionClasses(slide.textPosition);
            const btn = getButtonStyles(slide, theme);
            const isFullBleed = slide.bannerLayout === "full" || slide.hideText;
            const badgeLabel = slide.badgeText || (orderType === "Pickup" ? "TAKEAWAY SPECIAL" : "LIMITED-TIME OFFER");
            const subLabel = slide.subtitle || (orderType === "Pickup"
              ? `Handpicked takeaway offers from ${locationShortName} ready in 15–20 minutes!`
              : `Handpicked offers from ${locationShortName}'s top kitchens delivered in under 35 minutes.`);

            // FULL-BLEED POSTER BANNER MODE (Edge-to-Edge Image Creative)
            if (isFullBleed && slide.imageUrl) {
              return (
                <div
                  key={slide._id || `slide-${idx}`}
                  onClick={() => handleSlideClick(slide)}
                  className="w-full min-w-full flex-shrink-0 snap-center relative rounded-[36px] 2xl:rounded-[44px] overflow-hidden min-h-[300px] lg:min-h-[360px] 2xl:min-h-[400px] cursor-pointer shadow-xl group/card"
                >
                  <Image
                    src={slide.imageUrl}
                    alt={slide.title || "Promotional Banner"}
                    fill
                    unoptimized
                    priority={idx === 0}
                    className="object-cover object-center group-hover/card:scale-102 transition-transform duration-500"
                  />

                  {/* Optional Overlay Text only if hideText is NOT active */}
                  {!slide.hideText && (slide.title || slide.badgeText) && (
                    <div className={`absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col ${pos.container} p-8 lg:p-12 2xl:p-16 z-10`}>
                      {slide.badgeText && (
                        <div className="inline-flex items-center gap-2 bg-[#CCFF00] text-[#0A1068] px-3.5 py-1.5 rounded-full text-xs font-black tracking-widest uppercase mb-3 shadow-md w-fit">
                          <span>{slide.badgeText}</span>
                          <SparksIcon color="#0A1068" className="w-3.5 h-3.5" />
                        </div>
                      )}
                      {slide.title && (
                        <h2 className="text-3xl lg:text-5xl font-black text-white leading-tight tracking-tight drop-shadow-md">
                          {slide.title}
                        </h2>
                      )}
                      {slide.subtitle && (
                        <p className="text-base lg:text-lg font-medium text-slate-200 mt-2 max-w-xl">
                          {slide.subtitle}
                        </p>
                      )}
                      <div className={`mt-5 flex items-center gap-3 ${pos.row}`}>
                        <button
                          type="button"
                          style={btn.inlineStyle}
                          className={btn.className}
                        >
                          {!btn.isTextOnly && (
                            <span className="absolute inset-0 w-full h-full -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
                          )}
                          <span className="relative z-10">{slide.ctaText || "Order Now"}</span>
                          <span className="relative z-10 transition-transform duration-300 group-hover/btn:translate-x-1.5 group-hover/btn:scale-110">
                            <ArrowRightIcon className={btn.iconClass} />
                          </span>
                        </button>
                        {slide.ratingText && slide.ratingText.trim() && (
                          <span className="text-xs font-bold text-white bg-white/20 backdrop-blur-md px-3.5 py-1.5 rounded-full flex items-center gap-1.5">
                            <StarIcon className="w-3.5 h-3.5 text-amber-400" />
                            <span>{slide.ratingText}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            // REDESIGNED BALANCED TWO-COLUMN SHOWCASE (NO WASTED EMPTY SPACE)
            return (
              <div
                key={slide._id || `slide-${idx}`}
                style={theme.inlineStyle}
                className={`w-full min-w-full flex-shrink-0 snap-center ${theme.containerClass} p-8 lg:p-12 2xl:p-14 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 min-h-[300px] lg:min-h-[350px] 2xl:min-h-[380px]`}
              >
                {/* Text & Action Column with Custom Position */}
                <div className={`w-full md:w-[50%] lg:w-[48%] flex flex-col ${pos.container} z-10`}>
                  {slide.badgeText && (
                    <div className={`inline-flex items-center gap-2 ${theme.badgeClass} px-3.5 py-1.5 rounded-full text-xs font-black tracking-widest uppercase mb-3.5 shadow-sm w-fit`}>
                      <span>{badgeLabel}</span>
                      <SparksIcon color={theme.badgeSparkColor} className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <h2 className={`text-3xl sm:text-4xl lg:text-5xl 2xl:text-6xl font-black ${theme.titleClass} leading-[1.04] tracking-tight`}>
                    {slide.title}
                  </h2>

                  <p className={`text-sm sm:text-base lg:text-lg font-medium ${theme.subClass} mt-2.5 max-w-lg leading-relaxed`}>
                    {subLabel}
                  </p>

                  <div className={`mt-6 flex items-center gap-3.5 flex-wrap ${pos.row}`}>
                    {/* CUSTOMIZABLE BUTTON WITH ANIMATION */}
                    <button
                      type="button"
                      onClick={() => handleSlideClick(slide)}
                      style={btn.inlineStyle}
                      className={btn.className}
                    >
                      {!btn.isTextOnly && (
                        <span className="absolute inset-0 w-full h-full -translate-x-full group-hover/btn:translate-x-full transition-transform duration-1000 ease-in-out bg-gradient-to-r from-transparent via-white/40 to-transparent pointer-events-none" />
                      )}
                      <span className="relative z-10">{slide.ctaText || "Order Now"}</span>
                      <span className="relative z-10 transition-transform duration-300 group-hover/btn:translate-x-1.5 group-hover/btn:scale-110">
                        <ArrowRightIcon className={btn.iconClass} />
                      </span>
                    </button>

                    {/* ONLY SHOW RATING IF USER PROVIDED IT IN SANITY CMS */}
                    {slide.ratingText && slide.ratingText.trim() && (
                      <span className={`text-xs 2xl:text-sm font-bold ${theme.ratingPillClass} px-3.5 2xl:px-4 py-2 rounded-full flex items-center gap-1.5 shadow-xs`}>
                        <StarIcon className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-amber-400" />
                        <span>{slide.ratingText}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Media Column with Blending & Feathering */}
                <div
                  onClick={() => handleSlideClick(slide)}
                  className="w-full md:w-[50%] lg:w-[52%] h-[240px] sm:h-[280px] lg:h-[320px] 2xl:h-[350px] relative flex items-center justify-center md:justify-end cursor-pointer group/img"
                  title={`Click to explore: ${slide.title}`}
                >
                  {slide.mediaType === "video" && slide.videoUrl ? (
                    <video
                      src={slide.videoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover rounded-2xl lg:rounded-3xl shadow-2xl border border-white/10"
                    />
                  ) : (
                    renderBlendedImage(slide, true)
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel Arrow Controls */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous banner slide"
              className="absolute left-9 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#0A1068] shadow-xl flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 opacity-0 group-hover:opacity-100"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next banner slide"
              className="absolute right-9 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/90 hover:bg-white text-[#0A1068] shadow-xl flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 opacity-0 group-hover:opacity-100"
            >
              <ChevronRightIcon className="w-5 h-5" />
            </button>
          </>
        )}

        {/* Pagination Dots */}
        {slides.length > 1 && (
          <div className="flex items-center justify-center gap-2 mt-3">
            {slides.map((_, dotIdx) => (
              <button
                key={`dot-${dotIdx}`}
                type="button"
                onClick={() => scrollToSlide(dotIdx)}
                aria-label={`Go to slide ${dotIdx + 1}`}
                className={`transition-all duration-300 rounded-full cursor-pointer ${
                  activeIndex === dotIdx
                    ? "w-8 h-2.5 bg-[#0A1068]"
                    : "w-2.5 h-2.5 bg-[#0A1068]/25 hover:bg-[#0A1068]/50"
                }`}
              />
            ))}
          </div>
        )}
      </section>
    );
  }

  // ---------------------------------------------------------------------------
  // MOBILE CAROUSEL
  // ---------------------------------------------------------------------------
  return (
    <section
      className="px-3.5 mt-3 relative"
      onTouchStart={() => { isHoveredRef.current = true; }}
      onTouchEnd={() => {
        setTimeout(() => { isHoveredRef.current = false; }, 2000);
      }}
    >
      {/* Horizontal Scroll Snap Container */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="w-full flex overflow-x-auto scrollbar-none snap-x snap-mandatory rounded-[28px] scroll-smooth"
      >
        {slides.map((slide, idx) => {
          const theme = getThemeStyles(slide);
          const pos = getTextPositionClasses(slide.textPosition);
          const btn = getButtonStyles(slide, theme);
          const isFullBleed = slide.bannerLayout === "full" || slide.hideText;
          const badgeLabel = slide.badgeText || (orderType === "Pickup" ? "TAKEAWAY SPECIAL" : "LIMITED-TIME OFFER");
          const subLabel = slide.subtitle || (orderType === "Pickup"
            ? `Takeaway ready in 15–20 min at ${locationShortName}`
            : `Delivering hot from ${locationShortName}'s top kitchens`);

          // MOBILE FULL-BLEED BANNER MODE
          if (isFullBleed && slide.mobileImageUrl) {
            return (
              <div
                key={slide._id || `m-slide-${idx}`}
                onClick={() => handleSlideClick(slide)}
                className="w-full min-w-full flex-shrink-0 snap-center relative rounded-[28px] overflow-hidden aspect-[3/2] shadow-lg cursor-pointer"
              >
                <Image
                  src={slide.mobileImageUrl}
                  alt={slide.title || "Banner"}
                  fill
                  unoptimized
                  priority={idx === 0}
                  className="object-cover object-center"
                />
                {!slide.hideText && (slide.title || slide.badgeText) && (
                  <div className={`absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex flex-col ${pos.container} p-4 z-10`}>
                    {slide.badgeText && (
                      <span className="bg-[#CCFF00] text-[#0A1068] px-2 py-0.5 rounded-full text-[9px] font-black uppercase mb-1.5 w-fit shadow-xs">
                        {slide.badgeText}
                      </span>
                    )}
                    <h2 className="text-[19px] xs:text-[21px] font-black text-white leading-tight">
                      {slide.title}
                    </h2>
                    {slide.subtitle && (
                      <p className="text-[11px] font-medium text-slate-200 mt-1 line-clamp-2">
                        {slide.subtitle}
                      </p>
                    )}
                    <div className={`mt-2.5 flex items-center ${pos.row}`}>
                      <button
                        type="button"
                        style={btn.inlineStyle}
                        className={btn.className}
                      >
                        <span className="relative z-10">{slide.ctaText || "Order Now"}</span>
                        <ArrowRightIcon className={btn.iconClass} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          }

          // MOBILE BALANCED PROPORTIONS (PROPER IMAGE SIZING WITH BLENDING)
          return (
            <div
              key={slide._id || `m-slide-${idx}`}
              style={theme.inlineStyle}
              className={`w-full min-w-full flex-shrink-0 snap-center ${theme.containerClass} p-4 relative overflow-hidden grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-center gap-3 min-h-[190px]`}
            >
              {/* Left Content */}
              <div className={`relative z-10 min-w-0 w-full flex flex-col ${pos.container}`}>
                {slide.badgeText && (
                  <div className={`inline-flex items-center gap-1 ${theme.badgeClass} px-2 py-0.5 rounded-full text-[9px] font-black tracking-widest uppercase mb-1.5 w-fit shadow-xs`}>
                    <span>{badgeLabel}</span>
                    <SparksIcon color={theme.badgeSparkColor} className="w-2.5 h-2.5" />
                  </div>
                )}

                <h2 className={`text-[20px] xs:text-[22px] sm:text-[24px] font-black ${theme.titleClass} leading-[1.08] tracking-tight`}>
                  {slide.title}
                </h2>

                <p className={`text-[11px] font-medium ${theme.subClass} mt-1 leading-snug line-clamp-2`}>
                  {subLabel}
                </p>

                <div className="mt-2.5 flex flex-col items-start gap-2">
                  <button
                    type="button"
                    onClick={() => handleSlideClick(slide)}
                    style={btn.inlineStyle}
                    className={`${btn.className} max-w-full !px-3 !py-2 !text-xs !gap-1 !rounded-xl whitespace-nowrap`}
                  >
                    <span className="relative z-10">{slide.ctaText || "Order Now"}</span>
                    <ArrowRightIcon className={btn.iconClass} />
                  </button>

                  {/* ONLY SHOW RATING IF ENTERED IN SANITY CMS */}
                  {slide.ratingText && slide.ratingText.trim() && (
                    <span className={`max-w-full text-[9px] font-bold ${theme.ratingPillClass} px-2 py-1 rounded-xl flex items-center gap-1 shadow-xs`}>
                      <StarIcon className="w-2.5 h-2.5 text-amber-400" />
                      <span>{slide.ratingText}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Right Media (Prominent & Fills the Right Side with Blending) */}
              <div
                onClick={() => handleSlideClick(slide)}
                className="w-full min-w-0 h-[150px] relative flex items-center justify-end cursor-pointer group"
                title={`Tap to explore: ${slide.title}`}
              >
                {slide.mediaType === "video" && slide.videoUrl ? (
                  <video
                    src={slide.videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover rounded-xl shadow-md border border-white/10"
                  />
                ) : (
                  renderBlendedImage(slide, false)
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mobile Pagination Dots */}
      {slides.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          {slides.map((_, dotIdx) => (
            <button
              key={`m-dot-${dotIdx}`}
              type="button"
              onClick={() => scrollToSlide(dotIdx)}
              aria-label={`Go to slide ${dotIdx + 1}`}
              className={`transition-all duration-300 rounded-full cursor-pointer ${
                activeIndex === dotIdx
                  ? "w-6 h-1.5 bg-[#0A1068]"
                  : "w-1.5 h-1.5 bg-[#0A1068]/25"
              }`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
