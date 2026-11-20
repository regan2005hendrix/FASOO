import Image from "next/image";

interface BrandLogoProps {
  markOnly?: boolean;
  className?: string;
  eager?: boolean;
  decorative?: boolean;
}

/** Clean vector artwork keeps the leaf-F mark crisp at every display size. */
export function BrandLogo({ markOnly = false, className = "", eager = false, decorative = false }: BrandLogoProps) {
  return (
    <Image
      src={markOnly ? "/brand/fasoo-mark.svg" : "/brand/fasoo-logo-clean.svg"}
      alt={decorative ? "" : "FASOO"}
      width={markOnly ? 64 : 168}
      height={markOnly ? 64 : 56}
      sizes={markOnly ? "64px" : "(min-width: 1024px) 168px, 140px"}
      loading={eager ? "eager" : "lazy"}
      className={`shrink-0 object-cover ${markOnly ? "rounded-xl bg-[#002b1f]" : "rounded-lg"} ${className}`}
    />
  );
}
