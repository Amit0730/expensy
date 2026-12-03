"use client";

import { PAYMENT_CONFIG, PAYMENT_PLANS, getApiBaseUrl } from "./paymentConfig";

let razorpayScriptPromise = null;

/**
 * Asynchronously preloads the Razorpay Checkout SDK into the document head.
 * Ensures the SDK is immediately available without delay when the user initiates checkout.
 */
export function preloadRazorpaySdk() {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise((resolve) => {
    let script = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    }
    script.onload = () => {
      console.log("[PAYMENT] Razorpay Checkout SDK preloaded successfully.");
      resolve(true);
    };
    script.onerror = () => {
      console.warn("[PAYMENT] Failed to load Razorpay Checkout SDK.");
      razorpayScriptPromise = null;
      resolve(false);
    };
  });

  return razorpayScriptPromise;
}

/**
 * Creates a server-side verified Razorpay Order.
 * Returns orderId, amount, currency, and public keyId.
 */
export async function createPaymentOrder({ tier, user }) {
  if (!user || user.isGuest) {
    throw new Error("Authentication required. Please sign in with Google to purchase.");
  }
  const uid = user.rawUid || user.canonicalId || user.uid;
  if (!uid || uid.startsWith("guest_")) {
    throw new Error("Guest accounts cannot purchase subscriptions.");
  }

  const plan = PAYMENT_PLANS[tier];
  if (!plan) {
    throw new Error("Invalid membership plan selected: " + tier);
  }

  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/payment/create-order`;

  const payload = {
    tier,
    uid,
    email: user.email || "",
    name: user.name || user.displayName || "",
    phone: user.phoneNumber || user.phone || ""
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || errData.message || `Order creation failed (${response.status})`);
  }

  const data = await response.json();
  if (!data.success || !data.orderId) {
    throw new Error(data.error || "Failed to generate valid Razorpay order.");
  }

  return data;
}

/**
 * Verifies a completed payment cryptographically on the server.
 * ONLY after server verifies HMAC-SHA256 signature and Razorpay captured status,
 * will this return verified: true.
 */
export async function verifyPaymentWithServer({ razorpay_order_id, razorpay_payment_id, razorpay_signature, tier, user }) {
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new Error("Incomplete payment credentials received. Verification aborted.");
  }

  const uid = user?.rawUid || user?.canonicalId || user?.uid;
  if (!uid || uid.startsWith("guest_")) {
    throw new Error("Invalid user authentication context.");
  }

  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/payment/verify-payment`;

  const payload = {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    tier,
    uid,
    email: user.email || ""
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.success || !data.verified) {
    const errorMsg = data.error || data.message || "Cryptographic payment verification failed on server.";
    console.error("[PAYMENT_VERIFICATION_FAILED]", errorMsg);
    throw new Error(errorMsg);
  }

  return data;
}

/**
 * Reconciles payment status with the server for a given orderId or paymentId.
 */
export async function checkPaymentStatus({ orderId, paymentId, uid }) {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/payment/check-status`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ orderId, paymentId, uid })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || `Status check failed (${response.status})`);
  }

  return await response.json();
}
