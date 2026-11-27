package com.bahnabwi.goldarrow

import android.Manifest
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Build
import android.os.Bundle
import android.util.Base64
import android.util.Log
import android.view.View
import android.view.ViewGroup
import android.webkit.*
import android.widget.LinearLayout
import androidx.activity.ComponentActivity
import androidx.activity.enableEdgeToEdge
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.webkit.WebViewAssetLoader
import androidx.work.*
import com.google.android.gms.ads.AdRequest
import com.google.android.gms.ads.AdSize
import com.google.android.gms.ads.AdView
import com.google.android.gms.ads.MobileAds
import com.google.firebase.database.*
import com.google.firebase.messaging.FirebaseMessaging
import org.json.JSONObject
import java.util.concurrent.TimeUnit

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView
    private lateinit var adView: AdView
    private var firebaseListener: ValueEventListener? = null
    private var lastFirebaseDataEncoded: String? = null 
    
    private val databaseRef by lazy { FirebaseDatabase.getInstance().getReference("live_data") }
    
    companion object {
        const val PREFS_NAME = "PricePrefs"
        const val KEY_LAST_PRICE = "last_notified_price_21_v2"
        const val KEY_LAST_OUNCE = "last_notified_ounce_v2"
        const val KEY_LAST_SILVER_OUNCE = "last_notified_silver_ounce_v2"
        const val KEY_LAST_USD_RATE = "last_notified_usd_rate_v2"
        const val KEY_LAST_SAR_RATE = "last_notified_sar_rate_v2"
        const val KEY_LAST_EUR_RATE = "last_notified_eur_rate_v2"
        const val KEY_LAST_NEWS_ID = "last_notified_news_id"
        const val KEY_NOTIF_ENABLED = "price_notifications"
        const val TAG = "GoldArrow_Monitor"
    }

    private val notificationReceiver = object : BroadcastReceiver() {
        override fun onReceive(context: Context?, intent: Intent?) {
            val title = intent?.getStringExtra("title") ?: ""
            val message = intent?.getStringExtra("message") ?: ""
            updateWebBadge(title, message)
            webView.post {
                webView.evaluateJavascript("if(window.updateNotificationBadge) window.updateNotificationBadge(true);", null)
            }
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        try {
            MobileAds.initialize(this) {}
            requestNotificationPermission()
            FirebaseMessaging.getInstance().subscribeToTopic("gold_prices")
            setupBackgroundWorker()
            setupWebView()

            val rootLayout = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                layoutParams = ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)
                setBackgroundColor(Color.parseColor("#121212"))
            }

            adView = AdView(this).apply {
                adUnitId = "ca-app-pub-3940256099942544/6300978111" 
                setAdSize(AdSize.BANNER)
            }

            rootLayout.addView(webView, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f))
            rootLayout.addView(adView, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

            ViewCompat.setOnApplyWindowInsetsListener(rootLayout) { v, insets ->
                val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
                v.setPadding(systemBars.left, systemBars.top, systemBars.right, systemBars.bottom)
                insets
            }

            setContentView(rootLayout)
            adView.loadAd(AdRequest.Builder().build())

            val filter = IntentFilter("NEW_GOLD_NOTIFICATION")
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(notificationReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
            } else {
                registerReceiver(notificationReceiver, filter)
            }
            handleIntent(intent)
        } catch (e: Exception) { Log.e(TAG, "Error in onCreate", e) }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handleIntent(intent)
    }

    private fun handleIntent(intent: Intent?) {
        val screen = intent?.getStringExtra("open_screen")
        if (screen != null) {
            webView.post {
                webView.evaluateJavascript("if(window.Navigation) window.Navigation.navigateTo('$screen');", null)
            }
        }
    }

    private fun setupBackgroundWorker() {
        try {
            val priceWorkRequest = PeriodicWorkRequestBuilder<PriceWorker>(15, TimeUnit.MINUTES)
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
            WorkManager.getInstance(applicationContext).enqueueUniquePeriodicWork("PriceUpdateCheck", ExistingPeriodicWorkPolicy.KEEP, priceWorkRequest)
        } catch (e: Exception) { Log.e(TAG, "Worker failed", e) }
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 101)
            }
        }
    }

    private fun setupWebView() {
        val assetLoader = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        webView = WebView(this).apply {
            setBackgroundColor(Color.TRANSPARENT)
            setLayerType(View.LAYER_TYPE_HARDWARE, null)
            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                allowFileAccess = true
                cacheMode = WebSettings.LOAD_NO_CACHE
                mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
            }
            clearCache(true)
            addJavascriptInterface(WebAppInterface(this@MainActivity), "AndroidApp")
            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest) = assetLoader.shouldInterceptRequest(request.url)
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    startFirebaseListener()
                }
            }
        }
        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
    }

    private fun startFirebaseListener() {
        if (firebaseListener != null) return
        firebaseListener = object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                val data = snapshot.value ?: return
                val jsonStr = try {
                    when (data) {
                        is Map<*, *> -> JSONObject(data as Map<*, *>).toString()
                        is List<*> -> org.json.JSONArray(data).toString()
                        else -> JSONObject().put("value", data).toString()
                    }
                } catch (e: Exception) { "{}" }

                val liveDataObj = JSONObject(jsonStr)
                checkPriceChangeAndNotify(liveDataObj)
                checkNewsRecursively(liveDataObj)

                val encodedData = Base64.encodeToString(jsonStr.toByteArray(Charsets.UTF_8), Base64.NO_WRAP)
                lastFirebaseDataEncoded = encodedData
                webView.post { webView.evaluateJavascript("if(window.onFirebaseDataUpdate) window.onFirebaseDataUpdate('$encodedData', true);", null) }
            }
            override fun onCancelled(error: DatabaseError) { Log.e(TAG, "Firebase Error: ${error.message}") }
        }
        databaseRef.addValueEventListener(firebaseListener!!)
    }

    private fun checkNewsRecursively(obj: JSONObject) {
        try {
            val sharedPrefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            if (obj.has("news")) {
                val newsNode = obj.optJSONObject("news")
                if (newsNode != null) {
                    val keys = newsNode.keys()
                    var latestId: String? = null
                    while (keys.hasNext()) {
                        val key = keys.next()
                        if (latestId == null || key > latestId) latestId = key
                    }
                    if (latestId != null) {
                        val lastNotifiedId = sharedPrefs.getString(KEY_LAST_NEWS_ID, null)
                        if (lastNotifiedId != null && lastNotifiedId != latestId) {
                            val newsItem = newsNode.getJSONObject(latestId)
                            val title = newsItem.optString("title", "خبر عاجل 🔔")
                            val message = newsItem.optString("content", newsItem.optString("body", "تابع آخر المستجدات..."))
                            sendUrgentNotification(title, message, 9005)
                            NotificationHelper.logNotification(this, title, message)
                            updateWebBadge(title, message)
                        }
                        sharedPrefs.edit().putString(KEY_LAST_NEWS_ID, latestId).apply()
                    }
                }
            }
            val keys = obj.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                if (key != "news") {
                    val subObj = obj.optJSONObject(key)
                    if (subObj != null) checkNewsRecursively(subObj)
                }
            }
        } catch (e: Exception) { }
    }

    /**
     * التحقق من تغير السعر وإرسال تنبيه - يستخدم المنطق الموحد (عيار 21)
     */
    private fun checkPriceChangeAndNotify(liveData: JSONObject) {
        try {
            val sharedPrefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            if (!sharedPrefs.getBoolean(KEY_NOTIF_ENABLED, true)) return
            
            val gold = liveData.optJSONObject("gold") ?: liveData
            
            // 1. مراقبة الأونصة العالمية
            val ounceVal = gold.opt("ounce") ?: liveData.opt("ounce")
            val newOunce = parseToDouble(ounceVal).toInt()
            val lastOunce = sharedPrefs.getInt(KEY_LAST_OUNCE, 0)
            if (newOunce > 100 && lastOunce != 0 && Math.abs(newOunce - lastOunce) >= 2) {
                sendUrgentNotification("تحديث الذهب عالمياً 🌍", "سعر الأونصة الآن: $newOunce دولار", 7002)
                NotificationHelper.logNotification(this, "تحديث الذهب عالمياً 🌍", "سعر الأونصة الآن: $newOunce دولار")
                sharedPrefs.edit().putInt(KEY_LAST_OUNCE, newOunce).apply()
            } else if (lastOunce == 0 && newOunce > 0) {
                sharedPrefs.edit().putInt(KEY_LAST_OUNCE, newOunce).apply()
            }
            
            // 2. مراقبة عيار 21 (المعادلة الموحدة)
            val newPrice21 = extractPrice21(liveData)
            val lastPrice21 = sharedPrefs.getInt(KEY_LAST_PRICE, 0)
            if (newPrice21 > 0 && lastPrice21 != 0 && Math.abs(newPrice21 - lastPrice21) >= 5) {
                val direction = if (newPrice21 > lastPrice21) "ارتفاع 📈" else "انخفاض 📉"
                sendUrgentNotification("تغير أسعار الذهب 🇪🇬", "سعر عيار 21 أصبح: $newPrice21 ج.م ($direction)", 7001)
                NotificationHelper.logNotification(this, "تغير أسعار الذهب 🇪🇬", "سعر عيار 21 أصبح: $newPrice21 ج.م ($direction)")
                sharedPrefs.edit().putInt(KEY_LAST_PRICE, newPrice21).apply()
            } else if (lastPrice21 == 0 && newPrice21 > 0) {
                sharedPrefs.edit().putInt(KEY_LAST_PRICE, newPrice21).apply()
            }
        } catch (e: Exception) { }
    }

    private fun extractPrice21(liveData: JSONObject): Int {
        try {
            val gold = liveData.optJSONObject("gold") ?: liveData
            
            // محاولة جلب السعر الجاهز
            val k21 = gold.optJSONObject("21k")
            if (k21 != null) {
                val sell = k21.opt("sell")
                if (sell is Number) return sell.toInt()
                // تعديل جراحي: استخدام parseToDouble لضمان التخلص من الكسور العشرية بشكل صحيح (مثل 5856.23 تصبح 5856)
                if (sell is String) return parseToDouble(sell).toInt()
            }
            
            // الحساب بالمعادلة الموحدة كاحتياط لضمان الدقة
            val ounce = parseToDouble(gold.opt("ounce"))
            val saghaUsd = parseToDouble(gold.opt("usd_sell") ?: gold.opt("usd"))
            if (ounce > 0 && saghaUsd > 0) {
                val gram24 = (ounce / 31.1034768) * saghaUsd
                // استخدام toInt للتخلص من الكسور العشرية
                return (gram24 * 21 / 24).toInt()
            }
        } catch (e: Exception) { }
        return 0
    }

    private fun parseToDouble(value: Any?): Double {
        if (value is Number) return value.toDouble()
        if (value is String) return value.replace(Regex("[^0-9.]"), "").toDoubleOrNull() ?: 0.0
        return 0.0
    }

    private fun updateWebBadge(title: String, message: String) {
        val data = JSONObject().apply { put("title", title); put("message", message) }
        webView.post { 
            webView.evaluateJavascript("if(window.onPushNotificationReceived) window.onPushNotificationReceived($data);", null)
            webView.evaluateJavascript("if(window.updateNotificationBadge) window.updateNotificationBadge(true);", null)
        }
    }

    private fun sendUrgentNotification(title: String, message: String, id: Int) {
        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        val intent = Intent(this, MainActivity::class.java).apply { 
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra("open_screen", "notifications") 
        }
        val pendingIntent = PendingIntent.getActivity(this, System.currentTimeMillis().toInt(), intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val notification = NotificationCompat.Builder(this, GoldArrowApp.CHANNEL_ID)
            .setSmallIcon(R.mipmap.ic_launcher).setContentTitle(title).setContentText(message)
            .setAutoCancel(true).setPriority(NotificationCompat.PRIORITY_HIGH).setDefaults(NotificationCompat.DEFAULT_ALL)
            .setContentIntent(pendingIntent).build()
        notificationManager.notify(id, notification)
    }

    inner class WebAppInterface(private val mContext: Context) {
        @JavascriptInterface
        fun getLatestDataEncoded(): String = lastFirebaseDataEncoded ?: ""
        @JavascriptInterface
        fun sendTestNotification() { 
            sendUrgentNotification("تنبيه تجريبي 🔔", "هذا إشعار لاختبار وصول التنبيهات لهاتفك بنجاح.", 9999)
            NotificationHelper.logNotification(mContext, "تنبيه تجريبي 🔔", "هذا إشعار لاختبار وصول التنبيهات لهاتفك بنجاح.")
        }
        @JavascriptInterface
        fun getNotificationHistory(): String = NotificationHelper.getNotifications(mContext)
        @JavascriptInterface
        fun markNotificationsAsRead() {
            NotificationHelper.markAllAsRead(mContext)
            webView.post { webView.evaluateJavascript("if(window.updateNotificationBadge) window.updateNotificationBadge(false);", null) }
        }
        @JavascriptInterface
        fun clearNotificationHistory() {
            NotificationHelper.clearNotifications(mContext)
        }
    }
}
