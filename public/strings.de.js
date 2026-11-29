// German strings for the page. Same keys as strings.en.js; missing keys fall back to English.
window.LW_STRINGS = window.LW_STRINGS || {};
window.LW_STRINGS.de = {
  appName: 'Little Wins',
  locale: 'de',

  // Bottom tabs: [icon, label]
  tabs: {
    today: ['☀️', 'Heute'],
    week: ['⭐', 'Woche'],
    rew: ['🏆', 'Belohnungen'],
    hist: ['🕘', 'Verlauf'],
    set: ['⚙️', 'Einstellungen'],
  },

  // Header and shared bits
  header: (balance, stars) => `${balance} Pkt. · ${stars} ★`,
  pts: 'Pkt.',
  ptsRange: (a, b) => `${a}-${b} Pkt.`,
  star: '★',

  // Signed-out screen, invite and setup
  login: {
    codeIOS:
      'Auf iPhone oder iPad fügen Sie Little Wins zuerst zum Home-Bildschirm hinzu (Teilen ⬆️, dann „Zum Home-Bildschirm“), öffnen es von dort und geben den Code in der App ein.',
    signupTitle: 'Sie sind eingeladen, eine Familie anzulegen',
    signupHelp:
      'Melden Sie sich an, um Ihre Familie in diesem Little Wins anzulegen. Die Einladung funktioniert einmal.',
    signInWith: { google: 'Mit Google anmelden', github: 'Mit GitHub anmelden' },
    parentsOnly: 'Für Eltern',
    codeTitle: 'Code von einem Elternteil nutzen',
    codeHelp:
      'Gib auf dem Gerät des Kindes den Code ein, den ein Elternteil in den Einstellungen erstellt hat.',
    codePlaceholder: 'ABCD-EFGH-JK',
    codeButton: 'Dieses Gerät verbinden',
    codeFailed: 'Mit diesem Code hat es nicht geklappt. Bitte ein Elternteil um einen neuen.',
    joinTitle: (family) => `${family} beitreten`,
    joinHelp: 'Melde dich an, um dieser Familie als Elternteil beizutreten.',
    inviteInvalid:
      'Dieser Einladungslink funktioniert nicht. Er ist vielleicht abgelaufen oder wurde schon benutzt.',
    notNow: 'Jetzt nicht',
    networkError: 'Der Server ist nicht erreichbar. Versuch es noch einmal.',
    familyDeleted: 'Familie gelöscht.',
  },
  // The welcome on the sign-in page
  welcome: {
    tagline: 'Feiere die kleinen Erfolge, Stern für Stern.',
    perks: [
      ['⭐', 'Punkte und Sterne für das Gute'],
      ['🏆', 'Belohnungen, die die Familie gemeinsam aussucht'],
      ['🌈', 'Nur gute Nachrichten auf dem Bildschirm Ihres Kindes'],
    ],
  },
  legal: { about: 'Über Little Wins', privacy: 'Datenschutz', terms: 'Nutzungsbedingungen' },
  operator: {
    dashboard: 'Dashboard öffnen',
    dashboardHelp: 'Mehr Zahlen und die Einstellungen, am Computer.',
    idleAfter: 'Inaktive Familien gelöscht nach',
    days: (n) => `${n} Tagen`,
    never: 'nie',
    ofLimit: (n, max) => `${n} / ${max}`,
    familyInvites: 'Familien-Einladungen',
    familyInvitesHelp:
      'Nur eingeladene Familien können sich hier anmelden. Jeder Link funktioniert einmal, 30 Tage lang.',
    inviteFamily: 'Eine Familie einladen',
    familyInviteTitle: 'Einladungslink',
    familyInviteHelp: 'Senden Sie diesen Link an die Familie. Er funktioniert einmal.',
    familyInviteExpires: 'Läuft in 30 Tagen ab',
    title: 'Betreiber',
    help: 'Zahlen zu dieser Installation. Inhalte der Familien werden hier nie angezeigt.',
    loading: 'Wird geladen …',
    refresh: 'Aktualisieren',
    failed: 'Die Zahlen konnten nicht geladen werden. Versuch es noch einmal.',
    families: 'Familien',
    unclaimedFamilies: 'Nicht übernommene Familien',
    parents: 'Eltern',
    children: 'Kinder',
    devices: 'Geräte',
    activeDevices30d: 'Aktive Geräte (30 Tage)',
    entries: 'Einträge',
    dbSize: 'Datenbankgröße',
    mb: (n) => `${n} MB`,
    version: 'Version',
    uptime: 'Laufzeit',
    duration: (s) => {
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      return d ? `${d} Tg. ${h} Std.` : h ? `${h} Std. ${m} Min.` : `${m} Min.`;
    },
  },
  setup: {
    full: 'Dieses Little Wins ist im Moment voll: Es ist kein Platz für neue Familien.',
    askForPlace: 'Um einen Platz bitten',
    title: 'Familie einrichten',
    hello: (name) => `Willkommen, ${name}.`,
    familyName: 'Familienname',
    childName: 'Name des ersten Kindes',
    timeZone: 'Zeitzone',
    weekStart: 'Die Woche beginnt am',
    monday: 'Montag',
    sunday: 'Sonntag',
    starter: 'Mit einer Beispielliste für Verhalten und Belohnungen starten',
    penalties: 'Abzüge verwenden (sie ziehen Punkte ab)',
    warnings: 'Verwarnungen verwenden (ein Hinweis, ohne Punktabzug)',
    penaltiesHint:
      'Nur Eltern sehen sie, und sie lassen sich später in den Einstellungen einschalten.',
    language: 'Sprache',
    create: 'Erstellen',
    private:
      'Dieses Little Wins ist privat. Bitte ein Elternteil der Familie um einen Einladungslink und melde dich darüber an.',
    signOut: 'Abmelden',
  },

  // Toast and history descriptions
  undo: 'Rückgängig',
  undoLower: 'rückgängig',
  note: 'Notiz',
  noteLower: 'Notiz',
  notePrompt: 'Notiz für Eltern (Ihr Kind sieht sie nie). Leer lassen, um sie zu entfernen.',
  warningPrefix: '⚠ Verwarnung · ',

  // Next-reward ring
  ring: {
    allUnlocked: '🎉 Alles freigeschaltet!',
    next: 'Nächste Belohnung',
    pts: 'Pkt.',
  },

  // Celebration overlay
  party: {
    unlocked: 'Belohnung freigeschaltet!',
  },

  // Today tab
  today: {
    soFar: (n) => `+${n} heute, super!`,
    noneYet: 'Heute noch keine Punkte, los geht’s!',
    earn: 'Punkte sammeln',
    waysToEarn: 'So sammelst du Punkte',
    penalties: 'Abzüge',
    promptPoints: (min, max) => `Punkte (${min}-${max})`,
    confirmPenalty: (name) => `Abzug eintragen: ${name}?`,
    warnButton: (n) => `⚠${n}/2`,
  },

  // Week tab
  week: {
    wonStamp: '⭐ gewonnen!',
    prevLabel: 'Vorherige Woche',
    nextLabel: 'Nächste Woche',
    thisWeek: 'Diese Woche',
    weekOf: (d) => `Woche vom ${d}`,
    starsWon: (n) => ` · ${n} ★ gewonnen`,
    back: 'Zurück zu dieser Woche',
    challenges: 'Wochenchallenges',
    rule: 'Gewinne einen ★ mit mindestens 2 perfekten Tagen und keinem schlechten Tag in der Woche.',
    ruleParent: ' Tippe auf einen Tag: ✓ perfekt, ~ okay oder ✗ schlecht.',
    won: '★ gewonnen',
    perfectDays: (n) => `${n}/2 perfekte Tage`,
    aBadDay: ' · ein schlechter Tag',
    marks: { perfect: '✓', ok: '~', bad: '✗', none: '·' },
  },

  // Rewards tab
  rewards: {
    toGo: (stars, points) =>
      stars && points !== '0'
        ? `Noch ${stars} ★ und ${points} Punkte!`
        : stars
          ? `Noch ${stars} ★!`
          : `Noch ${points} Punkte!`,
    yourStars: (n) => `Deine Sterne: ${n}`,
    toNext: (n, name) => `Noch ${n} ★ für ${name}`,
    title: 'Belohnungen',
    unlocked: '✅ freigeschaltet',
    pointsPlus: (n) => `+ ${n} Pkt.`,
  },

  egg: {
    on: '🥚 Osterei (eigene Emojis wählen): an',
    off: '🥚 Osterei (eigene Emojis wählen): aus',
    found: 'Du hast das Geheimnis gefunden! Tippe auf ein Emoji, um es zu ändern.',
    title: 'Wähle dein Emoji',
    original: 'Das Original',
    done: '✓ Fertig',
  },
  notices: {
    on: '🔔 Mitteilungen auf dem Gerät: an',
    off: '🔔 Mitteilungen auf dem Gerät: aus',
    offer:
      'Bekomme eine Mitteilung auf diesem Gerät, wenn du eine Belohnung freischaltest oder ein Ziel erreichst.',
    turnOn: 'Mitteilungen einschalten',
    paired: (name) => `Dieses Telefon gehört jetzt ${name}.`,
    pairOffer:
      'Schalte die Mitteilungen gleich ein, solange du es in der Hand hast: Tippe auf Mitteilungen einschalten, dann auf Erlauben.',
    pairHint:
      'Mitteilungen auf dem Telefon? Erlaube sie hier, bevor du den Code eingibst; das Telefon bietet sie dann gleich beim Verbinden an.',
    notNow: 'Nicht jetzt',
  },
  reminder: {
    title: 'Abenderinnerung',
    help: 'Eine Erinnerung auf diesem Telefon, die Aufgaben des Tages einzutragen, nur wenn noch etwas offen ist. Sie läuft über den Benachrichtigungsdienst des Herstellers (Apple, Google oder Mozilla), der sie nicht lesen kann.',
    time: 'Erinnern um',
    turnOn: 'Auf diesem Telefon erinnern',
    save: 'Uhrzeit speichern',
    off: 'Ausschalten',
    on: (t) => `An: jeden Tag um ${t}, auf diesem Telefon.`,
    denied:
      'Benachrichtigungen für Little Wins sind blockiert. Erlauben Sie sie in den Einstellungen des Telefons oder Browsers und versuchen Sie es erneut.',
    unsupported:
      'Dieser Browser kann keine Erinnerungen anzeigen. Auf dem iPhone fügen Sie Little Wins zuerst zum Home-Bildschirm hinzu (Teilen, dann Zum Home-Bildschirm) und öffnen es von dort.',
    failed: 'Die Erinnerung konnte nicht eingeschaltet werden. Bitte erneut versuchen.',
  },
  // Adding Little Wins to the home screen
  install: {
    title: '📲 Little Wins zum Home-Bildschirm hinzufügen',
    help: 'Es öffnet sich wie eine App: im Vollbild, nur einen Tipp entfernt.',
    button: 'Installieren',
    notNow: 'Nicht jetzt',
    ios: 'Auf iPhone oder iPad: Teilen ⬆️ tippen, dann „Zum Home-Bildschirm“.',
  },
  cheer: {
    from: (who) => `von ${who}`,
    write: (name) => `💬 ${name} eine Nachricht schreiben`,
    change: 'Ändern',
    clear: 'Löschen',
    prompt: (name) =>
      `Eine kurze Nachricht für ${name} (bis zu 140 Zeichen). Sie erscheint eine Woche lang auf „Heute“. Leer lassen, um sie zu entfernen.`,
    streak: (n) => `🔥 ${n} perfekte Tage in Folge!`,
    best: '🏅 Beste Woche bisher!',
  },
  // The child's greeting on Today, by time of day
  greet: {
    morning: (n) => `Guten Morgen, ${n}!`,
    afternoon: (n) => `Guten Tag, ${n}!`,
    evening: (n) => `Guten Abend, ${n}!`,
  },
  // Kind words where a list is empty
  empty: {
    history: 'Hier ist noch nichts. Der erste Erfolg kommt bald!',
    rewards: 'Noch keine Belohnungen. Frag ein Elternteil!',
    rewardsParent:
      'Noch keine Belohnungen. Legen Sie die erste unter Einstellungen → Belohnungen an.',
    challenges: 'Diese Woche keine Aufgaben. Genieß die Punkte!',
    challengesParent:
      'Noch keine Wochenaufgaben. Legen Sie eine unter Einstellungen → Wochenaufgaben an.',
  },
  review: {
    open: 'Wochenrückblick',
    title: (name) => `Wochenrückblick: ${name}`,
    stars: 'Gewonnene Sterne',
    earned: 'Gesammelte Punkte',
    lost: 'Verlorene Punkte (Strafen)',
    warnings: 'Verwarnungen',
    perfectDays: 'Perfekte Tage',
    badDays: 'Schlechte Tage',
    byDay: 'Punkte pro Tag',
    challenges: 'Wochenaufgaben',
    top: 'Am häufigsten',
    warnedFor: 'Verwarnungen für',
    recent: 'Die letzten 4 Wochen',
    week: 'Woche ab',
    times: (n) => `${n}×`,
    none: 'Diese Woche wurde nichts eingetragen.',
    print: 'Drucken',
    back: 'Zurück zur Woche',
  },
  // History tab
  history: {
    today: 'Heute',
    yesterday: 'Gestern',
    title: 'Verlauf',
    warning: '⚠ Verwarnung',
    mark: 'Bewertung: ',
    // Challenge marks, by name
    markNames: { perfect: 'perfekt', ok: 'okay', bad: 'schlecht' },
  },

  // Settings tab
  settings: {
    pairIOS:
      'Auf einem iPhone oder iPad Little Wins zuerst zum Home-Bildschirm hinzufügen, dann den Code in der App eingeben.',
    fieldEmoji: 'Emoji',
    noEmoji: 'Kein Emoji',
    forLabel: (names) => `Für: ${names}`,
    forNobody: 'noch niemanden',
    forWho: 'Für wen?',
    forHelp: 'Alle Kinder ankreuzen heißt: für alle, auch für später hinzugefügte.',
    idleNote: (days) =>
      `Eine Familie, die ${days} Tage lang von keinem Telefon oder Browser genutzt wird, wird mit allen Daten gelöscht.`,
    family: 'Familie',
    familyName: 'Familienname',
    timeZone: 'Zeitzone',
    weekStart: 'Die Woche beginnt am',
    monday: 'Montag',
    sunday: 'Sonntag',
    language: 'Sprache',
    penaltiesSwitch: 'Abzüge verwenden (sie ziehen Punkte ab)',
    warningsSwitch: 'Verwarnungen verwenden (ein Hinweis, ohne Punktabzug)',
    penaltiesHint:
      'Nur Eltern sehen sie. Ausgeschaltet verschwinden sie aus Heute und den Einstellungen; frühere bleiben im Verlauf.',
    save: 'Speichern',
    children: 'Kinder',
    rename: 'Umbenennen',
    addChild: '+ Kind hinzufügen',
    confirmDeleteChild: (name) =>
      `${name} und den gesamten Verlauf löschen? Das lässt sich nicht rückgängig machen.`,
    parents: 'Eltern',
    owner: 'Inhaber',
    parentRole: 'Elternteil',
    you: 'du',
    makeOwner: 'Zum Inhaber machen',
    removeParent: 'Entfernen',
    confirmMakeOwner: (name) =>
      `${name} zum Inhaber machen? Du wirst dann ein normales Elternteil.`,
    confirmRemoveParent: (name) => `${name} aus der Familie entfernen?`,
    inviteParent: 'Elternteil einladen',
    inviteTitle: 'Einladungslink',
    inviteHelp: 'Schick diesen Link an das Elternteil. Er funktioniert nur einmal.',
    inviteExpires: 'Läuft in 7 Tagen ab',
    openInvites: 'Offene Einladungen',
    inviteSent: (date) => `Einladung gesendet am ${date}`,
    inviteUntil: (date) => `läuft ab am ${date}`,
    cancelInvite: 'Abbrechen',
    copy: 'Kopieren',
    copied: 'Kopiert',
    share: 'Teilen',
    done: 'Fertig',
    signOut: 'Abmelden',
    exportData: 'Alle unsere Daten herunterladen',
    deleteTitle: 'Diese Familie löschen',
    deleteWarning:
      'Dadurch werden alle Kinder, der Verlauf, Verhalten, Belohnungen und Geräte für die ganze Familie gelöscht. Das lässt sich nicht rückgängig machen. Lade vorher deine Daten herunter.',
    deleteType: 'Zur Bestätigung den Familiennamen eingeben',
    deleteButton: 'Familie löschen',
    confirmDeleteFamily:
      'Diese Familie mit allem, was dazugehört, löschen? Das lässt sich nicht rückgängig machen.',
    behaviors: 'Verhalten',
    penalties: 'Abzüge',
    challenges: 'Wochenchallenges',
    rewards: 'Belohnungen',
    devices: 'Geräte',
    edit: 'Bearbeiten',
    remove: '✕',
    add: '+ Neu',
    confirmRemoveItem: 'Das entfernen? Der bisherige Verlauf bleibt erhalten.',
    confirmRemoveReward: 'Diese Belohnung entfernen?',
    up: '▲',
    down: '▼',

    // Edit form titles, by what is edited
    editTitle: {
      target: 'Verhalten bearbeiten',
      penalty: 'Abzug bearbeiten',
      challenge: 'Challenge bearbeiten',
      reward: 'Belohnung bearbeiten',
      child: 'Kind bearbeiten',
    },
    addTitle: {
      target: 'Verhalten hinzufügen',
      penalty: 'Abzug hinzufügen',
      challenge: 'Challenge hinzufügen',
      reward: 'Belohnung hinzufügen',
      child: 'Kind hinzufügen',
    },
    fieldName: 'Name',
    fieldStars: 'Benötigte Sterne',
    fieldPoints: 'Benötigte Punkte',
    fieldNote: 'Hinweis (z. B. pro Tag)',
    fieldPenalty: 'Abgezogene Punkte',
    fieldMin: 'Punkte (min.)',
    fieldMax: 'Punkte (max.; wie min., wenn fest)',
    cancel: 'Abbrechen',

    // Devices
    devicesHelp:
      'Handys und Browser, die angemeldet sind. Melde ein Gerät ab, das verloren gegangen ist oder nicht mehr benutzt wird.',
    parentDevice: 'Elternteil',
    childDevice: 'Kind',
    deviceLabel: (who, device) => `${who} · ${device}`,
    addDevice: (name) => `Gerät für ${name} hinzufügen`,
    pairTitle: (name) => `Gerät für ${name}`,
    pairHelp: 'Öffne auf dem Gerät des Kindes den Link oder gib diesen Code ein.',
    expiresIn: (t) => `Läuft ab in ${t}`,
    expired: 'Abgelaufen',
    thisDevice: 'dieses Gerät',
    lastUsed: (ago) => `Zuletzt benutzt ${ago}`,
    loggedIn: (date) => `angemeldet am ${date}`,
    logOut: 'Abmelden',
    confirmLogOutMe: 'Dieses Gerät abmelden? Du musst dich danach neu anmelden.',
    confirmLogOutOther:
      'Dieses Gerät abmelden? Es muss sich danach neu anmelden oder neu verbunden werden.',
  },

  // "Last seen" wording
  ago: {
    justNow: 'gerade eben',
    min: (n) => `vor ${n} Min.`,
    hours: (n) => `vor ${n} Std.`,
    days: (n) => `vor ${n} Tagen`,
  },

  // Demo families (DEMO_FAMILIES=1) and the tour video
  demo: {
    tryTitle: 'Erst mal ausprobieren',
    tryHelp:
      'Öffne eine ausgedachte Familie, ganz ohne Anmeldung. Nichts, was du dort machst, wird gespeichert.',
    tryButton: 'Demo testen',
    videoTitle: 'In 30 Sekunden erklärt',
    videoHelp: 'Eine kurze Tour durch die App mit Erzählstimme.',
    watchButton: 'Video ansehen',
    videoLabel: 'Tour-Video',
    closeVideo: 'Schließen',
    bannerLabel: 'Demo',
    banner: (minutes) =>
      `Demo-Familie: ausgedachte Personen und Daten, nach ${minutes} Minuten ohne Nutzung gelöscht.`,
    childView: (name) => `Ansicht von ${name}`,
    parentView: 'Elternansicht',
    leave: 'Demo verlassen',
    off: 'Das ist eine Demo: Ein weiteres Elternteil einladen, ein Gerät für ein Kind hinzufügen, Geräte abmelden, Export und Löschen sind ausgeschaltet.',
    ended:
      'Die Demo wurde nach einer Weile ohne Nutzung beendet. Du kannst jederzeit eine neue starten.',
  },

  // The guided tour: a title (t) and a sentence or two (b) per step, by role
  tour: {
    offer: 'Neu hier? Eine kurze Tour zeigt dir das Wichtigste.',
    offerLabel: 'Tour-Angebot',
    take: 'Tour starten',
    noThanks: 'Nein danke',
    step: (n, total) => `Schritt ${n} von ${total}`,
    back: 'Zurück',
    next: 'Weiter',
    done: 'Fertig',
    close: 'Schließen',
    parent: {
      earn: {
        t: 'Punkte sammeln',
        b: 'Tippe auf +, wenn dein Kind eines davon macht. Bei einem Verhalten mit Spanne wirst du nach den Punkten gefragt.',
      },
      warn: {
        t: 'Verwarnungen',
        b: 'Eine Verwarnung ist ein sanfter Hinweis, pro Tag gezählt (1/2). Sie kostet keine Punkte.',
      },
      penalties: {
        t: 'Abzüge',
        b: 'Ein Abzug nimmt Punkte weg, sobald du bestätigst. Das Guthaben fällt nie unter null, und Kinder sehen Abzüge nie.',
      },
      marks: {
        t: 'Wochenchallenges',
        b: 'Tippe auf einen Tag: perfekt, okay oder schlecht. Zwei perfekte Tage und kein schlechter Tag bringen einen Stern für die Woche.',
      },
      rewards: {
        t: 'Belohnungen',
        b: 'Belohnungen werden mit Sternen und Punkten freigeschaltet. Der Ring zeigt, wie nah die nächste ist; es wird nichts ausgegeben.',
      },
      history: {
        t: 'Verlauf und Rückgängig',
        b: 'Alles Eingetragene, das Neueste zuerst. Mit Rückgängig korrigierst du einen Fehler, und das Guthaben wird neu berechnet.',
      },
      settings: {
        t: 'Einstellungen',
        b: 'Ändere Verhalten, Abzüge, Challenges und Belohnungen, füge Kinder hinzu und lade ein weiteres Elternteil ein.',
      },
      device: {
        t: 'Das Handy deines Kindes',
        b: 'Füge unter Geräte ein Gerät hinzu, um einen Einmalcode für das Handy deines Kindes zu bekommen. Es zeigt nur den Fortschritt deines Kindes: keine Abzüge, Verwarnungen oder Notizen.',
      },
    },
    child: {
      header: {
        t: 'Deine Punkte und Sterne',
        b: 'Deine Punkte und Sterne stehen immer ganz oben.',
      },
      ring: {
        t: 'Deine nächste Belohnung',
        b: 'Der Ring zeigt, wie nah du deiner nächsten Belohnung bist.',
      },
      earn: {
        t: 'So sammelst du',
        b: 'Dafür gibt es Punkte. Ein Elternteil trägt sie ein, wenn du sie schaffst.',
      },
      marks: {
        t: 'Diese Woche',
        b: 'Deine Challenges, Tag für Tag. Zwei perfekte Tage und kein schlechter Tag bringen einen Stern.',
      },
      rewards: { t: 'Belohnungen', b: 'Jede Belohnung und was dafür nötig ist. Weiter so!' },
    },
  },

  // Errors from the server, by the `code` it sends. Functions get the reply's extra fields.
  errors: {
    serviceFull: 'Dieses Little Wins ist im Moment voll: Es ist kein Platz für neue Familien.',
    login: 'Bitte melde dich neu an.',
    viewOnly: 'Dieses Gerät darf nur ansehen, nichts ändern.',
    badRequest: 'Das hat nicht geklappt. Versuch es noch einmal.',
    notFound: 'Das gibt es nicht mehr. Vielleicht wurde es auf einem anderen Gerät entfernt.',
    tooLarge: 'Das ist zu lang.',
    jsonOnly: 'Das hat nicht geklappt. Lade die Seite neu und versuch es noch einmal.',
    foreignOrigin: 'Anfrage von einer anderen Website abgelehnt.',
    serverError: 'Auf dem Server ist etwas schiefgelaufen. Versuch es noch einmal.',
    nameRequired: 'Ein Name ist erforderlich.',
    invalidDay: 'Dieser Tag ist ungültig.',
    invalidTimeZone: 'Unbekannte Zeitzone.',
    invalidLanguage: 'Unbekannte Sprache.',
    penaltiesOff: 'Abzüge sind für diese Familie ausgeschaltet.',
    warningsOff: 'Verwarnungen sind für diese Familie ausgeschaltet.',
    setupDone: 'Dieses Konto hat schon eine Familie.',
    setupNotAllowed: 'Schließe zuerst die Anmeldung ab.',
    privateInstance:
      'Dieses Little Wins ist privat. Bitte ein Elternteil der Familie um einen Einladungslink und melde dich darüber an.',
    lastChild: 'Eine Familie braucht mindestens ein Kind.',
    ownerOnly: 'Das kann nur der Inhaber.',
    notYourself: 'Das kannst du bei dir selbst nicht tun.',
    codeInvalid:
      'Dieser Code funktioniert nicht. Er ist vielleicht abgelaufen oder wurde schon benutzt. Bitte ein Elternteil um einen neuen.',
    limitReached: ({ limit }) =>
      `Diese Familie hat das Limit für ${
        {
          children: 'Kinder',
          parents: 'Eltern',
          items: 'Verhalten, Abzüge und Challenges',
          rewards: 'Belohnungen',
          devices: 'Geräte',
          entriesPerDay: 'Einträge heute',
        }[limit] || limit
      } erreicht.`,
    confirmFamilyName: 'Gib zur Bestätigung den Familiennamen genau so ein.',
    operatorOnly: 'Das können nur Betreiber sehen.',
    inviteInvalid:
      'Dieser Einladungslink funktioniert nicht. Er ist vielleicht abgelaufen oder wurde schon benutzt.',
    tooManyTries: ({ seconds }) => `Zu viele Versuche. Versuch es in ${seconds} s noch einmal.`,
    demoOff: 'Das ist in der Demo nicht verfügbar.',
    demoEnded:
      'Die Demo wurde nach einer Weile ohne Nutzung beendet. Du kannst jederzeit eine neue starten.',
    demoFull:
      'Alle Demo-Familien sind gerade belegt. Hol dir einen Tee und versuch es in ein paar Minuten noch einmal.',
  },
};
