// Schichtübergabe: Anlagenzustand, offene Punkte und Hinweise an die nächste Schicht übergeben
'use strict';
const { $, $$, esc, jetzt, vor, datum, zeit, toast, navAktiv } = WZ;

const SCHICHTEN = ['Frühschicht', 'Spätschicht', 'Nachtschicht', 'Tagschicht'];
const ZUSTAND = [['laeuft', 'Läuft'], ['eingeschraenkt', 'Eingeschränkt'], ['steht', 'Steht']];
const ZUSTAND_NAME = Object.fromEntries(ZUSTAND);
const ZUSTAND_KLASSE = { laeuft: 'ok', eingeschraenkt: 'warn', steht: 'rot' };
const DEMO_ANLAGEN = [
  { id: 'A-001', name: 'Motor 1', ort: 'Halle 1' }, { id: 'A-002', name: 'Frequenzumrichter 2', ort: 'Schaltschrank 2' },
  { id: 'A-003', name: 'Pumpe 1', ort: 'Halle 1' }, { id: 'A-004', name: 'Kompressor 1', ort: 'Technikraum' },
  { id: 'A-005', name: 'Förderband 1', ort: 'Halle 2' }
];

function schichtJetzt() { const h = new Date().getHours(); return h >= 6 && h < 14 ? 'Frühschicht' : h >= 14 && h < 22 ? 'Spätschicht' : 'Nachtschicht'; }

function demoDaten() {
  const anl = (z = {}) => DEMO_ANLAGEN.map(a => ({ name: a.name, zustand: (z[a.name] || ['laeuft', ''])[0], notiz: (z[a.name] || ['laeuft', ''])[1] }));
  const eintraege = [
    { id: 3, von: 'M. Becker', erstellt: vor(0, 13, 50), daten: { datum: vor(0).slice(0, 10), schicht: 'Frühschicht', an: 'Spätschicht',
      anlagen: anl({ 'Pumpe 1': ['steht', 'Motorschutz ausgelöst, Ursache noch unklar. Isolationsmessung Motor steht aus.'], 'Förderband 1': ['eingeschraenkt', 'Läuft mit 80 % Geschwindigkeit, Motortausch läuft (freigeschaltet).'] }),
      offene_punkte: ['Isolationsmessung Motor Pumpe 1 durchführen', 'Neuen Motor Förderband 1 anschließen, Drehrichtung prüfen', 'Lager 6205 nachbestellen (nur noch 1 Stück)'],
      sicherheit: 'Förderband 1 ist freigeschaltet, Schloss Nr. 3 von T. Hauser. Nicht entfernen.', material: 'Motor für Förderband 1 liegt an der Anlage.' } },
    { id: 2, von: 'S. Wagner', erstellt: vor(1, 21, 55), daten: { datum: vor(1).slice(0, 10), schicht: 'Spätschicht', an: 'Nachtschicht',
      anlagen: anl({ 'Kompressor 1': ['eingeschraenkt', 'Druck schwankt zwischen 6,5 und 7 bar, Leckage suchen.'] }),
      offene_punkte: ['Leckagesuche Druckluftnetz Halle 2'], sicherheit: '', material: '',
      uebernommen_von: 'J. Klein', uebernommen_am: vor(1, 22, 4), uebernahme_notiz: 'Leckage am Verteiler gefunden, siehe Störungsauswertung.' } },
    { id: 1, von: 'T. Hauser', erstellt: vor(1, 13, 52), daten: { datum: vor(1).slice(0, 10), schicht: 'Frühschicht', an: 'Spätschicht',
      anlagen: anl(), offene_punkte: [], sicherheit: '', material: 'Neue Kabelbinder im Regal 3.',
      uebernommen_von: 'S. Wagner', uebernommen_am: vor(1, 14, 3), uebernahme_notiz: '' } }
  ].map(x => ({ geaendert: x.erstellt, geaendert_von: x.von, ...x }));
  return {
    eintraege, anlagen: DEMO_ANLAGEN,
    offene_stoerungen: [{ datum: vor(0).slice(0, 10), text: 'Pumpe läuft nicht an, Motorschutz ausgelöst', prio: 'hoch', anlage: 'Pumpe 1' }],
    freigeschaltet: [{ id: 3, anlage: 'Förderband 1', auftrag: 'Antriebsmotor tauschen', wer: 'T. Hauser', seit: vor(0, 7, 52) }]
  };
}

const W = WZ.erstelle({
  modul: 'schicht', recht: 'wartung', demo: demoDaten, route,
  untertitel: 'Offene Punkte und Anlagenzustand sauber an die nächste Schicht übergeben',
  demoPruefen: (neu, alt) => { if (alt.uebernommen_von) throw new Error('Die Übergabe wurde schon übernommen und kann nicht mehr geändert werden'); },
  demoAktion: (e, name, body, w) => {
    if (name !== 'uebernehmen') throw new Error('Unbekannte Aktion');
    if (e.daten.uebernommen_von) throw new Error('Diese Übergabe wurde schon übernommen');
    if (e.von === w.name()) throw new Error('Die eigene Übergabe kann nur die nächste Schicht übernehmen');
    Object.assign(e.daten, { uebernommen_von: w.name(), uebernommen_am: jetzt(), uebernahme_notiz: (body.notiz || '').trim() });
    return { ok: true };
  }
});

// Hinweise aus den anderen Werkzeugen (laufende Störungen, freigeschaltete Anlagen)
function hinweiseAusWerkzeugen() {
  const st = W.daten.offene_stoerungen || [], fs = W.daten.freigeschaltet || [];
  if (!st.length && !fs.length) return '';
  return `<div class="karte abschnitt"><div class="karte-kopf"><h3>Aktuell aus den anderen Werkzeugen</h3></div><div class="karte-inhalt">
    ${fs.map(f => `<p style="margin:0 0 8px"><span class="status rot">Freigeschaltet</span> <b>${esc(f.anlage)}</b>: ${esc(f.auftrag)} (${esc(f.wer)}, seit ${zeit(f.seit)}) <a class="link" href="/#/freischaltung/protokoll=${f.id}" target="_top">Protokoll</a></p>`).join('')}
    ${st.map(s => `<p style="margin:0 0 8px"><span class="status warn">Störung</span> <b>${esc(s.anlage)}</b>: ${esc(s.text)} (Prio ${esc(s.prio)}, ${datum(s.datum)})</p>`).join('')}
  </div></div>`;
}

// ---------- Liste ----------
function ansichtListe() {
  navAktiv('liste');
  const liste = W.daten.eintraege.slice().sort((a, b) => b.erstellt.localeCompare(a.erstellt));
  const wartet = liste.filter(e => !e.daten.uebernommen_von);
  $('#inhalt').innerHTML = `
    ${wartet.length ? `<div class="hinweis-box warn" style="margin-bottom:16px"><b>${wartet.length} Übergabe${wartet.length > 1 ? 'n warten' : ' wartet'} auf Übernahme.</b> ${wartet.map(e => `<a class="link" href="#uebergabe=${e.id}">${esc(e.daten.schicht)} ${datum(e.daten.datum)} von ${esc(e.von)}</a>`).join(', ')}</div>` : ''}
    <div class="leiste-aktionen"><span class="meta">Neueste zuerst</span>${W.darf() ? '<a class="btn btn-primaer" href="#neu">+ Schicht übergeben</a>' : ''}</div>
    <div class="liste">${liste.map(e => {
      const z = { steht: 0, eingeschraenkt: 0 };
      (e.daten.anlagen || []).forEach(a => { if (a.zustand in z) z[a.zustand]++; });
      return `<a class="geraet ${e.daten.uebernommen_von ? 'ok' : 'bald'}" href="#uebergabe=${e.id}">
        <span class="gid">${datum(e.daten.datum)}</span>
        <h3>${esc(e.daten.schicht)} → ${esc(e.daten.an || 'nächste Schicht')}</h3>
        <span class="status ${e.daten.uebernommen_von ? 'ok' : 'bald'}">${e.daten.uebernommen_von ? 'Übernommen' : 'Offen'}</span>
        <span class="meta">von ${esc(e.von)} · ${(e.daten.offene_punkte || []).length} offene Punkte${z.steht ? ` · ${z.steht} Anlage${z.steht > 1 ? 'n stehen' : ' steht'}` : ''}${z.eingeschraenkt ? ` · ${z.eingeschraenkt} eingeschränkt` : ''}${e.daten.uebernommen_von ? ` · übernommen von ${esc(e.daten.uebernommen_von)}` : ''}</span>
      </a>`; }).join('') || '<div class="karte leer">Noch keine Übergaben.</div>'}</div>`;
}

// ---------- Neue Übergabe ----------
function ansichtNeu() {
  navAktiv('neu');
  if (!W.darf()) { $('#inhalt').innerHTML = '<p class="meta">Zum Übergeben fehlt dir das Recht „Wartungen durchführen“.</p>'; return; }
  // Anlagen aus dem Wartungsplaner, sonst die der letzten Übergabe
  const letzte = W.daten.eintraege.slice().sort((a, b) => b.erstellt.localeCompare(a.erstellt))[0];
  const namen = W.daten.anlagen && W.daten.anlagen.length ? W.daten.anlagen.map(a => a.name) : letzte ? (letzte.daten.anlagen || []).map(a => a.name) : [];
  const vorher = Object.fromEntries((letzte ? letzte.daten.anlagen || [] : []).map(a => [a.name, a]));
  const schicht = schichtJetzt(), naechste = { Frühschicht: 'Spätschicht', Spätschicht: 'Nachtschicht', Nachtschicht: 'Frühschicht' }[schicht];
  const zeileHtml = (name, zustand, i) => `<div class="schicht-anlage" data-zeile="${i}">
      <input name="a_name_${i}" value="${esc(name)}" maxlength="120" placeholder="Anlage" aria-label="Anlage" style="grid-column:auto">
      <div class="wahl ampel klein">${ZUSTAND.map(z => `<label><input type="radio" name="a_z_${i}" value="${z[0]}" ${z[0] === zustand ? 'checked' : ''}> ${z[1]}</label>`).join('')}</div>
      <input name="a_notiz_${i}" maxlength="300" placeholder="Notiz, z. B. was zu tun ist">
    </div>`;
  let zeilen = namen.length;
  $('#inhalt').innerHTML = `
    ${hinweiseAusWerkzeugen()}
    <form class="formular abschnitt" id="fS" autocomplete="off">
      <div class="karte"><div class="karte-kopf"><h2>Übergabe</h2></div><div class="karte-inhalt formular">
        <div class="drei">
          <label>Datum<input name="datum" type="date" required value="${jetzt().slice(0, 10)}"></label>
          <label>Schicht<select name="schicht">${SCHICHTEN.map(s => `<option ${s === schicht ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
          <label>Übergabe an<select name="an">${SCHICHTEN.map(s => `<option ${s === naechste ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        </div></div></div>
      <div class="karte abschnitt"><div class="karte-kopf"><h2>Zustand der Anlagen</h2><button type="button" class="btn btn-linie" id="plus">+ Anlage</button></div>
        <div class="karte-inhalt" id="anlagenZeilen">${namen.map((n, i) => zeileHtml(n, (vorher[n] && vorher[n].zustand) || 'laeuft', i)).join('') || '<p class="meta" id="keineAnl">Noch keine Anlagen. Mit „+ Anlage“ hinzufügen oder im Wartungsplaner anlegen.</p>'}</div></div>
      <div class="karte abschnitt"><div class="karte-kopf"><h2>Offene Punkte und Hinweise</h2></div><div class="karte-inhalt formular">
        <label>Offene Punkte für die nächste Schicht (eine Zeile pro Punkt)<textarea name="offene_punkte" rows="4" placeholder="Isolationsmessung Motor Pumpe 1&#10;Lager 6205 nachbestellen"></textarea></label>
        <label>Sicherheit (freigeschaltete Anlagen, Absperrungen, Gefahren)<input name="sicherheit" maxlength="500" placeholder="z. B. Förderband 1 freigeschaltet, Schloss Nr. 3"></label>
        <label>Material und Ersatzteile<input name="material" maxlength="500" placeholder="z. B. Motor liegt an der Anlage"></label>
      </div></div>
      <div class="zeile abschnitt"><button class="btn btn-primaer" type="submit">Übergabe speichern</button><a class="btn btn-linie" href="#">Abbrechen</a></div>
    </form>`;
  $('#plus').onclick = () => {
    const k = $('#keineAnl'); if (k) k.remove();
    $('#anlagenZeilen').insertAdjacentHTML('beforeend', zeileHtml('', 'laeuft', zeilen++));
    $(`[name=a_name_${zeilen - 1}]`).focus();
  };
  $('#fS').onsubmit = ev => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(ev.target));
    const anlagen = $$('[data-zeile]').map(z => z.dataset.zeile).map(i => ({ name: (f['a_name_' + i] || '').trim(), zustand: f['a_z_' + i] || 'laeuft', notiz: (f['a_notiz_' + i] || '').trim() })).filter(a => a.name);
    const fehlt = anlagen.filter(a => a.zustand !== 'laeuft' && !a.notiz);
    if (fehlt.length) { toast(`Bitte bei ${fehlt[0].name} kurz notieren, was los ist`, true); return; }
    const daten = { datum: f.datum, schicht: f.schicht, an: f.an, anlagen, offene_punkte: String(f.offene_punkte || '').split('\n').map(s => s.trim()).filter(Boolean).slice(0, 50),
      sicherheit: (f.sicherheit || '').trim(), material: (f.material || '').trim() };
    W.ausfuehren(() => W.neu(daten), 'Übergabe gespeichert. Die nächste Schicht muss sie jetzt übernehmen.', id => '#uebergabe=' + id);
  };
}

// ---------- Detail und Übernahme ----------
function ansichtDetail(id) {
  navAktiv('liste');
  const e = W.eintrag(id);
  if (!e) { $('#inhalt').innerHTML = '<p>Übergabe nicht gefunden.</p><a class="link" href="#">← Zur Liste</a>'; return; }
  const d = e.daten, offen = !d.uebernommen_von, eigene = e.von === W.name();
  $('#inhalt').innerHTML = `
    <div class="zeile nicht-drucken" style="justify-content:space-between;margin-bottom:14px"><a class="link" href="#">← Zur Liste</a><button class="btn btn-linie" id="drucken">Drucken</button></div>
    <div class="karte"><div class="karte-kopf"><h2>${esc(d.schicht)} → ${esc(d.an || 'nächste Schicht')}, ${datum(d.datum)}</h2><span class="status ${offen ? 'bald' : 'ok'}">${offen ? 'Wartet auf Übernahme' : 'Übernommen'}</span></div>
      <div class="karte-inhalt">
        <p class="meta" style="margin-top:0">Übergeben von <b>${esc(e.von)}</b> am ${zeit(e.erstellt)}</p>
        ${d.sicherheit ? `<div class="hinweis-box rot" style="margin-bottom:14px"><b>Sicherheit:</b> ${esc(d.sicherheit)}</div>` : ''}
        <h3 class="feld-titel" style="margin:6px 0">Anlagen</h3>
        <div class="tabelle-huelle"><table class="tabelle"><tbody>${(d.anlagen || []).map(a => `<tr><td><b>${esc(a.name)}</b>${a.notiz ? `<span class="meta">${esc(a.notiz)}</span>` : ''}</td><td style="text-align:right"><span class="status ${ZUSTAND_KLASSE[a.zustand]}">${ZUSTAND_NAME[a.zustand]}</span></td></tr>`).join('') || '<tr><td class="meta">Keine Anlagen eingetragen</td></tr>'}</tbody></table></div>
        <h3 class="feld-titel" style="margin:18px 0 6px">Offene Punkte</h3>
        ${(d.offene_punkte || []).length ? `<ul style="margin:0;padding-left:20px">${d.offene_punkte.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : '<p class="meta">Keine</p>'}
        ${d.material ? `<h3 class="feld-titel" style="margin:18px 0 6px">Material</h3><p style="margin:0">${esc(d.material)}</p>` : ''}
        ${!offen ? `<div class="hinweis-box gut abschnitt"><b>Übernommen von ${esc(d.uebernommen_von)}</b> am ${zeit(d.uebernommen_am)}${d.uebernahme_notiz ? `. ${esc(d.uebernahme_notiz)}` : ''}</div>` : ''}
        ${offen && !eigene ? `<form class="formular abschnitt nicht-drucken" id="fU"><label>Rückfrage oder Notiz zur Übernahme (optional)<input name="notiz" maxlength="500"></label>
          <div><button class="btn btn-primaer">Übergabe übernehmen als ${esc(W.name())}</button></div></form>` : ''}
        ${offen && eigene ? '<p class="meta abschnitt">Das ist deine eigene Übergabe. Übernehmen muss sie jemand aus der nächsten Schicht.</p>' : ''}
      </div></div>`;
  $('#drucken').onclick = () => window.print();
  if ($('#fU')) $('#fU').onsubmit = ev => { ev.preventDefault(); W.ausfuehren(() => W.aktion(e.id, 'uebernehmen', { notiz: ev.target.notiz.value }), 'Übergabe übernommen'); };
}

function route() {
  if (!W.modus) {
    navAktiv('');
    W.startseite(`<p class="kennung">Modul WZ-08</p><h2>Nichts geht beim Schichtwechsel verloren</h2>
      <p>Statt Zettel am Schwarzen Brett: Jede Schicht trägt ein, welche Anlage läuft, eingeschränkt ist oder steht, was offen ist und worauf man achten muss. Die nächste Schicht bestätigt die Übernahme mit ihrem Namen.</p>
      <ul><li>Ampel je Anlage mit Notiz</li><li>Offene Punkte und Sicherheitshinweise</li><li>Laufende Störungen und freigeschaltete Anlagen werden automatisch angezeigt</li><li>Übernahme mit Name und Uhrzeit, danach nicht mehr änderbar</li></ul>`);
    return;
  }
  const h = decodeURIComponent(location.hash.slice(1));
  if (h === 'neu') ansichtNeu();
  else if (h.startsWith('uebergabe=')) ansichtDetail(h.slice(10));
  else ansichtListe();
  window.scrollTo(0, 0);
}
W.start();
