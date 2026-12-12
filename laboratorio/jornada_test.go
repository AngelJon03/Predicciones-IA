package main

import (
    "io"
    "net/http"
    "strings"
    "testing"
)

type respuesta string

func (r respuesta) RoundTrip(req *http.Request) (*http.Response, error) {
    return &http.Response{StatusCode: 200, Body: io.NopCloser(strings.NewReader(string(r)))}, nil
}

func TestJornada(t *testing.T) {
    for _, caso := range []struct{ json, esperado string }{
        {`{"events":[{"status":{"type":{"state":"in"}}},{"status":{"type":{"state":"pre"}}}]}`, "1 en vivo de 2 eventos"},
        {`{"events":[]}`, "0 en vivo de 0 eventos"},
        {`{}`, ""},
        {`{"events":`, ""},
    } {
        cliente := &http.Client{Transport: respuesta(caso.json)}
        actual, err := resumen(cliente, "mex.1")
        if actual != caso.esperado || (err != nil) != (caso.esperado == "") {
            t.Errorf("respuesta %s: %q (%v)", caso.json, actual, err)
        }
    }
}
