# Schichtübergabe

Statt Zettel am Schwarzen Brett: Jede Schicht trägt ein, welche Anlage läuft, eingeschränkt ist oder steht, was offen ist und worauf man achten muss. Die nächste Schicht bestätigt die Übernahme mit ihrem Namen.

**Live:** https://mechatronik-dev.de/schicht/ (Teil von [MechatronikerDev](https://mechatronik-dev.de))

## Was es kann

- **Ampel je Anlage** (läuft, eingeschränkt, steht), bei Problemen ist eine Notiz Pflicht
- **Offene Punkte**, Sicherheitshinweise und Material
- **Automatisch dabei:** laufende Störungen aus dem Wartungsplaner und gerade freigeschaltete Anlagen aus dem Freischaltprotokoll
- **Übernahme** mit Name, Uhrzeit und optionaler Rückfrage
- **Demo** mit Beispieldaten ohne Anmeldung

## Nachvollziehbar

- Übernehmen kann **nur jemand anderes** als die Person, die übergeben hat.
- Nach der Übernahme ist die Übergabe **gesperrt** und nicht mehr änderbar.

## Aufbau

Reines HTML, CSS und JavaScript, keine Frameworks.

```
index.html              Seite
app.js                  Oberfläche und Fachlogik
gemeinsam/werkzeug.js   Gemeinsame Grundlage aller Werkzeuge: Konto, Demo-Modus, Speichern
gemeinsam/werkzeug.css  Gemeinsames Design
```

Auf der Website liegt `gemeinsam/` einmal für alle Werkzeuge unter `/gemeinsam/`. Das Backend (Python, SQLite) liegt im Repo [wartungsplaner](https://github.com/Tobias-Hauser/wartungsplaner) unter `server/server.py` (Endpunkte `/m/schicht`). Alle Werkzeuge teilen sich Konto, Team und Rechte.

---

Entwickelt von **Tobias Hauser**, Mechatroniker (IHK) und Elektrofachkraft aus Freiburg, mit KI-Unterstützung.
