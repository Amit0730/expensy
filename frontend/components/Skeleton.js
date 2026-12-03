"use client";

export function SkeletonRect({ width = "100%", height = "20px", borderRadius = "8px", className = "" }) {
  return (
    <div
      className={className}
      style={{
        width,
        height,
        borderRadius,
        background: "linear-gradient(90deg, var(--bg-secondary) 25%, rgba(255, 255, 255, 0.05) 37%, var(--bg-secondary) 63%)",
        backgroundSize: "400% 100%",
        animation: "shimmer 1.4s ease infinite"
      }}
    />
  );
}

export function SkeletonCircle({ size = "40px", className = "" }) {
  return <SkeletonRect width={size} height={size} borderRadius="50%" className={className} />;
}

export default function Skeleton({ width = "100%", height = "20px", borderRadius = "8px" }) {
  return <SkeletonRect width={width} height={height} borderRadius={borderRadius} />;
}
