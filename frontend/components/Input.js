"use client";

export default function Input({ icon: Icon, type = "text", value, onChange, placeholder, required = false, style, containerStyle, className = "", ...props }) {
  return (
    <div style={{ position: "relative", marginBottom: "12px", ...containerStyle }}>
      {Icon && (typeof Icon === "function" || typeof Icon === "object") && (
        <Icon
          size={17}
          style={{
            position: "absolute",
            left: "14px",
            top: "50%",
            transform: "translateY(-50%)",
            color: "var(--text-muted)",
            pointerEvents: "none"
          }}
        />
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        suppressHydrationWarning
        className={className}
        style={{
          width: "100%",
          padding: Icon ? "11px 14px 11px 40px" : "11px 14px",
          borderRadius: "var(--radius-md, 12px)",
          border: "1.5px solid var(--border-color)",
          fontSize: "13.5px",
          outline: "none",
          background: "var(--input-bg, var(--bg-secondary))",
          color: "var(--text-main)",
          fontWeight: "600",
          transition: "all 0.2s ease",
          ...style
        }}
        {...props}
      />
    </div>
  );
}
