# Übergabe #17 — Timelines der 44 neuen Fälle, Prüferhinweise, S6-Zweitquellen, Radar B11, Aufholwelle

**Datum:** begonnen 2026-11-20 (10:54-11:50), abgeschlossen 2026-12-23
**Vorgänger:** #16 (2026-10-30, Promotion der 73 Kandidaten, TL-Wellen 1/2a/4, B14, S17)
**Hinweis zum Datum:** Dieser Entwurf und die Dateinamen der Aufholwelle nennen den 20.11.2026 als Tag der Parallel-Sessions, die Radar-Entwürfe und zwei Commit-Texte den 27.11.2026.
**Sessions:** eine Koordinations-Session (git, Bundles, `data/index.json`, Sitemap, Feed, STATUS, Übergabe) und 12 parallele Sessions im selben Ordner (kein Worktree), jede mit genau einem Websuche-Workflow und eigenem Suchkontingent.
**Gepusht:** ja, am 23.12.2026 auf Freigabe des Projekteigners.
**Website:** seit dem 23.12.2026, 11:34 Uhr, auf Wunsch des Projekteigners wieder offline (GitHub, „Unpublish site“). Damit ein Push sie nicht wieder einschaltet, steht die Quelle bei GitHub Pages seitdem auf „GitHub Actions“.

---

## 1. Ausgangslage und Aufteilung

Auftrag des Eigners: bis 11:50 weiterarbeiten und dafür weitere Kontextfenster starten (das Wochenkontingent wird um 12:00 zurückgesetzt). Offen waren laut STATUS vor allem die 44 neu promoteten Fälle ohne Timeline. Alle Pakete, die eine Entscheidung des Eigners brauchen (Impressum, Kontaktweg, AIAAIC-Lizenz, Dubletten-Vorlage, Labor-Zählregel …), blieben unberührt.

Vorbereitung in der Koordinations-Session:
- Die 11 am 2026-10-30 gebauten, aber nicht gegengeprüften Fassungen aus `scripts/workflows/tl-welle-4-built-2026-10-30/` nach `data/incidents/` kopiert (vorher Feldvergleich: außer Timeline und affectedRights identisch mit dem Bestand).
- `node scripts/workflows/gen-tl-waves.js --per-wave 7 --batch 2` → 5 Bau-Wellen für die übrigen 33 Dateien (7/7/7/7/5), je Agent 2 Dateien.
- Zwei Skripte nur mit der Prüfstufe für die 11 gebauten Fassungen (`tl-build-wave-v1.js`, `-v2.js`; aus `tl-build-template.js` abgeleitet, gitignored).

| Session | Paket | Dateien |
|---|---|---|
| TL-Welle 1-5 | Timeline + affectedRights bauen, danach adversariale Gegenprüfung | 33 neue Fälle |
| TL-Prüfung A, B | nur Gegenprüfung der am 30.10. gebauten Timelines | 11 neue Fälle |
| Prüferhinweise | offene Befunde aus Übergabe #16 (§2, §3) | Bestandsdateien |
| S6 Teil 1, 2 | zweite Quelle für Fälle mit Stufe ≥ 2 und nur einer Quelle in `asm:sources` | 68 Bestandsdateien |
| Radar B11 | Faktencheck, Quellen, Fortschreibung der 6 Radar-Lagen | `data/radar/*.json` |
| Aufholwelle | Kandidaten Juni-November 2026 (ohne Promotion) | `data/incident-candidates/aufholwelle-2026-*-round-2026-11-20.json` |

## 2. Ergebnisse

Die Sessions liefen im November aus, ohne dass jemand ihre Ergebnisse zusammengeführt hat. 112 geänderte Dateien lagen ungesichert im Ordner. Das ist am 23.12.2026 nachgeholt: jede Lieferung geprüft, berichtigt und einzeln gesichert.

### Lieferungen der Parallel-Sessions

| Paket | Ergebnis | Commit |
|---|---|---|
| TL-Wellen und Prüfungen | 21 der 44 Timelines waren gegengeprüft und sind übernommen. Die übrigen 23 waren nur gebaut; sie wurden jetzt an den Originalquellen geprüft (226 Quellenangaben). Alle 73 Fälle aus der Oktober-Promotion haben damit eine vollständige Timeline. | `87fdde0`, `ce01b8e` |
| Prüferhinweise aus #16 | 15 Fälle aus dem November, 28 weitere am 23.12. Neu gefasst: Dominikanische Republik, Elfenbeinküste, Sri Lanka, Pazifikkabel. | `62cd706`, `7760026` |
| S6 zweite Quelle | 53 Fälle im November, zwölf am 23.12. aus den eigenen Timelines. Mit nur einer Quelle bleiben zwei: die Charité-Umfrage und das Sprachmodell der Einheit 8200. | `84cdcda`, `195c9f4` |
| Radar B11 | Fünf der sechs Lagen gegen lesbare Quellen geprüft und bis zum 23.12.2026 fortgeschrieben. Die Lage zu Gaza steht auf dem Stand der November-Recherche; ihre Quellen konnten nicht gegengelesen werden, weil der Zugriff abgelehnt wurde. Der Commit-Text sagt dazu fälschlich „alle Einträge geprüft“. | `4837b30` |
| Aufholwelle | 24 Kandidaten Juni bis November, dazu 3 bei der Prüfung gefundene: **23 neue Fälle**, 3 in vorhandene oder neue Fälle eingearbeitet (Brasilien/Wahlgericht, Hongkong/SmartView, Delhi), 1 abgelehnt (Brasilien/ANPD, Beitrag eines Algorithmus nicht belegt). Je Fall Bearbeiter und unabhängiger Prüfer. | `8c288f1` |

### Zusätzlich am 23.12.2026

- **Vorschaubild** (`4cf3562`): Weltkarte aus den echten Falldaten als PNG. Das alte zeigte erfundene Punkte und den Stand 195 Fälle. Nach jedem Bündeln `node scripts/generate-og-image.js` aufrufen.
- **Recherchelauf** (`5d853c6`): Seit Juli endete jeder Sonntagslauf grün, ohne etwas zu finden. Das eingetragene Modell ist seit dem 30.11.2026 abgeschaltet. Jetzt Nachfolgemodell, und ein Lauf ohne Erfolg wird rot. **Nur ohne Netz getestet.** Eine zweite Ursache (Guthaben, Schlüssel) ist nicht ausgeschlossen.
- **Typ „Politischer Druck auf KI-Sicherheit“** (`4d8be57`): 199 Altfälle trugen ihn noch im alten, weiten Sinn. Fünf behalten ihn.
- **Meldeformulare, Datenschutz, Handy-Menü, Kartenränder, Berufe-Seite** (`295d536`): Die Formulare fragen keine Kontaktdaten mehr ab, denn eine Meldung über GitHub ist sofort öffentlich. Das Menü ließ sich auf Handys nicht bedienen.
- **Linkprüfung** (`b2b103d`): Von 2.548 als tot gemeldeten Adressen lehnen 2.134 nur automatische Abrufe ab. Sie zählen jetzt als „blocked“. Neu gemeldet werden Adressen, die auf der Startseite landen. In 47 Fällen sind tote Quellen ersetzt oder entfernt.
- **Transparenzseite** (`e25b218`): nennt AIAAIC als Herkunft von rund 1.800 Fällen.
- **Umlaute** (`8bbb791`, `23dd16c`, `14e1411`): In 65 Fällen standen noch Wörter wie „Oesterreich“ oder „Umsaetze“. `find-missing-umlauts.js` findet solche Wörter jetzt über den eigenen Wortschatz des Bestands. Der Fixer erhält Zeilenenden und Inline-Listen.
- **Kandidatenreste:** Sieben Kandidaten des Recherchelaufs vom Juni erledigt (fünf Dubletten, zwei ohne KI-Beitrag).
- **Werkzeuge** (`53451d5`): `edit-incidents.js` und `read-sources.js`, beschrieben in `scripts/workflows/README.md`, Abschnitt E.

## 3. Nachkontrolle der Koordinations-Session

Stand 23.12.2026, nach dem letzten Bündeln:

| Prüfung | Ergebnis |
|---|---|
| Timelines, alle 2.548 Falldateien | 0 Fehler, 429 Hinweise (meist gleiches Datum zweier Einträge) |
| Zweisprachigkeit der Fälle | 0 Befunde |
| Oberflächentexte DE/EN | 0 Befunde |
| Umlaute und Satzzeichen | 0 Befunde |
| Quellenlinks der 25 neuen und fortgeschriebenen Fälle | 191 von 200 erreichbar, 9 lehnen automatische Abrufe ab, keiner tot |
| Browser | alle 25 Fälle auf Deutsch und Englisch geöffnet, dazu Karte, Radar und Transparenzseite, keine Fehler |

**Bestand:** 2.548 Dateien, davon 2.377 gezählte Fälle in 112 Ländern, 147 Kontextfälle, 24 zurückgezogen (12 davon zusammengelegt). Kein gezählter Fall ohne Timeline.

**Nicht geprüft:**
- **Radar-Lage zu Gaza:** Quellen nicht gegengelesen (siehe Abschnitt 2). Ein Prüflauf über alle Radar-Links hat auch diese Adressen einmal abgefragt, aber nur auf Erreichbarkeit; Inhalte wurden nicht gelesen oder gespeichert.
- **Frankreich/Plenel:** Der letzte Eintrag stützt sich nur auf Euronews. Die Seite lehnt automatische Abrufe ab.
- **Archivfassungen toter Quellen:** Das Verzeichnis des Internet Archive nennt sie als abrufbar. Ihr Text wurde nicht gelesen.
- **Startseiten-Umleitungen:** Ob weitere der rund 14.100 Quellenadressen auf einer Startseite landen, zeigt erst die nächste Linkprüfung auf GitHub.
- **Recherchelauf:** nur ohne Netz getestet.

## 4. Werkzeug-Lektionen

- 12 Sessions parallel im selben Ordner funktionieren, wenn die Dateimengen disjunkt sind und nur eine Session git, Bundles und STATUS anfasst. Jede Session hat ihr eigenes Websuche-Kontingent.
- Wellen zu höchstens 7 Dateien mit 2 Dateien je Agent halten Bau und Gegenprüfung innerhalb eines Kontingents.
- Unter der Last von 12 Sessions lief `validate-timelines.js --all` über 2 Minuten statt weniger Sekunden; Nachkontrollen entsprechend früher beginnen.

## 5. Nächste Schritte

1. **Website offline lassen, bis der Eigner sie freigibt.** Zum Einschalten: GitHub → Settings → Pages → Source „Deploy from a branch“, `main`, / (root), Save. Dabei auch „Enforce HTTPS“ einschalten, das ist bisher aus. Die Linkprüfung läuft montags weiter (Issue #230). Der Recherchelauf ist seit dem 23.12.2026 auf Wunsch des Eigners angehalten (GitHub → Actions → Research-Runner; einschalten mit „Enable workflow“).
2. **Entscheidungen des Eigners:** 13 Punkte mit Empfehlung in `docs/planung/entscheidungen-offen-2026-12-23.md`. Zuerst Impressum und Postfach.
3. **Dezember 2026** ist noch nicht erfasst (nächste Aufholwelle). Möglicher eigener Fall: Klage von vier US-Bundesstaaten gegen neun KI-Firmen vom 16.12.2026 (Rhode Island v. OpenAI Foundation, 1:26-cv-00944).
4. **Ältere Texte auf generisches Maskulinum umstellen:** 1.069 Falldateien, 161 davon im Titel. Nicht automatisch ersetzen, die Fälle und Artikel passen sonst nicht.
5. **Wikipedia-Quellen ersetzen:** 566 Timelines nennen Wikipedia, 489 Einträge stützen sich allein darauf.
6. **Kandidatenreste:** 10 geprüfte Kandidaten mit nur einer Quelle, 3 unklare, dazu Doctolib (Frankreich) mit vier Quellen.
7. **Wiedervorlage:** Urteil in Südkorea am 29.01.2027, Ergebnis der METR-Untersuchung bei Anthropic, Prüfbericht des Pentagons zu Minab.
8. Wie bisher: Faktencheck des ganzen Bestands (S12), Daten für die Seite „Berufe“, AIAAIC Batch D.
