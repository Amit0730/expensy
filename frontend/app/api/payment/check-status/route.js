import { NextResponse } from "next/server";
import https from "https";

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
    const { paymentId, orderId, uid } = body || {};

    if (!uid || typeof uid !== "string" || uid.startsWith("guest_")) {
      return NextResponse.json(
        { success: false, error: "UNAUTHORIZED", message: "Valid authenticated UID required." },
        { status: 401 }
      );
    }

    const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_T7n4bzm4JYPBWS";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.RAZORPAY_SECRET || "";

    if (!keySecret) {
      return NextResponse.json(
        { success: false, error: "SERVER_CONFIG_ERROR", message: "Razorpay secret key not configured." },
        { status: 500 }
      );
    }

    if (paymentId) {
      const details = await makeRazorpayRequest(keyId, keySecret, "GET", `/v1/payments/${paymentId}`);
      return NextResponse.json({
        success: true,
        status: details.status,
        captured: details.status === "captured",
        amount: details.amount,
        currency: details.currency,
        orderId: details.order_id
      });
    }

    if (orderId) {
      const orderDetails = await makeRazorpayRequest(keyId, keySecret, "GET", `/v1/orders/${orderId}`);
      return NextResponse.json({
        success: true,
        status: orderDetails.status,
        paid: orderDetails.status === "paid",
        amount: orderDetails.amount,
        currency: orderDetails.currency
      });
    }

    return NextResponse.json(
      { success: false, error: "MISSING_IDENTIFIER", message: "Either paymentId or orderId is required." },
      { status: 400 }
    );
  } catch (err) {
    console.error("[API_CHECK_STATUS_ERROR]", err);
    return NextResponse.json(
      { success: false, error: "CHECK_STATUS_FAILED", message: err.message || "Failed to check status." },
      { status: 500 }
    );
  }
}
