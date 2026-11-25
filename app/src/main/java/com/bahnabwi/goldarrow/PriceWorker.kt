package com.bahnabwi.goldarrow

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import com.google.firebase.database.FirebaseDatabase
import kotlinx.coroutines.tasks.await
import org.json.JSONObject

/**
 * محرك مراقبة الأسعار في الخلفية - سهم الذهب v31.0
 * يعمل هذا المحرك كل 15 دقيقة حتى لو التطبيق مغلق لمراقبة التغيرات
 */
class PriceWorker(appContext: Context, workerParams: WorkerParameters) :
    CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        return try {
            val sharedPrefs = applicationContext.getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
            val isEnabled = sharedPrefs.getBoolean(MainActivity.KEY_NOTIF_ENABLED, true)
            
            // التوقف إذا كان المستخدم معطلاً للتنبيهات من الإعدادات
            if (!isEnabled) return Result.success()

            // جلب أحدث البيانات من Firebase
            val database = FirebaseDatabase.getInstance()
            val ref = database.getReference("live_data")
            val snapshot = ref.get().await()
            val data = snapshot.value ?: return Result.success()

            val liveData = try {
                val jsonStr = when (data) {
                    is Map<*, *> -> JSONObject(data as Map<*, *>).toString()
                    is List<*> -> org.json.JSONArray(data).toString()
                    else -> JSONObject().put("value", data).toString()
                }
                JSONObject(jsonStr)
            } catch (e: Exception) { return Result.failure() }

            val gold = liveData.optJSONObject("gold") ?: liveData
            val silver = liveData.optJSONObject("silver") ?: JSONObject()
            val currencies = liveData.optJSONObject("currencies") ?: JSONObject()

            // 1. مراقبة الذهب (عيار 21)
            val newPrice21 = extractPrice21(liveData)
            val lastPrice21 = sharedPrefs.getInt(MainActivity.KEY_LAST_PRICE, 0)
            if (newPrice21 > 0 && lastPrice21 != 0 && lastPrice21 != newPrice21) {
                val direction = if (newPrice21 > lastPrice21) "ارتفاع 📈" else "انخفاض 📉"
                sendNotification("أسعار الذهب بمصر 🇪🇬", "تغير سعر عيار 21 ليصبح: $newPrice21 جنيه ($direction)", 8001)
            }
            sharedPrefs.edit().putInt(MainActivity.KEY_LAST_PRICE, newPrice21).apply()

            // 2. مراقبة أونصة الذهب عالمياً
            val newOunce = parseToDouble(gold.opt("ounce") ?: liveData.opt("ounce")).toInt()
            val lastOunce = sharedPrefs.getInt(MainActivity.KEY_LAST_OUNCE, 0)
            if (newOunce > 100 && lastOunce != 0 && Math.abs(newOunce - lastOunce) >= 2) {
                sendNotification("تحديث الذهب عالمياً 🌍", "سعر الأونصة الآن: $newOunce دولار", 8002)
            }
            sharedPrefs.edit().putInt(MainActivity.KEY_LAST_OUNCE, newOunce).apply()

            // 3. مراقبة الفضة عالمياً
            val newSilverOunce = parseToDouble(silver.opt("ounce") ?: liveData.opt("silver_ounce"))
            val lastSilverOunce = sharedPrefs.getFloat(MainActivity.KEY_LAST_SILVER_OUNCE, 0f)
            if (newSilverOunce > 5 && lastSilverOunce != 0f && Math.abs(lastSilverOunce - newSilverOunce) > 0.10) {
                sendNotification("تحديث الفضة عالمياً ⚪", "سعر أونصة الفضة: $newSilverOunce دولار", 8003)
            }
            sharedPrefs.edit().putFloat(MainActivity.KEY_LAST_SILVER_OUNCE, newSilverOunce.toFloat()).apply()

            // 4. مراقبة العملات (الدولار والريال واليورو)
            checkCurrencyChange("USD", "الدولار 💵", currencies, sharedPrefs)
            checkCurrencyChange("SAR", "الريال السعودي 🇸🇦", currencies, sharedPrefs)
            checkCurrencyChange("EUR", "اليورو 🇪🇺", currencies, sharedPrefs)

            Result.success()
        } catch (e: Exception) {
            Log.e("PriceWorker", "Background Sync Failed", e)
            Result.retry()
        }
    }

    private fun checkCurrencyChange(code: String, name: String, currencies: JSONObject, prefs: android.content.SharedPreferences) {
        try {
            val currencyObj = currencies.optJSONObject(code) ?: return
            val newPrice = parseToDouble(currencyObj.opt("sell"))
            val key = "last_price_$code"
            val lastPrice = prefs.getFloat(key, 0f)

            if (newPrice > 0 && lastPrice != 0f && Math.abs(newPrice - lastPrice) > 0.05) {
                sendNotification("تحديث سعر $name", "سعر البيع الآن: $newPrice جنيه", 8100 + code.hashCode())
            }
            prefs.edit().putFloat(key, newPrice.toFloat()).apply()
        } catch (e: Exception) { }
    }

    private fun extractPrice21(liveData: JSONObject): Int {
        val gold = liveData.optJSONObject("gold") ?: liveData
        val k21 = gold.optJSONObject("21k")
        if (k21 != null) {
            val sell = k21.opt("sell")
            if (sell is Number) return sell.toInt()
            if (sell is String) return sell.replace(Regex("[^0-9]"), "").toIntOrNull() ?: 0
        }
        return 0
    }

    private fun parseToDouble(value: Any?): Double {
        if (value is Number) return value.toDouble()
        if (value is String) return value.replace(Regex("[^0-9.]"), "").toDoubleOrNull() ?: 0.0
        return 0.0
    }

    private fun sendNotification(title: String, message: String, id: Int) {
        // حفظ في سجل التنبيهات داخل التطبيق
        NotificationHelper.logNotification(applicationContext, title, message)

        val notificationManager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val intent = Intent(applicationContext, MainActivity::class.java).apply { 
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("open_screen", "notifications") 
        }
        
        val pendingIntent = PendingIntent.getActivity(
            applicationContext, 
            id + System.currentTimeMillis().toInt(), 
            intent, 
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notification = NotificationCompat.Builder(applicationContext, GoldArrowApp.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(message)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()

        notificationManager.notify(id, notification)
    }
}
