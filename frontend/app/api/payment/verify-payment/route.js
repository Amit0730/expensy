import { NextResponse } from "next/server";
import crypto from "crypto";
import https from "https";

// Authoritative Pricing Matrix
const PRICING_MATRIX = {
  smart: {
    tier: "smart",
    name: "AI & Smart",
    priceInRupees: 29,
    amountInPaise: 2900,
    durationDays: 30
  },
  premium: {
    tier: "premium",
    name: "Full Premium",
    priceInRupees: 249,
    amountInPaise: 24900,
    durationDays: 365
  }
};

// Global in-memory idempotency cache
const processedPayments = new Map();

function makeRazorpayRequest(keyId, keySecret, method, endpoint) {
  return new Promise((resolve, reject) => {
    if (!keySecret) {
      return reject(new Error("Server-side Razorpay secret key is not configured."));
    }

    const authHeader = "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
    const options = {
      hostname: "api.razorpay.com",
      port: 443,
      path: endpoint,
      method: method,
      headers: {
        "Authorization": authHeader,
        "Content-Type": "application/json"
      }
    };

    const req = https.request(options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(data);
          if (res.statusCode >= 200 && res.statusCode < 300) {
            resolve(parsed);
          } else {
            const err = new Error(parsed?.error?.description || `Razorpay API error (${res.statusCode})`);
            err.statusCode = res.statusCode;
            err.details = parsed;
            reject(err);
          }
        } catch (e) {
          reject(new Error("Failed to parse Razorpay response: " + data));
        }
      });
    });

    req.on("error", (e) => reject(e));
    req.setTimeout(10000, () => {
      req.destroy();
      reject(new Error("Razorpay API request timed out (10s)"));
    });
    req.end();
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, tier, uid, email } = body || {};

    // 1. Validate required payload
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "MISSING_PAYMENT_DETAILS",
          message: "razorpay_order_id, razorpay_payment_id, and razorpay_signature are required."
        },
        { status: 400 }
      );
    }

    if (!uid || typeof uid !== "string" || uid.startsWith("guest_") || uid === "anon") {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "UNAUTHORIZED",
          message: "Valid authenticated Firebase UID is required."
        },
        { status: 401 }
      );
    }

    const plan = PRICING_MATRIX[tier] || PRICING_MATRIX.smart;
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_T7n4bzm4JYPBWS";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || "";

    if (!keySecret) {
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "SERVER_CONFIG_ERROR",
          message: "Razorpay secret key is not configured on the verification server."
        },
        { status: 500 }
      );
    }

    // 2. Idempotency Check
    if (processedPayments.has(razorpay_payment_id)) {
      const existing = processedPayments.get(razorpay_payment_id);
      if (existing.uid !== uid) {
        return NextResponse.json(
          {
            success: false,
            verified: false,
            error: "PAYMENT_ALREADY_CLAIMED",
            message: "This payment identifier has already been claimed by another account."
          },
          { status: 409 }
        );
      }
      return NextResponse.json({
        success: true,
        verified: true,
        alreadyProcessed: true,
        tier: existing.tier,
        expiresAt: existing.expiresAt,
        paymentId: razorpay_payment_id,
        orderId: razorpay_order_id
      });
    }

    // 3. Cryptographic HMAC-SHA256 Signature Verification
    let isSignatureValid = false;
    try {
      const generatedSignature = crypto
        .createHmac("sha256", keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      const expectedBuffer = Buffer.from(generatedSignature, "utf8");
      const receivedBuffer = Buffer.from(razorpay_signature, "utf8");

      if (expectedBuffer.length === receivedBuffer.length) {
        isSignatureValid = crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
      }
    } catch (sigErr) {
      console.error("[PAYMENT_VERIFICATION] Signature computation error:", sigErr);
      isSignatureValid = false;
    }

    if (!isSignatureValid) {
      console.warn(`[SECURITY_ALERT] Invalid HMAC-SHA256 signature for payment ${razorpay_payment_id}`);
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "INVALID_SIGNATURE",
          message: "Cryptographic signature verification failed. Payment cannot be verified."
        },
        { status: 400 }
      );
    }

    // 4. Query Razorpay API to confirm payment capture status
    let paymentDetails;
    try {
      paymentDetails = await makeRazorpayRequest(keyId, keySecret, "GET", `/v1/payments/${razorpay_payment_id}`);
    } catch (apiErr) {
      console.error("[PAYMENT_VERIFICATION] Razorpay API query error:", apiErr);
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "GATEWAY_STATUS_CHECK_FAILED",
          message: apiErr.message || "Failed to confirm payment status with Razorpay."
        },
        { status: 502 }
      );
    }

    if (!paymentDetails || paymentDetails.status !== "captured") {
      console.warn(`[SECURITY_ALERT] Payment ${razorpay_payment_id} status is "${paymentDetails?.status}", not "captured".`);
      return NextResponse.json(
        {
          success: false,
          verified: false,
          error: "PAYMENT_NOT_CAPTURED",
          message: `Payment is not captured (Current status: ${paymentDetails?.status || "unknown"}).`
        },
        { status: 400 }
      );
    }

    // 5. Calculate expiration date
    const now = new Date();
    const expiry = new Date(now.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);
    const expiresAtIso = expiry.toISOString();

    // 6. Record in idempotency cache
    processedPayments.set(razorpay_payment_id, {
      uid,
      tier,
      amount: plan.priceInRupees,
      verifiedAt: now.toISOString(),
      expiresAt: expiresAtIso
    });

    console.log(`[PAYMENT_SUCCESS] Verified payment ${razorpay_payment_id} for UID ${uid} (${tier})`);

    return NextResponse.json({
      success: true,
      verified: true,
      tier: tier,
      planName: plan.name,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      amount: plan.priceInRupees,
      currency: "INR",
      expiresAt: expiresAtIso,
      verifiedAt: now.toISOString(),
      uid: uid
    });
  } catch (err) {
    console.error("[API_VERIFY_PAYMENT_ERROR]", err);
    return NextResponse.json(
      { success: false, verified: false, error: "VERIFICATION_ERROR", message: err.message || "Payment verification failed." },
      { status: 500 }
    );
  }
}
