import Image from "next/image";
import { withBasePath } from "@/lib/base-path";

interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * Logo oficial da João Barbershop (public/logo.png).
 */
export function BrandLogo({ size = 48, className = "" }: BrandLogoProps) {
  return (
    <Image
      src={withBasePath("/logo.png")}
      alt="Logo João Barbershop"
      width={size}
      height={size}
      priority
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
