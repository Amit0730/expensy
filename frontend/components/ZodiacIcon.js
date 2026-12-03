"use client";

import React from "react";

/**
 * ZodiacIcon Component
 * Renders an authentic, vibrant, stylized vector illustration for each of the 12 tropical zodiac signs.
 */
export default function ZodiacIcon({ sign = "Gemini", size = 44, className = "" }) {
  const normalizedSign = (sign || "Gemini").trim().toLowerCase();

  switch (normalizedSign) {
    case "aries":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#aries_bg)" />
          <path
            d="M14 18C14 14.6863 16.6863 12 20 12C23.3137 12 24 16 24 36M34 18C34 14.6863 31.3137 12 28 12C24.6863 12 24 16 24 36"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="18" r="2.5" fill="#fecaca" />
          <circle cx="28" cy="18" r="2.5" fill="#fecaca" />
          <defs>
            <linearGradient id="aries_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#ef4444" />
              <stop offset="1" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "taurus":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#taurus_bg)" />
          <path
            d="M14 14C16.5 19 21 21 24 21C27 21 31.5 19 34 14"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="29" r="8" stroke="#ffffff" strokeWidth="3.5" />
          <defs>
            <linearGradient id="taurus_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#10b981" />
              <stop offset="1" stopColor="#047857" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "gemini":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#gemini_bg)" />
          <path
            d="M14 14C20 18 28 18 34 14M14 34C20 30 28 30 34 34"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path d="M20 16V32M28 16V32" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
          <defs>
            <linearGradient id="gemini_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#6d28d9" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "cancer":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#cancer_bg)" />
          <circle cx="18" cy="20" r="5" stroke="#ffffff" strokeWidth="3" />
          <path d="M18 15C26 15 32 20 32 20M30 28C22 28 16 23 16 23" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <circle cx="30" cy="28" r="5" stroke="#ffffff" strokeWidth="3" />
          <defs>
            <linearGradient id="cancer_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#06b6d4" />
              <stop offset="1" stopColor="#0284c7" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "leo":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#leo_bg)" />
          <circle cx="17" cy="27" r="4.5" stroke="#ffffff" strokeWidth="3.5" />
          <path
            d="M20 23.5C20.5 17 26 15 29 17.5C32 20 30 27 34 29C37 30.5 38 28 38 28"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="leo_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f59e0b" />
              <stop offset="1" stopColor="#d97706" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "virgo":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#virgo_bg)" />
          <path
            d="M14 17V31M14 20C14 16 19 16 19 20V31M19 20C19 16 24 16 24 20V31M24 20C24 16 29 16 29 20V33C29 37 25 38 23 35M27 27L35 37"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="virgo_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#84cc16" />
              <stop offset="1" stopColor="#4d7c0f" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "libra":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#libra_bg)" />
          <path d="M12 33H36M12 37H36" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
          <path
            d="M12 24H18C18 20.6863 20.6863 18 24 18C27.3137 18 30 20.6863 30 24H36"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="libra_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#6366f1" />
              <stop offset="1" stopColor="#4338ca" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "scorpio":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#scorpio_bg)" />
          <path
            d="M13 17V31M13 20C13 16 18 16 18 20V31M18 20C18 16 23 16 23 20V31M23 20C23 16 28 16 28 20V31C28 35 33 34 35 29M35 29L32 28M35 29L36 32"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="scorpio_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#e11d48" />
              <stop offset="1" stopColor="#9f1239" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "sagittarius":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#sagittarius_bg)" />
          <path d="M15 33L33 15M33 15H23M33 15V25M21 21L27 27" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <defs>
            <linearGradient id="sagittarius_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#f97316" />
              <stop offset="1" stopColor="#c2410c" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "capricorn":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#capricorn_bg)" />
          <path
            d="M13 17V31M13 21C13 16 18 16 18 21V31M18 22L27 34C29 36.5 33 36.5 35 34C37 31.5 36 27 32 27C28 27 27 31 29 34"
            stroke="#ffffff"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="capricorn_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#64748b" />
              <stop offset="1" stopColor="#334155" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "aquarius":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#aquarius_bg)" />
          <path
            d="M13 20L17 16L21 20L25 16L29 20L33 16L37 20M13 30L17 26L21 30L25 26L29 30L33 26L37 30"
            stroke="#ffffff"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="aquarius_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0ea5e9" />
              <stop offset="1" stopColor="#0369a1" />
            </linearGradient>
          </defs>
        </svg>
      );

    case "pisces":
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#pisces_bg)" />
          <path
            d="M17 14C21 20 21 28 17 34M31 14C27 20 27 28 31 34M13 24H35"
            stroke="#ffffff"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="pisces_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#14b8a6" />
              <stop offset="1" stopColor="#0f766e" />
            </linearGradient>
          </defs>
        </svg>
      );

    default:
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" fill="none" className={className}>
          <rect width="48" height="48" rx="14" fill="url(#default_bg)" />
          <circle cx="24" cy="24" r="10" stroke="#ffffff" strokeWidth="3" />
          <defs>
            <linearGradient id="default_bg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#8b5cf6" />
              <stop offset="1" stopColor="#6366f1" />
            </linearGradient>
          </defs>
        </svg>
      );
  }
}
