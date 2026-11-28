// Copied from boson-kit 2.1.0 (boson-unified-rebrand/boson-kit/src/BrandMark.tsx): the locked B3 / A1 / Q7 / P5 / H6 marks.
// Only change: size has no default, so the .boson-logo CSS sizes a mark unless a size is passed.
import React from "react";

export type BrandName = "boson" | "axiom" | "quark" | "planck" | "higgs";
export type BrandVariant = "2d" | "3d";

export interface BrandMarkProps {
  brand: BrandName;
  variant?: BrandVariant;
  size?: number;
  className?: string;
  decorative?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  brand,
  variant = "3d",
  size,
  className = "",
  decorative = false,
}) => {
  const uid = React.useId().replace(/:/g, "");
  const a11y = (label: string) =>
    decorative
      ? ({ "aria-hidden": true } as const)
      : ({ role: "img", "aria-label": label } as const);

  if (brand === "boson") {
    if (variant === "2d") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Boson")}>
          <circle cx="32" cy="32" r="22" stroke="#2563EB" strokeWidth="2.5" strokeDasharray="18 6" />
          <circle cx="32" cy="32" r="14" stroke="#60A5FA" strokeWidth="2" strokeDasharray="12 5" />
          <circle cx="32" cy="32" r="6.5" fill="#2563EB" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Boson")}>
        <defs>
          <radialGradient id={`b-${uid}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="45%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="52" rx="14" ry="4" fill="#2563EB" fillOpacity="0.14" />
        <ellipse cx="32" cy="40" rx="22" ry="9.5" fill="#EFF6FF" fillOpacity="0.65" stroke="#2563EB" strokeWidth="2.2" strokeDasharray="22 6" />
        <ellipse cx="32" cy="40" rx="14.5" ry="6" stroke="#60A5FA" strokeWidth="1.8" strokeDasharray="14 5" />
        <circle cx="32" cy="25" r="10.5" fill={`url(#b-${uid})`} />
        <ellipse cx="28.5" cy="21" rx="3.2" ry="1.8" transform="rotate(-25 28.5 21)" fill="#FFFFFF" fillOpacity="0.65" />
      </svg>
    );
  }

  if (brand === "axiom") {
    if (variant === "2d") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Axiom")}>
          <circle cx="32" cy="32" r="21" stroke="#0D9488" strokeWidth="2.2" />
          <line x1="32" y1="7" x2="32" y2="57" stroke="#0D9488" strokeWidth="1.8" />
          <line x1="7" y1="32" x2="57" y2="32" stroke="#0D9488" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="11" stroke="#5EEAD4" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="32" cy="32" r="5.5" fill="#0D9488" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Axiom")}>
        <defs>
          <radialGradient id={`a-${uid}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#99F6E4" />
            <stop offset="45%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#115E59" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="53" rx="14" ry="3.8" fill="#0D9488" fillOpacity="0.14" />
        <ellipse cx="32" cy="39" rx="22" ry="10" fill="#F0FDFA" fillOpacity="0.7" stroke="#0D9488" strokeWidth="2.2" />
        <ellipse cx="32" cy="39" rx="13" ry="5.8" stroke="#14B8A6" strokeWidth="1.4" strokeDasharray="4 3" />
        <line x1="12" y1="39" x2="52" y2="39" stroke="#0D9488" strokeWidth="1.5" />
        <line x1="32" y1="29" x2="32" y2="49" stroke="#0D9488" strokeWidth="1.5" />
        <line x1="32" y1="14" x2="32" y2="47" stroke="#0F766E" strokeWidth="2" />
        <circle cx="32" cy="14" r="2.6" fill="#0D9488" />
        <circle cx="32" cy="27" r="7.5" fill={`url(#a-${uid})`} />
        <ellipse cx="29.5" cy="24.2" rx="2.3" ry="1.3" transform="rotate(-25 29.5 24.2)" fill="#FFFFFF" fillOpacity="0.65" />
      </svg>
    );
  }

  if (brand === "quark") {
    if (variant === "2d") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Quark")}>
          <circle cx="32" cy="32" r="20" stroke="#6366F1" strokeWidth="2" />
          <circle cx="32" cy="32" r="7.5" fill="#4F46E5" />
          <circle cx="32" cy="12" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="49.3" cy="22" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="49.3" cy="42" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="32" cy="52" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="14.7" cy="42" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
          <circle cx="14.7" cy="22" r="3.5" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Quark")}>
        <defs>
          <radialGradient id={`qc-${uid}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#A5B4FC" />
            <stop offset="45%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </radialGradient>
          <radialGradient id={`qn-${uid}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#C7D2FE" />
            <stop offset="55%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#3730A3" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="53" rx="15" ry="3.6" fill="#4F46E5" fillOpacity="0.15" />
        <ellipse cx="32" cy="40" rx="21" ry="9.5" fill="#EEF2FF" fillOpacity="0.65" stroke="#6366F1" strokeWidth="2" />
        <circle cx="32" cy="30.5" r="3.4" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="14" cy="35.2" r="3.6" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="50" cy="35.2" r="3.6" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="32" cy="24" r="9.5" fill={`url(#qc-${uid})`} />
        <ellipse cx="29" cy="20.5" rx="2.8" ry="1.6" transform="rotate(-25 29 20.5)" fill="#FFFFFF" fillOpacity="0.65" />
        <circle cx="14" cy="44.8" r="3.8" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="50" cy="44.8" r="3.8" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.1" />
        <circle cx="32" cy="49.5" r="4" fill={`url(#qn-${uid})`} stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    );
  }

  if (brand === "planck") {
    if (variant === "2d") {
      return (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Planck")}>
          <circle cx="32" cy="32" r="20" stroke="#0EA5E9" strokeWidth="2.2" />
          <ellipse cx="32" cy="32" rx="18" ry="8.5" transform="rotate(-35 32 32)" stroke="#0284C7" strokeWidth="2" />
          <line x1="32" y1="9" x2="32" y2="14" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <line x1="32" y1="50" x2="32" y2="55" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <line x1="9" y1="32" x2="14" y2="32" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <line x1="50" y1="32" x2="55" y2="32" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="32" r="2.8" fill="#38BDF8" />
          <circle cx="46" cy="18" r="6" fill="#F59E0B" fillOpacity="0.22" />
          <circle cx="46" cy="18" r="3.6" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.2" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Planck")}>
        <defs>
          <radialGradient id={`p-${uid}`} cx="35%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </radialGradient>
        </defs>
        <ellipse cx="32" cy="54" rx="15" ry="3.6" fill="#0EA5E9" fillOpacity="0.14" />
        <path d="M 14 35 A 18 18 0 0 1 50 35" stroke="#94A3B8" strokeWidth="2" strokeDasharray="3.5 3.5" fill="none" />
        <ellipse cx="32" cy="37" rx="21" ry="9.5" fill="#F0F9FF" fillOpacity="0.65" stroke="#0EA5E9" strokeWidth="2.4" />
        <path d="M 14 35 A 18 18 0 0 0 50 35" stroke="#0284C7" strokeWidth="2.2" fill="none" />
        <line x1="11" y1="37" x2="15" y2="37" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        <line x1="49" y1="37" x2="53" y2="37" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        <line x1="32" y1="43" x2="32" y2="46.5" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
        <circle cx="32" cy="37" r="2.8" fill="#38BDF8" />
        <circle cx="46.5" cy="30.5" r="6.5" fill="#F59E0B" fillOpacity="0.22" />
        <circle cx="46.5" cy="30.5" r="4" fill={`url(#p-${uid})`} stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    );
  }

  // higgs
  if (variant === "2d") {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Higgs")}>
        <circle cx="32" cy="32" r="21" stroke="#334155" strokeWidth="2" />
        <circle cx="32" cy="32" r="15" stroke="#64748B" strokeWidth="1.5" />
        <circle cx="32" cy="32" r="10" stroke="#6366F1" strokeWidth="1.5" />
        <circle cx="32" cy="32" r="6" stroke="#0EA5E9" strokeWidth="1.5" />
        <line x1="32" y1="11" x2="32" y2="53" stroke="#94A3B8" strokeWidth="1.1" />
        <line x1="11" y1="32" x2="53" y2="32" stroke="#94A3B8" strokeWidth="1.1" />
        <line x1="17.2" y1="17.2" x2="46.8" y2="46.8" stroke="#94A3B8" strokeWidth="1.1" />
        <line x1="46.8" y1="17.2" x2="17.2" y2="46.8" stroke="#94A3B8" strokeWidth="1.1" />
        <polygon points="32,26 38,32 32,38 26,32" fill="#0F172A" stroke="#0EA5E9" strokeWidth="1.6" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} focusable="false" {...a11y("Higgs")}>
      <ellipse cx="32" cy="18" rx="21" ry="7.2" stroke="#334155" strokeWidth="2.2" fill="#F8FAFC" fillOpacity="0.4" />
      <ellipse cx="32" cy="27" rx="15" ry="5.2" stroke="#64748B" strokeWidth="1.6" />
      <ellipse cx="32" cy="36" rx="10" ry="3.5" stroke="#6366F1" strokeWidth="1.6" />
      <ellipse cx="32" cy="44" rx="5.5" ry="2" stroke="#0EA5E9" strokeWidth="1.6" />
      <path d="M 11 18 Q 16 38 32 51" stroke="#334155" strokeWidth="1.8" fill="none" />
      <path d="M 53 18 Q 48 38 32 51" stroke="#334155" strokeWidth="1.8" fill="none" />
      <path d="M 20 23.5 Q 24 40 32 51" stroke="#64748B" strokeWidth="1.3" fill="none" />
      <path d="M 44 23.5 Q 40 40 32 51" stroke="#64748B" strokeWidth="1.3" fill="none" />
      <line x1="32" y1="25.2" x2="32" y2="51" stroke="#6366F1" strokeWidth="1.2" strokeDasharray="2.5 2" />
      <polygon points="32,46 37,51 32,56 27,51" fill="#0F172A" stroke="#0EA5E9" strokeWidth="1.6" />
    </svg>
  );
};
