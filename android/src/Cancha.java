package com.angeljon03.canchalab;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

public final class Cancha extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/";
    private static final String REPO = "AngelJon03/Predicciones-IA";
    private WebView web;
    private byte[] agenda;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(22,20,25));
        root.setOnApplyWindowInsetsListener((v,w) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars() |
                    WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);
            } else {
                v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),
                    w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());
            }
            return w;
        });
        if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
        setContentView(root);
        web=new WebView(this);
        root.addView(web);
        web.setBackgroundColor(Color.rgb(22,20,25));
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setSupportZoom(true);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new Cliente());
        web.setDownloadListener((url,ua,cd,mime,size)->guardar(url));
        if (Build.VERSION.SDK_INT>=33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::volver);
        web.loadUrl(HOME);
        new Thread(this::actualizaciones,"version-android").start();
    }
    private final class Cliente extends WebViewClient {
        @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){
            Uri uri=r.getUrl();
            if(!HOST.equals(uri.getHost()))return null;
            String ruta=uri.getPath();
            if("/".equals(ruta))ruta="/index.html";
            try{
                if(ruta==null||!ruta.startsWith("/")||ruta.contains("..")||ruta.contains("\\"))
                    throw new IOException();
                if(ruta.equals("/api/gemini/estado"))
                    return new WebResourceResponse("application/json","UTF-8",
                        new ByteArrayInputStream("{}".getBytes(StandardCharsets.UTF_8)));
                String ext=ruta.substring(ruta.lastIndexOf('.')+1).toLowerCase(Locale.ROOT);
                String tipo=MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
                switch(ext){
                    case "js": tipo="text/javascript";break;
                    case "wasm": tipo="application/wasm";break;
                    case "css": tipo="text/css";break;
                    case "json": tipo="application/json";break;
                    case "woff2": tipo="font/woff2";break;
                    case "avif": tipo="image/avif";break;
                    case "svg": tipo="image/svg+xml";break;
                }
                if(tipo==null)tipo="application/octet-stream";
                return new WebResourceResponse(tipo,tipo.startsWith("text/")?"UTF-8":null,
                    getAssets().open("web"+ruta));
            }catch(IOException e){
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,
                    new ByteArrayInputStream(new byte[0]));
            }
        }
        @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){
            Uri uri=r.getUrl();
            if(!r.isForMainFrame()||HOST.equals(uri.getHost()))return false;
            if(r.hasGesture()&&"https".equals(uri.getScheme()))externo(uri);
            return true;
        }
        @Override public void onPageFinished(WebView w,String url){
            w.evaluateJavascript("if(!window.HTMLDialogElement || !window.structuredClone || !Object.hasOwn) document.body.textContent='Actualiza Android System WebView y Chrome desde Google Play y vuelve a abrir Cancha Lab.';",null);
        }
    }
    private void externo(Uri uri){
        try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}
        catch(ActivityNotFoundException e){aviso("Instala un navegador para abrir este enlace.");}
    }
    private void aviso(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
    private void volver(){
        if(web==null)return;
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]'); if(d){d.close();return true}return false})()",ok->{
            if(web==null||"true".equals(ok))return;
            if(web.canGoBack())web.goBack();else finish();
        });
    }
    @Override public void onBackPressed(){volver();}
    @Override protected void onPause(){if(web!=null)web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();}
    @Override protected void onDestroy(){
        if(web!=null){((ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}
        super.onDestroy();
    }
    private void guardar(String url){
        if(!url.startsWith("data:text/calendar;charset=utf-8,")||url.length()>50000)return;
        agenda=Uri.decode(url.substring(url.indexOf(',')+1)).getBytes(StandardCharsets.UTF_8);
        try{
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                .setType("text/calendar").putExtra(Intent.EXTRA_TITLE,"CanchaLab.ics"),17);
        }catch(ActivityNotFoundException e){aviso("No se encontró un gestor de archivos.");}
    }
    @Override protected void onActivityResult(int id,int result,Intent data){
        super.onActivityResult(id,result,data);
        if(id!=17||result!=RESULT_OK||data==null||data.getData()==null||agenda==null)return;
        try(OutputStream out=getContentResolver().openOutputStream(data.getData())){
            if(out==null)throw new IOException();
            out.write(agenda);aviso("Calendario guardado");
        }catch(IOException|SecurityException e){aviso("No se pudo guardar el calendario.");}
        finally{agenda=null;}
    }
    private void actualizaciones(){
        // Solo versiones estables de Android publicadas en el repositorio del autor.
        HttpsURLConnection c=null;
        try{
            int actual=getPackageManager().getPackageInfo(getPackageName(),0).versionCode;
            c=(HttpsURLConnection)new URL("https://api.github.com/repos/"+REPO+"/releases?per_page=50").openConnection();
            c.setConnectTimeout(4500);c.setReadTimeout(5000);
            c.setRequestProperty("User-Agent","CanchaLab-Android");
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();
            try(InputStream in=c.getInputStream()){
                byte[] buf=new byte[8192];int n;
                while((n=in.read(buf))!=-1){
                    if(bytes.size()+n>4000000)return;
                    bytes.write(buf,0,n);
                }
            }
            JSONArray lista=new JSONArray(bytes.toString("UTF-8"));
            for(int i=0;i<lista.length();i++){
                JSONObject r=lista.getJSONObject(i);
                String tag=r.getString("tag_name");
                if(!tag.matches("(android-)?v[0-9]{1,3}\\.[0-9]{1,2}\\.[0-9]{1,2}")||r.optBoolean("prerelease")||r.optBoolean("draft"))continue;
                String[] v=tag.substring(tag.indexOf("v")+1).split("\\.");
                int nueva=Integer.parseInt(v[0])*10000+Integer.parseInt(v[1])*100+Integer.parseInt(v[2]);
                if(nueva<=actual)continue;
                JSONArray assets=r.getJSONArray("assets");
                for(int j=0;j<assets.length();j++){
                    if(!"CanchaLab.apk".equals(assets.getJSONObject(j).optString("name")))continue;
                    runOnUiThread(()->{
                        if(isFinishing()||isDestroyed())return;
                        new AlertDialog.Builder(this).setTitle("Actualiza Cancha Lab")
                            .setMessage("Ya está disponible la versión "+tag.substring(tag.indexOf("v")+1)+". Descarga la APK e instálala sobre la anterior.")
                            .setCancelable(false).setNegativeButton("Salir",(d,b)->finish())
                            .setPositiveButton("Descargar",(d,b)->{
                                externo(Uri.parse("https://github.com/"+REPO+"/releases/download/"+tag+"/CanchaLab.apk"));finish();
                            }).show();
                    });
                    return;
                }
            }
        }catch(Exception sinConexion){/* El catálogo instalado sigue disponible. */}
        finally{if(c!=null)c.disconnect();}
    }
}
