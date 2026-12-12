// Diagnóstico opcional de la jornada de ESPN. Lee el mapa de cuotas_locales por stdin.
package main

import (
    "encoding/json"
    "fmt"
    "net/http"
    "os"
    "sort"
    "sync"
    "time"
)

func resumen(client *http.Client, codigo string) (string, error) {
    resp, err := client.Get("https://site.api.espn.com/apis/site/v2/sports/soccer/"+codigo+"/scoreboard")
    if err != nil { return "", err }
    defer resp.Body.Close()
    if resp.StatusCode != 200 { return "", fmt.Errorf("HTTP %d", resp.StatusCode) }
    var datos struct {
        Events []struct {
            Status struct { Type struct { State string } }
        }
    }
    if err := json.NewDecoder(resp.Body).Decode(&datos); err != nil { return "", err }
    if datos.Events == nil { return "", fmt.Errorf("sin datos") }
    vivos := 0
    for _, e := range datos.Events {
        if e.Status.Type.State == "in" { vivos++ }
    }
    return fmt.Sprintf("%d en vivo de %d eventos", vivos, len(datos.Events)), nil
}

func main() {
    var ligas map[string]string
    if err := json.NewDecoder(os.Stdin).Decode(&ligas); err != nil || len(ligas)==0 {
        fmt.Fprintln(os.Stderr,"Se requiere el mapa de ligas en JSON")
        os.Exit(1)
    }
    client := &http.Client{Timeout: 10*time.Second}
    limite := make(chan struct{}, 4)
    salida := make(chan string, len(ligas))
    var wg sync.WaitGroup
    for id, codigo := range ligas {
        wg.Add(1)
        go func(id, codigo string) {
            defer wg.Done()
            limite <- struct{}{}
            texto, err := resumen(client, codigo)
            <-limite
            if err != nil { texto = "no verificado: "+err.Error() }
            salida <- id+": "+texto
        }(id, codigo)
    }
    wg.Wait()
    close(salida)
    var filas []string
    for fila := range salida { filas = append(filas, fila) }
    sort.Strings(filas)
    for _, fila := range filas { fmt.Println(fila) }
}
