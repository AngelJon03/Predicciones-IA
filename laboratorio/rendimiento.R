# Una fila por competición. El Brier compara probabilidades con resultados observados.
datos <- read.csv(commandArgs(trailingOnly = TRUE)[1])
stopifnot(nrow(datos) > 0, !anyNA(datos))
medir <- function(d) {
  p <- as.matrix(d[c("local","empate","visita")])
  real <- with(d, cbind(gl > gv, gl == gv, gl < gv))
  c(partidos=nrow(d),
    aciertos_pct=100*mean(max.col(p, "first") == max.col(real*1)),
    brier_1x2=mean(rowSums((p-real)^2)),
    brier_mas25=mean((d$over-(d$gl+d$gv > 2))^2),
    brier_ambos=mean((d$ambos-(d$gl > 0 & d$gv > 0))^2))
}
tabla <- t(vapply(split(datos, datos$liga), medir, numeric(5)))
print(round(rbind(tabla, TOTAL=medir(datos)), 5))
if (length(commandArgs(trailingOnly=TRUE)) > 1) {
  write.table(round(rbind(tabla,TOTAL=medir(datos)), 5),
              commandArgs(trailingOnly=TRUE)[2], quote=FALSE, col.names=FALSE)
}
