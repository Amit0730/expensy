"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../context/AuthContext";
import Button from "../../components/Button";
import { PermissionService } from "../../utils/permissions";
import { hapticLight, hapticMedium, hapticSuccess, hapticError } from "../../utils/haptics";
import { motion, AnimatePresence } from "framer-motion";
import { Camera, Bell, MessageSquare, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";
import { StorageService } from "../../utils/storage";

export default function PermissionsSetup() {
  const { t } = useTranslation();
  const router = useRouter();
  const { user, updateUserProfile } = useAuth();

  // Step 1: Camera Permission
  // Step 2: Push Notifications
  // Step 3: SMS Auto-Tracking
  // Step 4: Setup Complete
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [permissionStates, setPermissionStates] = useState({
    camera: "prompt",        // "granted" | "denied" | "prompt"
    notifications: "prompt", // "granted" | "denied" | "prompt"
    sms: "prompt"
  });

  // Query actual device permission status on mount
  useEffect(() => {
    let isMounted = true;
    const inspectDevicePermissions = async () => {
      const [camStatus, notifStatus] = await Promise.all([
        PermissionService.checkCameraPermission(),
        PermissionService.checkNotificationPermission()
      ]);
      if (isMounted) {
        setPermissionStates(prev => ({
          ...prev,
          camera: camStatus,
          notifications: notifStatus
        }));
      }
    };
    inspectDevicePermissions();
    return () => { isMounted = false; };
  }, []);

  const handleGrantCamera = async () => {
    setLoading(true);
    hapticMedium();
    try {
      const granted = await PermissionService.requestCameraPermission();
      const realStatus = await PermissionService.checkCameraPermission();
      const finalGranted = granted || realStatus === "granted";

      setPermissionStates(prev => ({
        ...prev,
        camera: finalGranted ? "granted" : "denied"
      }));

      if (finalGranted) {
        hapticSuccess();
        setTimeout(() => setStep(2), 600);
      } else {
        hapticError();
      }
    } catch (err) {
      console.warn("Camera grant notice:", err);
      setPermissionStates(prev => ({ ...prev, camera: "denied" }));
      hapticError();
    } finally {
      setLoading(false);
    }
  };

  const handleGrantNotification = async () => {
    setLoading(true);
    hapticMedium();
    try {
      const granted = await PermissionService.requestNotificationPermission();
      const realStatus = await PermissionService.checkNotificationPermission();
      const finalGranted = granted || realStatus === "granted";

      setPermissionStates(prev => ({
        ...prev,
        notifications: finalGranted ? "granted" : "denied"
      }));

      if (finalGranted) {
        hapticSuccess();
        setTimeout(() => setStep(3), 600);
      } else {
        hapticError();
      }
    } catch (err) {
      console.warn("Notification grant notice:", err);
      setPermissionStates(prev => ({ ...prev, notifications: "denied" }));
      hapticError();
    } finally {
      setLoading(false);
    }
  };

  const handleGrantSMS = async () => {
    setLoading(true);
    hapticMedium();
    try {
      await PermissionService.requestSMSPermission();
      setPermissionStates(prev => ({ ...prev, sms: "granted" }));
      hapticSuccess();
      setTimeout(() => setStep(4), 500);
    } catch (err) {
      setPermissionStates(prev => ({ ...prev, sms: "denied" }));
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    hapticLight();
    setStep(prev => prev + 1);
  };

  const handleFinish = async () => {
    hapticSuccess();
    try {
      const uid = user?.rawUid || user?.canonicalId || user?.uid;
      if (typeof window !== "undefined") {
        if (uid) {
          localStorage.setItem(`expensy_onboarding_complete_${uid}`, "true");
          localStorage.setItem(`expensy_permissions_onboarding_done_${uid}`, "true");
        }
        localStorage.setItem("expensy_onboarding_complete", "true");
        localStorage.setItem("expensy_permissions_onboarding_done", "true");
        // Clear hasSeenTutorial so guided tutorial starts on Home
        localStorage.removeItem("hasSeenTutorial");
        sessionStorage.setItem("forceRunTour", "true");
      }

      // Mark onboarding completed in user profile / Firestore
      await updateUserProfile({
        onboardingComplete: true,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.warn("Finish onboarding sync notice:", err);
    }

    router.replace("/dashboard?startTutorial=true");
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "24px",
        backgroundColor: "transparent",
      }}
    >
      <div
        style={{
          background: "var(--card-bg-solid, var(--card-bg))",
          padding: "36px 28px",
          borderRadius: "28px",
          boxShadow: "var(--shadow-md)",
          border: "1px solid var(--border-color)",
          width: "100%",
          maxWidth: "440px",
          margin: "0 auto",
        }}
      >
        <AnimatePresence mode="wait">
          {/* Step 1: Camera Permission */}
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: permissionStates.camera === "granted"
                      ? "rgba(16, 185, 129, 0.15)"
                      : "rgba(139, 92, 246, 0.12)",
                    width: "72px",
                    height: "72px",
                    borderRadius: "22px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 24px auto",
                    color: permissionStates.camera === "granted" ? "#10b981" : "#8b5cf6",
                    transition: "all 0.3s ease"
                  }}
                >
                  {permissionStates.camera === "granted" ? <CheckCircle size={38} /> : <Camera size={36} />}
                </div>

                <h1 style={{ fontSize: "22px", fontWeight: "800", marginBottom: "12px", color: "var(--text-main)" }}>
                  Camera Permission
                </h1>

                {permissionStates.camera === "granted" ? (
                  <div style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "rgba(16, 185, 129, 0.1)",
                    border: "1.5px solid rgba(16, 185, 129, 0.3)",
                    marginBottom: "24px"
                  }}>
                    <p style={{ color: "#10b981", fontSize: "14px", fontWeight: "700", margin: 0 }}>
                      ✓ Camera Access Granted!
                    </p>
                  </div>
                ) : permissionStates.camera === "denied" ? (
                  <div style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1.5px solid rgba(239, 68, 68, 0.25)",
                    marginBottom: "20px"
                  }}>
                    <p style={{ color: "#ef4444", fontSize: "13px", fontWeight: "700", margin: "0 0 4px 0" }}>
                      Camera Access Not Granted
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: "12px", margin: 0, lineHeight: "1.4" }}>
                      You can try granting again or enable it later in your device settings.
                    </p>
                  </div>
                ) : (
                  <p style={{ color: "var(--text-muted)", fontSize: "14px", lineHeight: "1.6", marginBottom: "28px" }}>
                    Expensy needs camera access to scan paper receipt bills and extract items with AI Vision.
                  </p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {permissionStates.camera === "granted" ? (
                    <Button fullWidth onClick={() => { hapticLight(); setStep(2); }}>
                      Continue
                    </Button>
                  ) : (
                    <>
                      <Button fullWidth onClick={handleGrantCamera} disabled={loading}>
                        {loading ? "Requesting..." : (permissionStates.camera === "denied" ? "Try Granting Again" : "Grant Camera Permission")}
                      </Button>
                      <Button fullWidth variant="secondary" onClick={handleSkip} disabled={loading}>
                        Skip for Now
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 2: Push Notifications */}
          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: permissionStates.notifications === "granted"
                      ? "rgba(16, 185, 129, 0.15)"
                      : "rgba(99, 102, 241, 0.12)",
                    width: "72px",
                    height: "72px",
                    borderRadius: "22px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 24px auto",
                    color: permissionStates.notifications === "granted" ? "#10b981" : "var(--primary-blue)",
                    transition: "all 0.3s ease"
                  }}
                >
                  {permissionStates.notifications === "granted" ? <CheckCircle size={38} /> : <Bell size={36} />}
                </div>

                <h1 style={{ fontSize: "22px", fontWeight: "800", marginBottom: "12px", color: "var(--text-main)" }}>
                  Push Notifications
                </h1>

                {permissionStates.notifications === "granted" ? (
                  <div style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "rgba(16, 185, 129, 0.1)",
                    border: "1.5px solid rgba(16, 185, 129, 0.3)",
                    marginBottom: "24px"
                  }}>
                    <p style={{ color: "#10b981", fontSize: "14px", fontWeight: "700", margin: 0 }}>
                      ✓ Notifications Enabled!
                    </p>
                  </div>
                ) : permissionStates.notifications === "denied" ? (
                  <div style={{
                    padding: "12px 16px",
                    borderRadius: "16px",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1.5px solid rgba(239, 68, 68, 0.25)",
                    marginBottom: "20px"
                  }}>
                    <p style={{ color: "#ef4444", fontSize: "13px", fontWeight: "700", margin: "0 0 4px 0" }}>
                      Notifications Not Granted
                    </p>
                    <p style={{ color: "var(--text-muted)", fontSize: "12px", margin: 0, lineHeight: "1.4" }}>
                      You can try granting again or enable notifications later in system settings.
                    </p>
                  </div>
                ) : (
                  <p style={{ color: "var(--text-muted)", fontSize: "14px", lineHeight: "1.6", marginBottom: "28px" }}>
                    Get daily 5 AM budget planning, weekly spending wraps, and alerts when nearing limits.
                  </p>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {permissionStates.notifications === "granted" ? (
                    <Button fullWidth onClick={() => { hapticLight(); setStep(3); }}>
                      Continue
                    </Button>
                  ) : (
                    <>
                      <Button fullWidth onClick={handleGrantNotification} disabled={loading}>
                        {loading ? "Requesting..." : (permissionStates.notifications === "denied" ? "Try Granting Again" : "Grant Notification Permission")}
                      </Button>
                      <Button fullWidth variant="secondary" onClick={handleSkip} disabled={loading}>
                        Skip for Now
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 3: SMS Auto-Tracking */}
          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: "rgba(16, 185, 129, 0.12)",
                    width: "72px",
                    height: "72px",
                    borderRadius: "22px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 24px auto",
                    color: "#10b981",
                  }}
                >
                  <MessageSquare size={36} />
                </div>
                <h1 style={{ fontSize: "22px", fontWeight: "800", marginBottom: "12px", color: "var(--text-main)" }}>
                  SMS Auto-Tracking
                </h1>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", lineHeight: "1.6", marginBottom: "28px" }}>
                  Automatically parse bank transactional messages to log expenses in the background.
                </p>

                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <Button fullWidth onClick={handleGrantSMS} disabled={loading}>
                    {loading ? "Requesting..." : "Enable SMS Auto-Tracking"}
                  </Button>
                  <Button fullWidth variant="secondary" onClick={handleSkip} disabled={loading}>
                    Skip for Now
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Step 4: Setup Complete */}
          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    background: "rgba(16, 185, 129, 0.1)",
                    width: "64px",
                    height: "64px",
                    borderRadius: "50%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    margin: "0 auto 20px auto",
                    color: "#10b981",
                  }}
                >
                  <CheckCircle size={40} />
                </div>
                <h1 style={{ fontSize: "22px", fontWeight: "800", marginBottom: "12px", color: "var(--text-main)" }}>
                  Setup Complete! 🎉
                </h1>
                <p style={{ color: "var(--text-muted)", fontSize: "14px", lineHeight: "1.5", marginBottom: "28px" }}>
                  You are all set to track expenses smarter with AI insights, real-time budgets, and automated receipt scanning!
                </p>

                <Button fullWidth onClick={handleFinish}>
                  Start Using Expensy
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
