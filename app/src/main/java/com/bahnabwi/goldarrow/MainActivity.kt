package com.bahnabwi.goldarrow

import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.webkit.WebViewAssetLoader
import com.google.firebase.database.DataSnapshot
import com.google.firebase.database.DatabaseError
import com.google.firebase.database.FirebaseDatabase
import com.google.firebase.database.ValueEventListener
import org.json.JSONObject

class MainActivity : ComponentActivity() {

    private lateinit var webView: WebView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this)
        val settings = webView.settings

        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        settings.cacheMode = WebSettings.LOAD_DEFAULT

        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(
                view: WebView,
                request: WebResourceRequest
            ): WebResourceResponse? {
                return assetLoader.shouldInterceptRequest(request.url)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                // بدء الاستماع للبيانات فور اكتمال تحميل الصفحة
                startFirebaseListener()
            }
        }

        webView.loadUrl("https://appassets.androidplatform.net/assets/index.html")
        setContentView(webView)
    }

    private fun startFirebaseListener() {
        val database = FirebaseDatabase.getInstance()
        // الاستماع للمسار الرئيسي للبيانات (يمكنك تغييره لمسار محدد مثل "live_data")
        val ref = database.getReference("/")

        ref.addValueEventListener(object : ValueEventListener {
            override fun onDataChange(snapshot: DataSnapshot) {
                try {
                    val data = snapshot.value
                    if (data != null) {
                        // تحويل البيانات لـ JSON وإرسالها للـ JavaScript
                        val jsonStr = JSONObject(data as Map<*, *>).toString()
                        webView.post {
                            webView.evaluateJavascript("if(window.onFirebaseDataUpdate) window.onFirebaseDataUpdate($jsonStr);", null)
                        }
                        Log.d("FirebaseData", "Data sent to JS: $jsonStr")
                    }
                } catch (e: Exception) {
                    Log.e("FirebaseData", "Error processing data", e)
                }
            }

            override fun onCancelled(error: DatabaseError) {
                Log.e("FirebaseData", "Database error: ${error.message}")
            }
        })
    }
}
