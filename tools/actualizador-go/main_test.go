package main

import (
	"crypto/sha256"
	"fmt"
	"os"
	"strings"
	"testing"
	"time"
)

func TestFuentes(t *testing.T) {
	old, _ := os.Getwd()
	defer os.Chdir(old)
	check(os.Chdir(t.TempDir()))
	cache = "cache"
	check(os.MkdirAll(cache, 0755))
	check(os.MkdirAll("dist/assets/escudos", 0755))
	for _, id := range []string{"1", "2"} {
		save("dist/assets/escudos/"+id+".png", []byte{1})
	}
	put := func(url, body string) { save(fmt.Sprintf("cache/%x", sha256.Sum256([]byte(url))), []byte(body)) }
	for id, code := range codes {
		l := obj{"id": id, "escudos": obj{"A": "1.png", "B": "2.png"}}
		if len(code) == 3 {
			put(football+"/new/"+code+".csv", "Home,Away,HG,AG,Season,Date\nA,B,1,0,2026,01/02/2026")
			base := espn + slugs[id]
			for _, team := range []string{"1", "2"} {
				put(base+"/teams/"+team+"/schedule?season=2026", strings.ReplaceAll(`{"events":[{"id":"10","date":"2026-02-01","league":{"slug":"CODE"},"seasonType":{"name":"Clausura"},"competitions":[{"status":{"type":{"name":"STATUS_FULL_TIME"}},"competitors":[{"team":{"id":"1"},"homeAway":"home"},{"team":{"id":"2"},"homeAway":"away"}]}]}]}`, "CODE", slugs[id]))
			}
			put(base+"/summary?event=10", `{"boxscore":{"teams":[{"team":{"id":"1"},"statistics":[{"name":"wonCorners","displayValue":"5"}]},{"team":{"id":"2"},"statistics":[{"name":"wonCorners","displayValue":"0"}]}]}}`)
		} else {
			for i := 2023; i <= 2025; i++ {
				s := "HomeTeam,AwayTeam,FTHG,FTAG,Date,HC,AC,HST,AST\n"
				if i == 2025 {
					s += "A,B,1,0,01/02/2026,5,0,1,0"
				}
				put(football+"/mmz4281/"+season(i)+"/"+code+".csv", s)
			}
		}
		stats := actualizar(l, time.Date(2026, 2, 2, 0, 0, 0, 0, time.UTC))["partidos"].(records)
		if len(stats) != 1 || stats[0][3] != 5 || stats[0][4] != nil || l["hasta"] != "2026-02-01" {
			t.Fatal(id, stats)
		}
	}
}
