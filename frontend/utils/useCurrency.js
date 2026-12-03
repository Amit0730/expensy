"use client";

export function useCurrency() {
  const formatCurrency = (val, compact = false) => {
    const num = Number(val || 0);
    if (compact && num >= 1000) {
      return `₹${(num / 1000).toFixed(1)}k`;
    }
    return `₹${num.toLocaleString("en-IN")}`;
  };
  return { currency: "INR", symbol: "₹", formatCurrency, format: formatCurrency };
}
