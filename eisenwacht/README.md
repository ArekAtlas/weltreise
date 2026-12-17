# Eisenwacht – Die gestohlene Sonnenkrone

Ein Rechen-Rollenspiel für Grundschulkinder (ca. 9 Jahre): kleines Einmaleins, fehlende Faktoren,
Division und Umkehraufgaben, Punkt vor Strich, Fehlerdetektiv und Sachaufgaben – verpackt in ein
Mittelalter-Fantasy-Abenteuer im Pixel-Stil: acht Kapitel, fünf Edelsteine der Sonnenkrone und ein Endkampf gegen den Schattenfürsten Morvak.

**Spielen:** `index.html` im Browser öffnen (oder über GitHub Pages unter `…/eisenwacht/`).
Der Spielstand wird automatisch im Browser gespeichert (Local Storage), eine Anmeldung gibt es nicht.

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/mathgen.js` | Aufgabengenerator. Jede Aufgabe wird vor der Anzeige mit `validateTask()` geprüft: Zahlen und Zwischenergebnisse 0–1000, Division ohne Rest, keine negativen Zahlen, eindeutige Lösung. |
| `js/content.js` | Kapitel, Dialoge, Ränge, Gegenstände, Edelsteine, Trainingsthemen |
| `js/engine.js` | Spiellogik ohne Oberfläche: XP, Gold, Serien, Ränge, Händler, adaptive Gewichtung, Statistik |
| `js/art.js` | Alle Grafiken als eigene SVGs (Landschaften, Wappen, Held mit Ausrüstung, Karte) |
| `js/audio.js` | Musik und Geräusche (live erzeugt mit Web Audio) und Sprecherstimmen (Sprachausgabe des Geräts) |
| `js/game.js` | Oberfläche und Spielablauf |
| `tests/` | Automatische Tests |

## Tests

```
node tests/mathgen.test.js     # rund 39.000 erzeugte Aufgaben werden nachgeprüft
node tests/engine.test.js      # XP-Regeln, Ränge, Händler, Speichern/Laden, adaptives Lernen
python3 tests/browser_test.py  # spielt alle 8 Kapitel über die Oberfläche durch (Playwright)
```

## Regeln im Überblick

- XP: 100 / 75 / 50 je nach Versuch, +150 bei 5 und +300 bei 10 richtigen Antworten in Folge (jeweils beim ersten Versuch), 500 je Kapitel, 1.000 für den Endgegner. Eine gelöste Aufgabe bringt nur einmal XP.
- Hilfe: 1. Fehler Regel-Hinweis, 2. Fehler Hilfe zum ersten Schritt, 3. Fehler Lösungsweg und eine vergleichbare neue Aufgabe. Falsche Antworten kosten nie XP.
- Ränge: Sträfling → Bauernknecht → Lehrling → Bandit → Pirat → Söldner → Elite-Söldner → Drachenjäger. Jeder Rang braucht genug XP *und* abgeschlossene Kapitel; Drachenjäger gibt es nur nach dem Sieg über Morvak.

Alle Figuren, Monster und Landschaften sind eigene Pixel-Grafiken (SVG), es werden keine Bilddateien geladen.
