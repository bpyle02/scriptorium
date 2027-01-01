package app.scriptorium.update;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.view.View;
import android.view.Window;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "ScriptoriumUpdate")
public class ScriptoriumUpdatePlugin extends Plugin {
    private static final String RELEASE_URL = "https://api.github.com/repos/bpyle02/scriptorium/releases/latest";
    private static final String APK_NAME = "Scriptorium-android.apk";
    private int safeTop;
    private int safeRight;
    private int safeBottom;
    private int safeLeft;
    private boolean lightBars = true;

    @Override
    public void load() {
        Activity activity = getActivity();
        if (activity == null) return;
        Window window = activity.getWindow();
        WindowCompat.setDecorFitsSystemWindows(window, false);
        paintBars(window, true);
        View content = activity.findViewById(android.R.id.content);
        if (content == null) return;
        ViewCompat.setOnApplyWindowInsetsListener(content, (view, windowInsets) -> {
            androidx.core.graphics.Insets bars = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout()
            );
            androidx.core.graphics.Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            float density = view.getResources().getDisplayMetrics().density;
            if (density <= 0f) density = 1f;
            safeTop = Math.round(bars.top / density);
            safeLeft = Math.round(bars.left / density);
            safeRight = Math.round(bars.right / density);
            safeBottom = Math.round(Math.max(bars.bottom, ime.bottom) / density);
            publishInsets();
            return WindowInsetsCompat.CONSUMED;
        });
        content.post(() -> ViewCompat.requestApplyInsets(content));
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        Activity activity = getActivity();
        if (activity == null) return;
        paintBars(activity.getWindow(), lightBars);
        View content = activity.findViewById(android.R.id.content);
        if (content != null) ViewCompat.requestApplyInsets(content);
    }

    @PluginMethod
    public void getInsets(PluginCall call) {
        call.resolve(insetsObject());
    }

    @PluginMethod
    public void setBars(PluginCall call) {
        boolean light = Boolean.TRUE.equals(call.getBoolean("light", true));
        lightBars = light;
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("The screen is not ready.");
            return;
        }
        activity.runOnUiThread(() -> {
            paintBars(activity.getWindow(), light);
            call.resolve();
        });
    }

    @PluginMethod
    public void currentVersion(PluginCall call) {
        try {
            PackageInfo info = getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0);
            long code = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            JSObject ret = new JSObject();
            ret.put("version", info.versionName == null ? "" : info.versionName);
            ret.put("build", String.valueOf(code));
            call.resolve(ret);
        } catch (Exception error) {
            call.reject("This copy did not report a version.");
        }
    }

    @PluginMethod
    public void latestRelease(PluginCall call) {
        try {
            String body = readHttps(RELEASE_URL);
            JSONObject root = new JSONObject(body);
            String version = root.optString("tag_name", "");
            String url = "";
            JSONArray assets = root.optJSONArray("assets");
            if (assets != null) {
                for (int i = 0; i < assets.length(); i++) {
                    JSONObject asset = assets.getJSONObject(i);
                    if (APK_NAME.equals(asset.optString("name"))) url = asset.optString("browser_download_url", "");
                }
            }
            if (version.isEmpty() || !allowedRelease(url)) {
                call.reject("No Android update was published.");
                return;
            }
            JSObject ret = new JSObject();
            ret.put("version", version);
            ret.put("url", url);
            call.resolve(ret);
        } catch (Exception error) {
            String detail = error.getMessage();
            call.reject(detail == null || detail.trim().isEmpty() ? "Could not reach the update list." : detail);
        }
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String url = call.getString("url", "");
        if (!allowedRelease(url)) {
            call.reject("The update address was not recognized.");
            return;
        }
        Activity activity = getActivity();
        if (activity == null) {
            call.reject("The screen is not ready.");
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !activity.getPackageManager().canRequestPackageInstalls()) {
            Intent settingsIntent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + activity.getPackageName())
            );
            settingsIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.runOnUiThread(() -> activity.startActivity(settingsIntent));
            call.reject("permission");
            return;
        }
        try {
            File apk = new File(activity.getCacheDir(), "scriptorium-update.apk");
            if (apk.exists() && !apk.delete()) {
                call.reject("The previous update file is still in use.");
                return;
            }
            download(url, apk);
            Uri uri = FileProvider.getUriForFile(activity, activity.getPackageName() + ".fileprovider", apk);
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(uri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            activity.runOnUiThread(() -> activity.startActivity(install));
            call.resolve();
        } catch (Exception error) {
            call.reject(error.getMessage() == null ? "The update could not be installed." : error.getMessage());
        }
    }

    private void paintBars(Window window, boolean light) {
        window.setStatusBarColor(Color.TRANSPARENT);
        window.setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 29) {
            window.setStatusBarContrastEnforced(false);
            window.setNavigationBarContrastEnforced(false);
        }
        WindowInsetsControllerCompat controller = new WindowInsetsControllerCompat(window, window.getDecorView());
        controller.setAppearanceLightStatusBars(light);
        controller.setAppearanceLightNavigationBars(light);
    }

    private void publishInsets() {
        notifyListeners("insets", insetsObject());
        if (getBridge() == null || getBridge().getWebView() == null) return;
        WebView webView = getBridge().getWebView();
        String js =
            "document.documentElement.style.setProperty('--safe-top','" +
            safeTop +
            "px');" +
            "document.documentElement.style.setProperty('--safe-right','" +
            safeRight +
            "px');" +
            "document.documentElement.style.setProperty('--safe-bottom','" +
            safeBottom +
            "px');" +
            "document.documentElement.style.setProperty('--safe-left','" +
            safeLeft +
            "px');";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    private JSObject insetsObject() {
        JSObject data = new JSObject();
        data.put("top", safeTop);
        data.put("right", safeRight);
        data.put("bottom", safeBottom);
        data.put("left", safeLeft);
        return data;
    }

    private void download(String url, File apk) throws Exception {
        HttpURLConnection connection = open(url);
        try {
            int length = connection.getContentLength();
            try (InputStream input = connection.getInputStream(); FileOutputStream output = new FileOutputStream(apk)) {
                byte[] buffer = new byte[16384];
                int read;
                long total = 0;
                int lastPercent = -1;
                while ((read = input.read(buffer)) != -1) {
                    output.write(buffer, 0, read);
                    total += read;
                    if (length > 0) {
                        int percent = (int) Math.min(100, (total * 100) / length);
                        if (percent != lastPercent) {
                            lastPercent = percent;
                            JSObject event = new JSObject();
                            event.put("percent", percent);
                            notifyListeners("progress", event);
                        }
                    }
                }
            }
        } finally {
            connection.disconnect();
        }
    }

    private HttpURLConnection open(String url) throws Exception {
        return open(url, false);
    }

    private HttpURLConnection open(String url, boolean api) throws Exception {
        String current = url;
        for (int hop = 0; hop < 5; hop++) {
            if (!allowedHost(current, api)) throw new IllegalStateException("The update file is not on a trusted address.");
            HttpURLConnection connection = (HttpURLConnection) new URL(current).openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(20000);
            connection.setReadTimeout(180000);
            connection.setRequestProperty("User-Agent", "Scriptorium");
            connection.setRequestProperty("Accept", api ? "application/vnd.github+json" : "application/octet-stream");
            int status = connection.getResponseCode();
            if (status >= 300 && status < 400) {
                String next = connection.getHeaderField("Location");
                connection.disconnect();
                if (next == null) throw new IllegalStateException("The update file moved without a new address.");
                current = new URL(new URL(current), next).toString();
                continue;
            }
            if (status != 200) {
                connection.disconnect();
                throw new IllegalStateException("The update file could not be downloaded.");
            }
            return connection;
        }
        throw new IllegalStateException("The update file could not be downloaded.");
    }

    private String readHttps(String url) throws Exception {
        HttpURLConnection connection = open(url, true);
        try (InputStream input = connection.getInputStream(); ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int read;
            while ((read = input.read(buffer)) != -1) output.write(buffer, 0, read);
            return output.toString("UTF-8");
        } finally {
            connection.disconnect();
        }
    }

    private boolean allowedRelease(String url) {
        if (url == null || !url.startsWith("https://github.com/bpyle02/scriptorium/releases/")) return false;
        return allowedHost(url, false);
    }

    private boolean allowedHost(String url, boolean api) {
        try {
            URL parsed = new URL(url);
            if (!"https".equals(parsed.getProtocol())) return false;
            String host = parsed.getHost();
            if ("api.github.com".equals(host)) return api;
            return (
                "github.com".equals(host) ||
                "objects.githubusercontent.com".equals(host) ||
                "release-assets.githubusercontent.com".equals(host) ||
                "github-releases.githubusercontent.com".equals(host)
            );
        } catch (Exception error) {
            return false;
        }
    }
}
