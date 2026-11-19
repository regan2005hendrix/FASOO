"use client";

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { HomepageVideo } from '@/lib/homepageVideo';

export function HomepageVideoBanner({ banner, isDesktop, heading }: { banner: HomepageVideo | null; isDesktop: boolean; heading?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const isImage = banner?.mediaType === 'image';
  const imageSrc = isDesktop ? banner?.desktopImageUrl || banner?.mobileImageUrl : banner?.mobileImageUrl || banner?.desktopImageUrl;
  const src = isDesktop ? banner?.desktopVideoUrl || banner?.mobileVideoUrl : banner?.mobileVideoUrl || banner?.desktopVideoUrl;
  const poster = isDesktop ? banner?.desktopPosterUrl || banner?.mobilePosterUrl : banner?.mobilePosterUrl || banner?.desktopPosterUrl;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src || isImage) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !motion.matches && !document.hidden) {
        void video.play().catch(() => setPlaying(false));
      } else video.pause();
    }, { threshold: 0.25 });
    const pause = () => { if (document.hidden || motion.matches) video.pause(); };
    observer.observe(video);
    motion.addEventListener('change', pause);
    document.addEventListener('visibilitychange', pause);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', pause);
      document.removeEventListener('visibilitychange', pause);
      video.pause();
    };
  }, [src, isImage]);

  if (!banner || (isImage ? !imageSrc : !src)) return null;
  return (
    <section className={isDesktop ? 'mt-6 px-6' : 'mt-4 px-3.5'} aria-label={banner.title}>
      {heading && <h2 className="mb-3 text-xl font-black text-[#0A1068]">{heading}</h2>}
      <div className={`relative isolate overflow-hidden rounded-3xl bg-[#0A1068] shadow-sm ${isDesktop ? 'aspect-video' : 'aspect-square'}`}>
        {isImage && imageSrc ? <Image src={imageSrc} alt={banner.title} fill sizes={isDesktop ? '100vw' : '(max-width: 1023px) 100vw, 1080px'} className="object-cover" /> : <video key={src} ref={videoRef} src={src || undefined} poster={poster || undefined} muted loop playsInline preload="none"
          aria-label={banner.title} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          className="absolute inset-0 h-full w-full object-cover" />}
        {(banner.headline || banner.subtitle || (banner.ctaText && banner.ctaLink)) && (
          <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-black/80 via-black/10 to-transparent p-6 pb-20 sm:p-10 sm:pb-20 text-white">
            {banner.headline && <h3 className="max-w-2xl text-2xl sm:text-4xl font-black leading-tight">{banner.headline}</h3>}
            {banner.subtitle && <p className="mt-2 max-w-xl text-sm sm:text-lg">{banner.subtitle}</p>}
            {banner.ctaText && banner.ctaLink && <Link href={banner.ctaLink} className="mt-4 w-fit rounded-xl bg-[#CCFF00] px-5 py-3 text-sm font-extrabold text-[#0A1068]">{banner.ctaText}</Link>}
          </div>
        )}
        {!isImage && <button type="button" aria-label={playing ? 'Pause video' : 'Play video'} onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          if (video.paused) void video.play().catch(() => setPlaying(false));
          else video.pause();
        }} className="absolute bottom-4 right-4 min-h-11 rounded-full border border-white/40 bg-black/60 px-4 text-xs font-bold text-white backdrop-blur-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CCFF00]">
          {playing ? 'Pause' : 'Play'}
        </button>}
      </div>
    </section>
  );
}
