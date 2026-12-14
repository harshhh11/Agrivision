import React from "react";

interface BrandLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = "dark",
  size = "md",
  showTagline = false,
}) => {
  const isDark = variant === "dark";

  const iconSizes = {
    sm: "w-7 h-7",
    md: "w-8 h-8",
    lg: "w-10 h-10",
  };

  const textSizes = {
    sm: "text-2xl",
    md: "text-[27px] sm:text-[30px]",
    lg: "text-3xl sm:text-4xl",
  };

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {/* Precision Geometric Twin-Parcel / Leaf Emblem */}
      <div
        className={`${iconSizes[size]} rounded-xl flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-105 ${
          isDark
            ? "bg-[#0B120E] text-white shadow-[0_2px_10px_rgba(11,18,14,0.18)] ring-1 ring-black/10"
            : "bg-white/15 text-white backdrop-blur-md ring-1 ring-white/25"
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-[58%] h-[58%]"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Outer Digital Twin Diamond/Grid Frame */}
          <path
            d="M12 2.75L20.25 7.5V16.5L12 21.25L3.75 16.5V7.5L12 2.75Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeOpacity="0.45"
          />
          {/* Living Sugarcane Leaf / Growth Vector */}
          <path
            d="M7.5 15.5C7.5 11.2 10.7 8 15.5 7.5C15.2 12.2 12.2 15.5 7.5 15.5Z"
            fill="#10B981"
          />
          <path
            d="M7.5 15.5C9.8 13.2 12.2 10.8 15.5 7.5"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="flex flex-col">
        <span
          className={`font-serif ${textSizes[size]} font-normal tracking-[-0.03em] leading-none ${
            isDark ? "text-[#0A0F0D]" : "text-white"
          }`}
        >
          AgriVision
        </span>
        {showTagline && (
          <span
            className={`text-[9px] font-mono uppercase tracking-[0.18em] mt-0.5 ${
              isDark ? "text-[#646864]" : "text-white/60"
            }`}
          >
            Digital Twin OS
          </span>
        )}
      </div>
    </div>
  );
};
