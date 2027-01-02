package com.angeljon03.canchalab;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.widget.*;
import java.io.*;
import java.lang.ref.WeakReference;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Arrays;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

/** Actualización por usuario. El WebView nunca suministra una URL ni recibe permisos. */
public final class Actualizacion {
    static final int PERMISO=513;
    private static final String REPO="AngelJon03/Predicciones-IA";
    private static final String APK="CanchaLab.apk";
    private static final long LIMITE=160L*1024*1024;
    private final Activity app;
    private AlertDialog dialogo;
    private boolean visible,ocupado;
    private volatile boolean cerrado;
    private volatile HttpsURLConnection conexion;
    private long consulta;
    private Oferta oferta;
    private Intent confirmar;
    private String mensaje;
    private volatile int sesion=-1;
    private static WeakReference<Actualizacion> activa=new WeakReference<>(null);

    Actualizacion(Activity app){
        this.app=app;
        activa=new WeakReference<>(this);
    }

    /** Selecciona la versión estable más alta con APK íntegro del repositorio. */
    static final class Oferta {
        final int codigo;
        final long bytes;
        final String version,url,hash;
        Oferta(int codigo,String version,String url,long bytes,String hash){
            this.codigo=codigo;this.version=version;this.url=url;this.bytes=bytes;this.hash=hash;
        }
        static Oferta elegir(JSONArray lista,long instalada){
            Oferta mejor=null;
            for(int i=0;i<lista.length();i++){
                JSONObject r=lista.optJSONObject(i);
                if(r==null||r.optBoolean("draft")||r.optBoolean("prerelease"))continue;
                String tag=r.optString("tag_name");
                if(!tag.matches("(android-)?v[0-9]{1,3}\\.[0-9]{1,2}\\.[0-9]{1,2}"))continue;
                String version=tag.substring(tag.indexOf('v')+1);
                String[] v=version.split("\\.");
                int codigo=Integer.parseInt(v[0])*10000+Integer.parseInt(v[1])*100+Integer.parseInt(v[2]);
                JSONArray assets=r.optJSONArray("assets");
                if(codigo<=instalada||assets==null)continue;
                String url="https://github.com/"+REPO+"/releases/download/"+tag+"/"+APK;
                for(int j=0;j<assets.length();j++){
                    JSONObject a=assets.optJSONObject(j);
                    if(a==null||!APK.equals(a.optString("name"))||!"uploaded".equals(a.optString("state"))
                        ||!url.equals(a.optString("browser_download_url")))continue;
                    long bytes=a.optLong("size");
                    String hash=a.optString("digest");
                    if(bytes<=0||bytes>LIMITE||!hash.matches("sha256:[a-f0-9]{64}"))continue;
                    mejor=new Oferta(codigo,version,url,bytes,hash.substring(7));
                    instalada=codigo;
                }
            }
            return mejor;
        }
    }

    /** Solo GitHub y su CDN, incluso al seguir la redirección firmada del archivo. */
    private InputStream abrir(String origen) throws IOException {
        URL url=new URL(origen);
        for(int i=0;i<5&&!cerrado;i++){
            String host=url.getHost();
            if(!"https".equals(url.getProtocol())||url.getUserInfo()!=null||
                (url.getPort()!=-1&&url.getPort()!=443)||
                !(host.equals("github.com")||host.equals("api.github.com")||
                  host.equals("release-assets.githubusercontent.com")||host.equals("objects.githubusercontent.com")))
                throw new IOException();
            HttpsURLConnection c=(HttpsURLConnection)url.openConnection();
            conexion=c;
            c.setInstanceFollowRedirects(false);
            c.setConnectTimeout(8000);c.setReadTimeout(15000);
            c.setRequestProperty("User-Agent","CanchaLab-Android");
            int estado=c.getResponseCode();
            if(estado==200)return c.getInputStream();
            String destino=c.getHeaderField("Location");
            c.disconnect();
            if(estado<300||estado>=400||destino==null)throw new IOException();
            url=new URL(url,destino);
        }
        throw new IOException();
    }

    /** Al volver de Ajustes o del instalador no se inicia otra descarga. */
    void reanudar(){
        visible=true;
        if(oferta!=null){presentar();return;}
        long ahora=SystemClock.elapsedRealtime();
        if(ocupado||(consulta!=0&&ahora-consulta<3600000))return;
        consulta=ahora;
        ocupado=true;
        new Thread(()->{
            Oferta encontrada=null;
            try(InputStream in=abrir("https://api.github.com/repos/"+REPO+"/releases?per_page=10")){
                ByteArrayOutputStream datos=new ByteArrayOutputStream();
                byte[] buf=new byte[8192];
                for(int n;(n=in.read(buf))!=-1;){
                    if(datos.size()+n>2000000)throw new IOException();
                    datos.write(buf,0,n);
                }
                encontrada=Oferta.elegir(new JSONArray(datos.toString("UTF-8")),
                    app.getPackageManager().getPackageInfo(app.getPackageName(),0).getLongVersionCode());
            }catch(Exception sinRed){/* Sigue disponible el catálogo instalado. */}
            finally{if(conexion!=null)conexion.disconnect();}
            Oferta nueva=encontrada;
            app.runOnUiThread(()->{ocupado=false;oferta=nueva;presentar();});
        },"version-android").start();
    }

    void pausar(){visible=false;}
    void cerrar(){
        cerrado=true;
        if(dialogo!=null)dialogo.dismiss();
        if(activa.get()==this)activa.clear();
        HttpsURLConnection c=conexion;
        if(c!=null)new Thread(c::disconnect).start();
    }

    /** La ventana solo se crea en primer plano. Android controla la confirmación final. */
    private void presentar(){
        if(!visible||cerrado||app.isFinishing()||oferta==null)return;
        if(confirmar!=null){
            Intent accion=confirmar;
            confirmar=null;
            try{app.startActivity(accion);return;}
            catch(RuntimeException e){fallo("No se pudo abrir el instalador de Android.");return;}
        }
        if(ocupado||(dialogo!=null&&dialogo.isShowing()))return;
        String detalle="Descarga de "+((oferta.bytes+1048575)/1048576)+" MB dentro de Cancha Lab. Se conservarán tus análisis y ajustes.";
        if(!app.getPackageManager().canRequestPackageInstalls())
            detalle+="\n\nEn Ajustes permite instalar aplicaciones desde Cancha Lab y vuelve aquí.";
        dialogo=new AlertDialog.Builder(app).setTitle("Cancha Lab "+oferta.version)
            .setMessage(mensaje==null?detalle:mensaje).setCancelable(false)
            .setNegativeButton("Salir",(d,b)->app.finish())
            .setPositiveButton(mensaje==null?"Actualizar":"Reintentar",(d,b)->{
                d.dismiss();mensaje=null;
                if(app.getPackageManager().canRequestPackageInstalls())descargar();
                else{
                    ocupado=true;
                    try{app.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:"+app.getPackageName())),PERMISO);}
                    catch(RuntimeException e){fallo("Permite instalar apps desde Cancha Lab en los ajustes de Android.");}
                }
            }).show();
    }

    void trasPermiso(){
        if(app.getPackageManager().canRequestPackageInstalls())descargar();
        else fallo("Falta autorizar a Cancha Lab para instalar la actualización.");
    }

    private void fallo(String texto){
        ocupado=false;sesion=-1;mensaje=texto;
        if(dialogo!=null)dialogo.dismiss();
        presentar();
    }

    /** Descarga en caché privada. El hilo principal recibe como máximo un aviso por porcentaje. */
    private void descargar(){
        ocupado=true;
        ProgressBar barra=new ProgressBar(app,null,android.R.attr.progressBarStyleHorizontal);
        barra.setMax(100);
        dialogo=new AlertDialog.Builder(app).setTitle("Actualizando Cancha Lab")
            .setMessage("Descargando…").setView(barra).setCancelable(false)
            .setNegativeButton("Cancelar",(d,b)->app.finish()).show();
        AlertDialog progreso=dialogo;
        new Thread(()->{
            File archivo=new File(app.getCacheDir(),"actualizacion.apk");
            try{
                MessageDigest sha=MessageDigest.getInstance("SHA-256");
                long total=0;
                int anterior=-1;
                try(InputStream in=abrir(oferta.url);OutputStream out=new FileOutputStream(archivo)){
                    byte[] buf=new byte[65536];
                    for(int n;(n=in.read(buf))!=-1;){
                        total+=n;
                        if(cerrado||total>oferta.bytes)throw new IOException();
                        out.write(buf,0,n);sha.update(buf,0,n);
                        int porcentaje=(int)(100*total/oferta.bytes);
                        if(porcentaje==anterior)continue;
                        anterior=porcentaje;
                        app.runOnUiThread(()->{
                            if(cerrado)return;
                            barra.setProgress(porcentaje);
                            progreso.setMessage(porcentaje==100?"Verificando e instalando…":"Descargando · "+porcentaje+" %");
                        });
                    }
                }
                if(total!=oferta.bytes||!coincide(sha.digest(),oferta.hash))throw new SecurityException();
                instalar(archivo);
            }catch(SecurityException e){
                app.runOnUiThread(()->fallo("El archivo no corresponde a una actualización válida de Cancha Lab."));
            }catch(Exception e){
                app.runOnUiThread(()->fallo("No se pudo actualizar. Revisa tu conexión y el espacio disponible."));
            }finally{
                if(conexion!=null)conexion.disconnect();
                archivo.delete();
            }
        },"descarga-android").start();
    }

    /** Compara el SHA-256 publicado con los bytes descargados sin depender de la configuración regional. */
    static boolean coincide(byte[] calculado,String esperado){
        if(calculado.length!=32||esperado.length()!=64)return false;
        for(int i=0;i<32;i++)
            if((calculado[i]&255)!=Integer.parseInt(esperado.substring(2*i,2*i+2),16))return false;
        return true;
    }

    /** Exige la misma aplicación y firma. Android sustituye el paquete sin borrar su almacenamiento. */
    private void instalar(File archivo) throws Exception {
        PackageManager pm=app.getPackageManager();
        PackageInfo propio=pm.getPackageInfo(app.getPackageName(),PackageManager.GET_SIGNING_CERTIFICATES);
        PackageInfo nuevo=pm.getPackageArchiveInfo(archivo.getPath(),PackageManager.GET_SIGNING_CERTIFICATES);
        if(nuevo==null||!propio.packageName.equals(nuevo.packageName)||nuevo.getLongVersionCode()!=oferta.codigo||
            nuevo.getLongVersionCode()<=propio.getLongVersionCode()||!oferta.version.equals(nuevo.versionName)||
            nuevo.signingInfo==null||propio.signingInfo==null||
            !Arrays.equals(propio.signingInfo.getApkContentsSigners(),nuevo.signingInfo.getApkContentsSigners()))
            throw new SecurityException();
        if(cerrado)return;
        PackageInstaller instalador=pm.getPackageInstaller();
        PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        params.setAppPackageName(propio.packageName);
        params.setSize(oferta.bytes);
        int id=instalador.createSession(params);
        boolean enviada=false;
        try(PackageInstaller.Session s=instalador.openSession(id)){
            try(InputStream in=new FileInputStream(archivo);OutputStream out=s.openWrite("base.apk",0,oferta.bytes)){
                byte[] buf=new byte[65536];
                for(int n;(n=in.read(buf))!=-1;){
                    if(cerrado)return;
                    out.write(buf,0,n);
                }
                s.fsync(out);
            }
            if(cerrado)return;
            // Se necesita un PendingIntent mutable para los campos que añade el sistema.
            Intent resultado=new Intent(app,Resultado.class);
            int flags=PendingIntent.FLAG_UPDATE_CURRENT;
            if(Build.VERSION.SDK_INT>=31)flags|=PendingIntent.FLAG_MUTABLE;
            sesion=id;
            s.commit(PendingIntent.getBroadcast(app,id,resultado,flags).getIntentSender());
            enviada=true;
        }finally{if(!enviada)instalador.abandonSession(id);}
    }

    /** Receptor privado. Ignora respuestas de otras sesiones y espera a que la app esté visible. */
    public static final class Resultado extends BroadcastReceiver {
        @Override public void onReceive(Context contexto,Intent datos){
            Actualizacion a=activa.get();
            if(a==null||a.cerrado||a.sesion<0||datos.getIntExtra(PackageInstaller.EXTRA_SESSION_ID,-1)!=a.sesion)return;
            int estado=datos.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
            if(estado==PackageInstaller.STATUS_PENDING_USER_ACTION){
                a.confirmar=datos.getParcelableExtra(Intent.EXTRA_INTENT);
                if(a.confirmar==null)a.fallo("Android no pudo solicitar la instalación.");
                else a.presentar();
            }else if(estado==PackageInstaller.STATUS_SUCCESS){
                a.app.finish();
            }else a.fallo(estado==PackageInstaller.STATUS_FAILURE_ABORTED?
                "Instalación cancelada. Sigues usando la versión anterior.":"Android no instaló la actualización. Revisa el espacio y los permisos.");
        }
    }
}
