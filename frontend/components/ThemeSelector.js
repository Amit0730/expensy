"use client";
import { useRouter } from "next/navigation";
import { Palette, ChevronRight } from "lucide-react";
import { hapticLight } from "../utils/haptics";

export default function ThemeSelector() {
  const router = useRouter();

  return (
    <div
      onClick={() => {
        hapticLight();
        router.push("/theme-settings");
      }}
      style={{
        padding: "16px",
        background: "var(--card-bg)",
        borderRadius: "16px",
        border: "1px solid var(--border-color)",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        cursor: "pointer",
        marginBottom: "16px"
      }}
    >
      <div style={{ width: "36px", height: "36px", borderRadius: "10px", background: "var(--primary-blue-light)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Palette size={18} color="var(--primary-blue)" />
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "var(--text-main)" }}>App Theme Customization</p>
        <p style={{ margin: "2px 0 0", fontSize: "11px", color: "var(--text-muted)" }}>Glass Mode, colors, and gallery wallpapers</p>
      </div>
      <ChevronRight size={18} color="var(--text-muted)" />
    </div>
  );
}
