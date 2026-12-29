package fr.foodjubi.prismnexus.offline;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.*;
import android.net.Uri;
import android.graphics.Color;
import android.media.AudioManager;
import android.media.AudioFocusRequest;
import android.media.AudioAttributes;
import android.content.Context;
import android.os.Build;
import android.content.res.AssetManager;
import android.view.View;
import java.io.*;
import java.util.*;

public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;
    private boolean resumed=false,focused=false,audioFocused=false;
    private AudioManager audioManager;
    private AudioFocusRequest audioRequest;
    private final AudioManager.OnAudioFocusChangeListener audioListener=(change)->{audioFocused=change==AudioManager.AUDIOFOCUS_GAIN;if(web!=null)web.post(()->syncForeground());};
    private void syncForeground(){if(web==null)return;boolean active=resumed&&focused&&audioFocused;web.evaluateJavascript("window.dispatchEvent(new CustomEvent('prism:foreground',{detail:"+active+"}));",null);}
    private void acquireAudio(){if(audioManager==null)return;if(Build.VERSION.SDK_INT>=26){audioRequest=new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build()).setOnAudioFocusChangeListener(audioListener).setWillPauseWhenDucked(true).build();audioFocused=audioManager.requestAudioFocus(audioRequest)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;}else audioFocused=audioManager.requestAudioFocus(audioListener,AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;}
    private void releaseAudio(){if(audioManager!=null){if(Build.VERSION.SDK_INT>=26&&audioRequest!=null)audioManager.abandonAudioFocusRequest(audioRequest);else audioManager.abandonAudioFocus(audioListener);}audioFocused=false;}
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(244,243,241));
        if(Build.VERSION.SDK_INT>=23)getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        audioManager=(AudioManager)getSystemService(Context.AUDIO_SERVICE);
        getWindow().setNavigationBarColor(Color.rgb(244,243,241));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(244,243,241));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setSupportMultipleWindows(false);
        WebView.setWebContentsDebuggingEnabled(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView w,String url){syncForeground();}
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest req) {
                return !local(req.getUrl());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest req) {
                if (!local(req.getUrl()) || !"GET".equals(req.getMethod())) return error(403,"Forbidden");
                String path=req.getUrl().getPath();
                if(path==null||path.contains("..")||path.contains("\\"))return error(403,"Forbidden");
                path=path.startsWith("/")?path.substring(1):path;
                if(path.isEmpty())path="index.html";
                // SPA navigation fallback; asset requests never receive an HTML substitute.
                try {return asset(path,req.getRequestHeaders().get("Range"));}
                catch(IOException missing) {
                    if(req.isForMainFrame()) {
                        try {return asset("index.html",null);}
                        catch(IOException e){return error(404,"Not Found");}
                    } else return error(404,"Not Found");
                }
            }
        });
        setContentView(web);
        if(state==null||web.restoreState(state)==null)web.loadUrl("https://"+HOST+"/");
    }
    private static boolean local(Uri u){return "https".equals(u.getScheme())&&HOST.equals(u.getHost());}
    private WebResourceResponse asset(String path,String range) throws IOException {
        String mime=mime(path);InputStream stream=getAssets().open("web/"+path,AssetManager.ACCESS_STREAMING);
        if(range!=null&&range.startsWith("bytes=")&&mime.startsWith("audio/")){
            ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buffer=new byte[16384];int n;
            while((n=stream.read(buffer))>=0)out.write(buffer,0,n);stream.close();
            byte[] data=out.toByteArray();String[] parts=range.substring(6).split("-",2);
            try{
                int start=Integer.parseInt(parts[0]),end=parts.length<2||parts[1].isEmpty()?data.length-1:Math.min(data.length-1,Integer.parseInt(parts[1]));
                if(start<0||start>end)return error(416,"Range Not Satisfiable");
                Map<String,String> headers=new HashMap<>();headers.put("Accept-Ranges","bytes");headers.put("Content-Range","bytes "+start+"-"+end+"/"+data.length);headers.put("Content-Length",Integer.toString(end-start+1));
                return new WebResourceResponse(mime,null,206,"Partial Content",headers,new ByteArrayInputStream(data,start,end-start+1));
            }catch(RuntimeException malformed){return error(416,"Range Not Satisfiable");}
        }
        String encoding=mime.startsWith("text/")||mime.contains("javascript")||mime.contains("json")?"UTF-8":null;
        return new WebResourceResponse(mime,encoding,stream);
    }
    private static WebResourceResponse error(int code,String reason){return new WebResourceResponse("text/plain","UTF-8",code,reason,Collections.emptyMap(),new ByteArrayInputStream(reason.getBytes(java.nio.charset.StandardCharsets.UTF_8)));}
    private static String mime(String path){
        if(path.endsWith(".html"))return "text/html";if(path.endsWith(".js"))return "application/javascript";if(path.endsWith(".css"))return "text/css";if(path.endsWith(".json"))return "application/json";if(path.endsWith(".png"))return "image/png";if(path.endsWith(".jpg")||path.endsWith(".jpeg"))return "image/jpeg";if(path.endsWith(".mp3"))return "audio/mpeg";if(path.endsWith(".wav"))return "audio/wav";if(path.endsWith(".ico"))return "image/x-icon";if(path.endsWith(".ttf"))return "font/ttf";return "application/octet-stream";
    }
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);if(web!=null)web.saveState(state);}
    @Override protected void onPause(){resumed=false;syncForeground();releaseAudio();if(web!=null)web.onPause();super.onPause();}
    @Override public void onWindowFocusChanged(boolean hasFocus){super.onWindowFocusChanged(hasFocus);focused=hasFocus;syncForeground();}
    @Override protected void onResume(){super.onResume();resumed=true;acquireAudio();if(web!=null){web.onResume();syncForeground();}}
    @Override protected void onDestroy(){if(web!=null){web.stopLoading();web.destroy();web=null;}super.onDestroy();}
}
