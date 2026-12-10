# Keep Tauri / WRY WebView & JNI bridge classes intact under R8
-keep class app.tauri.** { *; }
-keep class com.asasdeanjo.fichas.** { *; }
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-dontwarn kotlin.**
-dontwarn kotlinx.**
