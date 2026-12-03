"use client";

export function generateWhatsAppInvoiceURL(phoneNumber, receiptData, userName) {
  const cleanPhone = (phoneNumber || "").replace(/\D/g, "");
  const invoiceNo = receiptData?.invoiceNo || "INV-EXP-1001";
  const date = receiptData?.date || new Date().toLocaleString("en-IN");
  const amount = receiptData?.amount || "₹1.00";
  const paymentId = receiptData?.paymentId || "PAY-LOCAL";

  const message = `🧾 *EXPENSY PRO - OFFICIAL INVOICE*
----------------------------------------
*Invoice No:* ${invoiceNo}
*Date:* ${date}
*Customer Name:* ${userName || "Valued User"}
*Payment ID:* ${paymentId}
*Amount Paid:* ${amount}
*Status:* ✅ SUCCESS / VERIFIED

Thank you for subscribing to Expensy Premium! 👑
----------------------------------------`;

  const encodedText = encodeURIComponent(message);
  
  if (cleanPhone.length >= 10) {
    const fullNumber = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
    return `https://api.whatsapp.com/send?phone=${fullNumber}&text=${encodedText}`;
  } else {
    return `https://api.whatsapp.com/send?text=${encodedText}`;
  }
}

export function openWhatsAppInvoice(phoneNumber, receiptData, userName) {
  const url = generateWhatsAppInvoiceURL(phoneNumber, receiptData, userName);
  if (typeof window !== "undefined") {
    window.open(url, "_blank");
  }
}
