# Add project specific ProGuard rules here.

# AdMob - منع حذف مكتبة إعلانات جوجل
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.ads.** { *; }

# Firebase - منع حذف مكتبات فايربيز والتحليلات
-keep class com.google.firebase.** { *; }
-keepattributes Signature
-keepclassmembers class com.google.firebase.database.DataSnapshot {
    public *** getValue(...);
}

# Coroutines - ضروري لعمل الـ Worker و Firebase Tasks
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}
-keepclassmembers class kotlinx.coroutines.android.HandlerContext {
    private final android.os.Handler handler;
}

# WebView & JavaScript - ضروري لعمل واجهة التطبيق
-keepattributes JavascriptInterface
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}

# الحفاظ على كلاسات تطبيقك من الحذف (خاصة الـ Interface والـ Models)
-keep class com.bahnabwi.goldarrow.** { *; }

# حل تعارضات الـ Manifest ومنع التحذيرات أثناء بناء التطبيق
-dontwarn android.adservices.**
-dontwarn com.google.android.gms.ads.**
-dontwarn com.google.firebase.**

# الحفاظ على أرقام السطور لتسهيل تتبع الأخطاء في سجلات Google Play Console
-keepattributes SourceFile,LineNumberTable
