package com.expensy.app

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Telephony
import android.util.Log
import java.util.regex.Pattern

class TransactionReceiver : BroadcastReceiver() {

    private val TAG = "TransactionReceiver"

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Telephony.Sms.Intents.SMS_RECEIVED_ACTION) {
            val messages = Telephony.Sms.Intents.getMessagesFromIntent(intent)
            for (message in messages) {
                val body = message.messageBody
                Log.d(TAG, "SMS Received: $body")
                
                if (isTransaction(body)) {
                    parseAndNotify(context, body)
                }
            }
        }
    }

    private fun isTransaction(body: String): Boolean {
        val lowerBody = body.lowercase()
        val hasDebitKeyword = lowerBody.contains("debited") || 
                              lowerBody.contains("spent") || 
                              lowerBody.contains("charged") || 
                              lowerBody.contains("paid") || 
                              lowerBody.contains("sent") ||
                              lowerBody.contains("withdrawn") ||
                              lowerBody.contains("transaction") ||
                              lowerBody.contains("txn")
                              
        val hasAmount = lowerBody.contains("rs") || 
                        lowerBody.contains("inr") || 
                        lowerBody.contains("₹") || 
                        lowerBody.contains("rupees")
                        
        return hasDebitKeyword && hasAmount
    }

    private fun parseAndNotify(context: Context, body: String) {
        try {
            // Pattern: Matches Rs, INR, or ₹ followed by digits/commas/decimals
            val amountPattern = Pattern.compile("(?i)(?:Rs|INR|₹)\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)")
            val merchantPattern = Pattern.compile("(?i)(?:to|at)\\s+([^\\n.]+?)(?:\\s+on|\\s+via|\\s+using|\\.)")
            val balancePattern = Pattern.compile("(?i)(?:bal|balance|avl\\s+bal|available\\s+bal)\\.?\\s*(?:Rs|INR|₹)?\\.?\\s*([\\d,]+(?:\\.\\d{1,2})?)")
            val accountPattern = Pattern.compile("(?i)(?:A/c|Acct|card|slice|wallet)\\s*#?\\s*([a-zA-Z0-9]+)")

            val amountMatcher = amountPattern.matcher(body)
            val merchantMatcher = merchantPattern.matcher(body)
            val balanceMatcher = balancePattern.matcher(body)
            val accountMatcher = accountPattern.matcher(body)

            var amount = ""
            var merchant = "Unknown Merchant"
            var balance = ""
            var accountRef = "Primary Account"

            if (amountMatcher.find()) {
                amount = amountMatcher.group(1)?.replace(",", "") ?: ""
            }

            if (merchantMatcher.find()) {
                merchant = merchantMatcher.group(1)?.trim() ?: "Unknown Merchant"
            }

            if (balanceMatcher.find()) {
                balance = balanceMatcher.group(1)?.replace(",", "") ?: ""
            }

            if (accountMatcher.find()) {
                val matchedAcct = accountMatcher.group(1)?.trim() ?: "Primary Account"
                if (matchedAcct.lowercase() == "ending") {
                    val endingPattern = Pattern.compile("(?i)ending\\s+(\\d+)")
                    val endingMatcher = endingPattern.matcher(body)
                    accountRef = if (endingMatcher.find()) "Card " + endingMatcher.group(1) else "Card Account"
                } else {
                    accountRef = matchedAcct
                }
            } else if (body.contains("slice", ignoreCase = true)) {
                accountRef = "Slice Card"
            }

            // Save to SharedPreferences
            val prefs = context.getSharedPreferences("ExpenseAutoLog", Context.MODE_PRIVATE)
            val pendingStr = prefs.getString("pending", "[]")
            val jsonArray = org.json.JSONArray(pendingStr)
            val tx = org.json.JSONObject()
            
            tx.put("amount", if (amount.isNotEmpty()) amount else "0")
            tx.put("merchant", merchant)
            tx.put("date", System.currentTimeMillis().toString())
            tx.put("rawBody", body)

            if (balance.isNotEmpty()) {
                tx.put("balance", balance)
                tx.put("accountRef", accountRef)
                
                // Store balance in local preferences
                val balancePrefs = context.getSharedPreferences("AccountBalances", Context.MODE_PRIVATE)
                balancePrefs.edit().putString(accountRef, balance).apply()
            }

            jsonArray.put(tx)
            prefs.edit().putString("pending", jsonArray.toString()).apply()

            // Notify JS (if foreground)
            TransactionTrackerPlugin.notifyTransaction(
                if (amount.isNotEmpty()) amount else "0", 
                merchant, 
                System.currentTimeMillis().toString()
            )
            
            // Native Notification (only if amount is present and not 0)
            if (amount.isNotEmpty()) {
                val notificationManager = context.getSystemService(Context.NOTIFICATION_SERVICE) as android.app.NotificationManager
                val channelId = "expensy_auto_log"
                if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
                    val channel = android.app.NotificationChannel(channelId, "Auto-Logged Expenses", android.app.NotificationManager.IMPORTANCE_DEFAULT)
                    notificationManager.createNotificationChannel(channel)
                }
                
                val notifText = "₹$amount paid to $merchant was saved."
                val builder = androidx.core.app.NotificationCompat.Builder(context, channelId)
                    .setSmallIcon(android.R.drawable.ic_dialog_info)
                    .setContentTitle("Expense Auto-Logged ✅")
                    .setContentText(notifText)
                    .setStyle(androidx.core.app.NotificationCompat.BigTextStyle().bigText(notifText))
                    .setPriority(androidx.core.app.NotificationCompat.PRIORITY_DEFAULT)
                    .setAutoCancel(true)

                notificationManager.notify(System.currentTimeMillis().toInt(), builder.build())
            }
        } catch (e: Exception) {
            Log.e(TAG, "Error parsing SMS", e)
        }
    }
}
