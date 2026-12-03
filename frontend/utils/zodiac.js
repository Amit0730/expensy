/**
 * Zodiac & Canonical Calendar Date Utilities for Expensy
 * 
 * Tropical Zodiac Boundaries (100% deterministic, date-based):
 * - Aries: Mar 21 – Apr 19
 * - Taurus: Apr 20 – May 20
 * - Gemini: May 21 – Jun 20
 * - Cancer: Jun 21 – Jul 22
 * - Leo: Jul 23 – Aug 22
 * - Virgo: Aug 23 – Sep 22
 * - Libra: Sep 23 – Oct 22
 * - Scorpio: Oct 23 – Nov 21
 * - Sagittarius: Nov 22 – Dec 21
 * - Capricorn: Dec 22 – Jan 19
 * - Aquarius: Jan 20 – Feb 18
 * - Pisces: Feb 19 – Mar 20
 */

export const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

export const MONTH_NAMES_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

/**
 * Returns accurate days in a given month and year, handling leap years reliably.
 * @param {number} year 
 * @param {number} month (1-12)
 * @returns {number} 28, 29, 30, or 31
 */
export function getDaysInMonth(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (isNaN(y) || isNaN(m) || m < 1 || m > 12) return 31;
  // Day 0 of next month is the last day of month m
  return new Date(y, m, 0).getDate();
}

/**
 * Checks if a given year is a leap year.
 * @param {number} year 
 * @returns {boolean}
 */
export function isLeapYear(year) {
  const y = Number(year);
  return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
}

/**
 * Determines Tropical Zodiac Sign from month (1-12) and day (1-31).
 * @param {number} month 
 * @param {number} day 
 * @returns {Object} { sign, symbol, dates, element, traits, color, bgGradient }
 */
export function getZodiacSign(month, day) {
  const m = Number(month);
  const d = Number(day);

  if (isNaN(m) || isNaN(d) || m < 1 || m > 12 || d < 1 || d > 31) {
    return {
      sign: "Gemini",
      symbol: "♊",
      dates: "May 21 – June 20",
      element: "Air",
      traits: "Curious, adaptable, quick-witted",
      color: "#8b5cf6",
      bgGradient: "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)"
    };
  }

  // Capricorn: Dec 22 – Jan 19
  if ((m === 12 && d >= 22) || (m === 1 && d <= 19)) {
    return {
      sign: "Capricorn",
      symbol: "♑",
      dates: "December 22 – January 19",
      element: "Earth",
      traits: "Disciplined, ambitious, patient",
      color: "#78716c",
      bgGradient: "linear-gradient(135deg, #44403c 0%, #78716c 100%)"
    };
  }

  // Aquarius: Jan 20 – Feb 18
  if ((m === 1 && d >= 20) || (m === 2 && d <= 18)) {
    return {
      sign: "Aquarius",
      symbol: "♒",
      dates: "January 20 – February 18",
      element: "Air",
      traits: "Innovative, progressive, original",
      color: "#0284c7",
      bgGradient: "linear-gradient(135deg, #0284c7 0%, #38bdf8 100%)"
    };
  }

  // Pisces: Feb 19 – Mar 20
  if ((m === 2 && d >= 19) || (m === 3 && d <= 20)) {
    return {
      sign: "Pisces",
      symbol: "♓",
      dates: "February 19 – March 20",
      element: "Water",
      traits: "Intuitive, artistic, compassionate",
      color: "#0d9488",
      bgGradient: "linear-gradient(135deg, #0f766e 0%, #14b8a6 100%)"
    };
  }

  // Aries: Mar 21 – Apr 19
  if ((m === 3 && d >= 21) || (m === 4 && d <= 19)) {
    return {
      sign: "Aries",
      symbol: "♈",
      dates: "March 21 – April 19",
      element: "Fire",
      traits: "Bold, ambitious, passionate",
      color: "#ef4444",
      bgGradient: "linear-gradient(135deg, #dc2626 0%, #f87171 100%)"
    };
  }

  // Taurus: Apr 20 – May 20
  if ((m === 4 && d >= 20) || (m === 5 && d <= 20)) {
    return {
      sign: "Taurus",
      symbol: "♉",
      dates: "April 20 – May 20",
      element: "Earth",
      traits: "Dependable, persistent, grounded",
      color: "#059669",
      bgGradient: "linear-gradient(135deg, #047857 0%, #10b981 100%)"
    };
  }

  // Gemini: May 21 – Jun 20
  if ((m === 5 && d >= 21) || (m === 6 && d <= 20)) {
    return {
      sign: "Gemini",
      symbol: "♊",
      dates: "May 21 – June 20",
      element: "Air",
      traits: "Curious, adaptable, quick-witted",
      color: "#8b5cf6",
      bgGradient: "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)"
    };
  }

  // Cancer: Jun 21 – Jul 22
  if ((m === 6 && d >= 21) || (m === 7 && d <= 22)) {
    return {
      sign: "Cancer",
      symbol: "♋",
      dates: "June 21 – July 22",
      element: "Water",
      traits: "Nurturing, intuitive, protective",
      color: "#0284c7",
      bgGradient: "linear-gradient(135deg, #0369a1 0%, #38bdf8 100%)"
    };
  }

  // Leo: Jul 23 – Aug 22
  if ((m === 7 && d >= 23) || (m === 8 && d <= 22)) {
    return {
      sign: "Leo",
      symbol: "♌",
      dates: "July 23 – August 22",
      element: "Fire",
      traits: "Confident, charismatic, generous",
      color: "#f59e0b",
      bgGradient: "linear-gradient(135deg, #d97706 0%, #fbbf24 100%)"
    };
  }

  // Virgo: Aug 23 – Sep 22
  if ((m === 8 && d >= 23) || (m === 9 && d <= 22)) {
    return {
      sign: "Virgo",
      symbol: "♍",
      dates: "August 23 – September 22",
      element: "Earth",
      traits: "Analytical, practical, diligent",
      color: "#65a30d",
      bgGradient: "linear-gradient(135deg, #4d7c0f 0%, #84cc16 100%)"
    };
  }

  // Libra: Sep 23 – Oct 22
  if ((m === 9 && d >= 23) || (m === 10 && d <= 22)) {
    return {
      sign: "Libra",
      symbol: "♎",
      dates: "September 23 – October 22",
      element: "Air",
      traits: "Diplomatic, balanced, charming",
      color: "#6366f1",
      bgGradient: "linear-gradient(135deg, #4f46e5 0%, #818cf8 100%)"
    };
  }

  // Scorpio: Oct 23 – Nov 21
  if ((m === 10 && d >= 23) || (m === 11 && d <= 21)) {
    return {
      sign: "Scorpio",
      symbol: "♏",
      dates: "October 23 – November 21",
      element: "Water",
      traits: "Determined, magnetic, resilient",
      color: "#be123c",
      bgGradient: "linear-gradient(135deg, #9f1239 0%, #f43f5e 100%)"
    };
  }

  // Sagittarius: Nov 22 – Dec 21
  if ((m === 11 && d >= 22) || (m === 12 && d <= 21)) {
    return {
      sign: "Sagittarius",
      symbol: "♐",
      dates: "November 22 – December 21",
      element: "Fire",
      traits: "Adventurous, philosophical, optimistic",
      color: "#ea580c",
      bgGradient: "linear-gradient(135deg, #c2410c 0%, #fb923c 100%)"
    };
  }

  return {
    sign: "Gemini",
    symbol: "♊",
    dates: "May 21 – June 20",
    element: "Air",
    traits: "Curious, adaptable, quick-witted",
    color: "#8b5cf6",
    bgGradient: "linear-gradient(135deg, #7c3aed 0%, #a855f7 100%)"
  };
}

/**
 * Creates a canonical calendar date string (YYYY-MM-DD).
 * Timezone-agnostic: does not shift date due to UTC conversions.
 * @param {number} year 
 * @param {number} month (1-12)
 * @param {number} day (1-31)
 * @returns {string} e.g. "2006-06-14"
 */
export function formatCanonicalDate(year, month, day) {
  const y = String(year).padStart(4, "0");
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Safely parses a canonical date string (YYYY-MM-DD) into its numerical parts.
 * @param {string} dateStr 
 * @returns {Object|null} { year, month, day }
 */
export function parseCanonicalDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") return null;
  const match = dateStr.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!match) return null;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (isNaN(year) || isNaN(month) || isNaN(day)) return null;
  if (month < 1 || month > 12) return null;

  const maxDays = getDaysInMonth(year, month);
  const validDay = Math.min(Math.max(1, day), maxDays);

  return { year, month, day: validDay };
}

/**
 * Formats a canonical date for user-facing display.
 * @param {string} dateStr e.g. "2006-06-14"
 * @param {string} format "full" | "dayFirst" | "short" | "slash" | "iso"
 * @returns {string} e.g. "June 14, 2006" or "14 June 2006" or "06/14/2006"
 */
export function formatDisplayDate(dateStr, format = "full") {
  const parsed = parseCanonicalDate(dateStr);
  if (!parsed) return "";
  const { year, month, day } = parsed;
  const monthName = MONTH_NAMES[month - 1];
  const monthShort = MONTH_NAMES_SHORT[month - 1];

  switch (format) {
    case "full":
      // "June 14, 2006"
      return `${monthName} ${day}, ${year}`;
    case "dayFirst":
      // "14 June 2006"
      return `${day} ${monthName} ${year}`;
    case "short":
      // "14 Jun 2006"
      return `${day} ${monthShort} ${year}`;
    case "slash":
      // "06/14/2006"
      return `${String(month).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
    case "iso":
      return formatCanonicalDate(year, month, day);
    default:
      return `${monthName} ${day}, ${year}`;
  }
}

/**
 * Calculates user's age in full years from canonical birthday string.
 * @param {string} dateStr e.g. "2006-06-14"
 * @returns {number|null}
 */
export function calculateAge(dateStr) {
  const parsed = parseCanonicalDate(dateStr);
  if (!parsed) return null;

  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth() + 1;
  const currentDay = today.getDate();

  let age = currentYear - parsed.year;
  if (currentMonth < parsed.month || (currentMonth === parsed.month && currentDay < parsed.day)) {
    age--;
  }

  return Math.max(0, age);
}
