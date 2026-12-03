"use client";

export default function AppStartupGate({ children }) {
  return (
    <div style={{ minHeight: "100vh", position: "relative", zIndex: 1 }}>
      {children}
    </div>
  );
}
