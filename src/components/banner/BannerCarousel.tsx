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

export function BannerCarousel({
  banners,
  isDesktop = false,
  orderType = "Delivery",
  locationShortName = "Bandra West",
  onSelectHeroDish,
  onFilterSearch,
  onSelectCategory,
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

  // Auto-rotation every 7 seconds (pauses when user hovers)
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
    const link = slide.ctaLink || "/";

    // Deep link: ?q=burger or /search?q=burger
    if (link.includes("?q=") || link.includes("&q=")) {
      try {
        const url = new URL(link, "http://localhost");
        const query = url.searchParams.get("q");
        if (query && onFilterSearch) {
          onFilterSearch(query);
          return;
        }
      } catch { }
    }

    // Deep link: ?category=pizza
    if (link.includes("?category=") || link.includes("&category=")) {
      try {
        const url = new URL(link, "http://localhost");
        const cat = url.searchParams.get("category");
        if (cat && onSelectCategory) {
          onSelectCategory(cat);
          return;
        }
      } catch { }
    }

    // Cart action
    if (link === "/cart" && onOpenCart) {
      onOpenCart();
      return;
    }

    // Dish special action
    if (link.includes("dish=spaghetti") || link === "/" || link === "") {
      if (onSelectHeroDish) {
        onSelectHeroDish();
        return;
      }
    }

    // Generic route navigation
    router.push(link);
  };

  // Helper for Theme styling
  const getThemeStyles = (slide: SanityBannerSlide) => {
    switch (slide.theme) {
      case "navy":
        return {
          containerClass: "bg-gradient-to-r from-[#0A1068] via-[#141A66] to-[#0D1540] shadow-[0_16px_40px_rgba(10,16,104,0.3)]",
          badgeClass: "bg-[#CCFF00] text-[#0A1068]",
          badgeSparkColor: "#0A1068",
          titleClass: "text-white",
          subClass: "text-white/85",
          btnClass: "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068]",
          btnIconColor: "text-[#0A1068]",
          ratingPillClass: "text-white bg-white/15 backdrop-blur-xs",
          dotsActive: "bg-[#CCFF00]",
          inlineStyle: {},
        };
      case "emerald":
        return {
          containerClass: "bg-gradient-to-r from-[#065F46] via-[#059669] to-[#10B981] shadow-[0_16px_40px_rgba(5,150,105,0.3)]",
          badgeClass: "bg-white text-[#065F46]",
          badgeSparkColor: "#065F46",
          titleClass: "text-white",
          subClass: "text-white/90",
          btnClass: "bg-[#0A1068] hover:bg-black text-white",
          btnIconColor: "text-[#CCFF00]",
          ratingPillClass: "text-white bg-white/20 backdrop-blur-xs",
          dotsActive: "bg-[#10B981]",
          inlineStyle: {},
        };
      case "crimson":
        return {
          containerClass: "bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#EF4444] shadow-[0_16px_40px_rgba(220,38,38,0.3)]",
          badgeClass: "bg-[#FFCC00] text-[#7F1D1D]",
          badgeSparkColor: "#7F1D1D",
          titleClass: "text-white",
          subClass: "text-white/90",
          btnClass: "bg-white hover:bg-[#F3F4F6] text-[#991B1B]",
          btnIconColor: "text-[#DC2626]",
          ratingPillClass: "text-white bg-white/20 backdrop-blur-xs",
          dotsActive: "bg-[#DC2626]",
          inlineStyle: {},
        };
      case "dark":
        return {
          containerClass: "bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#334155] shadow-[0_16px_40px_rgba(15,23,42,0.35)]",
          badgeClass: "bg-[#CCFF00] text-[#0F172A]",
          badgeSparkColor: "#0F172A",
          titleClass: "text-white",
          subClass: "text-white/85",
          btnClass: "bg-[#CCFF00] hover:bg-[#b8e600] text-[#0F172A]",
          btnIconColor: "text-[#0F172A]",
          ratingPillClass: "text-white bg-white/15 backdrop-blur-xs",
          dotsActive: "bg-[#CCFF00]",
          inlineStyle: {},
        };
      case "custom":
        const isWhiteText = slide.textColor === "white";
        return {
          containerClass: "shadow-[0_16px_40px_rgba(0,0,0,0.2)]",
          badgeClass: isWhiteText ? "bg-white text-black" : "bg-[#0A1068] text-white",
          badgeSparkColor: isWhiteText ? "#0A1068" : "#CCFF00",
          titleClass: isWhiteText ? "text-white" : "text-[#0A1068]",
          subClass: isWhiteText ? "text-white/90" : "text-[#141A66]/90",
          btnClass: isWhiteText ? "bg-white text-black" : "bg-[#0A1068] text-white",
          btnIconColor: isWhiteText ? "text-black" : "text-[#CCFF00]",
          ratingPillClass: isWhiteText ? "text-white bg-white/20" : "text-[#0A1068] bg-white/60",
          dotsActive: isWhiteText ? "bg-white" : "bg-[#0A1068]",
          inlineStyle: { backgroundColor: slide.customBgColor || "#FFCC00" },
        };
      case "gold":
      default:
        return {
          containerClass: "bg-gradient-to-r from-[#FFCC00] via-[#FDCD09] to-[#FFB703] shadow-[0_16px_40px_rgba(253,205,9,0.3)]",
          badgeClass: "bg-[#0A1068] text-white",
          badgeSparkColor: "#CCFF00",
          titleClass: "text-[#0A1068]",
          subClass: "text-[#141A66]/90",
          btnClass: "bg-[#0A1068] hover:bg-[#060B68] text-white",
          btnIconColor: "text-[#CCFF00]",
          ratingPillClass: "text-[#0A1068] bg-white/60 backdrop-blur-xs",
          dotsActive: "bg-[#0A1068]",
          inlineStyle: {},
        };
    }
  };

  if (slides.length === 0) return null;

  // ---------------------------------------------------------------------------
  // DESKTOP CAROUSEL
  // ---------------------------------------------------------------------------
  if (isDesktop) {
    return (
      <section
        className="w-full max-w-7xl 2xl:max-w-[1536px] min-[1800px]:max-w-[1720px] mx-auto px-6 2xl:px-8 pt-6 2xl:pt-8 pb-4 relative group"
        onMouseEnter={() => { isHoveredRef.current = true; }}
        onMouseLeave={() => { isHoveredRef.current = false; }}
      >
        {/* Horizontal Scroll Snap Container */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="w-full flex overflow-x-auto scrollbar-none snap-x snap-mandatory rounded-[36px] 2xl:rounded-[48px] scroll-smooth"
        >
          {slides.map((slide, idx) => {
            const theme = getThemeStyles(slide);
            const badgeLabel = slide.badgeText || (orderType === "Pickup" ? "TAKEAWAY SPECIAL" : "LIMITED-TIME OFFER");
            const subLabel = slide.subtitle || (orderType === "Pickup"
              ? `Handpicked takeaway offers from ${locationShortName} ready in 15–20 minutes!`
              : `Handpicked offers from ${locationShortName}'s top kitchens delivered in under 35 minutes.`);

            return (
              <div
                key={slide._id || `slide-${idx}`}
                style={theme.inlineStyle}
                className={`w-full min-w-full flex-shrink-0 snap-center ${theme.containerClass} p-8 lg:p-12 2xl:p-16 min-[1800px]:p-20 relative overflow-hidden flex items-center justify-between`}
              >
                {/* Left Text & CTA */}
                <div className="max-w-xl 2xl:max-w-2xl min-[1800px]:max-w-3xl z-10">
                  <div className={`inline-flex items-center gap-2 ${theme.badgeClass} px-3.5 2xl:px-4 py-1.5 2xl:py-2 rounded-full text-xs 2xl:text-sm font-black tracking-widest uppercase mb-4 2xl:mb-6 shadow-sm`}>
                    <span>{badgeLabel}</span>
                    <SparksIcon color={theme.badgeSparkColor} className="w-3.5 h-3.5 2xl:w-4 2xl:h-4" />
                  </div>

                  <h2 className={`text-4xl lg:text-5xl 2xl:text-6xl min-[1800px]:text-7xl font-black ${theme.titleClass} leading-[1.02] tracking-tight`}>
                    {slide.title}
                  </h2>

                  <p className={`text-base lg:text-lg 2xl:text-xl font-bold ${theme.subClass} mt-3 2xl:mt-4 leading-relaxed`}>
                    {subLabel}
                  </p>

                  <div className="mt-6 2xl:mt-8 flex items-center gap-3 2xl:gap-4 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleSlideClick(slide)}
                      className={`${theme.btnClass} font-black px-7 2xl:px-9 py-3 2xl:py-4 rounded-full text-sm 2xl:text-base shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer flex items-center gap-2`}
                    >
                      <span>{slide.ctaText || "Explore Special"}</span>
                      <ArrowRightIcon className={`w-4 h-4 2xl:w-5 2xl:h-5 ${theme.btnIconColor}`} />
                    </button>

                    {slide.ratingText ? (
                      <span className={`text-xs 2xl:text-sm font-bold ${theme.ratingPillClass} px-3.5 2xl:px-4 py-1.5 2xl:py-2 rounded-full flex items-center gap-1.5 shadow-xs`}>
                        <StarIcon className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-amber-400" />
                        <span>{slide.ratingText}</span>
                      </span>
                    ) : (
                      <span className={`text-xs 2xl:text-sm font-bold ${theme.ratingPillClass} px-3.5 2xl:px-4 py-1.5 2xl:py-2 rounded-full flex items-center gap-1.5 shadow-xs`}>
                        <StarIcon className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-amber-400" />
                        <span>4.9 Rated Chef&apos;s Special Dish</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Right Media (Image or Video) */}
                <div
                  onClick={() => handleSlideClick(slide)}
                  className="relative w-[340px] lg:w-[420px] 2xl:w-[560px] min-[1800px]:w-[640px] h-[260px] lg:h-[300px] 2xl:h-[400px] min-[1800px]:h-[440px] flex-shrink-0 cursor-pointer hover:scale-105 transition-transform rounded-[24px] overflow-hidden flex items-center justify-center"
                  title={`Click to view: ${slide.title}`}
                >
                  {slide.mediaType === "video" && slide.videoUrl ? (
                    <video
                      src={slide.videoUrl}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-full object-cover rounded-[24px]"
                    />
                  ) : (
                    <Image
                      src={slide.imageUrl || "/assets/hero-dish-clean.webp"}
                      alt={slide.title}
                      fill
                      unoptimized
                      sizes="(max-width: 767px) 0px, (min-width: 1536px) 640px, 420px"
                      className="object-contain object-right"
                      priority={idx === 0}
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Carousel Arrow Controls (Visible on hover when multiple slides) */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous banner slide"
              className="absolute left-9 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-[#0A1068] shadow-lg flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 opacity-0 group-hover:opacity-100"
            >
              <ChevronLeftIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next banner slide"
              className="absolute right-9 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/80 hover:bg-white text-[#0A1068] shadow-lg flex items-center justify-center cursor-pointer transition-all hover:scale-110 active:scale-95 opacity-0 group-hover:opacity-100"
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
          const badgeLabel = slide.badgeText || (orderType === "Pickup" ? "TAKEAWAY SPECIAL" : "LIMITED-TIME OFFER");
          const subLabel = slide.subtitle || (orderType === "Pickup"
            ? `Takeaway ready in 15–20 min at ${locationShortName}`
            : `Delivering hot from ${locationShortName}'s top kitchens`);

          return (
            <div
              key={slide._id || `m-slide-${idx}`}
              style={theme.inlineStyle}
              className={`w-full min-w-full flex-shrink-0 snap-center ${theme.containerClass} p-4 pb-3.5 relative overflow-hidden flex items-center justify-between min-h-[165px]`}
            >
              {/* Left Content */}
              <div className="relative z-10 max-w-[54%] xs:max-w-[58%] sm:max-w-[210px] flex flex-col justify-center">
                <div className={`inline-flex items-center gap-1 ${theme.badgeClass} px-2 py-0.5 rounded-full text-[9px] font-black tracking-widest uppercase mb-1.5 w-fit shadow-xs`}>
                  <span>{badgeLabel}</span>
                  <SparksIcon color={theme.badgeSparkColor} className="w-2.5 h-2.5" />
                </div>

                <h2 className={`text-[21px] xs:text-[24px] sm:text-[26px] font-black ${theme.titleClass} leading-[1.08] tracking-tight`}>
                  {slide.title}
                </h2>

                <p className={`text-[11px] font-bold ${theme.subClass} mt-1 leading-snug max-w-[155px] xs:max-w-[170px]`}>
                  {subLabel}
                </p>

                <button
                  type="button"
                  onClick={() => handleSlideClick(slide)}
                  className={`mt-2.5 ${theme.btnClass} font-black text-[10px] xs:text-[11px] px-3 py-1.5 rounded-full shadow-md active:scale-95 transition-all flex items-center gap-1 cursor-pointer w-fit whitespace-nowrap`}
                >
                  <span>{slide.ctaText || "Order Now"}</span>
                  <ArrowRightIcon className={`w-3 h-3 ${theme.btnIconColor}`} />
                </button>
              </div>

              {/* Right Media (Image or Video) */}
              <div
                onClick={() => handleSlideClick(slide)}
                className="absolute -right-2 -bottom-2 w-[150px] h-[140px] xs:w-[170px] xs:h-[155px] cursor-pointer hover:scale-105 transition-transform pointer-events-auto flex items-end justify-end"
                title={`Tap to explore: ${slide.title}`}
              >
                {slide.mediaType === "video" && slide.videoUrl ? (
                  <video
                    src={slide.videoUrl}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-[140px] h-[130px] object-cover rounded-xl"
                  />
                ) : (
                  <Image
                    src={slide.imageUrl || "/assets/hero-dish-clean.webp"}
                    alt={slide.title}
                    fill
                    unoptimized
                    sizes="(min-width: 768px) 0px, (max-width: 480px) 170px, 200px"
                    className="object-contain object-bottom-right"
                    priority={idx === 0}
                  />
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
