package com.expensy.app

import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(
    name = "TransactionTracker",
    permissions = [
        com.getcapacitor.annotation.Permission(
            alias = "sms",
            strings = [
                android.Manifest.permission.RECEIVE_SMS,
                android.Manifest.permission.READ_SMS,
                android.Manifest.permission.SEND_SMS
            ]
        )
    ]
)
class TransactionTrackerPlugin : Plugin() {

    companion object {
        private var instance: TransactionTrackerPlugin? = null
        
        fun notifyTransaction(amount: String, merchant: String, date: String) {
            val ret = JSObject()
            ret.put("amount", amount)
            ret.put("merchant", merchant)
            ret.put("date", date)
            instance?.notifyListeners("transactionDetected", ret)
        }
    }

    override fun load() {
        instance = this
    }

    @PluginMethod
    fun sendOtpSms(call: PluginCall) {
        val phoneNumber = call.getString("phoneNumber")
        val message = call.getString("message")
        if (phoneNumber == null || message == null) {
            call.reject("Phone number and message are required")
            return
        }
        
        try {
            val smsManager = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.M) {
                context.getSystemService(android.telephony.SmsManager::class.java)
            } else {
                @Suppress("DEPRECATION")
                android.telephony.SmsManager.getDefault()
            }
            smsManager.sendTextMessage(phoneNumber, null, message, null, null)
            val ret = JSObject()
            ret.put("status", "sent")
            call.resolve(ret)
        } catch (e: Exception) {
            call.reject("Failed to send SMS: " + e.message)
        }
    }

    @PluginMethod
    override fun checkPermissions(call: PluginCall) {
        val ret = JSObject()
        val receiveSms = getPermissionState("sms")
        ret.put("sms", receiveSms.toString())
        call.resolve(ret)
    }

    @PluginMethod
    override fun requestPermissions(call: PluginCall) {
        super.requestPermissions(call)
    }

    @PluginMethod
    fun getPendingTransactions(call: PluginCall) {
        val prefs = context.getSharedPreferences("ExpenseAutoLog", android.content.Context.MODE_PRIVATE)
        val pendingStr = prefs.getString("pending", "[]")
        
        val ret = JSObject()
        try {
            ret.put("transactions", com.getcapacitor.JSArray(pendingStr))
        } catch (e: Exception) {
            ret.put("transactions", com.getcapacitor.JSArray())
        }
        call.resolve(ret)
        
        prefs.edit().putString("pending", "[]").apply()
    }

    @PluginMethod
    fun isDebug(call: PluginCall) {
        val ret = JSObject()
        val isDebugMode = (context.applicationInfo.flags and android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0
        ret.put("isDebug", isDebugMode)
        call.resolve(ret)
    }

    @PluginMethod
    fun getBalances(call: PluginCall) {
        val prefs = context.getSharedPreferences("AccountBalances", android.content.Context.MODE_PRIVATE)
        val allBalances = prefs.all
        val ret = JSObject()
        val balancesArr = com.getcapacitor.JSArray()
        for ((account, valObj) in allBalances) {
            val item = JSObject()
            item.put("account", account)
            item.put("balance", valObj.toString())
            balancesArr.put(item)
        }
        ret.put("balances", balancesArr)
        call.resolve(ret)
    }
}
