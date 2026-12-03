import { NextResponse } from "next/server";
import https from "https";

// Authoritative Pricing Matrix (Paise)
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

function makeRazorpayRequest(keyId, keySecret, method, endpoint, postData = null) {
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

    if (postData) {
      const bodyString = JSON.stringify(postData);
      options.headers["Content-Length"] = Buffer.byteLength(bodyString);
    }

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

    if (postData) {
      req.write(JSON.stringify(postData));
    }
    req.end();
  });
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const { tier, uid, email } = body || {};

    if (!tier || !PRICING_MATRIX[tier]) {
      return NextResponse.json(
        { success: false, error: "INVALID_TIER", message: `Invalid plan tier: ${tier}` },
        { status: 400 }
      );
    }

    if (!uid || typeof uid !== "string" || uid.startsWith("guest_") || uid === "anon") {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED", message: "Valid authenticated Firebase UID is required." },
        { status: 401 }
      );
    }

    const plan = PRICING_MATRIX[tier];
    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_T7n4bzm4JYPBWS";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || "";

    const receiptId = `rcpt_${uid.slice(0, 10)}_${Date.now().toString(36)}`;

    // Call Razorpay API to generate order
    let orderResult;
    if (keySecret) {
      orderResult = await makeRazorpayRequest(keyId, keySecret, "POST", "/v1/orders", {
        amount: plan.amountInPaise,
        currency: "INR",
        receipt: receiptId,
        notes: {
          uid: uid,
          email: email || "",
          tier: tier,
          planName: plan.name,
          appName: "Expensy"
        }
      });
    } else {
      // If server secret is missing in dev environment, return structured error
      return NextResponse.json(
        { 
          success: false, 
          error: "GATEWAY_CONFIG_ERROR", 
          message: "Razorpay secret key is not configured in server environment." 
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      orderId: orderResult.id,
      amount: plan.amountInPaise,
      currency: "INR",
      keyId: keyId,
      tier: tier
    });
  } catch (err) {
    console.error("[API_CREATE_ORDER_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "ORDER_CREATION_FAILED", message: err.message || "Failed to create order." },
      { status: 500 }
    );
  }
}
