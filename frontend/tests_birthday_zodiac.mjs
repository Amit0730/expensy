import { getZodiacSign, getDaysInMonth, isLeapYear, formatCanonicalDate, parseCanonicalDate, formatDisplayDate } from "./utils/zodiac.js";

console.log("==========================================");
console.log(" RUNNING COMPREHENSIVE BIRTHDAY & ZODIAC TESTS");
console.log("==========================================");

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`✅ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${testName}`);
    failed++;
  }
}

// ── 1. Zodiac Boundary Tests ──────────────────────────────────
const zodiacTests = [
  { month: 1, day: 1, expected: "Capricorn" },
  { month: 1, day: 19, expected: "Capricorn" },
  { month: 1, day: 20, expected: "Aquarius" },
  { month: 2, day: 18, expected: "Aquarius" },
  { month: 2, day: 19, expected: "Pisces" },
  { month: 2, day: 28, expected: "Pisces" },
  { month: 2, day: 29, expected: "Pisces" },
  { month: 3, day: 20, expected: "Pisces" },
  { month: 3, day: 21, expected: "Aries" },
  { month: 4, day: 19, expected: "Aries" },
  { month: 4, day: 20, expected: "Taurus" },
  { month: 5, day: 20, expected: "Taurus" },
  { month: 5, day: 21, expected: "Gemini" },
  { month: 6, day: 20, expected: "Gemini" },
  { month: 6, day: 21, expected: "Cancer" },
  { month: 7, day: 22, expected: "Cancer" },
  { month: 7, day: 23, expected: "Leo" },
  { month: 8, day: 22, expected: "Leo" },
  { month: 8, day: 23, expected: "Virgo" },
  { month: 9, day: 22, expected: "Virgo" },
  { month: 9, day: 23, expected: "Libra" },
  { month: 10, day: 22, expected: "Libra" },
  { month: 10, day: 23, expected: "Scorpio" },
  { month: 11, day: 21, expected: "Scorpio" },
  { month: 11, day: 22, expected: "Sagittarius" },
  { month: 12, day: 21, expected: "Sagittarius" },
  { month: 12, day: 22, expected: "Capricorn" },
  { month: 12, day: 31, expected: "Capricorn" }
];

zodiacTests.forEach(({ month, day, expected }) => {
  const result = getZodiacSign(month, day);
  assert(result.sign === expected, `Zodiac ${month}/${day} -> ${expected} (Got ${result.sign})`);
});

// ── 2. Days in Month & Leap Year Tests ────────────────────────
assert(getDaysInMonth(2024, 2) === 29, "February 2024 (Leap Year) has 29 days");
assert(getDaysInMonth(2025, 2) === 28, "February 2025 (Non-Leap Year) has 28 days");
assert(getDaysInMonth(2000, 2) === 29, "February 2000 (Century Leap Year) has 29 days");
assert(getDaysInMonth(1900, 2) === 28, "February 1900 (Century Non-Leap Year) has 28 days");
assert(getDaysInMonth(2024, 4) === 30, "April has 30 days");
assert(getDaysInMonth(2024, 1) === 31, "January has 31 days");
assert(getDaysInMonth(2024, 6) === 30, "June has 30 days");
assert(getDaysInMonth(2024, 7) === 31, "July has 31 days");

// ── 3. Canonical Date Parsing & Formatting ───────────────────
const canon = formatCanonicalDate(2006, 6, 14);
assert(canon === "2006-06-14", `Canonical date format "2006-06-14" (Got "${canon}")`);

const parsedCanon = parseCanonicalDate("2006-06-14");
assert(parsedCanon && parsedCanon.year === 2006 && parsedCanon.month === 6 && parsedCanon.day === 14, "parseCanonicalDate('2006-06-14')");

const formattedDayFirst = formatDisplayDate("2006-06-14", "dayFirst");
assert(formattedDayFirst === "14 June 2006", `Display "dayFirst" format -> "14 June 2006" (Got "${formattedDayFirst}")`);

const formattedSlash = formatDisplayDate("2006-06-14", "slash");
assert(formattedSlash === "06/14/2006", `Display "slash" format -> "06/14/2006" (Got "${formattedSlash}")`);

// ── 4. Edge Case Day Clamping ─────────────────────────────────
const parsedFeb29NonLeap = parseCanonicalDate("2025-02-29");
assert(parsedFeb29NonLeap && parsedFeb29NonLeap.day === 28, "2025-02-29 auto-clamps to 28");

const parsedFeb29Leap = parseCanonicalDate("2024-02-29");
assert(parsedFeb29Leap && parsedFeb29Leap.day === 29, "2024-02-29 remains 29");

console.log("\n==========================================");
console.log(` RESULTS: ${passed} Passed, ${failed} Failed`);
console.log("==========================================");

if (failed > 0) process.exit(1);
