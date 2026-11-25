package com.bahnabwi.goldarrow

import android.content.Context
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.*

object NotificationHelper {
    private const val PREFS_NAME = "GoldNotifs"
    private const val KEY_HISTORY = "history"

    @Synchronized
    fun logNotification(context: Context, title: String, message: String) {
        try {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val historyStr = prefs.getString(KEY_HISTORY, "[]") ?: "[]"
            
            val history = try {
                JSONArray(historyStr)
            } catch (e: Exception) {
                JSONArray()
            }

            val newNotif = JSONObject().apply {
                put("id", System.currentTimeMillis())
                put("title", title)
                put("message", message)
                put("time", SimpleDateFormat("HH:mm", Locale.getDefault()).format(Date()))
                put("date", SimpleDateFormat("yyyy/MM/dd", Locale.getDefault()).format(Date()))
                put("isRead", false)
            }

            val newHistory = JSONArray()
            newHistory.put(newNotif)
            
            // الحد الأقصى 50 تنبيهاً
            val limit = minOf(history.length(), 49)
            for (i in 0 until limit) {
                history.optJSONObject(i)?.let { newHistory.put(it) }
            }

            prefs.edit().putString(KEY_HISTORY, newHistory.toString()).apply()
        } catch (e: Exception) {
            Log.e("NotificationHelper", "Error logging notification", e)
        }
    }

    @Synchronized
    fun getNotifications(context: Context): String {
        return try {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.getString(KEY_HISTORY, "[]") ?: "[]"
        } catch (e: Exception) {
            "[]"
        }
    }

    @Synchronized
    fun markAllAsRead(context: Context) {
        try {
            val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val historyStr = prefs.getString(KEY_HISTORY, "[]") ?: "[]"
            val history = JSONArray(historyStr)
            
            for (i in 0 until history.length()) {
                history.optJSONObject(i)?.put("isRead", true)
            }
            
            prefs.edit().putString(KEY_HISTORY, history.toString()).apply()
        } catch (e: Exception) {
            Log.e("NotificationHelper", "Error marking as read", e)
        }
    }

    @Synchronized
    fun clearNotifications(context: Context) {
        try {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE).edit().clear().apply()
        } catch (e: Exception) {
            Log.e("NotificationHelper", "Error clearing notifications", e)
        }
    }
}
