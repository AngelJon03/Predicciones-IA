-- Historial de cambios, no de consultas. Las horas se guardan en milisegundos UTC.
SELECT liga, evento, COUNT(*) AS registros,
       datetime(MIN(instante)/1000, 'unixepoch') AS primera_utc,
       datetime(MAX(instante)/1000, 'unixepoch') AS ultima_utc,
       datetime(MIN(CASE WHEN confirmado THEN instante END)/1000, 'unixepoch') AS once_confirmado_utc
FROM lecturas
GROUP BY liga, evento
ORDER BY MAX(instante) DESC;
