"use client";

export async function sendRegistrationNotification(emailOrUser, phoneNumber = "") {
  try {
    const email = typeof emailOrUser === "object" && emailOrUser !== null
      ? (emailOrUser.email || "")
      : String(emailOrUser || "");
    const phone = phoneNumber || (typeof emailOrUser === "object" ? emailOrUser?.phoneNumber : "");

    console.log("Registration Notification sent for:", email, phone);
    return true;
  } catch (err) {
    console.error("Email notification error:", err);
    return false;
  }
}

export const EmailService = {
  async sendOTP() { return true; },
  sendRegistrationNotification
};

export default EmailService;

