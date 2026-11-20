import Image from "next/image";

interface BrandLogoProps {
  /** Retained for callers that already explicitly requested the square mark. */
  markOnly?: boolean;
  className?: string;
  eager?: boolean;
  decorative?: boolean;
}

/** Clean vector artwork keeps the leaf-F mark crisp at every display size. */
export function BrandLogo({ className = "", eager = false, decorative = false }: BrandLogoProps) {
  return (
    <Image
      src="/brand/fasoo-mark.svg"
      alt={decorative ? "" : "FASOO"}
      width={64}
      height={64}
      sizes="64px"
      loading={eager ? "eager" : "lazy"}
      className={`shrink-0 aspect-square object-contain rounded-xl bg-[#002b1f] ${className}`}
    />
  );
}
