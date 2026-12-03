"use client";

import { useAuth } from "../context/AuthContext";

export default function AppLogo({ 
  alt = "Expensy Logo", 
  height = "48px", 
  width = "auto", 
  style = {}, 
  className = "" 
}) {
  const { logoSrc } = useAuth();

  return (
    <img
      src={logoSrc || "/logo.png"}
      alt={alt}
      className={className}
      style={{
        height,
        width,
        objectFit: "contain",
        ...style
      }}
      onError={(e) => {
        e.currentTarget.src = "/logo.png";
      }}
    />
  );
}
