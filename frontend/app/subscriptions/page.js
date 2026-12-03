"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { motion, AnimatePresence } from "framer-motion";
import { useData } from "../../context/DataContext";
import { useAuth } from "../../context/AuthContext";
import { StorageService } from "../../utils/storage";
import { auth, db } from "../../utils/firebase";
import { doc, setDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { 
  ArrowLeft, Crown, ShieldCheck, Check, Loader2, Sparkles, 
  AlertCircle, Wand2, Ban, Smartphone, Camera, Bell, PieChart,
  Coins, Palette, Cloud, Users, RefreshCw, X, Shield, ChevronRight,
  RotateCcw, Calendar, CheckCircle2, Lock, CreditCard, Download, FileText
} from "lucide-react";
import { safeBack } from "../../utils/navigation";
import confetti from "canvas-confetti";
import { hapticLight, hapticMedium, hapticSuccess, hapticWarning } from "../../utils/haptics";
import AppHeader from "../../components/AppHeader";
import styles from "./page.module.css";
import { 
  MEMBERSHIP_PRICING, 
  TIER_AI_QUOTAS, 
  getUserMembershipTier, 
  getUserSubscriptionDetails,
  hasFeatureAccess, 
  getAiQuotaStatus,
  isDeveloperAccount
} from "../../utils/entitlements";
import { syncAppIcon } from "../../utils/dynamicIcon";
import { PAYMENT_CONFIG, PAYMENT_PLANS, getPaymentEnvironmentInfo } from "../../utils/paymentConfig";
import { preloadRazorpaySdk, createPaymentOrder, verifyPaymentWithServer, checkPaymentStatus } from "../../utils/paymentClient";
import PremiumUnlockModal from "../../components/PremiumUnlockModal";

export default function SubscriptionsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { expenses, budget, showToast } = useData();
  const [loading, setLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState("");
  const [purchaseStep, setPurchaseStep] = useState(0); // 0: idle, 1: connecting/opening checkout, 2: verifying with server, 3: success
  const [selectedTier, setSelectedTier] = useState("smart"); // "smart" | "premium"
  const [timeLeft, setTimeLeft] = useState("");
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [showUnlockModal, setShowUnlockModal] = useState(false);
  const [unlockedTierName, setUnlockedTierName] = useState("Full Premium");
  const [isDevUnlock, setIsDevUnlock] = useState(false);
  const [payments, setPayments] = useState([]);
  const [pendingVerificationRef, setPendingVerificationRef] = useState(null);

  const envInfo = useMemo(() => getPaymentEnvironmentInfo(), []);
  const isDeveloper = isDeveloperAccount(user);

  // Preload Razorpay Checkout SDK immediately on page mount
  useEffect(() => {
    preloadRazorpaySdk().catch(() => {});
  }, []);
  
  const [mounted, setMounted] = useState(false);
  const [devSimulateFree, setDevSimulateFree] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (typeof window !== "undefined") {
      setDevSimulateFree(localStorage.getItem("expensy_dev_simulate_free") === "true");
    }
  }, []);

  // Load Payment History
  useEffect(() => {
    async function loadPayments() {
      try {
        const list = await StorageService.getPayments();
        setPayments(list || []);
      } catch (_) {}
    }
    loadPayments();
    window.addEventListener("data-updated", loadPayments);
    window.addEventListener("storage-updated", loadPayments);
    return () => {
      window.removeEventListener("data-updated", loadPayments);
      window.removeEventListener("storage-updated", loadPayments);
    };
  }, []);

  const subDetails = useMemo(() => {
    return getUserSubscriptionDetails(user);
  }, [user, devSimulateFree]);

  const currentTier = subDetails.tier;
  const isPremiumOrSmart = currentTier === "smart" || currentTier === "premium";

  const isPhoneVerified = useMemo(() => {
    if (isDeveloper) return true;
    if (user?.phoneVerified) return true;
    if (user?.phoneNumber && String(user.phoneNumber).replace(/\D/g, "").length >= 10) return true;
    if (user?.phone && String(user.phone).replace(/\D/g, "").length >= 10) return true;
    if (typeof window !== "undefined") {
      const uid = user?.canonicalId || user?.uid;
      if (uid && !uid.startsWith("guest_") && localStorage.getItem(`expensy_phone_verified_${uid}`) === "true") return true;
    }
    return false;
  }, [user, isDeveloper]);

  useEffect(() => {
    const handleUserUpdate = () => {
      if (typeof window !== "undefined") {
        setDevSimulateFree(localStorage.getItem("expensy_dev_simulate_free") === "true");
      }
    };
    window.addEventListener("user-updated", handleUserUpdate);
    return () => window.removeEventListener("user-updated", handleUserUpdate);
  }, []);

  useEffect(() => {
    let intervalId = null;
    let cancelled = false;

    function initTimer() {
      if (!isPremiumOrSmart) {
        setTimeLeft("");
        return;
      }

      if (isDeveloper && !devSimulateFree) {
        setTimeLeft("Lifetime (Developer Access)");
        return;
      }

      const uid = user?.canonicalId || user?.uid;
      let expiryTime = subDetails.expiresAt ? new Date(subDetails.expiresAt).getTime() : null;
      if (!expiryTime && typeof window !== "undefined" && uid) {
        const localExp = localStorage.getItem(`expensy_tier_expires_at_${uid}`);
        if (localExp) expiryTime = new Date(localExp).getTime();
      }

      if (!expiryTime) {
        setTimeLeft("");
        return;
      }

      function update() {
        const now = Date.now();
        const diff = expiryTime - now;
        if (diff <= 0) {
          setTimeLeft("Expired");
          return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        if (days > 0) {
          setTimeLeft(`${days}d ${hours}h left`);
        } else if (hours > 0) {
          setTimeLeft(`${hours}h ${mins}m left`);
        } else {
          setTimeLeft(`${mins}m ${secs}s left`);
        }
      }

      update();
      intervalId = setInterval(update, 1000);
    }

    initTimer();

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [user, isPremiumOrSmart, isDeveloper, devSimulateFree, subDetails]);

  const fireConfetti = () => {
    if (typeof window !== "undefined") {
      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
          colors: ["#6366f1", "#10b981", "#f59e0b", "#8b5cf6"]
        });
      } catch (_) {}
    }
  };

  // ── Verified Membership Activation (Triggered ONLY after Server Verification) ──
  const handleVerifiedMembershipActivation = async (targetTier = selectedTier, serverResponse = null) => {
    setLoading(true);
    setLoadingMsg("Finalizing membership activation...");
    setPurchaseStep(2);

    try {
      const uid = auth?.currentUser?.uid || user?.rawUid || user?.canonicalId || user?.uid;
      const expiryDate = serverResponse?.expiresAt || new Date(Date.now() + (targetTier === "smart" ? 30 : 365) * 24 * 60 * 60 * 1000).toISOString();
      const claimedAtIso = serverResponse?.claimedAt || new Date().toISOString();
      const paymentId = serverResponse?.paymentId || serverResponse?.razorpay_payment_id || `pay_verified_${Date.now()}`;
      const orderId = serverResponse?.orderId || serverResponse?.razorpay_order_id || null;

      if (typeof window !== "undefined") {
        // Clean up legacy global keys
        localStorage.removeItem("expensy_user_tier");
        localStorage.removeItem("expensy_tier_expires_at");
        localStorage.removeItem("expensy_user_premium");
        localStorage.removeItem("expensy_subscription_cancelled");
        localStorage.removeItem("expensy_dev_simulate_free");

        // Write UID-scoped keys strictly for this authenticated account
        if (uid) {
          localStorage.removeItem(`expensy_dev_simulate_free_${uid}`);
          localStorage.removeItem(`expensy_subscription_cancelled_${uid}`);
          localStorage.setItem(`expensy_user_premium_${uid}`, "true");
          localStorage.setItem(`expensy_user_tier_${uid}`, targetTier);
          localStorage.setItem(`expensy_tier_expires_at_${uid}`, expiryDate);
        }
      }
      setDevSimulateFree(false);

      await StorageService.updateUser({
        isPaidPremium: true,
        membershipTier: targetTier,
        premiumExpiresAt: expiryDate,
        premiumClaimedAt: claimedAtIso,
        paymentId: paymentId,
        paymentOrderId: orderId,
        paymentVerified: true,
        isCancelled: false,
        autoRenew: true
      });

      // Save Verified Payment Transaction record
      const paymentRecord = {
        id: paymentId,
        razorpayPaymentId: paymentId,
        razorpayOrderId: orderId,
        razorpaySignature: serverResponse?.razorpay_signature || "verified_server",
        planName: targetTier === "smart" ? "AI & Smart Tier" : "Full Premium Tier",
        tier: targetTier,
        amount: targetTier === "smart" ? 29 : 249,
        currency: "INR",
        status: "Paid & Verified",
        paidAt: claimedAtIso,
        expiresAt: expiryDate,
        periodLabel: targetTier === "smart" ? "Monthly Subscription (30 Days)" : "Annual Subscription (365 Days)",
        referenceId: paymentId
      };
      await StorageService.savePayment(paymentRecord);

      // Write verified membership record to Firestore under users/{uid} and memberships/{uid}
      if (uid && db && !uid.startsWith("guest_")) {
        const userRef = doc(db, "users", uid);
        const membershipRef = doc(db, "memberships", uid);

        await Promise.all([
          setDoc(
            userRef,
            { 
              isPaidPremium: true, 
              membershipTier: targetTier, 
              premiumExpiresAt: expiryDate, 
              premiumClaimedAt: claimedAtIso,
              lastPaymentId: paymentId,
              lastPaymentOrderId: orderId,
              lastPaymentAmount: targetTier === "smart" ? 29 : 249,
              paymentVerified: true,
              isCancelled: false,
              autoRenew: true,
              updatedAt: serverTimestamp() 
            },
            { merge: true }
          ),
          setDoc(
            membershipRef,
            {
              uid: uid,
              email: user?.email || "",
              name: user?.name || user?.displayName || "",
              tier: targetTier,
              planName: targetTier === "smart" ? "AI & Smart" : "Full Premium",
              status: "active",
              source: "razorpay",
              paymentId: paymentId,
              orderId: orderId,
              amount: targetTier === "smart" ? 2900 : 24900,
              currency: "INR",
              startedAt: claimedAtIso,
              expiresAt: expiryDate,
              updatedAt: serverTimestamp()
            },
            { merge: true }
          )
        ]).catch((err) => {
          console.warn("[Firestore] Background membership sync notice:", err);
        });
      }

      window.dispatchEvent(new Event("user-updated"));
      syncAppIcon({ ...user, isPaidPremium: true, membershipTier: targetTier, premiumExpiresAt: expiryDate });
      hapticSuccess();
      fireConfetti();
      setPurchaseStep(3);
      setPendingVerificationRef(null);
      setUnlockedTierName(targetTier === "smart" ? "AI & Smart" : "Full Premium");
      setIsDevUnlock(false);
      setShowUnlockModal(true);
      showToast("Payment Successful", `Activated ${targetTier === "smart" ? "AI & Smart" : "Full Premium"} membership!`);
    } catch (e) {
      console.error("[MEMBERSHIP_ACTIVATION_ERROR]", e);
      showToast("Error", "Membership activation error: " + e.message);
      setPurchaseStep(0);
    } finally {
      setLoading(false);
      setLoadingMsg("");
    }
  };

  // ── Developer Quick 1-Click Bypass (Authorized Dev Accounts ONLY) ──
  const handleDeveloperBypass = async (targetTier = selectedTier) => {
    if (!isDeveloper) return;
    setLoading(true);
    setLoadingMsg("Activating developer access...");
    try {
      const uid = auth?.currentUser?.uid || user?.rawUid || user?.canonicalId || user?.uid;
      const now = new Date();
      const expiry = new Date(now.getTime() + (targetTier === "smart" ? 30 : 365) * 24 * 60 * 60 * 1000);
      const expiryDate = expiry.toISOString();

      if (typeof window !== "undefined" && uid) {
        localStorage.removeItem(`expensy_dev_simulate_free_${uid}`);
        localStorage.setItem(`expensy_user_premium_${uid}`, "true");
        localStorage.setItem(`expensy_user_tier_${uid}`, targetTier);
        localStorage.setItem(`expensy_tier_expires_at_${uid}`, expiryDate);
      }
      setDevSimulateFree(false);

      await StorageService.updateUser({
        isPaidPremium: true,
        membershipTier: targetTier,
        premiumExpiresAt: expiryDate,
        premiumClaimedAt: now.toISOString(),
        paymentId: `dev_bypass_${Date.now()}`,
        isCancelled: false,
        autoRenew: true
      });

      window.dispatchEvent(new Event("user-updated"));
      syncAppIcon({ ...user, isPaidPremium: true, membershipTier: targetTier, premiumExpiresAt: expiryDate });
      hapticSuccess();
      fireConfetti();
      setUnlockedTierName(targetTier === "smart" ? "AI & Smart" : "Full Premium");
      setIsDevUnlock(true);
      setShowUnlockModal(true);
      showToast("Developer Mode", `Unlocked ${targetTier === "smart" ? "AI & Smart" : "Full Premium"} Tier!`);
    } catch (e) {
      showToast("Error", "Dev bypass error: " + e.message);
    } finally {
      setLoading(false);
      setLoadingMsg("");
    }
  };

  // ── Comprehensive & Secure Upgrade / Buy Flow ──
  const handleUpgrade = async (tierToBuy = selectedTier) => {
    hapticMedium();

    // 0. Developer Direct 1-Click Buy
    if (isDeveloper) {
      await handleDeveloperBypass(tierToBuy);
      return;
    }

    // 1. Must be logged in via Gmail / Email (not Guest)
    if (user?.isGuest) {
      hapticWarning();
      showToast("Login Required", "Please sign in with your Google account to subscribe.");
      router.push("/?backTo=/subscriptions");
      return;
    }

    // 2. Must be phone verified
    if (!isPhoneVerified) {
      hapticWarning();
      showToast("Phone Verification Required", "Please verify your mobile number before purchasing.");
      router.push("/phone-setup?backTo=/subscriptions");
      return;
    }

    // 3. Prevent duplicate or simultaneous taps
    if (loading) return;
    setLoading(true);
    setLoadingMsg("Opening secure payment...");
    setPurchaseStep(1);

    const priceConfig = tierToBuy === "smart" ? PAYMENT_PLANS.smart : PAYMENT_PLANS.premium;
    const uid = user?.rawUid || user?.canonicalId || user?.uid;

    try {
      // Step A: Ensure Razorpay Checkout SDK is preloaded
      const isSdkReady = await preloadRazorpaySdk();
      if (!isSdkReady || !window.Razorpay) {
        throw new Error("Secure payment gateway is not available. Please check your internet connection.");
      }

      // Step B: Create verified Razorpay Order on the secure backend
      setLoadingMsg("Creating secure Razorpay order...");
      const orderData = await createPaymentOrder({ tier: tierToBuy, user });
      
      if (!orderData || !orderData.orderId) {
        throw new Error("Failed to create verified order from payment gateway.");
      }

      const activeKey = orderData.keyId || PAYMENT_CONFIG.keyId;

      // Step C: Initialize Razorpay Checkout with server-backed Order ID
      const options = {
        key: activeKey,
        order_id: orderData.orderId,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Expensy",
        description: `${priceConfig.name} Membership (₹${priceConfig.priceInRupees}${priceConfig.periodLabel})`,
        image: "/logo.png",
        prefill: {
          name: user?.name || user?.displayName || "",
          email: user?.email || "",
          contact: user?.phoneNumber || user?.phone || ""
        },
        theme: { 
          color: priceConfig.themeColor || "#6366f1",
          backdrop_color: "rgba(15, 23, 42, 0.85)"
        },
        method: {
          upi: true,
          netbanking: true,
          card: true,
          wallet: true,
          emi: false,
          paylater: false
        },
        notes: {
          uid: uid,
          email: user?.email || "",
          tier: tierToBuy,
          orderId: orderData.orderId,
          appName: "Expensy"
        },
        retry: {
          enabled: true,
          max_count: 3
        },
        timeout: 300,
        modal: {
          backdropclose: false,
          escape: false,
          handleback: true,
          confirm_close: true,
          ondismiss: () => {
            // STRICT SECURITY RULE: Closing checkout / Back button is ALWAYS NOT PAID.
            // NEVER grant membership on dismiss!
            console.log("[PAYMENT_CHECKOUT] Modal dismissed / Back button pressed without completed payment.");
            setPurchaseStep(0);
            setLoading(false);
            setLoadingMsg("");
            hapticLight();
            showToast("Payment Cancelled", "No payment was completed. Your membership remains unchanged.");
          }
        },
        handler: async (response) => {
          // STRICT SECURITY RULE: DO NOT ASSUME SUCCESS!
          // Razorpay client callback must be cryptographically verified on the backend.
          if (!response || !response.razorpay_payment_id || !response.razorpay_signature) {
            setPurchaseStep(0);
            setLoading(false);
            setLoadingMsg("");
            showToast("Payment Incomplete", "No valid payment signature was returned from gateway.");
            return;
          }

          console.log("[PAYMENT_CHECKOUT] Payment response received. Initiating server cryptographic verification...");
          setLoading(true);
          setLoadingMsg("Verifying payment with secure server...");
          setPurchaseStep(2);
          setPendingVerificationRef({
            orderId: response.razorpay_order_id || orderData.orderId,
            paymentId: response.razorpay_payment_id,
            tier: tierToBuy
          });

          try {
            const verificationResult = await verifyPaymentWithServer({
              razorpay_order_id: response.razorpay_order_id || orderData.orderId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              tier: tierToBuy,
              user: user
            });

            if (verificationResult && verificationResult.verified) {
              await handleVerifiedMembershipActivation(tierToBuy, {
                ...verificationResult,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id || orderData.orderId,
                razorpay_signature: response.razorpay_signature
              });
            } else {
              throw new Error(verificationResult?.error || "Server rejected payment verification.");
            }
          } catch (verifyErr) {
            console.error("[PAYMENT_VERIFICATION_FAILED]", verifyErr);
            setPurchaseStep(0);
            setLoading(false);
            setLoadingMsg("");
            hapticWarning();
            showToast(
              "Verification Pending", 
              "Payment could not be verified. Your membership has not been activated."
            );
          }
        }
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", (failResponse) => {
        // STRICT SECURITY RULE: Payment failure is NEVER treated as success.
        console.warn("[PAYMENT_FAILED] Gateway returned failure:", failResponse);
        setPurchaseStep(0);
        setLoading(false);
        setLoadingMsg("");
        hapticWarning();
        const reason = failResponse?.error?.description || "Payment was cancelled or declined.";
        showToast("Payment Failed", reason);
      });

      rzp.open();
      // Checkout modal is now displayed
      setLoading(false);
      setLoadingMsg("");
    } catch (e) {
      console.error("[RAZORPAY_INITIATION_ERROR]", e);
      setPurchaseStep(0);
      setLoading(false);
      setLoadingMsg("");
      hapticWarning();
      showToast("Payment Error", e.message || "Failed to initiate secure checkout. Please try again.");
    }
  };

  // ── Cancel Subscription Renewal (Instant for Dev, Until Expiry for Regular Users) ──
  const handleConfirmCancelRenewal = async () => {
    setIsCancelModalOpen(false);
    hapticWarning();
    setLoading(true);

    try {
      const uid = auth.currentUser?.uid || user?.rawUid || user?.canonicalId || user?.uid;
      
      if (isDeveloper) {
        // ── DEVELOPER MODE: Instant cancellation to Free ──
        if (typeof window !== "undefined") {
          if (uid) {
            localStorage.setItem(`expensy_dev_simulate_free_${uid}`, "true");
            localStorage.setItem(`expensy_user_tier_${uid}`, "free");
            localStorage.removeItem(`expensy_tier_expires_at_${uid}`);
            localStorage.removeItem(`expensy_subscription_cancelled_${uid}`);
          }
          localStorage.setItem("expensy_dev_simulate_free", "true");
          localStorage.removeItem("expensy_user_tier");
          localStorage.removeItem("expensy_tier_expires_at");
        }
        setDevSimulateFree(true);

        await StorageService.updateUser({
          isPaidPremium: false,
          membershipTier: "free",
          premiumExpiresAt: "",
          isCancelled: true,
          autoRenew: false
        });

        if (uid && db && !uid.startsWith("guest_")) {
          const userRef = doc(db, "users", uid);
          await updateDoc(userRef, {
            isPaidPremium: false,
            membershipTier: "free",
            premiumExpiresAt: "",
            isCancelled: true,
            autoRenew: false,
            updatedAt: serverTimestamp()
          }).catch(() => {});
        }

        window.dispatchEvent(new Event("user-updated"));
        syncAppIcon({ ...user, isPaidPremium: false, membershipTier: "free" });
        hapticSuccess();
        showToast(
          "Membership Cancelled", 
          "Cancelled instantly for dev. You can re-buy anytime with 1-click bypass!"
        );
        return;
      }

      // ── REGULAR USERS: Retain active access until billing expiry date ──
      if (typeof window !== "undefined" && uid) {
        localStorage.setItem(`expensy_subscription_cancelled_${uid}`, "true");
      }

      await StorageService.updateUser({
        isCancelled: true,
        autoRenew: false
      });

      if (uid && db && !uid.startsWith("guest_")) {
        const userRef = doc(db, "users", uid);
        await updateDoc(userRef, {
          isCancelled: true,
          autoRenew: false,
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }

      window.dispatchEvent(new Event("user-updated"));
      hapticSuccess();
      showToast(
        "Renewal Cancelled", 
        `Your membership will remain active until ${subDetails.renewalDateFormatted}. Zero data loss guaranteed!`
      );
    } catch (e) {
      console.error(e);
      showToast("Error", "Failed to cancel renewal: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Reactivate / Keep Renewal ──
  const handleReactivateRenewal = async () => {
    hapticMedium();
    setLoading(true);

    try {
      const uid = auth.currentUser?.uid || user?.rawUid || user?.canonicalId || user?.uid;

      if (typeof window !== "undefined" && uid) {
        localStorage.removeItem(`expensy_subscription_cancelled_${uid}`);
      }

      await StorageService.updateUser({
        isCancelled: false,
        autoRenew: true
      });

      if (uid && db && !uid.startsWith("guest_")) {
        const userRef = doc(db, "users", uid);
        await updateDoc(userRef, {
          isCancelled: false,
          autoRenew: true,
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }

      window.dispatchEvent(new Event("user-updated"));
      hapticSuccess();
      showToast("Success", "Subscription auto-renewal reactivated!");
    } catch (e) {
      console.error(e);
      showToast("Error", "Failed to reactivate: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Developer Instant Reset to Free ──
  const handleDevResetToFree = async () => {
    hapticMedium();
    const uid = auth.currentUser?.uid || user?.rawUid || user?.canonicalId || user?.uid;
    if (typeof window !== "undefined") {
      if (uid) {
        localStorage.setItem(`expensy_dev_simulate_free_${uid}`, "true");
        localStorage.setItem(`expensy_user_tier_${uid}`, "free");
        localStorage.removeItem(`expensy_tier_expires_at_${uid}`);
        localStorage.removeItem(`expensy_subscription_cancelled_${uid}`);
      }
      localStorage.setItem("expensy_dev_simulate_free", "true");
      localStorage.removeItem("expensy_user_tier");
      localStorage.removeItem("expensy_tier_expires_at");
    }
    setDevSimulateFree(true);
    await StorageService.updateUser({ isPaidPremium: false, membershipTier: "free", premiumExpiresAt: "" });
    window.dispatchEvent(new Event("user-updated"));
    showToast("Dev Notice", "Simulating Free tier mode.");
  };

  if (authLoading || !mounted) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg-color)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 className="animate-spin" size={32} color="var(--primary-blue)" />
      </div>
    );
  }

  return (
    <div style={{
      minHeight: "100vh",
      background: "var(--bg-color, #f8fafc)",
      color: "var(--text-main, #0f172a)",
      display: "flex",
      flexDirection: "column",
      paddingBottom: "120px"
    }}>
      {/* ── GLOBAL ROUNDED TOP HEADER ── */}
      <div style={{ padding: "16px 16px 0 16px" }}>
        <AppHeader
          title="Membership Plans"
          subtitle="Transparent pricing & full user control"
          backHref="/profile"
          maxWidth="768px"
          rightAction={
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              {/* Dynamic Environment Badge */}
              {envInfo.isTest ? (
                <span style={{
                  fontSize: "10.5px",
                  fontWeight: "800",
                  padding: "3px 8px",
                  borderRadius: "8px",
                  background: "rgba(239, 68, 68, 0.12)",
                  color: "#ef4444",
                  border: "1px solid rgba(239, 68, 68, 0.25)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px"
                }}>
                  <Shield size={12} /> Test Mode
                </span>
              ) : (
                <span style={{
                  fontSize: "10.5px",
                  fontWeight: "800",
                  padding: "3px 8px",
                  borderRadius: "8px",
                  background: "rgba(16, 185, 129, 0.12)",
                  color: "#10b981",
                  border: "1px solid rgba(16, 185, 129, 0.25)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px"
                }}>
                  <ShieldCheck size={12} /> Live Mode
                </span>
              )}

              {/* Dev Quick Toggle Button */}
              {isDeveloper && (
                <div style={{ display: "flex", gap: "6px" }}>
                  {devSimulateFree ? (
                    <button
                      onClick={() => handleDeveloperBypass("premium")}
                      style={{
                        fontSize: "10px",
                        fontWeight: "800",
                        padding: "4px 8px",
                        borderRadius: "8px",
                        background: "#6366f1",
                        color: "#ffffff",
                        border: "none",
                        cursor: "pointer"
                      }}
                    >
                      Dev: VIP
                    </button>
                  ) : (
                    <button
                      onClick={handleDevResetToFree}
                      style={{
                        fontSize: "10px",
                        fontWeight: "800",
                        padding: "4px 8px",
                        borderRadius: "8px",
                        background: "rgba(239, 68, 68, 0.12)",
                        color: "#ef4444",
                        border: "1px solid rgba(239,68,68,0.2)",
                        cursor: "pointer"
                      }}
                    >
                      Dev: Free
                    </button>
                  )}
                </div>
              )}
            </div>
          }
        />
      </div>

      {/* ── SECURE PAYMENT & VERIFICATION LOADING MODAL ── */}
      <AnimatePresence>
        {loading && (
          <div style={{
            position: "fixed",
            inset: 0,
            zIndex: 999,
            background: "rgba(15, 23, 42, 0.75)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "26px 30px",
                maxWidth: "360px",
                width: "100%",
                boxShadow: "0 20px 40px rgba(0,0,0,0.3)",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "14px"
              }}
            >
              <Loader2 className="animate-spin" size={38} color="var(--primary-blue, #6366f1)" />
              <div>
                <h4 style={{ margin: "0 0 6px", fontSize: "16px", fontWeight: "800", color: "var(--text-main)" }}>
                  {purchaseStep === 2 ? "Verifying Payment..." : "Securing Payment..."}
                </h4>
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted)", lineHeight: "1.4" }}>
                  {loadingMsg || "Connecting to secure payment gateway..."}
                </p>
              </div>
              {purchaseStep === 2 && (
                <div style={{
                  background: "var(--bg-secondary, #f1f5f9)",
                  padding: "8px 12px",
                  borderRadius: "10px",
                  fontSize: "11px",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border-color, #e2e8f0)"
                }}>
                  🔒 Cryptographic signature verification in progress.
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main style={{
        maxWidth: "768px",
        width: "100%",
        margin: "0 auto",
        padding: "16px",
        display: "flex",
        flexDirection: "column",
        gap: "18px"
      }}>
        {/* ── CURRENT MEMBERSHIP STATUS BANNER (Compact & High-Contrast) ── */}
        <div
          style={{
            background: isPremiumOrSmart 
              ? (subDetails.isCancelled 
                  ? "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)" 
                  : "linear-gradient(135deg, #090e24 0%, #1e1b4b 100%)")
              : "var(--card-bg, #ffffff)",
            color: isPremiumOrSmart ? "#ffffff" : "var(--text-main, #0f172a)",
            border: isPremiumOrSmart ? "1px solid rgba(139, 92, 246, 0.35)" : "1px solid var(--border-color, #e2e8f0)",
            borderRadius: "16px",
            padding: "14px 18px",
            boxShadow: isPremiumOrSmart ? "0 4px 20px rgba(15, 23, 42, 0.15)" : "var(--shadow-sm, 0 2px 8px rgba(0,0,0,0.04))",
            display: "flex",
            flexDirection: "column",
            gap: "8px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: isPremiumOrSmart ? "rgba(245, 158, 11, 0.2)" : "rgba(99, 102, 241, 0.12)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0
              }}>
                <Crown size={20} color={isPremiumOrSmart ? "#f59e0b" : "var(--primary-blue, #6366f1)"} />
              </div>
              <div>
                <span style={{ 
                  fontSize: "11px", 
                  fontWeight: "700", 
                  textTransform: "uppercase", 
                  letterSpacing: "0.05em", 
                  color: isPremiumOrSmart ? "rgba(255, 255, 255, 0.7)" : "var(--text-muted, #64748b)",
                  display: "block"
                }}>
                  Current Plan
                </span>
                <h3 style={{ 
                  fontSize: "18px", 
                  fontWeight: "900", 
                  margin: 0,
                  color: isPremiumOrSmart ? "#ffffff" : "var(--text-main, #0f172a)" 
                }}>
                  {subDetails.tierName || (isPremiumOrSmart ? "Full Premium" : "Free Tier")}
                </h3>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{
                fontSize: "11px",
                fontWeight: "800",
                padding: "4px 12px",
                borderRadius: "20px",
                background: isPremiumOrSmart 
                  ? (subDetails.isCancelled ? "rgba(245, 158, 11, 0.25)" : "rgba(16, 185, 129, 0.25)")
                  : "rgba(99, 102, 241, 0.12)",
                color: isPremiumOrSmart 
                  ? (subDetails.isCancelled ? "#fbbf24" : "#34d399")
                  : "var(--primary-blue, #6366f1)",
                border: isPremiumOrSmart
                  ? (subDetails.isCancelled ? "1px solid rgba(245,158,11,0.5)" : "1px solid rgba(16,185,129,0.5)")
                  : "1px solid rgba(99,102,241,0.3)"
              }}>
                {subDetails.isCancelled ? "Renewal Cancelled" : isPremiumOrSmart ? "Active Plan" : "Free Plan"}
              </span>

              {subDetails.isCancelled && (
                <button
                  onClick={handleReactivateRenewal}
                  disabled={loading}
                  style={{
                    background: "rgba(255, 255, 255, 0.15)",
                    border: "1px solid rgba(255, 255, 255, 0.3)",
                    color: "#ffffff",
                    padding: "6px 12px",
                    borderRadius: "10px",
                    fontSize: "11px",
                    fontWeight: "700",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    cursor: "pointer"
                  }}
                >
                  <RotateCcw size={12} /> Resume Renewal
                </button>
              )}
            </div>
          </div>

          <p style={{ 
            fontSize: "12px", 
            margin: 0, 
            color: isPremiumOrSmart ? "rgba(255, 255, 255, 0.85)" : "var(--text-muted, #64748b)", 
            lineHeight: "1.4" 
          }}>
            {subDetails.isCancelled
              ? `Benefits active until ${subDetails.renewalDateFormatted}. Future automatic renewal has been stopped.`
              : isPremiumOrSmart
              ? `Active subscription. Renews on ${subDetails.renewalDateFormatted}.`
              : "You are currently on the free tier with manual expense tracking and basic charts."}
          </p>
        </div>

        {/* ── ALL 3 MEMBERSHIP TIERS (Always Visible & Prominent) ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <h3 style={{ 
              fontSize: "17px", 
              fontWeight: "900", 
              color: "var(--text-main, #0f172a)", 
              margin: 0,
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}>
              <Sparkles size={18} color="#6366f1" /> Available Membership Plans
            </h3>
          </div>

          {/* ── TIER 1: FREE (₹0) ── */}
          <div style={{
            background: "var(--card-bg, #ffffff)",
            border: currentTier === "free" ? "2.5px solid #10b981" : "1.5px solid var(--border-color, #e2e8f0)",
            borderRadius: "20px",
            padding: "20px",
            boxShadow: "0 4px 16px rgba(16, 185, 129, 0.08)",
            display: "flex",
            flexDirection: "column",
            gap: "14px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h4 style={{ fontSize: "19px", fontWeight: "900", margin: 0, color: "var(--text-main, #0f172a)" }}>
                    🟢 FREE TIER
                  </h4>
                  <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "6px", background: "rgba(16, 185, 129, 0.15)", color: "#10b981" }}>
                    Standard
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "2px 0 0" }}>
                  Manual tracking & offline budget essentials
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "24px", fontWeight: "900", color: "#10b981" }}>₹0</span>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", display: "block" }}>Forever free</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "4px 0" }}>
              {[
                "Full manual expense & income tracking",
                "Visual charts & category analytics breakdowns",
                "Split Bills with friends & roommates",
                "Basic Loan Ledger & debt tracking",
                "Bank Balance & Cash surplus tracking",
                "100% offline & local private data storage",
                "📷 3 AI Bill Scans / month",
                "🎙️ 2 Voice & AI Expense Entries / month"
              ].map((feature, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "var(--text-secondary, #334155)" }}>
                  <Check size={16} color="#10b981" style={{ flexShrink: 0 }} />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            {currentTier === "free" ? (
              <div style={{
                background: "rgba(16, 185, 129, 0.12)",
                border: "1px solid rgba(16, 185, 129, 0.3)",
                padding: "12px",
                borderRadius: "14px",
                textAlign: "center",
                fontSize: "13px",
                fontWeight: "800",
                color: "#10b981"
              }}>
                ✓ Currently Active Plan
              </div>
            ) : (
              <div style={{
                padding: "8px",
                textAlign: "center",
                fontSize: "12px",
                color: "var(--text-muted, #64748b)"
              }}>
                Included Free with all accounts
              </div>
            )}
          </div>

          {/* ── TIER 2: AI & SMART (₹29/MO) ── */}
          <div style={{
            background: "var(--card-bg, #ffffff)",
            border: currentTier === "smart" ? "2.5px solid #6366f1" : "2px solid rgba(99, 102, 241, 0.45)",
            borderRadius: "20px",
            padding: "20px",
            boxShadow: "0 8px 24px rgba(99, 102, 241, 0.15)",
            display: "flex",
            flexDirection: "column",
            gap: "14px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h4 style={{ fontSize: "19px", fontWeight: "900", margin: 0, color: "var(--text-main, #0f172a)" }}>
                    🟡 AI & SMART
                  </h4>
                  <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "6px", background: "rgba(99, 102, 241, 0.15)", color: "#6366f1" }}>
                    Most Popular
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "2px 0 0" }}>
                  Understand & automate your financial intelligence
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "24px", fontWeight: "900", color: "#6366f1" }}>₹29</span>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", display: "block" }}>/ month</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "4px 0" }}>
              {[
                "Everything included in Free tier",
                "🚫 100% Ad-Free Experience (NO ADS)",
                "📷 5 AI Bill Scans / month",
                "💳 Smart SMS & Bank/UPI Intelligence",
                "🌅 5:00 AM Daily Plan & Safe-to-Spend Limit",
                "🔔 Proactive Smart Alerts & Evening Review",
                "💬 30 Context-Aware AI Chat questions / month"
              ].map((feature, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "var(--text-secondary, #334155)" }}>
                  <Check size={16} color="#6366f1" style={{ flexShrink: 0 }} />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            {currentTier === "smart" ? (
              <div style={{
                background: "rgba(99, 102, 241, 0.12)",
                border: "1px solid rgba(99, 102, 241, 0.3)",
                padding: "12px",
                borderRadius: "14px",
                textAlign: "center",
                fontSize: "13px",
                fontWeight: "800",
                color: "#6366f1"
              }}>
                ✓ Currently Active Plan
              </div>
            ) : (
              <button
                onClick={() => handleUpgrade("smart")}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: "14px",
                  background: "#6366f1",
                  color: "#ffffff",
                  fontWeight: "800",
                  fontSize: "14px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 16px rgba(99, 102, 241, 0.3)"
                }}
              >
                <Sparkles size={16} /> {currentTier === "premium" ? "Switch to Smart (₹29/mo)" : "Get AI & Smart (₹29/mo)"}
              </button>
            )}
          </div>

          {/* ── TIER 3: FULL PREMIUM (₹249/YR) ── */}
          <div style={{
            background: "var(--card-bg, #ffffff)",
            border: currentTier === "premium" ? "2.5px solid #f59e0b" : "2px solid rgba(245, 158, 11, 0.5)",
            borderRadius: "20px",
            padding: "20px",
            boxShadow: "0 8px 24px rgba(245, 158, 11, 0.18)",
            display: "flex",
            flexDirection: "column",
            gap: "14px"
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <h4 style={{ fontSize: "19px", fontWeight: "900", margin: 0, color: "var(--text-main, #0f172a)" }}>
                    👑 FULL PREMIUM
                  </h4>
                  <span style={{ fontSize: "10px", fontWeight: "800", padding: "2px 8px", borderRadius: "6px", background: "rgba(245, 158, 11, 0.15)", color: "#f59e0b" }}>
                    VIP All-Inclusive
                  </span>
                </div>
                <p style={{ fontSize: "12px", color: "var(--text-muted, #64748b)", margin: "2px 0 0" }}>
                  Complete financial management OS & advisor
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span style={{ fontSize: "24px", fontWeight: "900", color: "#f59e0b" }}>₹249</span>
                <span style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", display: "block" }}>/ year (₹20/mo)</span>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "8px", padding: "4px 0" }}>
              {[
                "Everything in AI & Smart tier",
                "📷 50 AI Bill Scans / month",
                "🎙️ 30 Voice & AI Expense Entries / month",
                "🧠 AI Financial Advisor Brain & Insights",
                "💎 Total Net Worth & Asset Allocation Hub",
                "🎨 Exclusive Themes & Custom UI Styles",
                "☁️ Multi-Device Cloud Backup & Realtime Sync",
                "⚡ Highest Priority AI (100 chats / month)"
              ].map((feature, i) => (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "13px", color: "var(--text-secondary, #334155)" }}>
                  <Check size={16} color="#f59e0b" style={{ flexShrink: 0 }} />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            {currentTier === "premium" ? (
              <div style={{
                background: "rgba(245, 158, 11, 0.12)",
                border: "1px solid rgba(245, 158, 11, 0.3)",
                padding: "12px",
                borderRadius: "14px",
                textAlign: "center",
                fontSize: "13px",
                fontWeight: "800",
                color: "#f59e0b"
              }}>
                ✓ Currently Active Plan (VIP)
              </div>
            ) : isDeveloper ? (
              <button
                onClick={() => handleUpgrade("premium")}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                  color: "#ffffff",
                  fontWeight: "800",
                  fontSize: "14px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 16px rgba(245, 158, 11, 0.35)"
                }}
              >
                <Crown size={16} /> {currentTier === "smart" ? "Dev: Upgrade to Premium" : "Dev: Get Full Premium"}
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade("premium")}
                disabled={loading}
                style={{
                  width: "100%",
                  padding: "13px",
                  borderRadius: "14px",
                  background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                  color: "#ffffff",
                  fontWeight: "800",
                  fontSize: "14px",
                  border: "none",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 16px rgba(245, 158, 11, 0.35)"
                }}
              >
                <Crown size={16} /> Get Full Premium (₹249/yr)
              </button>
            )}
          </div>
        </div>

        {/* ── 🛡️ ZERO DATA LOSS GUARANTEE ── */}
        <div style={{
          background: "var(--bg-secondary, #f1f5f9)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "16px",
          padding: "14px 16px",
          display: "flex",
          alignItems: "flex-start",
          gap: "12px"
        }}>
          <ShieldCheck size={20} color="#10b981" style={{ flexShrink: 0, marginTop: "2px" }} />
          <div>
            <h5 style={{ fontSize: "12.5px", fontWeight: "700", margin: "0 0 2px", color: "var(--text-main, #0f172a)" }}>
              Zero Data Loss Guarantee
            </h5>
            <p style={{ fontSize: "11px", color: "var(--text-muted, #64748b)", margin: 0, lineHeight: "1.4" }}>
              Upgrading, switching plans, or cancelling renewal will <strong>never delete</strong> your transactions, categories, budgets, or financial reports.
            </p>
          </div>
        </div>

        {/* ── CANCEL MEMBERSHIP RENEWAL SECTION (CLEARLY VISIBLE, NO DARK PATTERNS) ── */}
        {isPremiumOrSmart && (
          <div style={{
            marginTop: "12px",
            padding: "16px",
            border: "1px dashed var(--border-color, #cbd5e1)",
            borderRadius: "18px",
            textAlign: "center"
          }}>
            {!subDetails.isCancelled ? (
              <>
                <button
                  onClick={() => {
                    hapticLight();
                    setIsCancelModalOpen(true);
                  }}
                  disabled={loading}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--text-muted, #64748b)",
                    fontSize: "13px",
                    fontWeight: "700",
                    textDecoration: "underline",
                    cursor: "pointer",
                    padding: "6px 12px"
                  }}
                >
                  Cancel Membership Renewal
                </button>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "6px auto 0", maxWidth: "440px", lineHeight: "1.4" }}>
                  You can cancel your renewal at any time. Your subscription will remain active until the end of your billing period ({subDetails.renewalDateFormatted}).
                </p>
              </>
            ) : (
              <div>
                <p style={{ fontSize: "12px", fontWeight: "700", color: "#f59e0b", margin: "0 0 4px" }}>
                  Renewal has been stopped
                </p>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: 0 }}>
                  You will not be billed again. Access continues through {subDetails.renewalDateFormatted}.
                </p>
              </div>
            )}
            <p style={{ fontSize: "10px", color: "var(--text-muted)", margin: "8px auto 0", maxWidth: "440px", opacity: 0.8 }}>
              Cancellation stops future renewal and does not automatically issue a refund. Refund eligibility is subject to the applicable payment provider's policies.
            </p>
          </div>
        )}

        {/* ── PAYMENT HISTORY & INVOICE RECEIPTS ── */}
        <div style={{
          background: "var(--card-bg, #ffffff)",
          border: "1px solid var(--border-color, #e2e8f0)",
          borderRadius: "20px",
          padding: "18px 20px",
          marginTop: "10px",
          boxShadow: "var(--shadow-sm)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
            <div>
              <h4 style={{ fontSize: "15px", fontWeight: "800", margin: 0, color: "var(--text-main)", display: "flex", alignItems: "center", gap: "8px" }}>
                <CreditCard size={18} color="var(--primary-blue)" /> Payment History & Receipts
              </h4>
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "2px 0 0" }}>
                Official invoices & verified Razorpay transaction ledger
              </p>
            </div>

            {payments.length > 0 && (
              <button
                onClick={() => {
                  hapticMedium();
                  try {
                    const { exportPaymentHistoryPDF } = require("../../utils/pdfExportEngine");
                    exportPaymentHistoryPDF({ payments, user, currentTier, subDetails });
                  } catch (e) {
                    console.error("PDF export error:", e);
                  }
                }}
                style={{
                  padding: "6px 12px",
                  borderRadius: "10px",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  color: "var(--text-main)",
                  fontSize: "11.5px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "5px"
                }}
              >
                <Download size={13} color="var(--primary-blue)" />
                Download PDF
              </button>
            )}
          </div>

          {payments.length === 0 ? (
            <div style={{
              background: "var(--bg-secondary)",
              padding: "16px",
              borderRadius: "14px",
              textAlign: "center",
              fontSize: "12px",
              color: "var(--text-muted)"
            }}>
              No subscription payment history recorded for this account.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {payments.map((p, idx) => (
                <div
                  key={p.id || idx}
                  style={{
                    background: "var(--bg-secondary)",
                    borderRadius: "14px",
                    padding: "12px 14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: "1px solid var(--border-color)"
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
                      <strong style={{ fontSize: "13px", color: "var(--text-main)" }}>{p.planName || "Membership"}</strong>
                      <span style={{
                        fontSize: "9.5px",
                        fontWeight: "800",
                        background: "rgba(16, 185, 129, 0.15)",
                        color: "#10b981",
                        padding: "1px 6px",
                        borderRadius: "6px"
                      }}>
                        {p.status || "Paid"}
                      </span>
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                      ₹{p.amount} · {p.paidAt ? new Date(p.paidAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Recent"}
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)", opacity: 0.8, fontFamily: "monospace" }}>
                      Ref: {p.referenceId || p.id}
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      hapticMedium();
                      try {
                        const { exportPaymentReceiptPDF } = require("../../utils/pdfExportEngine");
                        exportPaymentReceiptPDF({ payment: p, user });
                      } catch (e) {
                        console.error("Receipt export error:", e);
                      }
                    }}
                    style={{
                      padding: "6px 12px",
                      borderRadius: "10px",
                      background: "var(--card-bg)",
                      border: "1px solid var(--border-color)",
                      color: "var(--primary-blue)",
                      fontWeight: "700",
                      fontSize: "11.5px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px"
                    }}
                  >
                    <FileText size={13} />
                    View Receipt
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* ── CANCELLATION CONFIRMATION DIALOG (CLEAR & HONEST) ── */}
      <AnimatePresence>
        {isCancelModalOpen && (
          <div style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,0.6)",
            backdropFilter: "blur(6px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px"
          }}>
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              style={{
                background: "var(--card-bg-solid, #ffffff)",
                borderRadius: "24px",
                padding: "24px",
                maxWidth: "420px",
                width: "100%",
                boxShadow: "0 20px 40px rgba(0,0,0,0.25)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <h3 style={{ fontSize: "17px", fontWeight: "800", margin: 0, color: "var(--text-main)" }}>
                  Cancel membership renewal?
                </h3>
                <button 
                  onClick={() => setIsCancelModalOpen(false)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5", marginBottom: "20px" }}>
                <p style={{ margin: 0 }}>
                  You will keep your <strong>{subDetails.tierName}</strong> benefits until <strong>{subDetails.renewalDateFormatted}</strong>.
                </p>
                <p style={{ margin: 0 }}>
                  Your subscription will not renew after that date.
                </p>
                <p style={{ margin: 0, fontSize: "11.5px", color: "var(--text-muted)" }}>
                  Cancellation stops future automatic renewal. It does not automatically issue a refund.
                </p>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {/* Prominent Keep Membership Button */}
                <button
                  onClick={() => {
                    hapticLight();
                    setIsCancelModalOpen(false);
                  }}
                  style={{
                    width: "100%",
                    padding: "13px",
                    borderRadius: "14px",
                    background: "var(--primary-blue, #6366f1)",
                    color: "#ffffff",
                    fontWeight: "800",
                    fontSize: "14px",
                    border: "none",
                    cursor: "pointer"
                  }}
                >
                  Keep Membership
                </button>

                {/* Secondary Cancel Renewal Button */}
                <button
                  onClick={handleConfirmCancelRenewal}
                  style={{
                    width: "100%",
                    padding: "11px",
                    borderRadius: "14px",
                    background: "transparent",
                    color: "#ef4444",
                    fontWeight: "700",
                    fontSize: "13px",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    cursor: "pointer"
                  }}
                >
                  Cancel Renewal
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Celebratory Verified Unlock Sequence */}
      <PremiumUnlockModal
        isOpen={showUnlockModal}
        onClose={() => setShowUnlockModal(false)}
        planName={unlockedTierName}
        isDeveloperGrant={isDevUnlock}
      />
    </div>
  );
}
