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
 * تحديث جراحي: توحيد منطق التخلص من الكسور العشرية في التنبيهات ليتطابق مع الواجهة
 */
class PriceWorker(appContext: Context, workerParams: WorkerParameters) :
    CoroutineWorker(appContext, workerParams) {

    override suspend fun doWork(): Result {
        return try {
            val sharedPrefs = applicationContext.getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
            val isEnabled = sharedPrefs.getBoolean(MainActivity.KEY_NOTIF_ENABLED, true)
            
            if (!isEnabled) return Result.success()

            val database = FirebaseDatabase.getInstance()
            val ref = database.getReference("live_data")
            val snapshot = ref.get().await()
            val data = snapshot.value ?: return Result.success()

            val liveData = try {
                val map = data as? Map<*, *>
                if (map != null) JSONObject(map) else JSONObject()
            } catch (e: Exception) { 
                Log.e("PriceWorker", "Data conversion error", e)
                Result.failure() 
            }
            
            if (liveData !is JSONObject) return Result.failure()

            // 1. مراقبة الذهب (عيار 21) - استخدام السعر الصحيح بدون كسور
            val newPrice21 = extractPrice21(liveData)
            val lastPrice21 = sharedPrefs.getInt(MainActivity.KEY_LAST_PRICE, 0)
            
            if (newPrice21 > 0 && lastPrice21 != 0 && Math.abs(newPrice21 - lastPrice21) >= 5) {
                val direction = if (newPrice21 > lastPrice21) "ارتفاع 📈" else "انخفاض 📉"
                sendNotification("تحديث سعر الذهب 🇪🇬", "سعر عيار 21 الآن: $newPrice21 ج.م ($direction)", 8001)
                sharedPrefs.edit().putInt(MainActivity.KEY_LAST_PRICE, newPrice21).apply()
            } else if (lastPrice21 == 0 && newPrice21 > 0) {
                sharedPrefs.edit().putInt(MainActivity.KEY_LAST_PRICE, newPrice21).apply()
            }

            // 2. مراقبة أونصة الذهب عالمياً (رقم صحيح)
            val gold = liveData.optJSONObject("gold") ?: liveData
            val newOunce = parseToDouble(gold.opt("ounce") ?: liveData.opt("ounce")).toInt()
            val lastOunce = sharedPrefs.getInt(MainActivity.KEY_LAST_OUNCE, 0)
            if (newOunce > 100 && lastOunce != 0 && Math.abs(newOunce - lastOunce) >= 2) {
                sendNotification("تحديث الذهب عالمياً 🌍", "سعر الأونصة الآن: $newOunce دولار", 8002)
                sharedPrefs.edit().putInt(MainActivity.KEY_LAST_OUNCE, newOunce).apply()
            } else if (lastOunce == 0 && newOunce > 0) {
                sharedPrefs.edit().putInt(MainActivity.KEY_LAST_OUNCE, newOunce).apply()
            }

            Result.success()
        } catch (e: Exception) {
            Log.e("PriceWorker", "Background Sync Failed", e)
            Result.retry()
        }
    }

    /**
     * استخراج سعر عيار 21 مع التخلص من الكسور العشرية (تعديل جراحي)
     */
    private fun extractPrice21(liveData: JSONObject): Int {
        val gold = liveData.optJSONObject("gold") ?: liveData
        
        val k21 = gold.optJSONObject("21k")
        if (k21 != null) {
            val sell = k21.opt("sell")
            if (sell is Number) return sell.toInt()
            // استخدام parseToDouble لضمان معالجة النقطة العشرية قبل التحويل لرقم صحيح
            if (sell is String) return parseToDouble(sell).toInt()
        }
        
        val ounce = parseToDouble(gold.opt("ounce"))
        val saghaUsd = parseToDouble(gold.opt("usd_sell") ?: gold.opt("usd"))
        
        if (ounce > 0 && saghaUsd > 0) {
            val gram24 = (ounce / 31.1034768) * saghaUsd
            return (gram24 * 21 / 24).toInt()
        }
        
        return 0
    }

    private fun parseToDouble(value: Any?): Double {
        if (value is Number) return value.toDouble()
        if (value is String) return value.replace(Regex("[^0-9.]"), "").toDoubleOrNull() ?: 0.0
        return 0.0
    }

    private fun sendNotification(title: String, message: String, id: Int) {
        NotificationHelper.logNotification(applicationContext, title, message)
        val notificationManager = applicationContext.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val intent = Intent(applicationContext, MainActivity::class.java).apply { 
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("open_screen", "notifications") 
        }
        val pendingIntent = PendingIntent.getActivity(
            applicationContext, id, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )
        val notification = NotificationCompat.Builder(applicationContext, GoldArrowApp.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(message)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .build()
        notificationManager.notify(id, notification)
    }
}
