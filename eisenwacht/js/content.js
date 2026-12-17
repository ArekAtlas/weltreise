/* Inhalte: Kapitel, Dialoge, Ränge, Gegenstände, Edelsteine */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CONTENT = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const R = (rows, extra) => Object.assign({ rows }, extra || {});
  const TAUGHT_1 = ['mult', 'chest'];
  const TAUGHT_2 = TAUGHT_1.concat(['missingFactor']);
  const TAUGHT_3 = TAUGHT_2.concat(['div', 'umkehr']);
  const TAUGHT_4 = TAUGHT_3.concat(['pvs', 'pvsSteps', 'firstStep', 'missingOp', 'word']);

  const CHAPTERS = [
    {
      id: 'turm', title: 'Elras Turm', region: 'Talmark', giver: 'Elra', sigil: 'tower', npc: 'elra', scene: 'tower',
      topic: 'Einführung und Einmaleins',
      quest: 'Beweise der Zauberin Elra, dass du das Einmaleins beherrschst.',
      intro: [
        ['Elra', 'Endlich bist du wach! Ich habe dich bewusstlos am Waldrand gefunden.'],
        ['Elra', 'Letzte Nacht hat der Schattenfürst Morvak die Sonnenkrone von Eisenwacht gestohlen. Er hat ihre fünf Edelsteine aus der Krone gebrochen und über das ganze Land verstreut.'],
        ['Elra', 'Ohne die Krone wird es über dem Königreich nie wieder richtig hell. Aber die Juwelen verbergen sich hinter Zahlenrätseln. Nur wer klug rechnet, kann sie finden.'],
        ['Elra', 'Zeig mir, was du über das Einmaleins weißt. Dann wissen wir, ob du bereit bist.'],
        ['Du', 'Ein Schattenfürst? Na gut. Fangen wir an!']
      ],
      outro: [
        ['Elra', 'Sehr gut! Du rechnest schneller als mein Zauberlehrling.'],
        ['Elra', 'Geh hinunter nach Eisenwacht zum Schmied Brandt. In seiner Esse leuchtet seit gestern ein roter Stein – ich glaube, das ist der erste Edelstein!']
      ],
      reward: { gold: 50 },
      plan: [
        ['mult', R([3, 4])], ['mult', R([4, 6])], ['mult', R([3, 6])], ['mult', R([6, 7])],
        ['chest', R([3, 4, 6, 7], { kinds: ['mult', 'mult', 'mult'] })],
        ['mult', R([7, 8])], ['mult', R([8, 9])], ['mult', R([6, 9])], ['word', { level: 1, onlyMult: true }],
        ['mult', R([7, 9])], ['review', { topics: ['mult'], restrict: TAUGHT_1 }], ['mult', R(null)]
      ]
    },
    {
      id: 'schmiede', title: 'Brandts Schmiede', region: 'Talmark', giver: 'Brandt', sigil: 'anvil', npc: 'brandt', scene: 'forge',
      topic: 'Einmaleins und fehlende Faktoren',
      quest: 'Hilf Brandt beim Schmieden und finde die fehlenden Faktoren.',
      intro: [
        ['Brandt', 'Ha! Elra schickt dich? Dann pack mit an. In meiner Schmiede zählt jeder Hammerschlag.'],
        ['Brandt', 'Oft weiß ich, wie viele Nägel am Ende fertig sein müssen – aber nicht, wie viele in jede Kiste kommen. Dann musst du den fehlenden Faktor finden.'],
        ['Brandt', 'Arbeite sauber, dann bekommst du den roten Stein aus meiner Esse.']
      ],
      outro: [
        ['Brandt', 'Gute Arbeit! Du hast Hände wie ein Schmied und einen Kopf wie ein Gelehrter.'],
        ['Du', 'Der Stein in der Glut … das ist ja ein Rubin!'],
        ['Brandt', 'Nimm ihn mit. Die Händlerin Mila auf dem Marktplatz hat erzählt, dass ihr gestern ein blauer Stein in die Waage gefallen ist.']
      ],
      reward: { gold: 50, rune: 0 },
      plan: [
        ['mult', R([6, 7])], ['mult', R([7, 8])], ['missingFactor', R([4, 6])], ['mult', R([8, 9])],
        ['missingFactor', R([3, 7])], ['chest', R([6, 7, 8, 9], { kinds: ['mult', 'missingFactor', 'mult'] })],
        ['missingFactor', R([6, 7])], ['mult', R([9])], ['missingFactor', R([8, 9])], ['word', { level: 1, onlyMult: true }],
        ['review', { topics: ['mult', 'missing'], restrict: TAUGHT_2 }], ['missingFactor', R(null)]
      ]
    },
    {
      id: 'markt', title: 'Marktplatz von Eisenwacht', region: 'Talmark', giver: 'Mila', sigil: 'scales', npc: 'mila', scene: 'market',
      topic: 'Division und Umkehraufgaben',
      quest: 'Hilf Mila, ihre Waren gerecht aufzuteilen.',
      intro: [
        ['Mila', 'Hallo, Abenteurer! Du kommst genau richtig. Heute ist Markttag, und alles muss gerecht verteilt werden.'],
        ['Mila', 'Teilen ist Malnehmen rückwärts. Wer weiß, dass 6 · 4 = 24 ist, weiß auch, dass 24 : 4 = 6 ist.'],
        ['Mila', 'Hilf mir, dann schenke ich dir den blauen Stein, der so seltsam funkelt.']
      ],
      outro: [
        ['Mila', 'Jede Kiste stimmt, und kein Kunde hat geschimpft. Du bist ein Schatz!'],
        ['Mila', 'Hier ist der Saphir. Ich glaube, er gehört zu dir.'],
        ['Mila', 'Hauptmann Gerold auf dem Gutshof sucht Leute, die rechnen können. Seine Wachen verrechnen sich ständig beim Sold.']
      ],
      reward: { gold: 60, rune: 1 },
      plan: [
        ['div', R([3, 4])], ['div', R([4, 6])], ['umkehr', R([3, 4])], ['div', R([6, 8])],
        ['div', R([6, 7])], ['umkehr', R([6, 7, 8])], ['chest', R([2, 3, 4, 5, 6, 7, 8, 9], { kinds: ['div', 'div', 'missingFactor'], topic: 'div' })],
        ['div', R([8, 9])], ['word', { level: 1 }], ['umkehr', R(null)], ['word', { level: 1 }],
        ['review', { topics: ['mult', 'div', 'missing'], restrict: TAUGHT_3 }]
      ]
    },
    {
      id: 'hof', title: 'Gerolds Gutshof', region: 'Talmark', giver: 'Gerold', sigil: 'swords', npc: 'gerold', scene: 'farm',
      topic: 'Einführung in Punkt vor Strich',
      quest: 'Lerne bei Hauptmann Gerold die Regel „Punkt vor Strich“.',
      intro: [
        ['Gerold', 'Du bist der Neue, von dem alle reden? Dann hör gut zu.'],
        ['Gerold', 'Jede Wache bekommt 4 Silber. Für 3 Wachen und den Koch, der 5 Silber bekommt, rechnet mein Schreiber 5 + 3 · 4 – und kommt auf 32. Das ist falsch!'],
        ['Gerold', 'Es gilt: Punkt vor Strich. Erst malnehmen und teilen, dann plus und minus. 3 · 4 = 12, und 5 + 12 = 17.'],
        ['Gerold', 'Zeig mir, dass du das verstanden hast.']
      ],
      outro: [
        ['Gerold', 'Sauber gerechnet! Zum ersten Mal bekommt jede Wache den richtigen Sold.'],
        ['Gerold', 'Kapitänin Rena im Rotsegel-Hafen hat einen grünen Edelstein aus dem Meer gefischt. Aber ihre Mannschaft streitet sich ständig um die Beute.']
      ],
      reward: { gold: 80 },
      plan: [
        ['firstStep', { level: 1 }], ['pvs', { level: 1 }], ['pvs', { level: 1 }], ['firstStep', { level: 1 }],
        ['pvsSteps', { level: 1 }], ['pvs', { level: 1 }], ['missingOp', { level: 1 }], ['pvsSteps', { level: 1 }],
        ['word', { level: 2, build: true }], ['pvs', { level: 1 }], ['firstStep', { level: 1 }],
        ['review', { topics: ['mult', 'div'], restrict: TAUGHT_3 }]
      ]
    },
    {
      id: 'hafen', title: 'Rotsegel-Hafen', region: 'Nebelküste', giver: 'Rena', sigil: 'anchor', npc: 'rena', scene: 'coast',
      topic: 'Gemischte Punkt-vor-Strich-Aufgaben',
      quest: 'Hilf Kapitänin Rena, die Beute gerecht aufzuteilen.',
      intro: [
        ['Rena', 'Ahoi! Gerold schickt dich? Dann kannst du hoffentlich besser rechnen als meine Mannschaft.'],
        ['Rena', 'Jede Beute wird geteilt, jede Kiste gezählt, jeder Proviant bezahlt. Und jedes Mal gibt es Streit, weil einer falsch rechnet.'],
        ['Rena', 'Bring Ordnung in mein Logbuch, dann gehört dir der grüne Stein.']
      ],
      outro: [
        ['Rena', 'Kein Streit, keine Prügelei – das gab es auf meinem Schiff noch nie!'],
        ['Rena', 'Hier, der Smaragd. Er glitzert wie das Meer im Sommer.'],
        ['Rena', 'In der Räuberschlucht hat Räuberhauptmann Krell einen gelben Stein. Aber seine Räuber rechnen mit gezinkten Zahlen. Pass auf!']
      ],
      reward: { gold: 80, rune: 2 },
      plan: [
        ['pvs', { level: 2 }], ['firstStep', { level: 2 }], ['pvsSteps', { level: 2 }], ['missingOp', { level: 1 }],
        ['pvs', { level: 2 }], ['missingNum', { level: 2 }], ['word', { level: 2, build: true }],
        ['chest', { kinds: ['pvs', 'pvs', 'missingFactor'], topic: 'pvs' }], ['missingOp', { level: 2 }], ['pvs', { level: 2 }],
        ['firstStep', { level: 2 }], ['review', { topics: ['mult', 'div', 'pvs', 'missing'], restrict: TAUGHT_4 }]
      ]
    },
    {
      id: 'schlucht', title: 'Krells Räuberschlucht', region: 'Nebelküste', giver: 'Krell', sigil: 'daggers', npc: 'krell', scene: 'canyon',
      topic: 'Fehlerdetektiv und fehlende Rechenzeichen',
      quest: 'Entlarve die falschen Rechnungen der Räuber.',
      intro: [
        ['Krell', 'Halt! Wer in meine Schlucht will, muss nützlich sein.'],
        ['Krell', 'Meine Leute schreiben die Abrechnungen. Und irgendwer schummelt – oder kann einfach nicht rechnen.'],
        ['Krell', 'Finde jeden Fehler. Dann bekommst du den gelben Stein, den meine Späher gefunden haben.']
      ],
      outro: [
        ['Krell', 'Du hast mehr Fehler gefunden als meine ganze Bande zusammen. Respekt!'],
        ['Krell', 'Der Topas gehört dir. Ehrlich verdient – was man hier selten sagen kann.'],
        ['Krell', 'Den letzten Stein hat Morvak im Dunkeltal versteckt. Der Waldläufer Finn kennt dort jeden Pfad.']
      ],
      reward: { gold: 80, rune: 3 },
      plan: [
        ['fixError', { level: 2, kinds: ['pvs'] }], ['fixError', { level: 2, kinds: ['fact'] }], ['missingOp', { level: 2 }],
        ['fixError', { level: 2 }], ['missingOp', { level: 2 }], ['fixError', { level: 2, kinds: ['calc'] }],
        ['pvs', { level: 2 }], ['fixError', { level: 2 }], ['missingOp', { level: 2 }], ['fixError', { level: 2 }],
        ['word', { level: 2, build: true }], ['review', { topics: ['mult', 'div', 'pvs', 'missing', 'error'] }]
      ]
    },
    {
      id: 'dunkeltal', title: 'Das Dunkeltal', region: 'Dunkeltal', giver: 'Finn', sigil: 'bow', npc: 'finn', scene: 'valley',
      topic: 'Anspruchsvolle Misch- und Sachaufgaben',
      quest: 'Schlage dich mit dem Waldläufer Finn durch das Dunkeltal.',
      intro: [
        ['Finn', 'Du willst ins Dunkeltal? Mutig. Hier wimmelt es von Skeletten und Wölfen.'],
        ['Finn', 'Und überall liegen Rätsel, die Morvak aufgestellt hat. Lies jede Aufgabe genau – nicht jede Zahl, die jemand erwähnt, brauchst du auch.'],
        ['Finn', 'Bleib dicht hinter mir. Gehen wir!']
      ],
      outro: [
        ['Finn', 'Geschafft! Und schau mal, was in der alten Burgruine lag.'],
        ['Du', 'Der Amethyst! Jetzt habe ich alle fünf Edelsteine.'],
        ['Finn', 'Dann weißt du, was jetzt kommt. Morvak wartet im Schattentempel. Viel Glück, Freund.']
      ],
      reward: { gold: 100, rune: 4 },
      plan: [
        ['mixed', { level: 3 }], ['word', { level: 2, build: true, distractor: true }], ['pvs', { level: 3 }],
        ['firstStep', { level: 3 }], ['pvsSteps', { level: 3 }], ['word', { level: 2, build: true, distractor: true }],
        ['missingNum', { level: 3 }], ['fixError', { level: 3 }], ['missingOp', { level: 2 }],
        ['word', { level: 2, build: true, distractor: true }], ['mixed', { level: 3 }],
        ['review', { topics: ['mult', 'div', 'pvs', 'missing', 'error', 'word'] }]
      ]
    },
    {
      id: 'tempel', title: 'Der Schattentempel', region: 'Nebelküste', giver: 'Morvak', sigil: 'raven', npc: 'morvak', scene: 'temple', boss: true,
      topic: 'Endkampf gegen den Schattenfürsten',
      quest: 'Besiege den Schattenfürsten Morvak mit der Kraft der fünf Edelsteine.',
      intro: [
        ['Morvak', 'So, so. Der kleine Abenteurer hat also alle meine Steine eingesammelt.'],
        ['Morvak', 'Aber hier, in meinem Tempel, hilft dir das nichts. Die Dunkelheit gehört mir!'],
        ['Du', 'Die fünf Edelsteine leuchten, Morvak. Jede richtige Rechnung schickt dir ihr Licht entgegen!'],
        ['Morvak', 'Dann komm her und zeig, was du kannst!']
      ],
      outro: [
        ['Morvak', 'Nein … das Licht … geschlagen … von Zahlen …'],
        ['Elra', 'Du hast es geschafft! Die Edelsteine sitzen wieder in der Sonnenkrone, und über Eisenwacht scheint die Sonne.'],
        ['Elra', 'Du hast als Niemand angefangen. Heute bist du ein Drachenjäger. Diese Rüstung gehört dir.']
      ],
      reward: { gold: 200 },
      bossHp: 1000, bossHit: 100,
      plan: Array.from({ length: 10 }, (_, i) => ['mixed', { level: i < 4 ? 2 : 3 }])
    }
  ];

  // Die fünf Edelsteine der Sonnenkrone (intern weiter „runes“, damit alte Spielstände passen)
  const RUNES = [
    { name: 'Rubin', color: '#e8364a' },
    { name: 'Saphir', color: '#3a7ae8' },
    { name: 'Smaragd', color: '#2ec46a' },
    { name: 'Topas', color: '#f0b42a' },
    { name: 'Amethyst', color: '#a85ae8' }
  ];

  // Schwellen: Bei regulärem Durchspielen (jede Aufgabe mindestens 50 XP + 500 je Kapitel)
  // sind nach Kapitel k mindestens 1000·k XP erreicht. Zusätzlich muss die passende
  // Anzahl Kapitel abgeschlossen sein, damit Training den Rang nicht überholt.
  const RANKS = [
    { name: 'Sträfling', xp: 0, chapters: 0, line: ['Elra', 'Noch bist du nur ein Sträfling ohne Namen. Aber jeder Weg beginnt mit einem Schritt.'] },
    { name: 'Bauernknecht', xp: 800, chapters: 1, line: ['Gerold', 'Bauernknecht! Kein großer Titel – aber wer ehrlich arbeitet, wird stark.'] },
    { name: 'Lehrling', xp: 1800, chapters: 2, line: ['Brandt', 'Ab heute bist du mein Lehrling. Halte den Hammer gerade und den Kopf klar.'] },
    { name: 'Bandit', xp: 2800, chapters: 3, line: ['Krell', 'Ein Bandit, der rechnen kann? Selten. Und gefährlich!'] },
    { name: 'Pirat', xp: 3800, chapters: 4, line: ['Rena', 'Willkommen an Bord, Pirat! Wer die Beute richtig teilt, bekommt die beste Koje.'] },
    { name: 'Söldner', xp: 4800, chapters: 5, line: ['Gerold', 'Du bist jetzt ein Söldner. Meine Wachen werden neidisch – du rechnest besser als sie alle.'] },
    { name: 'Elite-Söldner', xp: 6600, chapters: 7, line: ['Gerold', 'Elite-Söldner. Nur die Besten tragen diesen Rang. Du gehörst dazu.'] },
    { name: 'Drachenjäger', xp: null, chapters: 8, bossOnly: true, line: ['Elra', 'Drachenjäger. Der höchste Rang, den ein Krieger erreichen kann. Du hast ihn dir verdient.'] }
  ];

  const ITEMS = [
    { id: 'ast', name: 'Schwerer Ast', slot: 'weapon', price: 15, power: 5, rank: 0, desc: 'Ein knorriger Knüppel. Besser als nichts.' },
    { id: 'rostschwert', name: 'Altes Schwert', slot: 'weapon', price: 40, power: 10, rank: 0, desc: 'Alt und schartig, aber es schneidet noch.' },
    { id: 'kurzschwert', name: 'Kurzschwert', slot: 'weapon', price: 70, power: 14, rank: 1, desc: 'Leicht und schnell – gut für den Anfang.' },
    { id: 'leder', name: 'Lederrüstung', slot: 'armor', price: 70, power: 10, rank: 0, desc: 'Gehärtetes Leder mit Riemen und Nieten.' },
    { id: 'breitschwert', name: 'Breitschwert', slot: 'weapon', price: 110, power: 18, rank: 2, desc: 'Eine breite, schwere Klinge mit fester Parierstange.' },
    { id: 'langschwert', name: 'Söldnerschwert', slot: 'weapon', price: 150, power: 22, rank: 3, desc: 'Die Waffe erfahrener Söldner. Gut ausbalanciert.' },
    { id: 'piratenruestung', name: 'Piratenrüstung', slot: 'armor', price: 180, power: 20, rank: 4, desc: 'Ein Mantel aus festem Stoff mit roter Schärpe.' },
    { id: 'magierrobe', name: 'Magierrobe', slot: 'armor', price: 220, power: 25, rank: 3, desc: 'Eine weite blaue Robe mit goldenen Borten. Ohne Waffe trägst du einen Zauberstab.' },
    { id: 'kriegsschwert', name: 'Kriegsschwert', slot: 'weapon', price: 220, power: 28, rank: 4, desc: 'Lang, schwer und gefürchtet auf jedem Schlachtfeld.' },
    { id: 'soeldnerruestung', name: 'Söldnerrüstung', slot: 'armor', price: 300, power: 35, rank: 5, desc: 'Stahlschulterstücke, Lederwams und ein roter Schal.' },
    { id: 'erzschwert', name: 'Drachenjägerschwert', slot: 'weapon', price: 320, power: 40, rank: 6, desc: 'Mit rotem Leder umwickelt, ein Drache ist in die Klinge geätzt.' },
    { id: 'paladinruestung', name: 'Paladinrüstung', slot: 'armor', price: 380, power: 45, rank: 6, desc: 'Glänzender Stahl mit weißem Wappenrock und blauem Umhang.' },
    { id: 'drachenruestung', name: 'Drachenjägerrüstung', slot: 'armor', price: null, power: 60, rank: 7, desc: 'Schwere Platten, Pelzkragen und ein Wappenrock mit Drachen. Nur wer den Schattenfürsten besiegt, darf sie tragen.', reward: true }
  ];

  const TOPICS = {
    mult: 'Einmaleins', div: 'Division & Umkehraufgaben', missing: 'Fehlende Zahlen & Zeichen',
    pvs: 'Punkt vor Strich', error: 'Fehlerdetektiv', word: 'Sachaufgaben'
  };

  const TRAINING = [
    { id: 'mult', name: 'Einmaleins', desc: 'Malaufgaben aus allen Reihen von 1 bis 10', pool: [['mult', {}], ['mult', {}], ['chest', { kinds: ['mult', 'mult', 'mult'] }]] },
    { id: 'div', name: 'Division', desc: 'Geteiltaufgaben und Umkehraufgaben', pool: [['div', {}], ['div', {}], ['umkehr', {}]] },
    { id: 'pvs', name: 'Punkt vor Strich', desc: 'Erst · und :, dann + und −', pool: [['pvs', { level: 1 }], ['pvs', { level: 2 }], ['firstStep', { level: 2 }], ['pvsSteps', { level: 2 }]] },
    { id: 'missing', name: 'Fehlende Zahlen', desc: 'Fehlende Faktoren, Zahlen und Rechenzeichen', pool: [['missingFactor', {}], ['missingOp', { level: 1 }], ['missingOp', { level: 2 }], ['missingNum', { level: 2 }]] },
    { id: 'mixed', name: 'Gemischte Aufgaben', desc: 'Alles durcheinander – mit Fehlerdetektiv und Sachaufgaben', pool: [['mixed', { level: 2 }], ['mixed', { level: 3 }], ['review', { topics: ['mult', 'div', 'pvs', 'missing', 'error', 'word'] }]] }
  ];

  const ARENA = [
    { id: 'mult', name: 'Einmaleins', pool: [['mult', {}]] },
    { id: 'div', name: 'Division', pool: [['div', {}]] },
    { id: 'missing', name: 'Fehlende Faktoren', pool: [['missingFactor', {}]] },
    { id: 'pvs', name: 'Punkt vor Strich', pool: [['pvs', { level: 1 }]] }
  ];

  return { CHAPTERS, RUNES, RANKS, ITEMS, TOPICS, TRAINING, ARENA };
});
