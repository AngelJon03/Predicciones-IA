package com.angeljon03.canchalab

import android.app.Activity
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.ArrayAdapter
import android.widget.Button
import android.widget.LinearLayout
import android.widget.RemoteViews
import android.widget.Spinner
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import kotlin.concurrent.thread

private const val EXTRA = AppWidgetManager.EXTRA_APPWIDGET_ID
private const val REFRESH = "com.angeljon03.canchalab.ACTUALIZAR"
private fun Context.preferencias() = getSharedPreferences("favoritos", Context.MODE_PRIVATE)
private fun Context.actualizar(id: Int) = Intent(this, Favorito::class.java).setAction(REFRESH).putExtra(EXTRA,id)

// Cada instancia guarda liga e identificador propios. Los datos proceden del catálogo del APK.
class ElegirFavorito : Activity() {
    override fun onCreate(state: Bundle?) {
        super.onCreate(state)
        setResult(RESULT_CANCELED)
        val id = intent.getIntExtra(EXTRA, -1)
        if (AppWidgetManager.getInstance(this).getAppWidgetInfo(id)?.provider?.packageName != packageName) {
            finish()
            return
        }
        val opciones = JSONArray(assets.open("favoritos.json").bufferedReader().use { it.readText() })
        val selector = Spinner(this)
        val etiquetas = (0 until opciones.length()).map { opciones.getJSONObject(it).getString("nombre") }
        selector.adapter = ArrayAdapter(this, android.R.layout.simple_spinner_dropdown_item, etiquetas)
        val aceptar = Button(this).apply {
            text = "Guardar favorito"
            setOnClickListener {
                preferencias().edit().putString(id.toString(), opciones.getJSONObject(selector.selectedItemPosition).toString()).apply()
                setResult(RESULT_OK,Intent().putExtra(EXTRA,id))
                sendBroadcast(actualizar(id))
                finish()
            }
        }
        setContentView(LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(selector)
            addView(aceptar)
        })
    }
}

// Preferir el directo y después el inicio futuro más próximo en la hora del teléfono.
private fun marcador(config: JSONObject): String {
    val ahora = Instant.now()
    val zona = ZoneId.systemDefault()
    val fecha = DateTimeFormatter.ofPattern("dd/MM HH:mm").withZone(zona)
    val dia = DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneId.of("America/New_York"))
    val rango = dia.format(ahora.minusSeconds(28800)) + "-" + dia.format(ahora.plusSeconds(14*86400L))
    val liga = config.getString("codigo")
    val url = URL("https://site.api.espn.com/apis/site/v2/sports/soccer/$liga/scoreboard?dates=$rango&limit=1000")
    val conexion = url.openConnection() as HttpURLConnection
    conexion.connectTimeout = 2500
    conexion.readTimeout = 3500
    val eventos = try {
        JSONObject(conexion.inputStream.bufferedReader().use { it.readText() }).getJSONArray("events")
    } finally { conexion.disconnect() }
    var proximo = Instant.MAX
    var texto = "Sin partido en los próximos 14 días"
    for (i in 0 until eventos.length()) {
        val e = eventos.getJSONObject(i)
        val c = e.getJSONArray("competitions").getJSONObject(0)
        val lados = c.getJSONArray("competitors")
        val equipos = (0 until lados.length()).map { lados.getJSONObject(it) }.sortedBy { it.getString("homeAway") != "home" }
        if (equipos.size != 2 || equipos.none { it.getJSONObject("team").getString("id") == config.getString("id") }) continue
        val nombres = equipos.map { it.getJSONObject("team").getString("displayName") }
        val status = c.optJSONObject("status") ?: e.getJSONObject("status")
        val tipo = status.getJSONObject("type")
        if (tipo.optString("state") == "in") {
            val goles = equipos.map { it.optString("score").toIntOrNull()?.toString() ?: "–" }
            return "${nombres[0]} ${goles[0]} : ${goles[1]} ${nombres[1]} · ${tipo.optString("shortDetail","En juego")}"
        }
        if (tipo.optString("name") != "STATUS_SCHEDULED") continue
        val inicio = java.time.OffsetDateTime.parse(e.getString("date")).toInstant()
        if (inicio > ahora && inicio < proximo) {
            proximo = inicio
            texto = nombres.joinToString(" vs ") + " · " + if (c.optBoolean("timeValid",true)) fecha.format(inicio) else "Hora pendiente"
        }
    }
    return texto
}

class Favorito : AppWidgetProvider() {
    override fun onDeleted(c: Context, ids: IntArray) {
        for (id in ids) c.preferencias().edit().remove(id.toString()).apply()
    }
    override fun onUpdate(c: Context, manager: AppWidgetManager, ids: IntArray) {
        for (id in ids) c.sendBroadcast(c.actualizar(id))
    }
    override fun onReceive(c: Context, intent: Intent) {
        if (intent.action != REFRESH) return super.onReceive(c,intent)
        val id = intent.getIntExtra(EXTRA,-1)
        val raw = c.preferencias().getString(id.toString(),null) ?: return
        val pendiente = goAsync()
        thread {
            try {
                val config = JSONObject(raw)
                val vista = RemoteViews(c.packageName,R.layout.favorito)
                val resultado = runCatching { marcador(config) }.getOrDefault("ESPN no disponible")
                vista.setTextViewText(R.id.titulo,config.getString("nombre"))
                vista.setTextViewText(R.id.partido,resultado)
                val hora = java.time.LocalTime.now().format(DateTimeFormatter.ofPattern("HH:mm"))
                vista.setTextViewText(R.id.refrescar,"Consulta $hora · Toca para actualizar")
                val accion = PendingIntent.getBroadcast(c,id,c.actualizar(id),PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
                for (view in listOf(R.id.titulo,R.id.partido,R.id.refrescar)) vista.setOnClickPendingIntent(view,accion)
                if(c.preferencias().getString(id.toString(),null)==raw) AppWidgetManager.getInstance(c).updateAppWidget(id,vista)
            } finally { pendiente.finish() }
        }
    }
}
