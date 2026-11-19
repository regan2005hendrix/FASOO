export interface HomepageVideo {
  mediaType?: 'video' | 'image';
  desktopImageUrl?: string | null;
  mobileImageUrl?: string | null;
  title: string;
  textPlacement?: 'inside' | 'below';
  borderWidth?: number;
  borderColor?: string;
  desktopVideoUrl: string | null;
  mobileVideoUrl: string | null;
  desktopPosterUrl: string | null;
  mobilePosterUrl: string | null;
  headline?: string;
  subtitle?: string;
  ctaText?: string;
  ctaLink?: string;
}
