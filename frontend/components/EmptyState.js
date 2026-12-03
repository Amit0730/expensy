"use client";

import { motion } from "framer-motion";

export default function EmptyState({
  icon: Icon,
  title = "No items yet",
  description = "Get started by adding your first entry.",
  actionText = null,
  onAction = null,
  style = {}
}) {
  return (
    <div
      style={{
        padding: "36px 20px",
        textAlign: "center",
        background: "var(--card-bg)",
        borderRadius: "20px",
        border: "1px solid var(--border-color)",
        boxShadow: "var(--shadow-sm)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        ...style
      }}
    >
      <motion.div
        animate={{ y: [0, -5, 0] }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
        style={{
          width: "60px",
          height: "60px",
          background: "var(--bg-secondary, rgba(99, 102, 241, 0.08))",
          borderRadius: "50%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: "14px",
          color: "var(--primary-blue, #6366f1)"
        }}
      >
        {Icon ? <Icon size={26} strokeWidth={1.75} /> : null}
      </motion.div>

      <h3
        style={{
          fontSize: "15px",
          fontWeight: "700",
          color: "var(--text-main)",
          margin: "0 0 4px",
          letterSpacing: "-0.01em"
        }}
      >
        {title}
      </h3>

      <p
        style={{
          fontSize: "12.5px",
          color: "var(--text-muted)",
          margin: "0 0 14px",
          maxWidth: "260px",
          lineHeight: "1.4"
        }}
      >
        {description}
      </p>

      {actionText && onAction && (
        <button
          onClick={onAction}
          style={{
            padding: "8px 16px",
            borderRadius: "20px",
            background: "var(--primary-blue, #6366f1)",
            color: "#ffffff",
            fontSize: "12px",
            fontWeight: "700",
            border: "none",
            cursor: "pointer",
            boxShadow: "0 4px 12px rgba(99, 102, 241, 0.25)"
          }}
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
