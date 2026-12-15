/* Inhalte: Kapitel, Dialoge, Ränge, Gegenstände, Runen */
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
      id: 'turm', title: "Xardas' Turm", region: 'Khorinis', giver: 'Xardas', sigil: 'tower', scene: 'tower',
      topic: 'Einführung und Einmaleins',
      quest: 'Beweise Xardas, dass du das Einmaleins beherrschst.',
      intro: [
        ['Xardas', 'Du lebst. Gut. Ich habe dich aus den Trümmern geholt – halb tot und ohne Erinnerung.'],
        ['Xardas', 'Ein dunkler Magier namens Raven hat fünf uralte Runen gestohlen und über das ganze Land verstreut. Mit ihnen will er das Tor im Tempel des Adanos öffnen.'],
        ['Xardas', 'Die Runen gehorchen nur einem klaren Verstand. Wer rechnen kann, kann sie lesen. Zeig mir, was du über das Einmaleins weißt.'],
        ['Du', 'Ich erinnere mich an nichts … aber Zahlen? Die bekomme ich hin.']
      ],
      outro: [
        ['Xardas', 'Nicht schlecht für jemanden, der gerade noch unter Steinen lag.'],
        ['Xardas', 'Geh nach Khorinis. Der Schmied Harad sucht einen Lehrling. In seinem Erz glüht etwas, das nach Magie riecht.']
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
      id: 'schmiede', title: 'Harads Schmiede', region: 'Khorinis', giver: 'Harad', sigil: 'anvil', scene: 'forge',
      topic: 'Einmaleins und fehlende Faktoren',
      quest: 'Hilf Harad beim Schmieden und finde die fehlenden Faktoren.',
      intro: [
        ['Harad', 'Du willst Lehrling werden? In meiner Schmiede zählt jeder Hammerschlag.'],
        ['Harad', 'Manchmal weiß ich, wie viele Klingen am Ende fertig sein müssen – aber nicht, wie viele Schläge jede braucht. Dann muss man den fehlenden Faktor finden.'],
        ['Harad', 'Arbeite sauber, dann zeige ich dir den seltsamen Erzbrocken, der seit Tagen in meiner Esse glüht.']
      ],
      outro: [
        ['Harad', 'Gute Arbeit, Lehrling. Hier – dieser Erzbrocken ist zerbrochen, als du die letzte Klinge fertig hattest.'],
        ['Du', 'Darin steckt … eine Rune! Sie ist warm wie Glut.'],
        ['Harad', 'Bring sie fort, bevor sie mir die Schmiede abfackelt. Auf dem Marktplatz hat ein Händler etwas Ähnliches gesehen.']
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
      id: 'markt', title: 'Marktplatz von Khorinis', region: 'Khorinis', giver: 'Matteo', sigil: 'scales', scene: 'market',
      topic: 'Division und Umkehraufgaben',
      quest: 'Hilf Matteo, seine Waren gerecht aufzuteilen.',
      intro: [
        ['Matteo', 'Ah, ein neues Gesicht! Du kommst wie gerufen. Ich muss meine Waren gerecht auf Kisten und Kunden verteilen.'],
        ['Matteo', 'Teilen ist nichts anderes als Malnehmen rückwärts. Wer 6 · 4 = 24 kennt, weiß auch, dass 24 : 4 = 6 ist.'],
        ['Matteo', 'Hilf mir, und ich gebe dir etwas, das mir ein Reisender aus dem Minental verkauft hat. Es pfeift, wenn der Wind darüber streicht.']
      ],
      outro: [
        ['Matteo', 'Jede Kiste stimmt, kein Kunde beschwert sich. So einen Gehilfen hatte ich noch nie!'],
        ['Matteo', 'Hier ist die Rune. Sie wird mir sowieso unheimlich.'],
        ['Matteo', 'Übrigens: Lee und seine Söldner auf Onars Hof suchen Leute, die rechnen können. Onar zahlt schlecht – weil er schlecht rechnet.']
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
      id: 'hof', title: 'Onars Hof', region: 'Khorinis', giver: 'Lee', sigil: 'swords', scene: 'farm',
      topic: 'Einführung in Punkt vor Strich',
      quest: 'Lerne bei Lee die Regel „Punkt vor Strich“.',
      intro: [
        ['Lee', 'Du bist also der Neue, der rechnen kann. Dann hör gut zu.'],
        ['Lee', 'Onar zahlt jedem Söldner 4 Gold pro Woche. Für 3 Söldner und den Verwalter, der 5 Gold bekommt, rechnet er 5 + 3 · 4 – und kommt auf 32. Das ist falsch.'],
        ['Lee', 'Es gilt: Punkt vor Strich. Erst malnehmen und teilen, dann plus und minus. 3 · 4 = 12, dann 5 + 12 = 17.'],
        ['Lee', 'Zeig mir, dass du das kannst. Dann findest du hier einen Platz.']
      ],
      outro: [
        ['Lee', 'Sauber gerechnet. Onar hat zum ersten Mal den richtigen Sold bezahlt – und er ist darüber nicht glücklich.'],
        ['Lee', 'Ein alter Freund von mir, Greg, sitzt mit seinen Piraten in Jharkendar. Er hat eine Rune in seiner Beute gefunden und weiß nichts damit anzufangen.']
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
      id: 'piraten', title: 'Gregs Piratenlager', region: 'Jharkendar', giver: 'Greg', sigil: 'anchor', scene: 'coast',
      topic: 'Gemischte Punkt-vor-Strich-Aufgaben',
      quest: 'Hilf Greg, die Beute richtig aufzuteilen.',
      intro: [
        ['Greg', 'Lee schickt dich? Hmpf. Dann kannst du hoffentlich besser rechnen als meine Leute.'],
        ['Greg', 'Jede Beute wird geteilt, jeder Grog bezahlt, jede Kiste gezählt. Und jedes Mal streiten sie sich, weil einer falsch rechnet.'],
        ['Greg', 'Bring Ordnung in meine Bücher, dann gehört dir das blaue Ding, das wir aus dem Meer gefischt haben.']
      ],
      outro: [
        ['Greg', 'Zum ersten Mal seit Monaten hat sich keiner um die Beute geprügelt. Respekt.'],
        ['Greg', 'Hier, nimm die Rune. Sie ist immer feucht, egal wie lange sie in der Sonne liegt.'],
        ['Greg', 'Thorus und seine Banditen im Canyon rechnen mit gezinkten Zahlen. Ich wette, die haben auch so ein Ding.']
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
      id: 'banditen', title: "Thorus' Banditenlager", region: 'Jharkendar', giver: 'Thorus', sigil: 'daggers', scene: 'canyon',
      topic: 'Fehlerdetektiv und fehlende Rechenzeichen',
      quest: 'Entlarve die falschen Rechnungen der Banditen.',
      intro: [
        ['Thorus', 'Halt. Ins Lager kommt nur, wer nützlich ist.'],
        ['Thorus', 'Meine Leute schreiben die Abrechnungen. Und irgendwer betrügt mich dabei – oder ist einfach zu dumm zum Rechnen.'],
        ['Thorus', 'Finde jeden Fehler. Dann darfst du bleiben – und vielleicht zeige ich dir den Stein, den die Buddler aus der Mine geholt haben.']
      ],
      outro: [
        ['Thorus', 'Du hast mehr Fehler gefunden als meine ganze Wache. Ich sollte dich zum Kassenwart machen.'],
        ['Thorus', 'Der Stein gehört dir. Er ist schwer wie ein Fels, obwohl er so klein ist.'],
        ['Thorus', 'Wenn du Raven suchst: Erst musst du ins Minental. Ein Kerl namens Diego kennt dort jeden Weg.']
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
      id: 'minental', title: 'Minental', region: 'Minental', giver: 'Diego', sigil: 'bow', scene: 'valley',
      topic: 'Anspruchsvolle Misch- und Sachaufgaben',
      quest: 'Schlage dich mit Diego durch das Minental.',
      intro: [
        ['Diego', 'Du bist es! Ich hätte nicht gedacht, dass du hier noch einmal auftauchst.'],
        ['Diego', 'Das Minental ist gefährlicher als früher. Orks, Drachen – und überall Rechnungen, die nicht aufgehen.'],
        ['Diego', 'Lies jede Aufgabe genau. Nicht jede Zahl, die jemand erwähnt, brauchst du auch. Gehen wir.']
      ],
      outro: [
        ['Diego', 'Wir haben es geschafft. Und sieh mal, was in den Ruinen lag.'],
        ['Du', 'Die fünfte Rune. Sie leuchtet heller als alle anderen.'],
        ['Diego', 'Dann weißt du, was jetzt kommt. Raven wartet im Tempel des Adanos. Viel Glück, Freund.']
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
      id: 'tempel', title: 'Tempel des Adanos', region: 'Jharkendar', giver: 'Raven', sigil: 'raven', scene: 'temple', boss: true,
      topic: 'Endkampf gegen Raven',
      quest: 'Besiege Raven mit der Kraft der fünf Runen.',
      intro: [
        ['Raven', 'Du? Der kleine Sträfling aus der Kolonie? Du bist weit gekommen.'],
        ['Raven', 'Aber hier endet deine Reise. Die Macht dieses Tempels gehört mir!'],
        ['Du', 'Die fünf Runen sind bei mir, Raven. Jede richtige Rechnung lässt ihre Kraft auf dich los.'],
        ['Raven', 'Dann zeig, was du kannst!']
      ],
      outro: [
        ['Raven', 'Unmöglich … besiegt … von Zahlen …'],
        ['Xardas', 'Es ist vollbracht. Die Runen sind wieder vereint, und der Tempel ist sicher.'],
        ['Xardas', 'Du hast als Sträfling begonnen. Heute bist du ein Drachenjäger. Diese Rüstung gehört dir.']
      ],
      reward: { gold: 200 },
      bossHp: 1000, bossHit: 100,
      plan: Array.from({ length: 10 }, (_, i) => ['mixed', { level: i < 4 ? 2 : 3 }])
    }
  ];

  const RUNES = [
    { name: 'Feuerrune', color: '#e0662f' },
    { name: 'Windrune', color: '#9fd3c7' },
    { name: 'Wasserrune', color: '#4f8fd8' },
    { name: 'Erdrune', color: '#a0823f' },
    { name: 'Lichtrune', color: '#f2e08a' }
  ];

  // Schwellen: Bei regulärem Durchspielen (jede Aufgabe mindestens 50 XP + 500 je Kapitel)
  // sind nach Kapitel k mindestens 1000·k XP erreicht. Zusätzlich muss die passende
  // Anzahl Kapitel abgeschlossen sein, damit Training den Rang nicht überholt.
  const RANKS = [
    { name: 'Sträfling', xp: 0, chapters: 0, line: ['Xardas', 'Noch bist du nur ein Sträfling. Aber jeder Weg beginnt mit einem Schritt.'] },
    { name: 'Bauernknecht', xp: 800, chapters: 1, line: ['Xardas', 'Bauernknecht. Kein großer Titel – aber wer ehrlich arbeitet, wird stark.'] },
    { name: 'Lehrling', xp: 1800, chapters: 2, line: ['Harad', 'Ab heute bist du mein Lehrling. Halte den Hammer gerade und den Kopf klar.'] },
    { name: 'Bandit', xp: 2800, chapters: 3, line: ['Thorus', 'Ein Bandit, der rechnen kann? Selten. Und gefährlich.'] },
    { name: 'Pirat', xp: 3800, chapters: 4, line: ['Greg', 'Willkommen an Bord, Pirat. Wer die Beute richtig teilt, bekommt den besten Grog.'] },
    { name: 'Söldner', xp: 4800, chapters: 5, line: ['Lee', 'Du bist jetzt ein Söldner. Onar wird dich hassen – denn du rechnest besser als er.'] },
    { name: 'Elite-Söldner', xp: 6600, chapters: 7, line: ['Lee', 'Elite-Söldner. Nur die Besten tragen diesen Rang. Du gehörst dazu.'] },
    { name: 'Drachenjäger', xp: null, chapters: 8, bossOnly: true, line: ['Xardas', 'Drachenjäger. Der höchste Rang, den ein Krieger erreichen kann. Du hast ihn dir verdient.'] }
  ];

  const ITEMS = [
    { id: 'ast', name: 'Schwerer Ast', slot: 'weapon', price: 15, power: 5, rank: 0, desc: 'Ein knorriger Knüppel. Besser als nichts.' },
    { id: 'rostschwert', name: 'Rostiges Schwert', slot: 'weapon', price: 40, power: 10, rank: 0, desc: 'Alt und schartig, aber es schneidet noch.' },
    { id: 'leder', name: 'Lederrüstung', slot: 'armor', price: 70, power: 10, rank: 0, desc: 'Gehärtetes Leder mit Nieten.' },
    { id: 'langschwert', name: 'Edles Langschwert', slot: 'weapon', price: 140, power: 20, rank: 2, desc: 'Fein geschmiedet, gut ausbalanciert.' },
    { id: 'piratenruestung', name: 'Piratenrüstung', slot: 'armor', price: 180, power: 20, rank: 4, desc: 'Ein Mantel aus festem Stoff mit roter Schärpe.' },
    { id: 'magierrobe', name: 'Magierrobe', slot: 'armor', price: 220, power: 25, rank: 3, desc: 'Eine weite blaue Robe mit goldenen Borten. Ohne Waffe trägst du einen Zauberstab.' },
    { id: 'erzschwert', name: 'Erzschwert', slot: 'weapon', price: 250, power: 35, rank: 5, desc: 'Aus magischem Erz. Die Klinge schimmert blau.' },
    { id: 'soeldnerruestung', name: 'Schwere Söldnerrüstung', slot: 'armor', price: 300, power: 35, rank: 5, desc: 'Stahlplatten über Kettenhemd.' },
    { id: 'paladinruestung', name: 'Paladinrüstung', slot: 'armor', price: 380, power: 45, rank: 6, desc: 'Glänzender Stahl mit weißem Wappenrock und blauem Umhang.' },
    { id: 'drachenruestung', name: 'Schwere Drachenjägerrüstung', slot: 'armor', price: null, power: 60, rank: 7, desc: 'Nur wer Raven besiegt, darf sie tragen.', reward: true }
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
