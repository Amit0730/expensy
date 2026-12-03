// frontend/components/QRScannerModal.js
"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Camera, RefreshCw, AlertCircle, CheckCircle2, Users, ArrowRight, ShieldCheck } from "lucide-react";
import { hapticLight, hapticSuccess, hapticHeavy } from "../utils/haptics";

/**
 * Extract group invite code from various QR code payload formats:
 * - JSON: {"type":"expensy_group_invite","code":"WBBW21"}
 * - URL: https://expensy.app/join?code=WBBW21
 * - Raw string: WBBW21
 */
export function extractGroupCodeFromQR(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  const trimmed = rawText.trim();

  // 1. Try parsing JSON format
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed);
      const code = parsed.code || parsed.inviteCode || parsed.joinCode || parsed.groupId;
      if (code && typeof code === "string") {
        return code.trim().toUpperCase();
      }
    } catch (_) {}
  }

  // 2. Try parsing URL format
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("expensy://")) {
    try {
      const url = new URL(trimmed);
      const codeParam = url.searchParams.get("code") || url.searchParams.get("join") || url.searchParams.get("g");
      if (codeParam) {
        return codeParam.trim().toUpperCase();
      }
      const parts = url.pathname.split("/").filter(Boolean);
      const lastPart = parts[parts.length - 1];
      if (lastPart && lastPart.length >= 5 && lastPart.length <= 10) {
        return lastPart.toUpperCase();
      }
    } catch (_) {}
  }

  // 3. Raw 6-character invite code
  const clean = trimmed.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (clean.length >= 5 && clean.length <= 12) {
    return clean;
  }

  return null;
}

export default function QRScannerModal({
  isOpen,
  onClose,
  onGroupFound,
  onJoinDirectly,
  currentUserId,
  db
}) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const scanIntervalRef = useRef(null);

  const [hasCameraPermission, setHasCameraPermission] = useState(null); // null = checking, true = granted, false = denied
  const [cameraError, setCameraError] = useState(null);
  const [scanning, setScanning] = useState(true);
  const [scannedCode, setScannedCode] = useState(null);

  // Group Validation State
  const [validatingGroup, setValidatingGroup] = useState(false);
  const [foundGroup, setFoundGroup] = useState(null);
  const [validationError, setValidationError] = useState(null);
  const [isAlreadyMember, setIsAlreadyMember] = useState(false);
  const [joining, setJoining] = useState(false);

  // ── 1. Stop Camera & Cleanup ────────────────────────────────────────────────
  const stopCamera = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
    if (streamRef.current) {
      try {
        streamRef.current.getTracks().forEach((track) => track.stop());
      } catch (_) {}
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  // ── 2. Start Camera Preview ────────────────────────────────────────────────
  const startCamera = async () => {
    stopCamera();
    setCameraError(null);
    setHasCameraPermission(null);
    setScanning(true);
    setScannedCode(null);
    setFoundGroup(null);
    setValidationError(null);

    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error("Camera API is not supported on this device/browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });

      streamRef.current = stream;
      setHasCameraPermission(true);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute("playsinline", "true");
        await videoRef.current.play();
      }

      // Start frame scanning loop
      startScanningLoop();
    } catch (err) {
      console.warn("Camera start warning:", err);
      setHasCameraPermission(false);
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        setCameraError("Camera permission denied. Please allow camera access in your device settings.");
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        setCameraError("No camera device found on this system.");
      } else {
        setCameraError("Unable to access camera: " + (err.message || "Unknown error"));
      }
    }
  };

  // ── 3. Frame Scanning & QR Detection Loop ──────────────────────────────────
  const startScanningLoop = () => {
    if (scanIntervalRef.current) clearInterval(scanIntervalRef.current);

    const hasBarcodeDetector = typeof window !== "undefined" && "BarcodeDetector" in window;
    let detector = null;
    if (hasBarcodeDetector) {
      try {
        detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      } catch (_) {}
    }

    scanIntervalRef.current = setInterval(async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;

      const video = videoRef.current;

      // Method A: Native BarcodeDetector (High performance on Android WebView)
      if (detector) {
        try {
          const barcodes = await detector.detect(video);
          if (barcodes && barcodes.length > 0) {
            const raw = barcodes[0].rawValue;
            if (raw) {
              handleQRDetected(raw);
              return;
            }
          }
        } catch (_) {}
      }

      // Method B: Canvas Fallback
      if (canvasRef.current) {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (ctx) {
          canvas.width = video.videoWidth || 300;
          canvas.height = video.videoHeight || 300;
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          // If jsqr is available globally or on window
          if (typeof window !== "undefined" && window.jsQR) {
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const code = window.jsQR(imageData.data, imageData.width, imageData.height);
            if (code && code.data) {
              handleQRDetected(code.data);
            }
          }
        }
      }
    }, 250);
  };

  // ── 4. QR Detected Handler ─────────────────────────────────────────────────
  const handleQRDetected = (rawText) => {
    const code = extractGroupCodeFromQR(rawText);
    if (!code) {
      setValidationError("Invalid Expensy QR code. Please scan a valid group invite QR.");
      return;
    }

    hapticLight();
    stopCamera();
    setScanning(false);
    setScannedCode(code);
    validateAndFetchGroup(code);
  };

  // ── 5. Validate Group with Firestore ───────────────────────────────────────
  const validateAndFetchGroup = async (cleanCode) => {
    setValidatingGroup(true);
    setValidationError(null);
    setFoundGroup(null);
    setIsAlreadyMember(false);

    try {
      let groupData = null;
      let groupId = null;

      if (db) {
        const { collection, query, where, getDocs } = await import("firebase/firestore");
        const snap = await getDocs(query(collection(db, "groups"), where("code", "==", cleanCode)));
        if (!snap.empty) {
          const docSnap = snap.docs[0];
          groupId = docSnap.id;
          groupData = { id: docSnap.id, ...docSnap.data() };
        }
      }

      // Local storage fallback check
      if (!groupData && typeof window !== "undefined") {
        const cached = localStorage.getItem("expensy_cached_groups");
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            const match = parsed.find((g) => g.code === cleanCode);
            if (match) {
              groupId = match.id;
              groupData = match;
            }
          } catch (_) {}
        }
      }

      if (!groupData) {
        setValidationError(`No Expensy group found with invite code '${cleanCode}'.`);
        setValidatingGroup(false);
        return;
      }

      // Check if user is already a member
      const memberIds = groupData.memberIds || [];
      const alreadyIn = currentUserId && memberIds.includes(currentUserId);

      setFoundGroup(groupData);
      setIsAlreadyMember(alreadyIn);
      setValidatingGroup(false);
      hapticSuccess();
    } catch (err) {
      console.error("Group validation error:", err);
      setValidationError("Failed to verify group details. Please check your connection.");
      setValidatingGroup(false);
    }
  };

  // ── 6. Confirm Join Group ──────────────────────────────────────────────────
  const handleConfirmJoin = async () => {
    if (!foundGroup || joining) return;
    setJoining(true);

    try {
      hapticHeavy();
      if (onJoinDirectly) {
        await onJoinDirectly(foundGroup);
      }
      onClose();
    } catch (err) {
      console.error("Error joining group:", err);
      setValidationError("Failed to join group: " + (err.message || err));
      setJoining(false);
    }
  };

  const handleOpenExistingGroup = () => {
    if (onGroupFound && foundGroup) {
      onGroupFound(foundGroup);
    }
    onClose();
  };

  // ── Lifecycle ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0, 0, 0, 0.75)",
          backdropFilter: "blur(10px)",
          WebkitBackdropFilter: "blur(10px)",
          zIndex: 10000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "20px"
        }}
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            background: "var(--card-bg, #ffffff)",
            borderRadius: "var(--radius-lg, 24px)",
            padding: "22px",
            maxWidth: "400px",
            width: "100%",
            textAlign: "center",
            border: "1px solid var(--border-color)",
            boxShadow: "var(--shadow-xl, 0 20px 45px rgba(0, 0, 0, 0.25))",
            overflow: "hidden",
            position: "relative"
          }}
        >
          {/* Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "16px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <div
                style={{
                  width: "32px",
                  height: "32px",
                  borderRadius: "10px",
                  background: "rgba(16, 185, 129, 0.12)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#10b981"
                }}
              >
                <Camera size={18} />
              </div>
              <h3
                style={{
                  margin: 0,
                  fontSize: "17px",
                  fontWeight: "800",
                  color: "var(--heading-color, var(--text-main))"
                }}
              >
                Scan Group QR
              </h3>
            </div>
            <button
              onClick={onClose}
              style={{
                background: "var(--bg-secondary)",
                border: "none",
                borderRadius: "50%",
                width: "32px",
                height: "32px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "var(--text-muted)"
              }}
            >
              <X size={18} />
            </button>
          </div>

          {/* Camera Stream Viewport or Result Screen */}
          {scanning ? (
            <div>
              <div
                style={{
                  position: "relative",
                  width: "100%",
                  height: "250px",
                  background: "#090d16",
                  borderRadius: "18px",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "16px",
                  border: "2px solid rgba(99, 102, 241, 0.4)"
                }}
              >
                {/* Live Video Preview */}
                <video
                  ref={videoRef}
                  playsInline
                  autoPlay
                  muted
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    display: hasCameraPermission ? "block" : "none"
                  }}
                />

                {/* Hidden canvas for fallback frame analysis */}
                <canvas ref={canvasRef} style={{ display: "none" }} />

                {/* Camera Permission Denied or Loading */}
                {hasCameraPermission === null && (
                  <div style={{ color: "white", textAlign: "center", padding: "20px" }}>
                    <RefreshCw size={28} className="animate-spin" style={{ margin: "0 auto 8px" }} />
                    <p style={{ fontSize: "13px", margin: 0 }}>Starting camera...</p>
                  </div>
                )}

                {hasCameraPermission === false && (
                  <div style={{ color: "#f87171", textAlign: "center", padding: "20px" }}>
                    <AlertCircle size={32} style={{ margin: "0 auto 8px" }} />
                    <p style={{ fontSize: "13px", fontWeight: "700", margin: "0 0 6px" }}>
                      Camera Access Needed
                    </p>
                    <p style={{ fontSize: "11px", color: "rgba(255,255,255,0.7)", margin: "0 0 12px" }}>
                      {cameraError || "Please allow camera access in your settings to scan QR codes."}
                    </p>
                    <button
                      onClick={startCamera}
                      style={{
                        background: "rgba(255,255,255,0.15)",
                        border: "1px solid rgba(255,255,255,0.3)",
                        color: "white",
                        padding: "6px 14px",
                        borderRadius: "10px",
                        fontSize: "12px",
                        fontWeight: "700",
                        cursor: "pointer"
                      }}
                    >
                      Try Again
                    </button>
                  </div>
                )}

                {/* Scanning Frame Overlay & Laser Line */}
                {hasCameraPermission && (
                  <>
                    <div
                      style={{
                        position: "absolute",
                        width: "180px",
                        height: "180px",
                        border: "2px solid rgba(255, 255, 255, 0.4)",
                        borderRadius: "16px",
                        boxShadow: "0 0 0 4000px rgba(0, 0, 0, 0.3)"
                      }}
                    />
                    <motion.div
                      animate={{ top: ["20%", "80%", "20%"] }}
                      transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                      style={{
                        position: "absolute",
                        left: "20%",
                        right: "20%",
                        height: "3px",
                        background: "#10b981",
                        boxShadow: "0 0 14px #10b981",
                        borderRadius: "2px"
                      }}
                    />
                  </>
                )}
              </div>

              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 14px" }}>
                Align the Split Group QR code inside the frame to join.
              </p>
            </div>
          ) : validatingGroup ? (
            /* Validating Screen */
            <div style={{ padding: "36px 0", textAlign: "center" }}>
              <RefreshCw
                size={36}
                color="var(--primary-blue)"
                className="animate-spin"
                style={{ margin: "0 auto 14px" }}
              />
              <h4 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 6px" }}>
                Verifying Group Invite...
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: 0 }}>
                Code: <strong>{scannedCode}</strong>
              </p>
            </div>
          ) : foundGroup ? (
            /* Confirmation Screen */
            <div style={{ textAlign: "center", padding: "10px 0 0" }}>
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "16px",
                  background: "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "white",
                  margin: "0 auto 12px"
                }}
              >
                <Users size={28} />
              </div>

              <h4
                style={{
                  fontSize: "18px",
                  fontWeight: "800",
                  color: "var(--heading-color, var(--text-main))",
                  margin: "0 0 4px"
                }}
              >
                {foundGroup.name}
              </h4>

              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 16px" }}>
                {foundGroup.memberIds?.length || 1} existing member{(foundGroup.memberIds?.length || 1) !== 1 ? "s" : ""} • Code: <strong>{foundGroup.code}</strong>
              </p>

              {isAlreadyMember ? (
                <div
                  style={{
                    background: "rgba(16, 185, 129, 0.1)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                    borderRadius: "14px",
                    padding: "14px",
                    marginBottom: "16px"
                  }}
                >
                  <p style={{ fontSize: "13px", fontWeight: "700", color: "#10b981", margin: "0 0 4px" }}>
                    You are already a member!
                  </p>
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                    You have full access to this group's expenses and activity.
                  </p>
                </div>
              ) : (
                <div
                  style={{
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "14px",
                    padding: "12px",
                    marginBottom: "16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    textAlign: "left"
                  }}
                >
                  <ShieldCheck size={20} color="#10b981" />
                  <p style={{ fontSize: "12px", color: "var(--text-main)", margin: 0, fontWeight: "600" }}>
                    Verified Expensy Group Invitation
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  onClick={startCamera}
                  style={{
                    flex: 1,
                    background: "var(--bg-secondary)",
                    border: "1px solid var(--border-color)",
                    borderRadius: "12px",
                    padding: "12px",
                    fontSize: "13px",
                    fontWeight: "700",
                    color: "var(--text-main)",
                    cursor: "pointer"
                  }}
                >
                  Scan Another
                </button>

                {isAlreadyMember ? (
                  <button
                    type="button"
                    onClick={handleOpenExistingGroup}
                    style={{
                      flex: 1.5,
                      background: "linear-gradient(135deg, var(--primary-blue), var(--primary-purple))",
                      border: "none",
                      borderRadius: "12px",
                      padding: "12px",
                      fontSize: "13px",
                      fontWeight: "700",
                      color: "white",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px"
                    }}
                  >
                    Open Group <ArrowRight size={16} />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleConfirmJoin}
                    disabled={joining}
                    style={{
                      flex: 1.5,
                      background: "linear-gradient(135deg, #10b981, #059669)",
                      border: "none",
                      borderRadius: "12px",
                      padding: "12px",
                      fontSize: "13px",
                      fontWeight: "700",
                      color: "white",
                      cursor: joining ? "not-allowed" : "pointer",
                      opacity: joining ? 0.7 : 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "6px"
                    }}
                  >
                    {joining ? "Joining..." : "Join Group"} <CheckCircle2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            /* Error Screen */
            <div style={{ padding: "16px 0", textAlign: "center" }}>
              <AlertCircle size={36} color="#ef4444" style={{ margin: "0 auto 10px" }} />
              <h4 style={{ fontSize: "16px", fontWeight: "700", color: "var(--text-main)", margin: "0 0 6px" }}>
                QR Verification Failed
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "0 0 16px" }}>
                {validationError || "Could not find a valid group."}
              </p>
              <button
                type="button"
                onClick={startCamera}
                style={{
                  width: "100%",
                  background: "var(--primary-blue)",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  padding: "12px",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Scan Again
              </button>
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
