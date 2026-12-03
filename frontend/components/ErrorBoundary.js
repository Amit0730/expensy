"use client";
import React from "react";
import { AppErrorLogger } from "../utils/errorLogger";
import { resolveAppHref } from "../utils/navigation";

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
      copied: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    AppErrorLogger.capture(error, { componentStack: errorInfo?.componentStack });
  }

  componentDidMount() {
    if (typeof window !== "undefined") {
      this.handleUnhandledRejection = (event) => {
        console.warn("Unhandled Promise Rejection caught safely:", event.reason);
        if (event && typeof event.preventDefault === "function") {
          event.preventDefault();
        }
      };
      window.addEventListener("unhandledrejection", this.handleUnhandledRejection);
    }
  }

  componentWillUnmount() {
    if (typeof window !== "undefined" && this.handleUnhandledRejection) {
      window.removeEventListener("unhandledrejection", this.handleUnhandledRejection);
    }
  }

  handleCopyDetails = () => {
    const details = `Error: ${this.state.error?.message || "Unknown error"}\nRoute: ${typeof window !== "undefined" ? window.location.pathname : ""}\nStack: ${this.state.error?.stack || "No stack trace"}\nComponent Stack: ${this.state.errorInfo?.componentStack || "No component stack"}`;
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(details);
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2000);
    }
  };

  handleResetAndClearCache = () => {
    if (typeof window !== "undefined") {
      try {
        sessionStorage.clear();
      } catch (_) {}
    }
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (typeof window !== "undefined") {
      window.location.href = resolveAppHref("/dashboard");
    }
  };

  render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || "An unexpected error occurred.";
      const errorStack = this.state.error?.stack || "";
      const compStack = this.state.errorInfo?.componentStack || "";

      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            backgroundColor: "var(--bg-main, #f8fafc)",
            color: "var(--text-main, #0f172a)",
            textAlign: "center",
            fontFamily: "'Poppins', -apple-system, BlinkMacSystemFont, sans-serif"
          }}
        >
          <div
            style={{
              background: "var(--card-bg-solid, #ffffff)",
              padding: "32px 24px",
              borderRadius: "24px",
              boxShadow: "0 10px 25px rgba(0,0,0,0.08)",
              maxWidth: "460px",
              width: "100%",
              border: "1px solid var(--border-color, #e2e8f0)",
              textAlign: "center"
            }}
          >
            <div style={{ fontSize: "44px", marginBottom: "12px" }}>⚡</div>
            <h2 style={{ fontSize: "20px", fontWeight: "800", marginBottom: "6px", color: "var(--text-main, #0f172a)" }}>
              Something went wrong
            </h2>
            <p style={{ fontSize: "13.5px", color: "var(--text-muted, #64748b)", marginBottom: "20px", lineHeight: "1.5" }}>
              We hit an unexpected issue. Tap below to return safely to Expensy.
            </p>

            <div style={{ display: "flex", gap: "10px", flexDirection: "column", marginBottom: "16px" }}>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                  if (typeof window !== "undefined") window.location.href = resolveAppHref("/dashboard");
                }}
                style={{
                  backgroundColor: "var(--primary-blue, #4f46e5)",
                  color: "#ffffff",
                  border: "none",
                  padding: "13px 24px",
                  borderRadius: "14px",
                  fontSize: "14px",
                  fontWeight: "700",
                  cursor: "pointer",
                  width: "100%",
                  transition: "opacity 0.2s"
                }}
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => {
                  this.setState({ hasError: false, error: null, errorInfo: null });
                }}
                style={{
                  backgroundColor: "var(--bg-secondary, #f1f5f9)",
                  color: "var(--text-main, #475569)",
                  border: "1px solid var(--border-color, #e2e8f0)",
                  padding: "13px 24px",
                  borderRadius: "14px",
                  fontSize: "14px",
                  fontWeight: "700",
                  cursor: "pointer",
                  width: "100%"
                }}
              >
                Try Again
              </button>
            </div>

            {/* Expandable Technical Details (For Debugging) */}
            <div style={{ marginTop: "14px", borderTop: "1px solid var(--border-color, #e2e8f0)", paddingTop: "12px", textAlign: "left" }}>
              <button
                type="button"
                onClick={() => this.setState({ showDetails: !this.state.showDetails })}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--primary-blue, #4f46e5)",
                  fontSize: "12px",
                  fontWeight: "700",
                  cursor: "pointer",
                  padding: "4px 0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "100%"
                }}
              >
                <span>{this.state.showDetails ? "Hide Technical Details" : "Show Technical Details (Debug)"}</span>
                <span>{this.state.showDetails ? "▲" : "▼"}</span>
              </button>

              {this.state.showDetails && (
                <div style={{ marginTop: "10px" }}>
                  <div style={{
                    background: "rgba(15, 23, 42, 0.05)",
                    border: "1px solid var(--border-color, #cbd5e1)",
                    borderRadius: "12px",
                    padding: "12px",
                    fontSize: "11px",
                    fontFamily: "monospace",
                    maxHeight: "180px",
                    overflowY: "auto",
                    color: "#ef4444",
                    wordBreak: "break-all",
                    whiteSpace: "pre-wrap"
                  }}>
                    <strong>Error:</strong> {errorMsg}
                    {errorStack && (
                      <>
                        {"\n\n"}<strong>Stack:</strong>{"\n"}{errorStack}
                      </>
                    )}
                    {compStack && (
                      <>
                        {"\n\n"}<strong>Component:</strong>{"\n"}{compStack}
                      </>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                    <button
                      type="button"
                      onClick={this.handleCopyDetails}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: "10px",
                        background: "var(--bg-secondary, #e2e8f0)",
                        border: "none",
                        fontSize: "11.5px",
                        fontWeight: "700",
                        color: "var(--text-main, #334155)",
                        cursor: "pointer"
                      }}
                    >
                      {this.state.copied ? "✓ Copied to Clipboard" : "Copy Error Details"}
                    </button>
                    <button
                      type="button"
                      onClick={this.handleResetAndClearCache}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "10px",
                        background: "rgba(239, 68, 68, 0.1)",
                        border: "1px solid rgba(239, 68, 68, 0.25)",
                        fontSize: "11.5px",
                        fontWeight: "700",
                        color: "#ef4444",
                        cursor: "pointer"
                      }}
                    >
                      Clear Cache &amp; Reset
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
