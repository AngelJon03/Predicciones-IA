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
import java.nio.charset.StandardCharsets;
import java.util.Locale;

public final class Cancha extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/";
    private Actualizacion actualizacion;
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
        actualizacion=new Actualizacion(this);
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
    @Override protected void onPause(){actualizacion.pausar();if(web!=null)web.onPause();super.onPause();}
    @Override protected void onResume(){super.onResume();if(web!=null)web.onResume();actualizacion.reanudar();}
    @Override protected void onDestroy(){
        if(actualizacion!=null)actualizacion.cerrar();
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
        if(id==Actualizacion.PERMISO){actualizacion.trasPermiso();return;}
        if(id!=17||result!=RESULT_OK||data==null||data.getData()==null||agenda==null)return;
        try(OutputStream out=getContentResolver().openOutputStream(data.getData())){
            if(out==null)throw new IOException();
            out.write(agenda);aviso("Calendario guardado");
        }catch(IOException|SecurityException e){aviso("No se pudo guardar el calendario.");}
        finally{agenda=null;}
    }
}
