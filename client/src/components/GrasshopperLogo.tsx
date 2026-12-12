import React from 'react';

interface GrasshopperLogoProps {
  className?: string;
}

export const GrasshopperLogo: React.FC<GrasshopperLogoProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="Grasshopper's Playground Logo"
  >
    {/* Subtle neon glow circle */}
    <circle cx="32" cy="32" r="29" stroke="#39FF14" strokeOpacity="0.35" strokeWidth="2" />
    {/* Antennae */}
    <path d="M44 21C48 14 54 12 58 13" stroke="#39FF14" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M41 20C43 13 47 9 51 8" stroke="#a3e635" strokeWidth="2" strokeLinecap="round" />
    {/* Body & Thorax */}
    <path
      d="M12 39C18 33 28 29 39 27C44 26 49 27 51 30C52 32 49 35 44 36C34 38 23 41 14 42C11 42.5 10 41 12 39Z"
      fill="#39FF14"
      fillOpacity="0.2"
      stroke="#39FF14"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    {/* Eye */}
    <circle cx="46.5" cy="29.5" r="1.8" fill="#39FF14" />
    {/* Iconic jumping hind leg */}
    <path
      d="M27 33L18 18L11 47"
      stroke="#a3e635"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Front & middle legs */}
    <path d="M36 35L39 45L42 47" stroke="#39FF14" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M31 36L31 45L33 48" stroke="#39FF14" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    {/* Electric spark accent */}
    <path d="M51 42L48 47H52L49 52" stroke="#39FF14" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
