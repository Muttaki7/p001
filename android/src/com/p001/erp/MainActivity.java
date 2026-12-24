package com.p001.erp;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.EditText;

/** A thin shell around the ERP web app. It asks once for the server address. */
public class MainActivity extends Activity {
    private WebView web;
    private String server;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        setContentView(web);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String target) {
                Uri url = Uri.parse(target);
                Uri home = Uri.parse(server);
                if (home.getScheme().equals(url.getScheme()) && home.getAuthority().equals(url.getAuthority())) {
                    return false;
                }
                startActivity(new Intent(Intent.ACTION_VIEW, url));
                return true;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    askForServer("Could not reach the server. Check the address.");
                }
            }
        });
        // CSV export opens in the phone's browser, where you sign in once.
        web.setDownloadListener(new android.webkit.DownloadListener() {
            @Override
            public void onDownloadStart(String url, String agent, String disposition, String type, long length) {
                startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
            }
        });
        server = preferences().getString("server", null);
        if (server == null) {
            askForServer("Enter your ERP server address");
        } else {
            web.loadUrl(server);
        }
    }

    private SharedPreferences preferences() {
        return getSharedPreferences("erp", MODE_PRIVATE);
    }

    /** HTTPS everywhere; plain HTTP only for private network addresses used in testing. */
    static boolean allowed(String address) {
        Uri uri = Uri.parse(address);
        String host = uri.getHost();
        if (host == null) {
            return false;
        }
        if ("https".equals(uri.getScheme())) {
            return true;
        }
        return "http".equals(uri.getScheme())
                && (host.equals("localhost")
                || host.matches("(10\\.\\d+|192\\.168|172\\.(1[6-9]|2\\d|3[01]))\\.\\d+\\.\\d+"));
    }

    private void askForServer(String title) {
        final EditText input = new EditText(this);
        input.setInputType(InputType.TYPE_TEXT_VARIATION_URI);
        input.setHint("https://erp.example.com");
        if (server != null) {
            input.setText(server);
        }
        new AlertDialog.Builder(this)
                .setTitle(title)
                .setView(input)
                .setCancelable(false)
                .setPositiveButton("Connect", new DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(DialogInterface dialog, int which) {
                        String address = input.getText().toString().trim();
                        if (!allowed(address)) {
                            askForServer("Use an https:// address");
                            return;
                        }
                        server = address;
                        preferences().edit().putString("server", address).apply();
                        web.loadUrl(address);
                    }
                })
                .show();
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) {
            web.goBack();
        } else {
            super.onBackPressed();
        }
    }
}
