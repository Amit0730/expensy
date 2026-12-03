package com.expensy.app;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import android.accounts.AccountManager;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.ActivityCallback;
import android.content.Context;
import android.os.Build;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;

public class MainActivity extends BridgeActivity {

    @CapacitorPlugin(name = "AppIconPlugin")
    public static class AppIconPlugin extends Plugin {
        @PluginMethod
        public void setIcon(PluginCall call) {
            String iconName = call.getString("name");
            JSObject ret = new JSObject();
            ret.put("icon", iconName != null && iconName.equalsIgnoreCase("premium") ? "premium" : "standard");
            ret.put("changed", false);
            call.resolve(ret);
        }

        @PluginMethod
        public void getIcon(PluginCall call) {
            try {
                PackageManager pm = getContext().getPackageManager();
                String packageName = getContext().getPackageName();

                ComponentName premiumComp = new ComponentName(getContext(), packageName + ".PremiumLauncher");
                int premiumState = pm.getComponentEnabledSetting(premiumComp);

                String currentIcon = (premiumState == PackageManager.COMPONENT_ENABLED_STATE_ENABLED) ? "premium" : "standard";
                JSObject ret = new JSObject();
                ret.put("icon", currentIcon);
                call.resolve(ret);
            } catch (Exception e) {
                call.reject("Failed to get app icon: " + e.getMessage());
            }
        }
    }

    @CapacitorPlugin(name = "NativeGoogleAuthPlugin")
    public static class NativeGoogleAuthPlugin extends Plugin {
        private static final String WEB_CLIENT_ID = "792071537792-1q1g215abjk2d8kiqgud87ca95fq1bld.apps.googleusercontent.com";
        private com.google.android.gms.auth.api.signin.GoogleSignInClient mGoogleSignInClient;
        private boolean isAuthInProgress = false;

        private synchronized com.google.android.gms.auth.api.signin.GoogleSignInClient getGoogleClient() {
            if (mGoogleSignInClient == null) {
                String webClientId = WEB_CLIENT_ID;
                try {
                    int resId = getContext().getResources().getIdentifier("default_web_client_id", "string", getContext().getPackageName());
                    if (resId != 0) {
                        String resWebClientId = getContext().getString(resId);
                        if (resWebClientId != null && !resWebClientId.isEmpty()) {
                            webClientId = resWebClientId;
                        }
                    }
                } catch (Exception ignored) {}

                android.util.Log.d("GOOGLE_AUTH", "Initializing GoogleSignInClient with Web Client ID: " + webClientId);

                com.google.android.gms.auth.api.signin.GoogleSignInOptions gso = 
                    new com.google.android.gms.auth.api.signin.GoogleSignInOptions.Builder(com.google.android.gms.auth.api.signin.GoogleSignInOptions.DEFAULT_SIGN_IN)
                        .requestIdToken(webClientId)
                        .requestEmail()
                        .requestProfile()
                        .build();
                mGoogleSignInClient = com.google.android.gms.auth.api.signin.GoogleSignIn.getClient(getActivity(), gso);
            }
            return mGoogleSignInClient;
        }

        @PluginMethod
        public void signIn(PluginCall call) {
            if (isAuthInProgress) {
                call.reject("AUTH_IN_PROGRESS", "Google Sign-In is already in progress");
                return;
            }
            isAuthInProgress = true;

            getActivity().runOnUiThread(() -> {
                try {
                    com.google.android.gms.auth.api.signin.GoogleSignInClient client = getGoogleClient();

                    // Sign out first so the user gets the native account chooser sheet
                    client.signOut().addOnCompleteListener(getActivity(), task -> {
                        try {
                            Intent signInIntent = client.getSignInIntent();
                            startActivityForResult(call, signInIntent, "googleSignInResult");
                        } catch (Exception launchEx) {
                            isAuthInProgress = false;
                            call.reject("GOOGLE_SIGN_IN_ERROR", "Failed to launch Google account picker: " + launchEx.getMessage());
                        }
                    });
                } catch (Exception e) {
                    isAuthInProgress = false;
                    call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In initialization failed: " + e.getMessage());
                }
            });
        }

        @PluginMethod
        public void signOut(PluginCall call) {
            isAuthInProgress = false;
            getActivity().runOnUiThread(() -> {
                try {
                    com.google.android.gms.auth.api.signin.GoogleSignInClient client = getGoogleClient();
                    client.signOut().addOnCompleteListener(getActivity(), task -> {
                        JSObject ret = new JSObject();
                        ret.put("success", true);
                        call.resolve(ret);
                    });
                } catch (Exception e) {
                    JSObject ret = new JSObject();
                    ret.put("success", true);
                    call.resolve(ret);
                }
            });
        }

        @ActivityCallback
        private void googleSignInResult(PluginCall call, ActivityResult result) {
            isAuthInProgress = false;
            if (call == null) return;

            Intent data = result != null ? result.getData() : null;

            // If there is no intent data at all and result was cancelled, user truly pressed back or tapped outside
            if (data == null && result != null && result.getResultCode() == android.app.Activity.RESULT_CANCELED) {
                android.util.Log.w("GOOGLE_AUTH", "Google Sign-In dismissed without intent data");
                call.reject("SIGN_IN_CANCELLED", "User cancelled Google Sign-In");
                return;
            }

            if (data == null) {
                android.util.Log.e("GOOGLE_AUTH", "Google Sign-In returned null intent data");
                call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In returned no result data");
                return;
            }

            try {
                com.google.android.gms.tasks.Task<com.google.android.gms.auth.api.signin.GoogleSignInAccount> task = 
                    com.google.android.gms.auth.api.signin.GoogleSignIn.getSignedInAccountFromIntent(data);
                com.google.android.gms.auth.api.signin.GoogleSignInAccount account = 
                    task.getResult(com.google.android.gms.common.api.ApiException.class);

                if (account != null) {
                    String idToken = account.getIdToken();
                    android.util.Log.d("GOOGLE_AUTH", "Native Google account selected: " + account.getEmail() + " (hasIdToken: " + (idToken != null && !idToken.isEmpty()) + ")");
                    JSObject ret = new JSObject();
                    ret.put("idToken", idToken != null ? idToken : "");
                    ret.put("email", account.getEmail() != null ? account.getEmail() : "");
                    ret.put("name", account.getDisplayName() != null ? account.getDisplayName() : "");
                    ret.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
                    ret.put("photoURL", account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : "");
                    ret.put("serverAuthCode", account.getServerAuthCode() != null ? account.getServerAuthCode() : "");
                    call.resolve(ret);
                    return;
                }
            } catch (com.google.android.gms.common.api.ApiException e) {
                int statusCode = e.getStatusCode();
                android.util.Log.e("GOOGLE_AUTH", "Google Sign-In ApiException status code: " + statusCode, e);
                if (statusCode == 12501 || statusCode == 16 || statusCode == com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes.SIGN_IN_CANCELLED) {
                    call.reject("SIGN_IN_CANCELLED", "User cancelled Google Sign-In");
                    return;
                } else if (statusCode == 7 || statusCode == com.google.android.gms.auth.api.signin.GoogleSignInStatusCodes.NETWORK_ERROR) {
                    call.reject("NETWORK_ERROR", "No internet connection. Please check your connection and try again.");
                    return;
                } else if (statusCode == 10 || statusCode == com.google.android.gms.common.api.CommonStatusCodes.DEVELOPER_ERROR) {
                    call.reject("DEVELOPER_ERROR", "Google Sign-In configuration mismatch (Error 10: Check SHA-1/OAuth Client in Firebase)");
                    return;
                } else if (statusCode == 12500) {
                    call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In failed (Status 12500: Check Google Play Services & OAuth Web Client ID)");
                    return;
                }
                call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In failed (Status code: " + statusCode + ")");
                return;
            } catch (Exception e) {
                android.util.Log.e("GOOGLE_AUTH", "Google Sign-In general failure: " + e.getMessage(), e);
                call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In failed: " + e.getMessage());
                return;
            }

            if (result != null && result.getResultCode() == android.app.Activity.RESULT_CANCELED) {
                call.reject("SIGN_IN_CANCELLED", "User cancelled Google Sign-In");
            } else {
                call.reject("GOOGLE_SIGN_IN_ERROR", "Google Sign-In returned empty account data");
            }
        }
    }

    @CapacitorPlugin(name = "NativeOcrPlugin")
    public static class NativeOcrPlugin extends Plugin {
        @PluginMethod
        public void recognizeReceipt(PluginCall call) {
            String base64Image = call.getString("base64");
            if (base64Image == null || base64Image.isEmpty()) {
                call.reject("Image data is required");
                return;
            }

            try {
                if (base64Image.contains(",")) {
                    base64Image = base64Image.substring(base64Image.indexOf(",") + 1);
                }
                byte[] decodedBytes = android.util.Base64.decode(base64Image, android.util.Base64.DEFAULT);
                android.graphics.Bitmap bitmap = android.graphics.BitmapFactory.decodeByteArray(decodedBytes, 0, decodedBytes.length);
                if (bitmap == null) {
                    call.reject("Failed to decode image bitmap");
                    return;
                }

                com.google.mlkit.vision.common.InputImage image = com.google.mlkit.vision.common.InputImage.fromBitmap(bitmap, 0);
                com.google.mlkit.vision.text.TextRecognizer recognizer = com.google.mlkit.vision.text.TextRecognition.getClient(
                    com.google.mlkit.vision.text.latin.TextRecognizerOptions.DEFAULT_OPTIONS
                );

                recognizer.process(image)
                    .addOnSuccessListener(visionText -> {
                        JSObject ret = new JSObject();
                        ret.put("text", visionText.getText());
                        com.getcapacitor.JSArray linesArray = new com.getcapacitor.JSArray();
                        com.getcapacitor.JSArray spatialLinesArray = new com.getcapacitor.JSArray();

                        for (com.google.mlkit.vision.text.Text.TextBlock block : visionText.getTextBlocks()) {
                            for (com.google.mlkit.vision.text.Text.Line line : block.getLines()) {
                                String lineText = line.getText();
                                linesArray.put(lineText);

                                JSObject lineObj = new JSObject();
                                lineObj.put("text", lineText);
                                android.graphics.Rect box = line.getBoundingBox();
                                if (box != null) {
                                    lineObj.put("left", box.left);
                                    lineObj.put("top", box.top);
                                    lineObj.put("right", box.right);
                                    lineObj.put("bottom", box.bottom);
                                    lineObj.put("width", box.width());
                                    lineObj.put("height", box.height());
                                }
                                spatialLinesArray.put(lineObj);
                            }
                        }
                        ret.put("lines", linesArray);
                        ret.put("spatialLines", spatialLinesArray);
                        call.resolve(ret);
                    })
                    .addOnFailureListener(e -> {
                        call.reject("OCR recognition failed: " + e.getMessage());
                    });
            } catch (Exception e) {
                call.reject("OCR error: " + e.getMessage());
            }
        }
    }

    @CapacitorPlugin(name = "NativeHapticsPlugin")
    public static class NativeHapticsPlugin extends Plugin {
        private Vibrator getVibrator() {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager vm = (VibratorManager) getContext().getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    if (vm != null) return vm.getDefaultVibrator();
                }
                return (Vibrator) getContext().getSystemService(Context.VIBRATOR_SERVICE);
            } catch (Exception e) {
                return null;
            }
        }

        @PluginMethod
        public void performHaptic(PluginCall call) {
            String type = call.getString("type", "LIGHT");
            Vibrator vibrator = getVibrator();

            // 1. Run on UI Thread: Always trigger View performHapticFeedback with FLAG_IGNORE_GLOBAL_SETTING
            try {
                if (getActivity() != null) {
                    getActivity().runOnUiThread(() -> {
                        try {
                            android.view.View decorView = getActivity().getWindow().getDecorView();
                            if (decorView != null) {
                                int feedbackConstant = android.view.HapticFeedbackConstants.KEYBOARD_TAP;
                                if ("HEAVY".equals(type) || "ERROR".equals(type)) {
                                    feedbackConstant = android.view.HapticFeedbackConstants.LONG_PRESS;
                                } else if ("MEDIUM".equals(type) || "SUCCESS".equals(type) || "WARNING".equals(type)) {
                                    feedbackConstant = android.view.HapticFeedbackConstants.VIRTUAL_KEY;
                                }
                                decorView.performHapticFeedback(
                                    feedbackConstant,
                                    android.view.HapticFeedbackConstants.FLAG_IGNORE_GLOBAL_SETTING | android.view.HapticFeedbackConstants.FLAG_IGNORE_VIEW_SETTING
                                );
                            }
                        } catch (Exception ignored) {}
                    });
                }
            } catch (Exception ignored) {}

            if (vibrator == null || !vibrator.hasVibrator()) {
                call.resolve();
                return;
            }

            try {
                android.media.AudioAttributes audioAttributes = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                    audioAttributes = new android.media.AudioAttributes.Builder()
                        .setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .setUsage(android.media.AudioAttributes.USAGE_ASSISTANCE_SONIFICATION)
                        .build();
                }

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    // Android 10+ (API 29+) Native Linear Resonant Actuator Haptic Engine
                    VibrationEffect effect = null;
                    switch (type) {
                        case "LIGHT":
                        case "SELECTION":
                            effect = VibrationEffect.createPredefined(VibrationEffect.EFFECT_TICK);
                            break;
                        case "MEDIUM":
                            effect = VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK);
                            break;
                        case "HEAVY":
                            effect = VibrationEffect.createPredefined(VibrationEffect.EFFECT_HEAVY_CLICK);
                            break;
                        case "SUCCESS":
                            effect = VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK);
                            break;
                        case "WARNING":
                            effect = VibrationEffect.createWaveform(new long[]{0, 25, 45, 25}, -1);
                            break;
                        case "ERROR":
                            effect = VibrationEffect.createWaveform(new long[]{0, 35, 40, 35}, -1);
                            break;
                        default:
                            effect = VibrationEffect.createPredefined(VibrationEffect.EFFECT_CLICK);
                            break;
                    }
                    if (effect != null) {
                        if (audioAttributes != null) {
                            vibrator.vibrate(effect, audioAttributes);
                        } else {
                            vibrator.vibrate(effect);
                        }
                    }
                } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    // Android 8.0 - 9.0 (API 26-28)
                    int duration = 20;
                    int amplitude = VibrationEffect.DEFAULT_AMPLITUDE;
                    switch (type) {
                        case "LIGHT":
                        case "SELECTION":
                            duration = 12;
                            amplitude = 130;
                            break;
                        case "MEDIUM":
                            duration = 22;
                            amplitude = 190;
                            break;
                        case "HEAVY":
                            duration = 38;
                            amplitude = 255;
                            break;
                        case "SUCCESS":
                            duration = 24;
                            break;
                        case "WARNING":
                            duration = 28;
                            break;
                        case "ERROR":
                            duration = 40;
                            break;
                        default:
                            duration = 20;
                            break;
                    }
                    VibrationEffect effect = vibrator.hasAmplitudeControl()
                        ? VibrationEffect.createOneShot(duration, amplitude)
                        : VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE);
                    if (audioAttributes != null) {
                        vibrator.vibrate(effect, audioAttributes);
                    } else {
                        vibrator.vibrate(effect);
                    }
                } else {
                    int duration = 15;
                    if ("HEAVY".equals(type) || "ERROR".equals(type)) duration = 35;
                    else if ("MEDIUM".equals(type) || "WARNING".equals(type)) duration = 22;
                    else if ("LIGHT".equals(type) || "SELECTION".equals(type)) duration = 12;
                    vibrator.vibrate(duration);
                }
            } catch (Exception e) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createOneShot(20, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        vibrator.vibrate(20);
                    }
                } catch (Exception ignored) {}
            }
            call.resolve();
        }

        @PluginMethod
        public void vibrate(PluginCall call) {
            int duration = call.getInt("duration", 20);
            Vibrator vibrator = getVibrator();
            if (vibrator != null && vibrator.hasVibrator()) {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createOneShot(duration, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        vibrator.vibrate(duration);
                    }
                } catch (Exception ignored) {}
            }
            call.resolve();
        }
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(AppIconPlugin.class);
        registerPlugin(NativeGoogleAuthPlugin.class);
        registerPlugin(NativeOcrPlugin.class);
        registerPlugin(NativeHapticsPlugin.class);
        registerPlugin(TransactionTrackerPlugin.class);
        registerPlugin(com.capacitorjs.plugins.haptics.HapticsPlugin.class);
        super.onCreate(savedInstanceState);


        // Override WebViewClient with one that extends Capacitor's own BridgeWebViewClient
        // so all Capacitor JS bridge injection continues to work, while also intercepting
        // UPI intent URLs for Razorpay payments.
        bridge.setWebViewClient(new UpiWebViewClient(bridge));

        // Configure WebView settings & User-Agent for Razorpay Standard Checkout & UPI compatibility:
        WebView webView = bridge.getWebView();
        if (webView != null) {
            android.webkit.WebSettings settings = webView.getSettings();
            settings.setJavaScriptEnabled(true);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setAllowFileAccess(true);
            settings.setAllowContentAccess(true);
            settings.setJavaScriptCanOpenWindowsAutomatically(true);

            String defaultUA = settings.getUserAgentString();
            if (defaultUA != null) {
                // Strip WebView identifiers ("; wv" and "Version/4.0") so Razorpay Checkout
                // recognizes the environment as standard Chrome Mobile and enables full UPI Intent flows.
                String newUserAgent = defaultUA
                    .replaceAll(";\\s*wv", "")
                    .replaceAll("Version/\\d+\\.\\d+\\s*", "");
                settings.setUserAgentString(newUserAgent);
            }
        }
    }
}

/**
 * Custom WebViewClient that extends Capacitor's BridgeWebViewClient.
 * This preserves all Capacitor bridge functionality (JS injection, navigation)
 * while adding interception for UPI deep-link URLs so Razorpay can launch
 * Google Pay, PhonePe, Paytm, BHIM, Cred, etc. via Android Intent.
 */
class UpiWebViewClient extends BridgeWebViewClient {

    public UpiWebViewClient(Bridge bridge) {
        super(bridge);
    }

    private boolean handleUrl(WebView view, Uri uri) {
        if (uri == null) return false;
        String url = uri.toString();
        String scheme = uri.getScheme();

        // 1. Handle direct UPI app schemes: upi://, tez://, phonepe://, paytmmp://, credpay://, bhim://, etc.
        if (scheme != null && (
            scheme.equalsIgnoreCase("upi") ||
            scheme.equalsIgnoreCase("tez") ||
            scheme.equalsIgnoreCase("phonepe") ||
            scheme.equalsIgnoreCase("paytmmp") ||
            scheme.equalsIgnoreCase("credpay") ||
            scheme.equalsIgnoreCase("bhim") ||
            scheme.equalsIgnoreCase("cred") ||
            scheme.equalsIgnoreCase("mobikwik") ||
            scheme.equalsIgnoreCase("paytm") ||
            scheme.equalsIgnoreCase("gpay") ||
            scheme.equalsIgnoreCase("amazonpay") ||
            scheme.equalsIgnoreCase("whatsapp")
        )) {
            try {
                Intent intent = new Intent(Intent.ACTION_VIEW, uri);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                view.getContext().startActivity(intent);
                return true;
            } catch (ActivityNotFoundException e) {
                // UPI app not found or cannot handle URL
                return false;
            } catch (Exception e) {
                return false;
            }
        }

        // 2. Handle intent:// scheme URLs (standard Razorpay UPI Intent wrapper)
        if (url.startsWith("intent://") || url.startsWith("intent:")) {
            try {
                Intent intent = Intent.parseUri(url, Intent.URI_INTENT_SCHEME);
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                
                if (intent.resolveActivity(view.getContext().getPackageManager()) != null) {
                    view.getContext().startActivity(intent);
                    return true;
                }

                // Fallback URL if target app is not installed
                String fallbackUrl = intent.getStringExtra("browser_fallback_url");
                if (fallbackUrl != null && !fallbackUrl.isEmpty()) {
                    view.loadUrl(fallbackUrl);
                    return true;
                }

                // Check if package name is available to open in Play Store
                String packageName = intent.getPackage();
                if (packageName != null && !packageName.isEmpty()) {
                    try {
                        Intent marketIntent = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + packageName));
                        marketIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        view.getContext().startActivity(marketIntent);
                        return true;
                    } catch (Exception ignored) {}
                }
                return false;
            } catch (Exception e) {
                return false;
            }
        }

        return false;
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        if (request != null && request.getUrl() != null) {
            if (handleUrl(view, request.getUrl())) {
                return true;
            }
        }
        return super.shouldOverrideUrlLoading(view, request);
    }

    @Override
    public boolean shouldOverrideUrlLoading(WebView view, String url) {
        if (url != null) {
            try {
                Uri uri = Uri.parse(url);
                if (handleUrl(view, uri)) {
                    return true;
                }
            } catch (Exception ignored) {}
        }
        return super.shouldOverrideUrlLoading(view, url);
    }
}
