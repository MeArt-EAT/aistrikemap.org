# Offene Entscheidungen des Projekteigners (Stand 2026-12-23)

Alles hier wartet auf eine Entscheidung oder Angabe, die niemand sonst treffen kann. Wo es etwas zu entscheiden gibt, steht eine Empfehlung dabei; es genügt, mit der Nummer zu antworten („4 ja, 5 nein“). Umgesetzt ist davon nichts.

## Zuerst

1. **Wieder online gehen.** Die Website stand am 23.12.2026 kurz mit dem neuen Stand im Netz und ist seitdem auf Wunsch des Projekteigners offline. Zum Einschalten genügt eine Umstellung bei GitHub (Settings → Pages → Source „Deploy from a branch“, `main`, / (root)). Dabei sollte auch „Enforce HTTPS“ eingeschaltet werden, das ist bisher aus. **Empfehlung:** erst Impressum und Postfach klären (Nr. 2 und 3).
2. **Impressum.** Auf der Seite stehen noch Platzhalter für Name, Anschrift, Telefon und den inhaltlich Verantwortlichen nach § 18 Abs. 2 MStV. **Gebraucht werden diese Angaben**, eingetragen sind sie in wenigen Minuten (`impressum.html`, `i18n/de.json`, `i18n/en.json`).
3. **Postfach.** Bitte prüfen, ob `kontakt@aistrikemap.org` wirklich ankommt. Impressum, Datenschutzerklärung und Meldeformulare verweisen darauf, seit die Formulare keine Kontaktdaten mehr abfragen.

## Redaktion

4. **Dubletten zusammenlegen.** 83 doppelte und 22 teilweise doppelte Paare sind beschrieben, dazu zwei Paare aus Dezember (`dubletten-vorlage-2026-10-23.md`). **Empfehlung: die 83 und die beiden neuen Paare freigeben**, die 22 Teil-Dubletten getrennt lassen und nur gegenseitig verlinken.
5. **Zählregel für verlorene Arbeitsplätze.** Der Zähler steht bei 84.175. Darin stecken Ankündigungen über mehrere Jahre und ein Einstellungsstopp (BT, Accenture, IBM). **Empfehlung: nur vollzogene Entlassungen zählen**, der Zähler sinkt dann um 17.800; die Pläne bleiben als eigene Ebene sichtbar.
6. **Grenzfälle der Aufnahmeregel** (zählt nur, wenn KI oder ein Algorithmus zum Schaden beiträgt):

   | Fall | Lage | Empfehlung |
   |---|---|---|
   | Amazon-Rechenzentren in Oregon, Nitrat im Trinkwasser | Anteil von KI an der Rechenlast nirgends belegt | Kontextfall |
   | FACIL'iti verklagt Kritiker (Frankreich) | Klage gegen Kritiker, kaum KI-Beitrag | Kontextfall |
   | Roboter Sophia, Staatsbürgerschaft (Saudi-Arabien) | Symbolstreit ohne Entscheidung einer KI | Kontextfall |
   | iFlytek-Lerngerät (China) | Nutzer werfen dem Gerät den Text vor, die Firma nennt einen Zulieferer | behalten |
   | İnce, angeblicher Deepfake (Türkei) | Dass das Video gefälscht war, ist nicht belegt | behalten, der Streit darüber ist der Fall |

7. **Fälle mit Namen von Privatpersonen.** Rund 227 Fälle nennen Beschuldigte, Festgenommene oder Verurteilte. Es fehlt eine Regel, wann ein Name bleibt. **Empfehlung:** Namen nur bei Amtsträgern, bei Personen, die selbst an die Öffentlichkeit gegangen sind, und bei rechtskräftigen Urteilen; sonst Beschreibung ohne Namen.
8. **Drei Einträge selbst lesen.**
   - **Radar-Lage zu Anthropic** und **Fall „Claude-Modelle dringen in vier Fällen in fremde Systeme ein“:** Die Texte hat ein Modell dieser Firma geschrieben. Sie folgen denselben Maßstäben wie der Fall zu OpenAI, ein zweiter Blick gehört trotzdem dazu. Der Anthropic-Fall steht auf Prüfstufe 3, der OpenAI-Fall auf 4: Bei OpenAI hat auch das betroffene Unternehmen den Hergang dargestellt, bei Anthropic nur die Firma und ihr Testpartner.
   - **Radar-Lage zu Gaza:** Sie beruht auf der Recherche vom November. Eine Gegenprüfung gab es nicht, weil der Zugriff auf ihre Quellen in dieser Sitzung abgelehnt wurde. Bitte die Links ansehen.

## Recht

9. **AIAAIC-Daten.** 1.869 Falldateien, davon 1.819 gezählte Fälle, gehen auf die Datenbank AIAAIC zurück (Lizenz CC BY-SA 4.0). Genannt wird sie im README und seit heute auf der Transparenzseite. Ob die eigene Lizenz CC BY-NC-SA daneben zulässig ist, ist nicht geklärt. **Empfehlung:** bei AIAAIC schriftlich nachfragen oder auf CC BY-SA 4.0 wechseln.
10. **Kennzeichnung nach Art. 50 Abs. 4 der KI-Verordnung.** Jeder Eintrag sagt, dass er mit KI recherchiert wurde. Ob das genügt, sollte ein Jurist bestätigen; ebenso den Ablauf bei Löschwünschen (`recht-crowdsourcing.md` § 5).

## Betrieb

11. **Wöchentlicher Recherchelauf.** Er lief seit Juli jeden Sonntag „grün“, fand aber nichts. Er ist repariert, jedoch nur ohne Netz getestet, und seit dem 23.12.2026 auf Wunsch des Projekteigners angehalten. Eingeschaltet wird er bei GitHub unter „Actions“ mit „Enable workflow“; dann verbraucht er API-Guthaben, grob geschätzt 5 bis 9 Dollar je Woche (nicht gemessen). **Empfehlung:** erst einschalten, wenn die Website wieder online ist, den ersten Lauf ansehen und dann über den Umfang entscheiden.
12. **Spenden-Links.** Open Collective und GitHub Sponsors sind ausgeblendet, weil es die Konten nicht gibt. **Empfehlung:** so lassen, bis Konten bestehen.
13. **Seite „Berufe“.** Sie enthält erst einen Datenpunkt und trägt jetzt den Hinweis „Im Aufbau“. **Empfehlung:** so lassen; ausblenden geht mit einer Zeile je Seite.
