# Predicciones IA · Cancha Lab

Un panel de fútbol en español para estudiar un cruce antes del partido. Elige dos equipos de una de tus once ligas, compara su rendimiento en casa y fuera y prueba qué cambiaría con otra alineación. Usa resultados históricos de liga y funciona sin claves de API.

## Abrir el panel

En GitHub, pulsa **Code → Codespaces → Create codespace on main**. Cuando se abra la terminal ejecuta:

```sh
python app.py --host 0.0.0.0
```

En la pestaña **Ports / Puertos**, abre el **8080** con el icono del navegador. Si lo ejecutas en tu computadora, descarga el ZIP del proyecto, descomprímelo y, dentro de la carpeta, ejecuta `python app.py`. Abre <http://127.0.0.1:8080>. Necesitas Python 3.10 o posterior. En Windows también puedes usar `py app.py`.

## Tu primer análisis

1. Pulsa **Cambiar partido** y elige liga, local y visitante. Puedes comparar dos equipos aunque no tengan un partido programado.
2. En **Resumen**, observa las probabilidades a 90 minutos y el marcador individual más probable. **Estadísticas** incluye la muestra de goles, más de 2.5 goles y ambos marcan. **Cara a cara** muestra los últimos cruces de liga.
3. Abre **Consultar en SofaScore** para revisar el contexto. En **Ajustar escenario** puedes simular rotaciones, necesidad de atacar o proteger el resultado, y sede neutral. También puedes introducir los totales que consultaste y el enlace del encuentro.
4. Abre **¿Cómo se calcula?** para ver cómo se traducen los goles estimados en probabilidades del cruce actual.
5. Pulsa **Guardar** para conservar los ajustes en **Mis análisis** en ese navegador. Cada cruce admite un escenario guardado. **Actualizar** lo reemplaza con los ajustes actuales.

## Procedencia y vigencia

El catálogo incluye Premier League, LaLiga, Bundesliga, Serie A de Italia, Ligue 1, Brasileirão, Liga Profesional argentina, Eredivisie, Primeira Liga, Liga MX (Apertura) y MLS. Cada competición muestra la fecha del último resultado incluido. Los equipos seleccionables son los de la temporada más reciente disponible.

Para México se incluyen los torneos de Apertura dentro de la ventana histórica y sus partidos de fase final. La fuente reúne Apertura y Clausura en una temporada; se seleccionan los resultados del primer año de esa temporada. [Consultar el Apertura en SofaScore](https://www.sofascore.com/es/football/tournament/mexico/liga-mx-apertura/11621#id:96191).

Se incluyen únicamente fechas, equipos y marcadores finalizados de [Football-Data.co.uk](https://www.football-data.co.uk/data.php) y de sus [ligas adicionales](https://www.football-data.co.uk/all_new_data.php). No hay actualización en vivo. Los enlaces de SofaScore son referencias de consulta manual. Las alineaciones y la motivación son supuestos del escenario. Esta versión no utiliza Gemini.

Para actualizar el catálogo, ejecuta `python actualizar_datos.py`. El programa consulta las once ligas y reemplaza el archivo de datos cuando todas han terminado. Por defecto toma los resultados hasta ayer. También acepta un corte explícito, por ejemplo `python actualizar_datos.py --hasta 2026-11-27`. Publica el archivo actualizado para reflejar los cambios en otra instalación.

## Modelo en Python

`predicciones.py` estima las tasas de gol con los últimos ocho resultados locales en casa y visitantes fuera. En sede neutral toma los últimos ocho en cualquier sede. Combina los goles anotados de un equipo y recibidos por el rival y suaviza la tasa con tres partidos equivalentes a 1.35 goles. Aplica un ajuste fijo de localía, el balance de los últimos cinco resultados y un ajuste menor por hasta cinco enfrentamientos directos. Los escenarios permiten variar el ataque de cada equipo. Todas las muestras son de liga.

Con dos distribuciones de Poisson independientes calcula probabilidades de local, empate y visita, goles y marcador modal. Los porcentajes mostrados de resultado suman 100 %. Los factores son heurísticos y no se ha medido su calibración predictiva. No se modelan prórrogas, penales ni eventos en vivo.

La web incluye una copia compilada del mismo modelo con Transcrypt 3.9.5. Para **modificar** el modelo, edita el Python y regenera la versión web:

```sh
python -m pip install transcrypt==3.9.5
python -m transcrypt -b -n -od dist/modelo predicciones.py
```

La interfaz está en `dist/index.html`, `dist/estilos.css` y `dist/app.js`. La preparación de las muestras y la selección de equipos están en `dist/partidos.js`.

Los escudos se sirven desde el propio sitio. Cada escudo del catálogo cuenta con una versión de 500 px o un original vectorial. Para los escudos WebP, el navegador elige entre el original y una versión de 192 px según el tamaño y la densidad de la pantalla. Si falla un archivo se muestra el aviso **Sin escudo**. El catálogo asocia cada nombre de equipo con su archivo en `dist/assets/escudos/`. Al actualizar, los equipos que conservan su escudo no requieren descargas. Para un alta ambigua, identifica el club, guarda su imagen y añade la relación en `escudos` de su liga antes de repetir la actualización.

## Recursos visuales

[Fotografía de estadio en Unsplash](https://images.unsplash.com/photo-1522778119026-d647f0596c20), escudos identificativos distribuidos por [ESPN](https://www.espn.com/soccer/teams) y [escudo vectorial del Racing Club de Strasbourg Alsace](https://www.rcstrasbourgalsace.fr/wp-content/uploads/2019/06/Racing_Club_de_Strasbourg_Alsace_RC_Strasbourg_-_RCS_-_RCSA_logo_officiel.svg), banderas de [Flagcdn](https://flagcdn.com/) y familias Barlow y Barlow Condensed de [Google Fonts](https://fonts.google.com/). Los avisos de las tipografías y del runtime se incluyen con los recursos.
