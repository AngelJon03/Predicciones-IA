// Actualizador autocontenido. Ejecutar desde la raíz con el catálogo de escudos existente.
package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/csv"
	"encoding/json"
	"flag"
	"fmt"
	"image/png"
	"io"
	"math"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"
	"unicode"
)

const football = "https://www.football-data.co.uk"
const espn = "https://site.api.espn.com/apis/site/v2/sports/soccer/"

var codes = map[string]string{"premier": "E0", "laliga": "SP1", "bundesliga": "D1", "seriea": "I1", "ligue1": "F1", "eredivisie": "N1", "primeira": "P1", "brasil": "BRA", "argentina": "ARG", "liga-mx": "MEX", "mls": "USA"}
var slugs = map[string]string{"premier": "eng.1", "laliga": "esp.1", "bundesliga": "ger.1", "seriea": "ita.1", "ligue1": "fra.1", "eredivisie": "ned.1", "primeira": "por.1", "brasil": "bra.1", "argentina": "arg.1", "liga-mx": "mex.1", "mls": "usa.1"}

type obj = map[string]any
type row = []any
type records = [][]any

var client = http.Client{Timeout: 30 * time.Second}
var cache string

func check(err error) {
	if err != nil {
		panic(err)
	}
}
func save(path string, b []byte) {
	f, e := os.CreateTemp(filepath.Dir(path), ".cancha-*")
	check(e)
	defer os.Remove(f.Name())
	_, e = f.Write(b)
	closeErr := f.Close()
	check(e)
	check(closeErr)
	check(os.Rename(f.Name(), path))
}
func get(url string) []byte {
	path := filepath.Join(cache, fmt.Sprintf("%x", sha256.Sum256([]byte(url))))
	if cache != "" {
		if b, e := os.ReadFile(path); e == nil {
			return b
		}
	}
	r, e := client.Get(url)
	check(e)
	defer r.Body.Close()
	if r.StatusCode != 200 {
		panic(fmt.Sprintf("%s: %d", url, r.StatusCode))
	}
	b, e := io.ReadAll(r.Body)
	check(e)
	if cache != "" {
		save(path, b)
	}
	return b
}
func api(url string) obj { var data obj; check(json.Unmarshal(get(espn+url), &data)); return data }
func num(s string) any {
	n, e := strconv.Atoi(s)
	if e != nil || n < 0 {
		return nil
	}
	return n
}
func total(a, b any) any {
	if a == nil || b == nil {
		return nil
	}
	return a.(int) + b.(int)
}
func valid(v row) bool { return v[3] != nil || v[4] != nil || v[5] != nil }
func year(d time.Time) int {
	if d.Month() < 8 {
		return d.Year() - 1
	}
	return d.Year()
}
func season(y int) string { return fmt.Sprintf("%02d%02d", y%100, (y+1)%100) }
func csvRows(url string, fn func(map[string]string)) {
	r := csv.NewReader(bytes.NewReader(bytes.TrimPrefix(get(url), []byte{239, 187, 191})))
	r.FieldsPerRecord = -1
	keys, e := r.Read()
	check(e)
	for {
		v, e := r.Read()
		if e == io.EOF {
			return
		}
		check(e)
		f := map[string]string{}
		for i, k := range keys {
			if i < len(v) {
				f[k] = strings.ToValidUTF8(v[i], "�")
			}
		}
		fn(f)
	}
}
func order(rows records) {
	sort.SliceStable(rows, func(i, j int) bool {
		for n := 0; n < 3; n++ {
			a, b := rows[i][n].(string), rows[j][n].(string)
			if a != b {
				return a < b
			}
		}
		return false
	})
}
func alias(s string) string {
	return strings.Map(func(r rune) rune {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			return unicode.ToLower(r)
		}
		return -1
	}, s)
}

// Para clubes nuevos solo aceptar un identificador inequívoco y un PNG de 500 px.
func shields(l obj, clubs []string) {
	logos := l["escudos"].(obj)
	index := map[string]string{}
	for _, club := range clubs {
		if name, ok := logos[club].(string); ok {
			if _, e := os.Stat(filepath.Join("dist/assets/escudos", filepath.Base(name))); e == nil {
				continue
			}
		}
		if len(index) == 0 {
			sport := api(slugs[l["id"].(string)] + "/teams?limit=100")["sports"].([]any)[0].(obj)
			for _, v := range sport["leagues"].([]any)[0].(obj)["teams"].([]any) {
				t := v.(obj)["team"].(obj)
				id := t["id"].(string)
				for _, k := range []string{"displayName", "shortDisplayName", "location", "name", "abbreviation"} {
					s, _ := t[k].(string)
					key := alias(s)
					if old, ok := index[key]; ok && old != id {
						index[key] = ""
					} else {
						index[key] = id
					}
				}
			}
		}
		id := index[alias(club)]
		if num(id) == nil {
			panic("Revisar escudo de " + club)
		}
		data := get("https://a.espncdn.com/i/teamlogos/soccer/500/" + id + ".png")
		cfg, e := png.DecodeConfig(bytes.NewReader(data))
		check(e)
		if cfg.Width < 500 || cfg.Height < 500 {
			panic(club)
		}
		save("dist/assets/escudos/"+id+".png", data)
		logos[club] = id + ".png"
	}
}
func actualizar(l obj, end time.Time) obj {
	id := l["id"].(string)
	code := codes[id]
	america := len(code) == 3
	if code == "" {
		panic(id)
	}
	fechas := map[string]bool{}
	clubs := map[string]bool{}
	latest := ""
	matches := records{}
	shots := obj{}
	stats := records{}
	for y := year(end) - 2; y <= year(end); y++ {
		seasonID := season(y)
		url := football + "/mmz4281/" + seasonID + "/" + code + ".csv"
		if america {
			url = football + "/new/" + code + ".csv"
		}
		csvRows(url, func(f map[string]string) {
			h, a, x, z := f["HomeTeam"], f["AwayTeam"], num(f["FTHG"]), num(f["FTAG"])
			s := seasonID
			if america {
				h, a, x, z, s = f["Home"], f["Away"], num(f["HG"]), num(f["AG"]), f["Season"]
			}
			h = strings.TrimSpace(h)
			a = strings.TrimSpace(a)
			if h == "" || a == "" || x == nil || z == nil {
				return
			}
			d, e := time.Parse("2/1/2006", f["Date"])
			check(e)
			if d.After(end) {
				return
			}
			day := d.Format(time.DateOnly)
			if !america && y >= year(end)-1 {
				r := row{day, h, a}
				for _, k := range []string{"C", "Y", "R"} {
					r = append(r, total(num(f["H"+k]), num(f["A"+k])))
				}
				if valid(r) {
					stats = append(stats, r)
				}
			}
			if d.Before(end.AddDate(0, 0, -950)) {
				return
			}
			if s > latest {
				clubs = map[string]bool{}
				latest = s
			}
			if s == latest {
				clubs[h] = true
				clubs[a] = true
			}
			key := day + "|" + h + "|" + a
			if !fechas[key] {
				matches = append(matches, row{day, h, a, x, z})
				fechas[key] = true
			}
			u, v := num(f["HST"]), num(f["AST"])
			if u == nil || v == nil {
				u = nil
				v = nil
			}
			m, e1 := strconv.ParseFloat(f["HxG"], 64)
			n, e2 := strconv.ParseFloat(f["AxG"], 64)
			if e1 == nil && e2 == nil && m >= 0 && n >= 0 && !math.IsInf(m+n, 0) {
				shots[key] = row{u, v, m, n}
			} else if u != nil {
				shots[key] = row{u, v}
			}
		})
		if america {
			break
		}
	}
	if len(matches) == 0 {
		panic(id + ": sin resultados")
	}
	order(matches)
	cut := matches[len(matches)-1][0].(string)
	list := []string{}
	for c := range clubs {
		list = append(list, c)
	}
	sort.Strings(list)
	shields(l, list)
	l["partidos"], l["equipos"], l["hasta"], l["ocasiones"] = matches, list, cut, shots
	fuente := "Football-Data.co.uk"
	if america {
		fuente = "ESPN"
		stats = american(id, list, l["escudos"].(obj), cut)
	}
	order(stats)
	return obj{"fuente": fuente, "partidos": stats}
}

// ESPN no publica todos los contadores. Conservar los ausentes como null.
func american(id string, clubs []string, logos obj, cut string) records {
	base := slugs[id]
	names := map[string]string{}
	for _, club := range clubs {
		f := logos[club].(string)
		names[strings.TrimSuffix(f, filepath.Ext(f))] = club
	}
	selected := map[string][3]string{}
	for team := range names {
		events := api(base + "/teams/" + team + "/schedule?season=" + cut[:4])["events"].([]any)
		sort.Slice(events, func(i, j int) bool { return events[i].(obj)["date"].(string) > events[j].(obj)["date"].(string) })
		count := map[string]int{}
		for _, ev := range events {
			e := ev.(obj)
			c := e["competitions"].([]any)[0].(obj)
			day := e["date"].(string)[:10]
			if day > cut || e["league"].(obj)["slug"] != base || c["status"].(obj)["type"].(obj)["name"] != "STATUS_FULL_TIME" {
				continue
			}
			if id == "liga-mx" {
				s := strings.ToLower(e["seasonType"].(obj)["name"].(string))
				if !strings.Contains(s, "clausura") && !strings.Contains(s, "apertura") {
					continue
				}
			}
			sides := map[string]string{}
			side := ""
			for _, t := range c["competitors"].([]any) {
				o := t.(obj)
				s := o["homeAway"].(string)
				k := o["team"].(obj)["id"].(string)
				sides[s] = k
				if k == team {
					side = s
				}
			}
			h, a := sides["home"], sides["away"]
			if side == "" || names[h] == "" || names[a] == "" || count[side] >= 6 {
				continue
			}
			count[side]++
			selected[e["id"].(string)] = [3]string{day, h, a}
		}
	}
	out := records{}
	for k, match := range selected {
		data, _ := api(base + "/summary?event=" + k)["boxscore"].(obj)
		teams, _ := data["teams"].([]any)
		vals := map[string]obj{}
		ok := false
		for _, v := range teams {
			t := v.(obj)
			s := obj{}
			stats, _ := t["statistics"].([]any)
			for _, item := range stats {
				p := item.(obj)
				key := p["name"].(string)
				s[key] = num(fmt.Sprint(p["displayValue"]))
				switch key {
				case "totalShots", "wonCorners", "yellowCards", "foulsCommitted":
					if val, _ := s[key].(int); val > 0 {
						ok = true
					}
				}
			}
			vals[t["team"].(obj)["id"].(string)] = s
		}
		if !ok {
			continue
		}
		h, a := match[1], match[2]
		r := row{match[0], names[h], names[a]}
		for _, key := range []string{"wonCorners", "yellowCards", "redCards"} {
			r = append(r, total(vals[h][key], vals[a][key]))
		}
		if valid(r) {
			out = append(out, r)
		}
	}
	return out
}
func main() {
	end := flag.String("hasta", time.Now().Format(time.DateOnly), "AAAA-MM-DD")
	flag.StringVar(&cache, "cache", "", "Directorio de descargas")
	flag.Parse()
	d, e := time.Parse(time.DateOnly, *end)
	check(e)
	if cache != "" {
		check(os.MkdirAll(cache, 0755))
	}
	path := "dist/data/ligas.json"
	raw, e := os.ReadFile(path)
	check(e)
	var leagues []obj
	check(json.Unmarshal(raw, &leagues))
	if len(leagues) != len(codes) {
		panic("Se requieren 11 ligas")
	}
	type result struct {
		id   string
		data obj
		err  any
	}
	done := make(chan result, len(leagues))
	for _, l := range leagues {
		go func(l obj) {
			r := result{id: l["id"].(string)}
			defer func() { r.err = recover(); done <- r }()
			r.data = actualizar(l, d)
		}(l)
	}
	output := obj{}
	for range leagues {
		r := <-done
		if r.err != nil {
			fmt.Fprintln(os.Stderr, r.id, r.err)
		} else {
			output[r.id] = r.data
		}
	}
	if len(output) != len(codes) {
		fmt.Fprintln(os.Stderr, "Actualización incompleta. Se conservan ambos JSON.")
		os.Exit(1)
	}
	a, e := json.Marshal(leagues)
	check(e)
	b, e := json.Marshal(output)
	check(e)
	save("dist/data/estadisticas.json", b)
	save(path, a)
}
