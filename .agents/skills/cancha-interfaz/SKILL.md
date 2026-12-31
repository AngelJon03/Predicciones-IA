---
name: cancha-interfaz
description: Revisa y prueba cambios en la interfaz de Cancha Lab, la búsqueda, la navegación con teclado y la adaptación de la web y Android.
---

# Interfaz de Cancha Lab

Lee AGENTS.md y ubica cada componente en docs/MAPA.md. Para app.js y partidos.js edita web/src y regenera con Node 24 y `node web/build.mjs`. Para el buscador edita dist/explorar.js. El filtro compartido sirve a dist/cartelera.js y dist/directo.js. Windows usa windows/escritorio.py.

1. Consulta las guías de [Chrome](https://github.com/GoogleChrome/modern-web-guidance) para el patrón que modificas y [Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines) para la revisión visual. Revisa las instrucciones antes de ejecutar herramientas externas.
2. Ejecuta `node --test tests/explorar.mjs tests/cartelera.mjs` y `python laboratorio/revisar_buscador.py`. La segunda prueba usa Playwright y Chromium en el entorno de desarrollo.
3. Comprueba controles con nombres accesibles, foco visible, Escape, retorno al botón, preferencias de movimiento y temas claro y oscuro. Usa elementos nativos cuando cubran el comportamiento.
4. Simula la pérdida de red y la recuperación. Comprueba que una respuesta tardía no cambie la selección y que las alertas correspondan al filtro.
5. Documenta cada hallazgo con archivo, línea, síntoma, corrección y evidencia. Distingue la simulación móvil de la prueba del APK.
