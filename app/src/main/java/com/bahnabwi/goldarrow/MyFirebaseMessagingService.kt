package com.bahnabwi.goldarrow

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.app.NotificationCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class MyFirebaseMessagingService : FirebaseMessagingService() {

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        try {
            val sharedPrefs = getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
            val isEnabled = sharedPrefs.getBoolean(MainActivity.KEY_NOTIF_ENABLED, true)

            if (!isEnabled) return

            var title = "سهم الذهب"
            var message = ""

            // استقبال البيانات سواء كانت Notification أو Data payload
            if (remoteMessage.data.isNotEmpty()) {
                title = remoteMessage.data["title"] ?: title
                message = remoteMessage.data["message"] ?: ""
            } 
            
            if (message.isEmpty()) {
                remoteMessage.notification?.let {
                    title = it.title ?: title
                    message = it.body ?: ""
                }
            }

            if (message.isNotEmpty()) {
                // حفظ التنبيه في السجل ليراه المستخدم عند فتح التطبيق
                NotificationHelper.logNotification(applicationContext, title, message)
                
                // إرسال الإشعار للنظام ليظهر في شاشة القفل
                sendNotification(title, message)
                
                // إرسال بث داخلي لتحديث الجرس إذا كان التطبيق مفتوحاً حالياً
                val broadcastIntent = Intent("NEW_GOLD_NOTIFICATION").apply {
                    setPackage(packageName)
                    putExtra("title", title)
                    putExtra("message", message)
                }
                sendBroadcast(broadcastIntent)
            }
        } catch (e: Exception) {
            Log.e("FCM", "Error processing message", e)
        }
    }

    private fun sendNotification(title: String, messageBody: String) {
        val intent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("open_screen", "notifications")
        }
        
        val pendingIntent = PendingIntent.getActivity(
            this, System.currentTimeMillis().toInt(), intent,
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
        )

        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

        // استخدام القناة v5 لضمان الظهور كـ Heads-up (منبثق)
        val notificationBuilder = NotificationCompat.Builder(this, GoldArrowApp.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(messageBody)
            .setAutoCancel(true)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setDefaults(NotificationCompat.DEFAULT_ALL)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(pendingIntent)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)

        notificationManager.notify(9001, notificationBuilder.build())
    }
}
