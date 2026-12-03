"use client";
import { motion } from "framer-motion";

export default function Card({ children, title, action, style, className = "" }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      style={{
        background: "var(--card-bg)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderRadius: "var(--radius-card, 24px)",
        padding: "24px",
        boxShadow: "var(--shadow-md)",
        marginBottom: "24px",
        border: "1px solid var(--border-color)",
        overflow: "hidden",
        transition: "all 0.4s ease",
        ...style
      }}
      className={className}
    >
      {(title || action) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          {title && <h3 style={{ fontSize: "18px", fontWeight: "700", color: "var(--text-main)", letterSpacing: "-0.01em", margin: 0 }}>{title}</h3>}
          {action && <div>{action}</div>}
        </div>
      )}
      <div>{children}</div>
    </motion.div>
  );
}
