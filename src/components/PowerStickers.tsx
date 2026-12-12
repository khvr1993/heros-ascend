import React from 'react';
import { StickerId } from '../game/types';

interface StickerProps {
  id: StickerId;
  className?: string;
}

/**
 * Hand-crafted multi-layered comic vinyl SVG stickers with crisp dark ink outlines
 * and specular highlights for every Attack, Defense, Self-Power-Up, and Hazard.
 */
export const PowerSticker: React.FC<StickerProps> = ({ id, className = 'w-6 h-6' }) => {
  switch (id) {
    case 'stormbreaker':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#1E1B4B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M12 29L24 9" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M16 9L28 11L25 19L19 16Z" fill="#CBD5E1" stroke="#090D14" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M10 15L18 11L15 19Z" fill="#94A3B8" stroke="#090D14" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M23 5L18 14H23L16 24" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'repulsor':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#7F1D1D" stroke="#090D14" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="10.5" fill="#F59E0B" stroke="#090D14" strokeWidth="1.8" />
          <circle cx="18" cy="18" r="6.5" fill="#38BDF8" stroke="#090D14" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="3" fill="#FFFFFF" />
          <path d="M18 4V8M18 28V32M4 18H8M28 18H32" stroke="#FDE68A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'kamehameha':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#0C4A6E" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 4L21 12L30 9L24 16L32 21L23 23L26 31L18 25L10 31L13 23L4 21L12 16L6 9L15 12Z" fill="#38BDF8" stroke="#090D14" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="18" cy="18" r="7" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
          <circle cx="18" cy="18" r="3.5" fill="#FFFFFF" />
        </svg>
      );

    case 'timestonestrike':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#064E3B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M6 18C9.5 11.5 14 9 18 9C22 9 26.5 11.5 30 18C26.5 24.5 22 27 18 27C14 27 9.5 24.5 6 18Z" fill="#D97706" stroke="#090D14" strokeWidth="1.8" />
          <polygon points="18,11 23,18 18,25 13,18" fill="#34D399" stroke="#090D14" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="2.2" fill="#ECFDF5" />
        </svg>
      );

    case 'websnare':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#991B1B" stroke="#090D14" strokeWidth="2.4" />
          <g stroke="#F8FAFC" strokeWidth="1.5" fill="none">
            <line x1="18" y1="5" x2="18" y2="31" />
            <line x1="5" y1="18" x2="31" y2="18" />
            <line x1="8.5" y1="8.5" x2="27.5" y2="27.5" />
            <line x1="27.5" y1="8.5" x2="8.5" y2="27.5" />
            <circle cx="18" cy="18" r="5" />
            <circle cx="18" cy="18" r="10.5" />
          </g>
          <circle cx="18" cy="18" r="2.5" fill="#F8FAFC" stroke="#090D14" strokeWidth="1.2" />
        </svg>
      );

    case 'batarang':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#1E293B" stroke="#090D14" strokeWidth="2.4" />
          <path
            d="M5 17C8 12 12 13 15 15L16.5 11.5L18 14.5L19.5 11.5L21 15C24 13 28 12 31 17C27 18.5 25 22 23 24C21.5 21 19.8 21.5 18 25C16.2 21.5 14.5 21 13 24C11 22 9 18.5 5 17Z"
            fill="#F59E0B"
            stroke="#090D14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'vibranium_shield':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="15.5" fill="#DC2626" stroke="#090D14" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="11.5" fill="#E2E8F0" stroke="#090D14" strokeWidth="1.2" />
          <circle cx="18" cy="18" r="8" fill="#DC2626" />
          <circle cx="18" cy="18" r="5" fill="#1D4ED8" />
          <polygon points="18,13.5 19.3,16.8 22.8,16.8 20,18.9 21.1,22.2 18,20.2 14.9,22.2 16,18.9 13.2,16.8 16.7,16.8" fill="#FFFFFF" />
        </svg>
      );

    case 'mirror_dim':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#312E81" stroke="#090D14" strokeWidth="2.4" />
          <polygon points="18,5 29,18 18,31 7,18" fill="#38BDF8" fillOpacity="0.3" stroke="#E0F2FE" strokeWidth="1.8" />
          <polygon points="18,10 24,18 18,26 12,18" fill="#F59E0B" fillOpacity="0.7" stroke="#090D14" strokeWidth="1.4" />
          <line x1="18" y1="5" x2="18" y2="31" stroke="#FFFFFF" strokeWidth="1.2" strokeOpacity="0.8" />
        </svg>
      );

    case 'nanotech':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#1E293B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 6L28 11V19C28 24.5 23.8 28.8 18 30.5C12.2 28.8 8 24.5 8 19V11L18 6Z" fill="#0EA5E9" stroke="#090D14" strokeWidth="1.8" />
          <polygon points="18,11 23,14 23,20 18,23 13,20 13,14" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.2" />
          <circle cx="18" cy="17" r="2.2" fill="#0284C7" />
        </svg>
      );

    case 'ultra_instinct':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#0F172A" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 5C23 11 27 14 27 21C27 26.5 23 30 18 30C13 30 9 26.5 9 21C9 14 13 11 18 5Z" fill="#E2E8F0" stroke="#38BDF8" strokeWidth="2" />
          <path d="M18 11C21 15 22.5 17 22.5 21C22.5 24 20.5 26 18 26C15.5 26 13.5 24 13.5 21C13.5 17 15 15 18 11Z" fill="#FFFFFF" />
        </svg>
      );

    case 'bat_grapple':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#1E293B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 29V11" stroke="#94A3B8" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 17L18 8L26 17" fill="none" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="27" r="3" fill="#F59E0B" stroke="#090D14" strokeWidth="1.4" />
        </svg>
      );

    case 'bifrost':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#064E3B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M12 29L18 7L24 29Z" fill="#F59E0B" stroke="#090D14" strokeWidth="1.5" />
          <path d="M15 29L18 11L21 29Z" fill="#34D399" />
          <path d="M10 19L18 7L26 19" fill="none" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'instant_tx':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#065F46" stroke="#090D14" strokeWidth="2.4" />
          <path d="M9 22H22L17 16M27 14H14L19 20" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="18" cy="18" r="3" fill="#FFFFFF" />
        </svg>
      );

    case 'arc_thruster':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#065F46" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 6L24 19H20L21 29L12 17H16L15 6Z" fill="#34D399" stroke="#090D14" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M18 10L21 17H18L19 24L15 17H17Z" fill="#FEF08A" />
        </svg>
      );

    case 'storm_surge':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#047857" stroke="#090D14" strokeWidth="2.4" />
          <polygon points="20,5 10,19 17,19 15,31 26,16 19,16" fill="#FDE047" stroke="#090D14" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );

    case 'senzu':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#064E3B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M11 23C10 15 16 9 25 10C26 19 20 26 11 23Z" fill="#4ADE80" stroke="#090D14" strokeWidth="1.8" />
          <path d="M12 22C16 18 20 14 24 11" stroke="#ECFDF5" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M15 15H19M17 13V17" stroke="#064E3B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'websling':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#065F46" stroke="#090D14" strokeWidth="2.4" />
          <path d="M9 26C11 16 18 11 27 10" fill="none" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
          <polyline points="20,9 27,10 25,17" fill="none" stroke="#FDE047" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="24" r="3" fill="#34D399" stroke="#090D14" strokeWidth="1.3" />
        </svg>
      );

    case 'kryptonite':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#2E1065" stroke="#090D14" strokeWidth="2.4" />
          <polygon points="18,6 25,13 23,28 13,28 11,13" fill="#84CC16" stroke="#090D14" strokeWidth="1.8" strokeLinejoin="round" />
          <polygon points="18,9 21,15 19,25 15,25 15,15" fill="#D9F99D" fillOpacity="0.6" />
        </svg>
      );

    case 'timeloop':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#3B0764" stroke="#090D14" strokeWidth="2.4" />
          <path d="M25 18A7 7 0 1 1 18 11" fill="none" stroke="#E879F9" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="18,7 24,11 18,15" fill="#F0ABFC" stroke="#090D14" strokeWidth="1.2" />
        </svg>
      );

    case 'gravity':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#3B0764" stroke="#090D14" strokeWidth="2.4" />
          <path d="M18 8V25M11 19L18 26L25 19" fill="none" stroke="#F472B6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="10" y1="29" x2="26" y2="29" stroke="#C084FC" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );

    case 'symbiote':
      return (
        <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="#1E1B4B" stroke="#090D14" strokeWidth="2.4" />
          <path d="M10 13C14 15 15 21 12 24C16 22 20 22 24 24C21 21 22 15 26 13C21 15 15 15 10 13Z" fill="#F8FAFC" stroke="#090D14" strokeWidth="1.6" />
          <path d="M13 15L16.5 19L13 20Z" fill="#090D14" />
          <path d="M23 15L19.5 19L23 20Z" fill="#090D14" />
        </svg>
      );
  }
};

/**
 * Custom inline SVG Title Crest Emblem for Hero Ascent.
 */
export const HeroAscentEmblem: React.FC<{ className?: string }> = ({ className = 'h-14 w-auto' }) => (
  <svg viewBox="0 0 360 72" className={className} role="img" aria-label="Hero Ascent">
    {/* Shield Crest Icon */}
    <g transform="translate(4, 6)">
      <path
        d="M28 2L52 12V31C52 45 41.5 55.5 28 60C14.5 55.5 4 45 4 31V12L28 2Z"
        fill="#162032"
        stroke="#F59E0B"
        strokeWidth="3"
      />
      <path d="M28 11L39 32H31L33 49L17 28H25L23 11Z" fill="#F59E0B" />
      <path d="M28 16L33 29H28L29 41L21 29H26Z" fill="#FEF3C7" />
    </g>
    {/* Display Wordmark */}
    <text
      x="70"
      y="43"
      fill="#F8FAFC"
      fontFamily="Barlow Condensed, sans-serif"
      fontWeight="800"
      fontSize="40"
      letterSpacing="2.5"
    >
      HERO ASCENT
    </text>
    <line x1="70" y1="53" x2="310" y2="53" stroke="#F59E0B" strokeWidth="2.5" strokeOpacity="0.85" />
    <text
      x="70"
      y="67"
      fill="#94A3B8"
      fontFamily="Plus Jakarta Sans, sans-serif"
      fontWeight="600"
      fontSize="11.5"
      letterSpacing="2.2"
    >
      TACTICAL MULTIVERSE BOARD ARENA
    </text>
  </svg>
);
