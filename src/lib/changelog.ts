/**
 * Novità mostrate nello sheet «Novità» quando l'app si aggiorna (come negli aggiornamenti delle app dello store).
 * REGOLA: a ogni PR la versione diventa 1.2.N (N sale di uno a ogni PR, la prima è 1.2.0) (controllata dalla CI «Controllo versione»): aggiungi QUI una voce in cima
 * (la più nuova per prima) e aggiorna "version" in package.json e package-lock.json con lo stesso numero.
 * Testi bilingui scritti qui, senza t(): non toccano il dizionario inglese.
 */
export type Bilingual = { it: string; en: string }
export type ChangelogEntry = { version: string; date: string; title: Bilingual; items: Bilingual[] }

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: '1.2.7',
    date: '2026-12-23',
    title: { it: 'Modifica le schede con l’IA, anche a voce', en: 'Edit sheets with AI, by voice too' },
    items: [
      { it: 'Coach: apri una scheda con la matita e tocca «Modifica con l’IA». Scrivi cosa cambiare e vedi il prima e dopo: niente cambia finché non applichi e salvi.', en: 'Coach: open a sheet with the pencil and tap “Edit with AI”. Write what to change and see the before and after: nothing changes until you apply and save.' },
      { it: 'Tocca il microfono per dettare la richiesta (fino a un minuto): diventa testo, che puoi correggere prima di inviarlo.', en: 'Tap the microphone to dictate your request (up to one minute): it becomes text you can correct before sending.' },
      { it: 'All’IA vanno solo gli esercizi, non le note né i dati degli atleti. C’è un limite giornaliero, condiviso con l’assistente ✨.', en: 'Only the exercises go to the AI, not the notes or athletes’ data. There is a daily limit, shared with the ✨ assistant.' },
    ],
  },
  {
    version: '1.2.6',
    date: '2026-12-23',
    title: { it: 'Nuovo stile Liquid Glass', en: 'New Liquid Glass style' },
    items: [
      { it: 'Vetro su barre, pulsanti e finestre; schede e liste su superfici piene, più facili da leggere. Vale per tutti i temi, chiari e scuri.', en: 'Glass on bars, buttons and panels; cards and lists on solid surfaces that are easier to read. It works with every theme, light and dark.' },
      { it: 'La barra in basso mostra i nomi delle sezioni e si stringe mentre scorri. I pulsanti in alto restano sempre a portata di mano.', en: 'The bottom bar shows section names and shrinks as you scroll. The buttons at the top always stay within reach.' },
      { it: 'Colori dei testi più leggibili, soprattutto le etichette come «Da fare» e «Completato».', en: 'More readable text colors, especially labels such as “To do” and “Completed”.' },
      { it: 'Cambiando sezione si riparte sempre dall’inizio della pagina.', en: 'Switching section now always starts from the top of the page.' },
    ],
  },
  {
    version: '1.2.5',
    date: '2026-12-23',
    title: { it: 'Mascotte per i gruppi', en: 'Mascots for groups' },
    items: [
      { it: 'Anche i gruppi hanno la loro mascotte, come gli atleti: scegli tra Maschi, Femmine e Misto quando crei il gruppo o dalla sua scheda (sezione «Mascotte»).', en: 'Groups now have their own mascot, just like athletes: choose Boys, Girls or Mixed when you create the group or from its card (“Mascot” section).' },
      { it: 'La mascotte compare al posto dell’icona nella scheda del gruppo. I gruppi esistenti partono con «Misto».', en: 'The mascot replaces the icon on the group’s card. Existing groups start with “Mixed”.' },
    ],
  },
  {
    version: '1.2.4',
    date: '2026-12-23',
    title: { it: 'Lezioni su Google Calendar', en: 'Lessons on Google Calendar' },
    items: [
      { it: 'Coach: attiva «Google Calendar» nel Profilo e le lezioni dei tuoi atleti e gruppi compaiono da sole in un calendario «FM Coach».', en: 'Coaches: turn on “Google Calendar” in your Profile and your athletes’ and groups’ lessons appear on their own in an “FM Coach” calendar.' },
      { it: 'Se una lezione cambia, si sposta o viene annullata, l’evento si aggiorna o sparisce. I gruppi con giorno e orario fissi hanno l’orario giusto.', en: 'If a lesson changes, moves or is cancelled, the event updates or disappears. Groups with a fixed day and time get the right time.' },
      { it: 'L’app tocca solo il calendario «FM Coach»: gli altri tuoi calendari non vengono letti.', en: 'The app only touches the “FM Coach” calendar: your other calendars are never read.' },
    ],
  },
  {
    version: '1.2.3',
    date: '2026-12-23',
    title: { it: 'Assistente IA per il coach', en: 'AI assistant for coaches' },
    items: [
      { it: 'Nuovo tasto ✨ in alto: chiedi all’assistente come si usa l’app e ti spiega dove toccare.', en: 'New ✨ button at the top: ask the assistant how to use the app and it tells you where to tap.' },
      { it: 'Risponde solo a domande sull’app: non vede i tuoi piani, non modifica nulla e ha un limite di domande al giorno.', en: 'It only answers questions about the app: it can’t see your plans, doesn’t change anything and has a daily question limit.' },
    ],
  },
  {
    version: '1.2.2',
    date: '2026-12-23',
    title: { it: 'Cos’è FM Coach', en: 'What is FM Coach' },
    items: [
      { it: 'Nuova pagina che spiega l’app, leggibile senza accedere: la trovi in fondo alla schermata di accesso.', en: 'New page explaining the app, readable without signing in: find it at the bottom of the sign-in screen.' },
    ],
  },
  {
    version: '1.2.1',
    date: '2026-12-23',
    title: { it: 'FM Coach cambia indirizzo', en: 'FM Coach has a new address' },
    items: [
      { it: 'Ora l’app si apre da francescomarziali-coach.it. Il vecchio indirizzo fm-coach.it porta da solo a quello nuovo.', en: 'The app now opens at francescomarziali-coach.it. The old address fm-coach.it takes you to the new one automatically.' },
      { it: 'Al primo ingresso dal nuovo indirizzo accedi di nuovo con lo stesso account Google: atleti, gruppi, schede e piani tornano da soli. Aspetto e notifiche vanno reimpostati.', en: 'The first time you open the new address, sign in again with the same Google account: athletes, groups, sheets and plans come back on their own. Appearance and notifications need to be set again.' },
      { it: 'Se avevi l’app sulla schermata Home, rimuovila e aggiungila di nuovo dal nuovo indirizzo.', en: 'If you had the app on your Home Screen, remove it and add it again from the new address.' },
      { it: 'Il piano personale salvato su Drive si ritrova anche su un dispositivo nuovo.', en: 'Your personal plan saved on Drive is now found on a new device too.' },
    ],
  },
  {
    version: '1.2.0',
    date: '2026-12-23',
    title: { it: 'Delega del coach', en: 'Coach delegation' },
    items: [
      { it: 'Il coach può delegare un account (Impostazioni → Delega, con l’email Google): nelle impostazioni dell’account delegato compare «Impersona Coach», che permette di agire come il coach, con i suoi atleti, piani e schede. Un avviso in alto ricorda che si sta agendo come lui e «Esci» riporta al proprio account. Il coach toglie la delega quando vuole.', en: 'The coach can delegate an account (Settings → Delegation, with their Google email): the delegate’s settings show “Impersona Coach”, which lets them act as the coach, with their athletes, plans and sheets. A banner at the top shows you are acting as them and “Esci” returns to your own account. The coach can remove the delegation at any time.' },
    ],
  },
  {
    version: '1.1.101',
    date: '2026-12-23',
    title: { it: 'Salva e chiudi in alto nei moduli', en: 'Save and close at the top of forms' },
    items: [
      { it: 'In tutti i moduli (nuovo allenamento, scheda, torneo, nuovo atleta, feedback…) la X per chiudere è in alto a sinistra e il check per salvare in alto a destra, sempre visibili anche scorrendo. Non ci sono più i tasti Annulla e Salva in fondo.', en: 'In every form (new workout, sheet, tournament, new athlete, feedback…) the X to close is at the top left and the check to save is at the top right, always visible while scrolling. The Cancel and Save buttons at the bottom are gone.' },
    ],
  },
  {
    version: '1.1.100',
    date: '2026-12-23',
    title: { it: 'Mascotte nelle schede atleta', en: 'Mascots on athlete cards' },
    items: [
      { it: 'Nella scheda di ogni atleta individuale compare la mascotte scelta per lui, sullo sfondo del colore assegnato.', en: 'Each individual athlete card now shows the mascot chosen for them, on their assigned colour.' },
      { it: 'Il tasto «+» e la coppa dei tornei in basso nel piano sono ora più distanziati.', en: 'The “+” button and the tournament trophy at the bottom of the plan are now spaced further apart.' },
    ],
  },
  {
    version: '1.1.99',
    date: '2026-12-22',
    title: { it: 'Avviso sui dati demo', en: 'Demo data notice' },
    items: [
      { it: 'Quando stai guardando i dati demo compare un banner in alto, con il tasto «Togli i dati demo» per rimuoverli subito.', en: 'When you are viewing demo data, a banner appears at the top with a “Remove demo data” button to get rid of them right away.' },
    ],
  },
  {
    version: '1.1.98',
    date: '2026-12-22',
    title: { it: 'Pulsanti in alto ridisegnati', en: 'Redesigned top buttons' },
    items: [
      { it: 'Impostazioni, sincronizza e notifiche sono ora tre cerchi separati e uguali, con fondo traslucido e bordo sottile. Il tasto di sincronizzazione non ha più la scritta: nuvola verde con check se è tutto ok, frecce gialle che girano durante la sincronizzazione, punto esclamativo rosso se c’è un problema.', en: 'Settings, sync and notifications are now three separate, identical circles with a translucent fill and thin border. The sync button has no label anymore: green cloud with a check when all is well, spinning yellow arrows while syncing, red exclamation mark on a problem.' },
    ],
  },
  {
    version: '1.1.97',
    date: '2026-12-22',
    title: { it: 'GitHub tra i collegamenti dell’autore', en: 'GitHub among the author’s links' },
    items: [
      { it: 'In Impostazioni → Info sull’app, sotto «Creata da», c’è ora anche il pulsante che porta al profilo GitHub dell’autore.', en: 'In Settings → About the app, under “Created by”, there is now also a button linking to the author’s GitHub profile.' },
    ],
  },
  {
    version: '1.1.96',
    date: '2026-12-22',
    title: { it: 'Notifiche: niente più schermata bloccata', en: 'Notifications: no more stuck screen' },
    items: [
      { it: 'Se l’attivazione delle notifiche non risponde, dopo qualche secondo compare un messaggio e puoi riprovare o toccare «Non ora», invece di restare bloccato.', en: 'If turning on notifications gets no response, after a few seconds a message appears and you can retry or tap “Not now” instead of staying stuck.' },
    ],
  },
  {
    version: '1.1.95',
    date: '2026-12-22',
    title: { it: 'Piccole rifiniture', en: 'Small refinements' },
    items: [
      { it: 'Il pallino arancione della sincronizzazione non resta più acceso per il coach quando non c’è nulla da inviare.', en: 'The orange sync dot no longer stays on for the coach when there is nothing to send.' },
      { it: 'Dopo un invito, la scheda dell’atleta o del gruppo mostra subito con chi è condiviso il piano.', en: 'After an invite, the athlete or group card immediately shows who the plan is shared with.' },
      { it: 'Il messaggio di conferma per annullare la condivisione non parla più di codici, che non esistono più.', en: 'The confirmation message for stopping sharing no longer mentions codes, which no longer exist.' },
    ],
  },
  {
    version: '1.1.94',
    date: '2026-12-22',
    title: { it: 'La mascotte Nostalgia in tutte le schermate', en: 'The Nostalgia mascot on every screen' },
    items: [
      { it: 'Con la Modalità Nostalgia la mascotte del coach ora cambia posa a seconda della schermata: saluto, pronto, esulta, recupero, confuso, lista vuota e novità.', en: 'In Nostalgia Mode the coach mascot now changes pose depending on the screen: welcome, ready, celebrating, resting, confused, empty list and news.' },
    ],
  },
  {
    version: '1.1.93',
    date: '2026-12-22',
    title: { it: 'Guida Home corretta e notifiche all’accesso', en: 'Fixed Home Screen guide and notifications at sign-in' },
    items: [
      { it: 'La guida per aggiungere l’app alla Home riconosce il browser: in Safari indica il menu ≡ accanto all’indirizzo e poi «Condividi» (il tasto non è sempre visibile), in Chrome una freccia mostra Condividi in alto a sinistra.', en: 'The Home Screen guide now detects your browser: in Safari it points to the ≡ menu next to the address and then “Share” (the button isn’t always visible); in Chrome an arrow shows Share at the top left.' },
      { it: 'L’ultimo passo della guida è «Chiudi questa guida e vai nella tua Schermata Home».', en: 'The last step of the guide is “Close this guide and go to your Home Screen”.' },
      { it: 'Dopo l’accesso, come prima cosa, l’app chiede di attivare le notifiche (se non sono già attive); su iPhone succede nell’app aggiunta alla Home.', en: 'After sign-in, the app first asks to turn on notifications (if not already on); on iPhone this happens in the app added to the Home Screen.' },
    ],
  },
  {
    version: '1.1.92',
    date: '2026-12-22',
    title: { it: 'Tour guidato aggiornato e più veloce', en: 'Updated, faster guided tour' },
    items: [
      { it: 'Il tour non parla più di codici d’invito: si invita con l’email Google dell’atleta e il piano compare da solo.', en: 'The tour no longer mentions invite codes: you invite with the athlete’s Google email and the plan shows up on its own.' },
      { it: 'Passi rivisti con le novità recenti («Fatto» in un tocco, carichi usati, importazione con la tua AI, calendario .ics).', en: 'Steps reviewed with the recent changes (one-tap “Done”, weights used, import with your own AI, .ics calendar).' },
      { it: 'Passaggio tra i passi molto più rapido: niente più attese di alcuni secondi dopo «Avanti».', en: 'Moving between steps is much faster: no more multi-second waits after “Next”.' },
    ],
  },
  {
    version: '1.1.90',
    date: '2026-12-22',
    title: { it: 'Importazione solo con il tuo AI', en: 'Import only with your own AI' },
    items: [
      { it: 'Tolta la conversione automatica dei file con Gemini: in Importa resta «Copia il prompt per l’AI», con le istruzioni per incollarlo nella tua AI e allegare il file.', en: 'Removed automatic file conversion with Gemini: in Import you keep “Copy the AI prompt”, with instructions to paste it into your own AI and attach the file.' },
      { it: 'Niente più codici d’invito: il coach scrive l’email Google dell’atleta (o dei componenti del gruppo) e l’atleta, accedendo con quell’account, trova da solo il suo piano.', en: 'No more invite codes: the coach writes the athlete’s (or group members’) Google email and the athlete, signing in with that account, finds their plan on their own.' },
      { it: 'Alla creazione di un atleta individuale si sceglie la mascotte.', en: 'When creating an individual athlete you choose the mascot.' },
      { it: 'Informativa e Condizioni d’uso aggiornate: l’app non invia più file a nessun servizio AI.', en: 'Privacy policy and Terms of use updated: the app no longer sends files to any AI service.' },
    ],
  },
  {
    version: '1.1.89',
    date: '2026-12-22',
    title: { it: 'Tutti i database in una sola cartella di Drive', en: 'All databases in a single Drive folder' },
    items: [
      { it: 'I file dei piani e il registro del coach stanno tutti in «Il mio Drive» > _fmcoach-DB, senza sottocartelle: aggiungere un atleta o un gruppo non crea nuove cartelle.', en: 'Plan files and the coach registry all live in “My Drive” > _fmcoach-DB, with no subfolders: adding an athlete or group creates no new folders.' },
      { it: 'I file creati nelle vecchie cartelle non vengono toccati.', en: 'Files created in the old folders are left untouched.' },
    ],
  },
  {
    version: '1.1.87',
    date: '2026-12-22',
    title: { it: 'Più veloce da usare: carichi, Piano, Oggi e calendario', en: 'Faster to use: weights, Plan, Today and calendar' },
    items: [
      { it: 'Nel feedback scrivi il carico che hai usato davvero per ogni esercizio: «Ultima volta» e il grafico usano quello, non quello della scheda.', en: 'In the feedback you enter the weight you actually used for each exercise: “Last time” and the chart use it, not the sheet’s.' },
      { it: 'Piano: il «+» crea subito un allenamento (il trofeo sopra crea un torneo), c’è la barra di avanzamento della settimana e il menu «Azioni» con Tornei e Importa / Esporta.', en: 'Plan: “+” creates a workout right away (the trophy above creates a tournament), with a weekly progress bar and an “Actions” menu with Tournaments and Import / Export.' },
      { it: 'Oggi: «Fatto» segna l’allenamento come completato in un tocco (con Ripristina); nell’appello c’è «Tutti presenti»; le card chiuse mostrano presenze e RPE.', en: 'Today: “Done” marks the workout as completed in one tap (with Restore); the attendance sheet has “All present”; collapsed cards show attendance and RPE.' },
      { it: 'Con molti atleti e gruppi: selettore compatto con ricerca e recenti, e ricerca nella lista di Atleti e Gruppi.', en: 'With many athletes and groups: a compact picker with search and recents, and search in the Athletes and Groups lists.' },
      { it: 'Importa / Esporta: prima di importare vedi un riepilogo con gli avvisi (sessioni vuote, esercizi senza parametri, doppioni, date lontane); nuovo calendario .ics con promemoria alle 08:00.', en: 'Import / Export: before importing you see a summary with warnings (empty sessions, exercises without parameters, duplicates, far dates); new .ics calendar with a reminder at 08:00.' },
      { it: 'In alto a destra ora c’è l’ingranaggio delle impostazioni; i tasti del timer sono più grandi; l’app si apre più in fretta perché le altre schede si caricano solo quando servono.', en: 'The top right now shows a settings gear; timer buttons are larger; the app opens faster because other tabs load only when needed.' },
    ],
  },
  {
    version: '1.0.86',
    date: '2026-12-22',
    title: { it: 'Più sicurezza negli inviti e testi legali', en: 'Safer invitations and legal texts' },
    items: [
      { it: 'Rimuovere un atleta o un gruppo ora chiude anche il codice d’invito e toglie le condivisioni su Drive: chi è stato rimosso non può più rientrare.', en: 'Removing an athlete or group now also closes the invite code and removes the Drive shares: someone who was removed can no longer get back in.' },
      { it: 'Un link d’invito aperto da fuori non collega più da solo al piano: l’atleta deve toccare «Collega» per confermare.', en: 'An invite link opened from outside no longer links to the plan by itself: the athlete must tap “Link” to confirm.' },
      { it: 'L’accesso con sessione persistente si accetta solo se l’hai avviato tu da questa app.', en: 'Persistent sign-in is accepted only if you started it from this app.' },
      { it: 'Le date scritte nei file condivisi non possono più essere nel futuro per far vincere sempre la loro versione.', en: 'Dates written in shared files can no longer be set in the future to always win.' },
      { it: 'Se il coach corregge l’email di un invito, il piano si condivide con l’indirizzo nuovo.', en: 'If the coach corrects an invitation email, the plan is shared with the new address.' },
      { it: 'Nuove Condizioni d’uso, avviso sui dati di salute nelle misurazioni e informativa privacy con l’email di contatto.', en: 'New Terms of use, a health-data notice on measurements and a privacy policy with a contact email.' },
    ],
  },
  {
    version: '1.0.85',
    date: '2026-12-22',
    title: { it: 'Rifiniture di coerenza visiva e pulizia locale', en: 'Visual consistency and local storage cleanup' },
    items: [
      { it: 'Uniformati gli angoli concentrici su tutte le righe e card incassate.', en: 'Unified concentric corners across all inset rows and cards.' },
      { it: 'La memoria locale delle card chiuse in «Oggi» elimina ora automaticamente gli ID di allenamenti non più presenti.', en: 'Collapsed card state on Today now automatically prunes IDs of deleted workouts.' },
    ],
  },
  {
    version: '1.0.84',
    date: '2026-12-22',
    title: { it: 'Schede forza più sicure da gestire', en: 'Safer strength sheet actions' },
    items: [
      { it: 'Il tasto Elimina nelle schede forza è ora separato da Modifica per evitare tocchi accidentali su telefono.', en: 'The Delete button on strength sheets is now separated from Edit to prevent accidental taps on mobile.' },
      { it: 'Resa più affidabile la riapertura dell’editor tra schede diverse.', en: 'Made reopening the sheet editor more reliable across different sheets.' },
    ],
  },
  {
    version: '1.0.83',
    date: '2026-12-22',
    title: { it: 'Testata di Gruppi e Atleti più ordinata', en: 'Cleaner Groups & Athletes header' },
    items: [
      { it: 'I pulsanti Aggiungi, Importa/Esporta e Riepilogo ora stanno su una riga dedicata sotto al titolo, come in Schede.', en: 'Add, Import/Export, and Monthly Recap now sit in a dedicated row below the title, matching Sheets.' },
    ],
  },
  {
    version: '1.0.82',
    date: '2026-12-22',
    title: { it: 'Navigazione più chiara su telefono e iPad', en: 'Clearer navigation on phone and iPad' },
    items: [
      { it: 'L’icona di «Oggi» ora è ben distinta da quella di «Piano».', en: 'The “Today” icon is now clearly distinct from “Plan”.' },
      { it: 'Su iPad verticale il contenuto sfrutta tutta la larghezza con la barra in basso; la barra laterale compare da orizzontale/PC.', en: 'On portrait iPad the content uses the full width with the bottom bar; the sidebar appears on landscape/desktop.' },
    ],
  },
  {
    version: '1.0.81',
    date: '2026-12-22',
    title: { it: 'Stato sincronizzazione più chiaro', en: 'Clearer sync status' },
    items: [
      { it: 'Il pulsante «Sincronizza» mostra un pallino ambra quando ci sono modifiche locali ancora da caricare su Drive.', en: 'The “Sync” button shows an amber dot when local changes are waiting to be uploaded to Drive.' },
      { it: 'Prima di uscire dall’account Google l’app avvisa se ci sono modifiche non ancora sincronizzate.', en: 'Before signing out of Google, the app warns you if there are unsynced local changes.' },
    ],
  },
  {
    version: '1.0.80',
    date: '2026-12-22',
    title: { it: 'Schermata iniziale più semplice', en: 'Simpler start screen' },
    items: [
      { it: 'Tolta la dicitura tecnica «permesso drive.file» dalla pagina iniziale.', en: 'Removed the technical “drive.file permission” wording from the start screen.' },
    ],
  },
  {
    version: '1.0.79',
    date: '2026-12-22',
    title: { it: 'Il tour guidato è in «Info sull’app»', en: 'The guided tour is in “About the app”' },
    items: [
      { it: 'Il tour guidato delle impostazioni si trova ora sotto «Info sull’app», accanto a «Novità».', en: 'The guided tour now lives under “About the app”, next to “What’s new”.' },
    ],
  },
  {
    version: '1.0.78',
    date: '2026-12-22',
    title: { it: 'Avvio e tour guidato più curati', en: 'Polished startup and guided tour' },
    items: [
      { it: 'Durante il caricamento iniziale ora compare il logo FM Coach al posto dei tre puntini.', en: 'During initial loading, the FM Coach logo now appears instead of plain dots.' },
      { it: 'Nel primo passo del tour guidato è ora visibile anche il tasto «Salta tour».', en: 'The first step of the guided tour now shows a visible “Skip tour” button.' },
    ],
  },
  {
    version: '1.0.77',
    date: '2026-12-22',
    title: { it: 'Condivisione rapida da Oggi', en: 'Quick sharing from Today' },
    items: [
      { it: 'Ogni allenamento del giorno ha ora il tasto Condividi per inviarlo subito su WhatsApp o con il menu del telefono.', en: 'Each workout card on Today now has a Share button to send it via WhatsApp or the native share sheet.' },
    ],
  },
  {
    version: '1.0.76',
    date: '2026-12-22',
    title: { it: 'Riprendi l’allenamento interrotto', en: 'Resume an interrupted workout' },
    items: [
      { it: 'Se chiudi l’app o si ricarica mentre il timer è aperto, in «Oggi» trovi «Riprendi allenamento»: riparti dal punto in cui eri, in pausa.', en: 'If the app is closed or reloads while the timer is open, “Today” shows “Resume workout”: pick up where you left off, paused.' },
      { it: 'L’allenamento interrotto resta disponibile per 12 ore; puoi anche scartarlo con la X.', en: 'An interrupted workout stays available for 12 hours; you can also discard it with the X.' },
    ],
  },
  {
    version: '1.0.75',
    date: '2026-12-22',
    title: { it: 'Storico dei carichi', en: 'Load history' },
    items: [
      { it: 'Sotto ogni esercizio compare «Ultima volta: 10 kg», ricavata dagli allenamenti già svolti.', en: 'Under each exercise you now see “Last time: 10 kg”, taken from workouts you already did.' },
      { it: 'Toccala per vedere il grafico dei carichi di quell’esercizio, con l’ultimo valore, la variazione e il record.', en: 'Tap it to see that exercise’s load chart, with the latest value, the change and the best.' },
    ],
  },
  {
    version: '1.0.74',
    date: '2026-12-22',
    title: { it: 'Ripristino rapido dopo eliminazione', en: 'Quick undo after deleting' },
    items: [
      { it: 'Dopo aver eliminato un allenamento o un torneo compare un avviso con il tasto «Ripristina» per annullare subito l’operazione.', en: 'After deleting a workout or tournament, a toast with an “Undo” button appears to restore it right away.' },
    ],
  },
  {
    version: '1.0.73',
    date: '2026-12-22',
    title: { it: 'Appello presenze più rapido', en: 'Faster attendance roll call' },
    items: [
      { it: 'Nel registro presenze ora trovi anche il tasto «Inverti» e pulsanti più comodi da toccare su telefono.', en: 'The attendance sheet now includes an “Invert” button and larger touch targets on mobile.' },
    ],
  },
  {
    version: '1.0.72',
    date: '2026-12-22',
    title: { it: 'Ritorno rapido a oggi nel Piano', en: 'Quick return to today in Plan' },
    items: [
      { it: 'Quando esplori una settimana o un mese diverso da quello attuale, compare il pulsante «Torna a oggi».', en: 'When browsing a different week or month, a “Back to today” button appears.' },
    ],
  },
  {
    version: '1.0.71',
    date: '2026-12-22',
    title: { it: 'Aggiornamento automatico dell’app', en: 'Automatic app updates' },
    items: [
      { it: 'Non serve più toccare «Aggiorna»: l’app si aggiorna da sola quando la apri o quando la metti in background.', en: 'No more tapping “Update”: the app updates itself when you open it or when you send it to the background.' },
      { it: 'Mai durante un timer di allenamento o mentre stai scrivendo un testo, così non perdi nulla.', en: 'Never during a workout timer or while you are typing, so you never lose anything.' },
    ],
  },
  {
    version: '1.0.70',
    date: '2026-12-22',
    title: { it: 'Ritocchi ai testi', en: 'Text tweaks' },
    items: [
      { it: 'Piccole correzioni ad alcuni testi dell’app.', en: 'Small fixes to some of the app’s texts.' },
    ],
  },
  {
    version: '1.0.69',
    date: '2026-12-22',
    title: { it: 'Liquid Glass aggiornato allo stile iOS 27', en: 'Liquid Glass refreshed for iOS 27' },
    items: [
      { it: 'Card più leggibili e pulite, con vetro riservato a navigazione, fogli e avvisi e bordi superiori più definiti nel tema scuro.', en: 'Cleaner, more readable cards, keeping glass on navigation, sheets, and alerts with crisper top edges in dark mode.' },
      { it: 'Nuova sfumatura morbida sotto il contenuto che scorre dietro la barra inferiore su telefono.', en: 'New soft scroll edge fade behind the floating bottom bar on mobile.' },
      { it: 'Nuova scelta «Stile vetro» (Vetro / Solido) in Impostazioni → Aspetto e pieno supporto all’alto contrasto di sistema.', en: 'New “Glass style” option (Glass / Solid) in Settings → Appearance plus full support for system high contrast.' },
    ],
  },
  {
    version: '1.0.68',
    date: '2026-12-22',
    title: { it: 'Guida per salvare l’app sulla Home', en: 'Guide to save the app on your Home Screen' },
    items: [
      { it: 'Su iPhone/iPad e Android, prima dell’accesso, una guida passo passo spiega come aggiungere FM Coach alla schermata Home (il dispositivo viene riconosciuto da solo). Si può saltare e si rivede da Impostazioni.', en: 'On iPhone/iPad and Android, before sign-in, a step-by-step guide shows how to add FM Coach to your Home Screen (your device is detected automatically). You can skip it and review it from Settings.' },
    ],
  },
  {
    version: '1.0.67',
    date: '2026-12-22',
    title: { it: 'Database su Drive in _fmcoachDB', en: 'Databases on Drive in _fmcoachDB' },
    items: [
      { it: 'I nuovi piani vengono salvati in «Il mio Drive» > _fmcoachDB, con una cartella per ogni atleta o gruppo; il registro del coach sta in _fmcoachDB/_main.', en: 'New plans are saved in “My Drive” > _fmcoachDB, with one folder per athlete or group; the coach registry lives in _fmcoachDB/_main.' },
      { it: 'I piani già esistenti restano in _duoDB/fmcoach e continuano a funzionare, con le loro condivisioni.', en: 'Existing plans stay in _duoDB/fmcoach and keep working, with their sharing.' },
    ],
  },
  {
    version: '1.0.66',
    date: '2026-12-22',
    title: { it: 'Aggiornamenti tecnici', en: 'Technical updates' },
    items: [
      { it: 'Aggiornate alcune librerie interne di supporto (patch di sicurezza e stabilità).', en: 'Updated a few supporting internal libraries (stability and maintenance patches).' },
    ],
  },
  {
    version: '1.0.61',
    date: '2026-12-21',
    title: { it: 'Ruolo Coach preimpostato dal regalo', en: 'Coach role preselected from gift link' },
    items: [
      { it: 'Arrivando all’app dalla pagina «?regalo», nella schermata di accesso l’opzione «Sono il Coach» è già selezionata.', en: 'When entering the app from the “?regalo” page, the “I’m the Coach” option is preselected on the sign-in screen.' },
    ],
  },
  {
    version: '1.0.60',
    date: '2026-12-21',
    title: { it: 'Accesso diretto alla dedica natalizia', en: 'Direct entry to the Christmas note' },
    items: [
      { it: 'Entrando dal link «?regalo» l’app imposta subito l’italiano e apre direttamente la schermata di Natale senza chiedere la lingua.', en: 'Opening the “?regalo” link now sets Italian automatically and opens the Christmas screen directly without the language picker.' },
    ],
  },
  {
    version: '1.0.59',
    date: '2026-12-21',
    title: { it: 'Tour guidato e testi più curati', en: 'Polished guided tour and labels' },
    items: [
      { it: 'Sistemata la disposizione di pallini, pulsanti e mascotte nel tour guidato su iPhone, iPad e PC.', en: 'Fixed progress dots, buttons, and mascot spacing in the guided tour on iPhone, iPad, and desktop.' },
      { it: 'Corretta in italiano l’etichetta «Sincronizza» nell’intestazione.', en: 'Fixed the Italian “Sincronizza” label in the header.' },
    ],
  },
  {
    version: '1.0.58',
    date: '2026-12-21',
    title: { it: 'Aggiornamenti natalizi', en: 'Christmas updates' },
    items: [
      { it: 'Aggiornata la schermata natalizia con nuovi testi, mascotte a tema, nevicata e decorazioni.', en: 'Updated the Christmas screen with new copy, themed mascots, snowfall, and decorations.' },
    ],
  },
  {
    version: '1.0.55',
    date: '2026-12-17',
    title: { it: 'Ritocchi ai testi', en: 'Text tweaks' },
    items: [
      { it: 'Piccole correzioni ad alcuni testi dell’app.', en: 'Small fixes to some of the app’s texts.' },
    ],
  },
  {
    version: '1.0.54',
    date: '2026-12-17',
    title: { it: 'Mascotte più vivaci', en: 'Livelier mascots' },
    items: [
      { it: 'Le mascotte ora hanno pose diverse a seconda della schermata: salutano all’accesso, indicano nel tour guidato, sono pronte prima del timer, esultano a fine allenamento.', en: 'The mascots now strike different poses on each screen: waving at sign-in, pointing in the guided tour, ready before the timer, cheering when the workout ends.' },
      { it: 'Nuove pose anche per il recupero del timer, le liste vuote, le «Novità» e la schermata d’errore.', en: 'New poses too for the timer’s rest phase, empty lists, “What’s new” and the error screen.' },
    ],
  },
  {
    version: '1.0.53',
    date: '2026-12-17',
    title: { it: 'Nuovo aspetto «Liquid Glass»', en: 'New “Liquid Glass” look' },
    items: [
      { it: 'Interfaccia ridisegnata con tre livelli di vetro: card, barre e fogli, controlli. Sfondo con sfumature morbide che danno profondità.', en: 'Redesigned interface with three glass levels: cards, bars and sheets, controls. Soft gradient background for a sense of depth.' },
      { it: 'Tasti, campi, interruttori e selettori più puliti, con un anello di focus morbido e una risposta al tocco più naturale.', en: 'Cleaner buttons, fields, switches and selectors, with a soft focus ring and more natural touch feedback.' },
      { it: 'I fogli si aprono con un’animazione elastica sopra uno sfondo sfocato. Il carattere ora è quello di sistema.', en: 'Sheets open with a springy animation over a blurred backdrop. The app now uses the system font.' },
      { it: 'Con «Riduci trasparenza» o «Riduci movimento» attivi l’app usa superfici piene e niente animazioni dello sfondo.', en: 'With “Reduce transparency” or “Reduce motion” turned on, the app uses solid surfaces and no background animation.' },
    ],
  },
  {
    version: '1.0.52',
    date: '2026-12-16',
    title: { it: 'Codici d’invito più sicuri', en: 'Safer invite codes' },
    items: [
      { it: 'Il codice d’invito ora è un codice casuale e non più l’identificativo del file: chi è stato tolto dal piano non può rientrare da solo.', en: 'The invite code is now a random code instead of the file ID: people removed from a plan can no longer let themselves back in.' },
      { it: 'Nuovo pulsante «Rinnova il codice»: il codice e il link vecchi smettono subito di funzionare.', en: 'New “Renew code” button: the old code and link stop working straight away.' },
      { it: 'Anche per i gruppi puoi annullare la condivisione e riattivare il codice.', en: 'You can now stop sharing and reactivate the code for groups too.' },
      { it: 'Se annulli la condivisione, l’app chiude prima il codice e ti avvisa se il server non lo conferma. I link d’invito vecchi funzionano ancora solo per chi ha già accesso.', en: 'When you stop sharing, the app closes the code first and warns you if the server doesn’t confirm it. Old invite links still work only for people who already have access.' },
    ],
  },
  {
    version: '1.0.51',
    date: '2026-12-15',
    title: { it: 'Informativa privacy completa', en: 'Complete privacy policy' },
    items: [
      { it: 'L’informativa privacy ora spiega anche basi giuridiche, dati sulla salute, minori, cookie (l’app non ne usa), tempi di conservazione, trasferimenti fuori dall’UE e i tuoi diritti, compreso il reclamo al Garante.', en: 'The privacy policy now also covers legal bases, health data, children, cookies (the app uses none), retention periods, transfers outside the EU and your rights, including complaints to the data protection authority.' },
      { it: 'Spiegato meglio cosa passa dal server nel collegamento coach–atleta e nell’importazione con AI.', en: 'Clearer explanation of what goes through the server for the coach–athlete link and AI import.' },
    ],
  },
  {
    version: '1.0.46',
    date: '2026-12-10',
    title: { it: 'Nuovo nome del progetto su GitHub', en: 'New project name on GitHub' },
    items: [
      { it: 'Il progetto su GitHub ora si chiama «fm-coach»: il link per le segnalazioni nell’informativa privacy punta al nuovo indirizzo.', en: 'The project on GitHub is now called “fm-coach”: the link for reports in the privacy notice points to the new address.' },
    ],
  },
  {
    version: '1.0.45',
    date: '2026-12-10',
    title: { it: 'Pubblicazione più affidabile', en: 'More reliable publishing' },
    items: [
      { it: 'Corretto un controllo automatico che a volte falliva per caso e bloccava la pubblicazione degli aggiornamenti.', en: 'Fixed an automatic check that sometimes failed at random and blocked updates from being published.' },
    ],
  },
  {
    version: '1.0.43',
    date: '2026-12-10',
    title: { it: 'PDF: una settimana per pagina, anche con il tema Junior', en: 'PDF: one week per page, also with the Junior theme' },
    items: [
      { it: 'Il PDF del piano è una tabella settimanale, una settimana per foglio: giorno, focus, esercizi, serie × rip, target/carico, durata/recupero. Ogni esercizio ha i suoi valori sulla stessa riga.', en: 'The plan PDF is a weekly table, one week per page: day, focus, exercises, sets × reps, target/load, duration/rest. Each exercise has its values on the same row.' },
      { it: 'Restano i colori delle discipline; in testa la mascotte del coach e il suo nome, in fondo il volume della settimana. Le schede di forza collegate si stampano con i loro esercizi.', en: 'Discipline colours stay; the coach mascot and name are at the top, the week’s volume at the bottom. Linked strength sheets are printed with their exercises.' },
      { it: 'Con il tema Junior Tennis Perugia attivo nelle impostazioni, il PDF ha i colori del club e il logo Junior in alto a sinistra.', en: 'With the Junior Tennis Perugia theme on in settings, the PDF uses the club colours with the Junior logo at the top left.' },
    ],
  },
  {
    version: '1.0.42',
    date: '2026-12-09',
    title: { it: 'Tornei, recuperi, ricerca e import delle schede', en: 'Tournaments, make-ups, search and sheet import' },
    items: [
      { it: 'Il «+» del Piano chiede se aggiungere un allenamento o un torneo. Il torneo va dal giorno al giorno, con categoria, superficie e turno raggiunto; la settimana prima il Piano ricorda lo scarico e «Oggi» conta i giorni che mancano.', en: 'The Plan’s “+” asks whether to add a workout or a tournament. A tournament runs from one day to another, with category, surface and round reached; the week before, the Plan reminds you to taper and “Today” counts down the days.' },
      { it: 'Recuperi tra gruppi: chi ha perso una sessione la recupera in un altro gruppo, e il riepilogo mensile conta le presenze di ogni allievo. Nel riepilogo le lezioni degli atleti ora si chiamano «sessioni private».', en: 'Make-ups between groups: a student who missed a session makes it up in another group, and the monthly recap counts each student’s attendance. In the recap, athletes’ lessons are now called “private sessions”.' },
      { it: 'Nel Piano la lente cerca in tutti gli allenamenti (anche negli esercizi e nei commenti), e «Copia settimana» copia nella prossima o in un altro atleta o gruppo.', en: 'In the Plan the magnifier searches all workouts (exercises and comments too), and “Copy week” copies to the next one or to another athlete or group.' },
      { it: 'Le schede di forza si importano da Excel, PDF o foto con l’AI e si esportano. In Progressi il grafico delle ore ha valori arrotondati e c’è l’elenco dei tornei giocati.', en: 'Strength sheets can be imported from Excel, PDF or photos with AI, and exported. In Progress the hours chart has rounded values, plus the tournaments played.' },
    ],
  },
  {
    version: '1.0.41',
    date: '2026-12-09',
    title: { it: 'Schede di forza e riepilogo mensile', en: 'Strength sheets and monthly recap' },
    items: [
      { it: 'Nuova scheda «Schede» in basso: il coach crea schede di forza, le condivide con un atleta o un gruppo (fino a 5 posti) e le può affinare per ognuno.', en: 'New “Sheets” tab at the bottom: the coach creates strength sheets, shares them with an athlete or group (up to 5 slots) and can refine them for each one.' },
      { it: 'Negli allenamenti di forza si sceglie la scheda da fare; se il coach non l’ha assegnata, la sceglie l’atleta in «Oggi» o nel feedback («Quale scheda hai fatto?»).', en: 'In strength workouts you pick the sheet to do; if the coach did not assign one, the athlete picks it in “Today” or in the feedback (“Which sheet did you do?”).' },
      { it: 'Il timer parte anche con gli esercizi della scheda, e le schede si possono comprimere per risparmiare spazio.', en: 'The timer also runs with the sheet’s exercises, and sheets can be collapsed to save space.' },
      { it: 'Nuovo «Riepilogo mensile» in Atleti: lezioni svolte, tariffa a lezione (solo tua), totale e messaggio pronto da mandare su WhatsApp.', en: 'New “Monthly recap” in Athletes: lessons done, rate per lesson (yours only), total and a ready-to-send WhatsApp message.' },
    ],
  },
  {
    version: '1.0.40',
    date: '2026-12-08',
    title: { it: 'Importa gli Excel con l’AI, molto meglio', en: 'Importing Excel with AI, much better' },
    items: [
      { it: 'Gli Excel con più fogli ti chiedono da quali fogli importare: gli appunti e gli altri fogli non finiscono più nel piano.', en: 'Excel files with several sheets ask which sheets to import from: notes and other sheets no longer end up in the plan.' },
      { it: 'I file lunghi vengono letti a blocchi, con l’avanzamento «Parte 2 di 5», così non si perdono righe; se la risposta dell’AI si interrompe, te lo diciamo.', en: 'Long files are read in parts, with progress like “Part 2 of 5”, so no rows are lost; if the AI’s reply is cut off, we tell you.' },
      { it: 'Le celle sono lette come le vedi in Excel: un «6-8» (ripetizioni) non diventa più una data. Se l’AI di Google è sovraccarica, l’app riprova da sola.', en: 'Cells are read as you see them in Excel: a “6-8” (reps) no longer turns into a date. If Google’s AI is overloaded, the app retries by itself.' },
    ],
  },
  {
    version: '1.0.39',
    date: '2026-12-07',
    title: { it: 'Importa i file Excel con l’AI', en: 'Import Excel files with AI' },
    items: [
      { it: 'Nell’importazione con l’AI puoi ora scegliere direttamente un file Excel (.xlsx): l’app lo legge, anche con più fogli, e l’AI lo trasforma in piano.', en: 'In AI import you can now pick an Excel file (.xlsx) directly: the app reads it, even with several sheets, and the AI turns it into a plan.' },
      { it: 'I vecchi file .xls vanno prima salvati come .xlsx; Word resta da esportare in PDF.', en: 'Old .xls files must first be saved as .xlsx; Word still needs exporting to PDF.' },
    ],
  },
  {
    version: '1.0.34',
    date: '2026-12-05',
    title: { it: 'Condividi con un solo tasto', en: 'Share with a single button' },
    items: [
      { it: 'Nel dettaglio dell’allenamento WhatsApp, PDF e Copia testo sono ora dietro un solo tasto tondo «Condividi».', en: 'In the workout detail, WhatsApp, PDF and Copy text now sit behind a single round “Share” button.' },
      { it: '«Completa & inserisci feedback» diventa «Completa» e «Modifica feedback» diventa «Feedback»: i pulsanti stanno su una riga sola.', en: '“Complete & add feedback” is now “Complete” and “Edit feedback” is now “Feedback”: the buttons fit on one line.' },
      { it: '«Salva come modello» è ora un tasto tondo accanto alla X, all’altezza del titolo.', en: '“Save as template” is now a round button next to the X, level with the title.' },
    ],
  },
  {
    version: '1.0.33',
    date: '2026-12-04',
    title: { it: 'Importa senza doppioni', en: 'Import without duplicates' },
    items: [
      { it: 'Nell’importazione c’è il nuovo interruttore «Sovrascrivi il piano esistente»: se è acceso, gli allenamenti già presenti negli stessi giorni del file vengono sostituiti.', en: 'Import has a new “Overwrite the existing plan” switch: when on, workouts already on the same days as the file are replaced.' },
      { it: 'Così puoi modificare un file e reimportarlo senza ritrovarti gli allenamenti doppi. Spento, tutto funziona come prima.', en: 'So you can edit a file and re-import it without ending up with duplicate workouts. When off, everything works as before.' },
    ],
  },
  {
    version: '1.0.32',
    date: '2026-12-04',
    title: { it: 'Oggi più compatta', en: 'A more compact Today' },
    items: [
      { it: 'Il pulsante «Timer rapido» passa accanto al titolo «Oggi»: la pagina guadagna spazio e si vedono più esercizi.', en: 'The “Quick timer” button moves next to the “Today” title: the page gains space and shows more exercises.' },
      { it: 'Gli allenamenti di «Oggi» si possono comprimere con la freccia: resta il titolo e il numero di esercizi, e l’app ricorda la scelta.', en: 'Workouts in “Today” can be collapsed with the arrow: the title and exercise count stay, and the app remembers your choice.' },
    ],
  },
  {
    version: '1.0.31',
    date: '2026-12-04',
    title: { it: 'Dati in ordine su Google Drive', en: 'Tidy data on Google Drive' },
    items: [
      { it: 'I nuovi piani non finiscono più sparsi nel tuo Drive: vengono salvati nella cartella _duoDB/fmcoach, creata in automatico.', en: 'New plans no longer end up scattered in your Drive: they are saved in the _duoDB/fmcoach folder, created automatically.' },
      { it: 'I piani già esistenti restano dove sono e continuano a funzionare.', en: 'Existing plans stay where they are and keep working.' },
    ],
  },
  {
    version: '1.0.30',
    date: '2026-12-04',
    title: { it: 'Nuovo look «Liquid Glass»', en: 'New “Liquid Glass” look' },
    items: [
      { it: 'Schede, pulsanti, barra in basso e fogli ora sono di vetro traslucido, con riflessi di luce e bordi luminosi, come nelle app più recenti di iPhone.', en: 'Cards, buttons, the bottom bar and sheets are now translucent glass with light reflections and glowing edges, like the latest iPhone apps.' },
      { it: 'Dimensioni e disposizione restano identiche: cambia solo l’aspetto, in chiaro e in scuro.', en: 'Sizes and layout stay exactly the same: only the look changes, in light and dark.' },
      { it: 'Se su iPhone hai attivato «Riduci trasparenza», l’app torna a superfici piene.', en: 'If you turned on “Reduce Transparency” on iPhone, the app switches back to solid surfaces.' },
    ],
  },
  {
    version: '1.0.29',
    date: '2026-12-03',
    title: { it: 'Barra in alto più pulita su iPhone', en: 'Cleaner top bar on iPhone' },
    items: [
      { it: 'Su iPhone la zona sopra l’intestazione (orologio e batteria) si fonde con lo sfondo, senza più la fascia sfocata.', en: 'On iPhone the area above the header (clock and battery) now blends with the background, with no more blurred band.' },
    ],
  },
  {
    version: '1.0.28',
    date: '2026-12-03',
    title: { it: 'Esci dall’account', en: 'Sign out' },
    items: [
      { it: 'Nelle Impostazioni c’è ora il pulsante «Esci» per scollegare il tuo account Google da questo dispositivo.', en: 'Settings now has a “Sign out” button to disconnect your Google account from this device.' },
      { it: 'Prima di uscire ti chiediamo conferma, così non lo fai per errore.', en: 'We ask for confirmation first, so you can’t do it by accident.' },
    ],
  },
  {
    version: '1.0.27',
    date: '2026-12-03',
    title: { it: 'Gli atleti entrano solo su invito', en: 'Athletes join by invitation only' },
    items: [
      { it: 'Gli atleti entrano solo su invito del coach: senza invito compare una schermata d’attesa con l’account Google da far invitare.', en: 'Athletes join by their coach’s invitation only: without one, a waiting screen shows the Google account to be invited.' },
      { it: 'L’atleta vede solo il piano assegnato dal coach: niente piano personale e niente dati demo. Il coach decide se può modificarlo.', en: 'Athletes see only the plan their coach assigned: no personal plan and no demo data. The coach decides whether it can be edited.' },
      { it: 'Nome e disciplina dell’atleta li decide il coach: nel profilo si leggono ma non si cambiano.', en: 'The athlete’s name and discipline are set by the coach: they can be read in the profile but not changed.' },
    ],
  },
  {
    version: '1.0.26',
    date: '2026-12-03',
    title: { it: 'Il ruolo Coach resta del coach', en: 'The Coach role stays with the coach' },
    items: [
      { it: 'Chi entra come atleta, o prova l’app senza account, non può più passare a «Coach» dalle impostazioni: la scelta compare solo per gli account del coach.', en: 'Anyone who enters as an athlete, or tries the app without an account, can no longer switch to “Coach” in Settings: the choice only appears for the coach’s accounts.' },
      { it: 'Il coach la ritrova dopo aver fatto l’accesso con Google, anche offline.', en: 'The coach gets it back after signing in with Google, even offline.' },
    ],
  },
  {
    version: '1.0.25',
    date: '2026-12-03',
    title: { it: 'Orari dei gruppi: più liberi e più ordinati', en: 'Group times: freer and tidier' },
    items: [
      { it: 'Ogni giorno può avere più orari: «Aggiungi orario» sotto il giorno.', en: 'Each day can have several times: “Add time” under the day.' },
      { it: 'Gli orari sono pillole strette, come i giorni.', en: 'Times are slim pills, like the days.' },
      { it: 'Corretto un errore: se il gruppo aveva un orario scritto a mano (es. «Lun - Mer - Ven 16:30 - 18:00») restava come riga in più anche dopo aver scelto i giorni; ora diventa un orario per ciascun giorno.', en: 'Fixed a bug: if a group had a hand-written time (e.g. “Mon - Wed - Fri 16:30 - 18:00”) it stayed as an extra row even after choosing the days; it now becomes one time per day.' },
    ],
  },
  {
    version: '1.0.24',
    date: '2026-12-03',
    title: { it: 'Etichetta del gruppo ordinata', en: 'Tidier group label' },
    items: [
      { it: 'Il nome del gruppo o dell’atleta può andare su due righe invece di essere tagliato.', en: 'The group or athlete name can wrap onto two lines instead of being cut off.' },
      { it: 'Nelle schede dei gruppi l’etichetta «Gruppo (6)» sta su una sola riga, senza andare a capo.', en: 'On group cards the “Group (6)” label now stays on a single line instead of wrapping.' },
    ],
  },
  {
    version: '1.0.23',
    date: '2026-12-03',
    title: { it: 'Intestazione più pulita', en: 'A cleaner header' },
    items: [
      { it: 'In alto a sinistra la mascotte del coach ora è libera, senza cornice.', en: 'At the top left the coach mascot is now free-standing, without a frame.' },
      { it: 'Sull’iPhone, con l’app installata, la striscia sotto la barra di stato ha lo stesso colore dello sfondo, così non risulta più sfocata.', en: 'On iPhone, with the app installed, the strip under the status bar now matches the background colour, so it no longer looks blurred.' },
    ],
  },
  {
    version: '1.0.22',
    date: '2026-12-03',
    title: { it: 'Piano a giorni comprimibili e nuova intestazione', en: 'Collapsible plan days and a new header' },
    items: [
      { it: 'Nel Piano ogni giorno si può chiudere o aprire con la freccia. I giorni passati partono chiusi.', en: 'In the Plan every day can be closed or opened with the arrow. Past days start closed.' },
      { it: 'Accanto a ogni giorno un’etichetta dice a che punto sei: verde «Completato» (o «2/3 completati»), gialla «Da fare», rossa se il giorno è passato e manca qualcosa.', en: 'Next to each day a badge tells you where you stand: green “Completed” (or “2/3 completed”), yellow “To do”, red if the day has passed and something is missing.' },
      { it: 'La barra in basso su telefono ora è solo icone: la sezione attiva si allarga in una pillola colorata.', en: 'On phones the bottom bar is now icons only: the active section widens into a coloured pill.' },
      { it: 'In alto ora c’è la mascotte del coach con «Coach Francesco Marziali». L’atleta vede l’iniziale del proprio nome al posto della mascotte, e quella del coach è un po’ più piccola.', en: 'The top bar now shows the coach mascot with “Coach Francesco Marziali”. Athletes see the initial of their name instead of the mascot, and the coach’s avatar is a little smaller.' },
    ],
  },
  {
    version: '1.0.21',
    date: '2026-12-03',
    title: { it: 'Anche i feedback si comprimono', en: 'Feedback collapses too' },
    items: [
      { it: 'Tocca «Ultimi feedback» per chiudere o riaprire la lista; l’app ricorda la tua scelta.', en: 'Tap “Latest feedback” to close or reopen the list; the app remembers your choice.' },
    ],
  },
  {
    version: '1.0.20',
    date: '2026-12-03',
    title: { it: 'Gruppi e atleti comprimibili', en: 'Collapsible groups and athletes' },
    items: [
      { it: 'Nelle schede Gruppi e Atleti ogni scheda si può comprimere con la freccia: resta solo il nome e la barra della settimana. L’app ricorda cosa hai chiuso.', en: 'In the Groups and Athletes tabs every card can be collapsed with the arrow: only the name and the week bar stay. The app remembers what you closed.' },
      { it: 'Gli «Ultimi feedback» sono più compatti: una lista unica con righe sottili, come gli esercizi.', en: 'The “Latest feedback” list is tighter: a single list with slim rows, like the exercises.' },
    ],
  },
  {
    version: '1.0.19',
    date: '2026-12-02',
    title: { it: 'Schermate più raccolte', en: 'Tighter screens' },
    items: [
      { it: 'Il Piano è più compatto: la settimana è un’unica lista, con una fascia per ogni giorno e gli allenamenti in righe sottili. Ne vedi molti di più senza scorrere.', en: 'The Plan is tighter: the week is a single list, with a band for each day and workouts in slim rows. You see a lot more without scrolling.' },
      { it: 'Anche «Oggi» occupa meno spazio: scheda dell’allenamento, esercizi e striscia della settimana più raccolti.', en: '“Today” also takes less room: the workout card, exercises and week strip are more compact.' },
    ],
  },
  {
    version: '1.0.18',
    date: '2026-12-02',
    title: { it: 'Il Piano mostra il periodo', en: 'The Plan shows the period' },
    items: [
      { it: 'Nel Piano, al posto di «Oggi», il pulsante al centro mostra la settimana o il mese che stai guardando.', en: 'In the Plan, instead of “Today”, the middle button shows the week or month you are looking at.' },
      { it: 'Toccalo per scegliere un’altra settimana (calendario a righe) o un mese (con l’anno); lì dentro c’è anche «Oggi».', en: 'Tap it to pick another week (calendar rows) or a month (with the year); “Today” is in there too.' },
      { it: 'Il selettore «Settimana / Mese» in alto non serve più e non c’è più.', en: 'The “Week / Month” switch at the top is no longer needed and is gone.' },
    ],
  },
  {
    version: '1.0.12',
    date: '2026-12-02',
    title: { it: 'Più solida e molto più utile', en: 'Sturdier and a lot more useful' },
    items: [
      { it: 'Nelle schede degli atleti «Individual Athlete» ora si legge «Atleta individuale».', en: 'On athlete cards, “Individual Athlete” now reads “Individual athlete” in your language.' },
      { it: 'Se l’app incontra un errore imprevisto non resta più la pagina bianca: compare una schermata con il tasto «Ricarica l’app».', en: 'If the app hits an unexpected error you no longer get a blank page: a screen with a “Reload the app” button appears.' },
      { it: 'Su Android e iPhone l’app ti propone di aggiungerla alla schermata Home (con il tasto «Installa» o le istruzioni passo passo), anche da Impostazioni.', en: 'On Android and iPhone the app suggests adding itself to your Home Screen (with an “Install” button or step-by-step instructions), also from Settings.' },
      { it: 'Più PDF da stampare: il piano completo o la sola settimana, con o senza feedback e RPE degli atleti; il registro presenze dei gruppi; il singolo allenamento.', en: 'More PDFs to print: the whole plan or just one week, with or without athletes’ feedback and RPE; the attendance register for groups; a single workout.' },
      { it: 'Dal dettaglio di un allenamento puoi mandarlo su WhatsApp (o copiarne il testo) con un tocco.', en: 'From a workout’s detail you can send it on WhatsApp (or copy its text) with one tap.' },
      { it: 'Modelli di allenamento: dal dettaglio di un allenamento «Salva come modello», poi «Da modello» quando ne crei uno nuovo. I modelli ti seguono su tutti i tuoi dispositivi.', en: 'Workout templates: from a workout’s detail choose “Save as template”, then “From template” when you create a new one. Templates follow you across all your devices.' },
      { it: 'Test fisici e misurazioni: salto, sprint, massimali, peso o misure tue, con ultimo valore, variazione, record e grafico. Il coach li registra nella scheda dell’atleta; l’atleta li vede in Progressi.', en: 'Physical tests and measurements: jump, sprint, maximal lifts, body weight or your own measures, with the latest value, change, best and a chart. The coach logs them in the athlete’s card; the athlete sees them in Progress.' },
      { it: 'Quando esce una versione nuova compare l’avviso «Nuova versione disponibile»: aggiorni tu, quando vuoi, anche dopo un allenamento.', en: 'When a new version comes out you see “New version available”: you update when you want, even after a workout.' },
    ],
  },
  {
    version: '1.0.11',
    date: '2026-12-02',
    title: { it: 'Rifiniture a «Info sull’app»', en: 'Polish for “About the app”' },
    items: [
      { it: 'Aprendo «Novità» le Impostazioni restano aperte dietro, e ci torni subito dopo averle chiuse.', en: 'Opening “What’s new” keeps Settings open behind it, so you are right back there when you close it.' },
      { it: '«Novità» ha una nuova icona, diversa da quella dell’importazione con l’AI.', en: '“What’s new” has a new icon, different from the AI import one.' },
      { it: 'In «Info sull’app» restano i collegamenti a LinkedIn e Instagram dell’autore.', en: 'The author’s LinkedIn and Instagram links stay in “About the app”.' },
    ],
  },
  {
    version: '1.0.10',
    date: '2026-12-02',
    title: { it: 'Info sull’app', en: 'About the app' },
    items: [
      { it: 'In Impostazioni c’è la nuova sezione «Info sull’app»: versione, novità e i riferimenti di chi l’ha creata.', en: 'Settings now has a new “About the app” section: version, what’s new and details about its creator.' },
      { it: 'Da lì puoi aprire il profilo dell’autore e la pagina GitHub del progetto.', en: 'From there you can open the author’s profile and the project’s GitHub page.' },
    ],
  },
  {
    version: '1.0.9',
    date: '2026-12-02',
    title: { it: 'Piano in PDF e mascotte Ragazzo e Ragazza', en: 'Plan as a PDF, and Boy and Girl mascots' },
    items: [
      { it: 'Nuovo: da Importa / Esporta puoi creare un PDF del piano completo, ordinato per settimane e pronto da stampare.', en: 'New: from Import / Export you can create a PDF of the whole plan, organised by week and ready to print.' },
      { it: 'Nella scelta della mascotte dell’atleta le due voci ora si chiamano «Ragazzo» e «Ragazza».', en: 'When choosing the athlete’s mascot, the two options are now called “Boy” and “Girl”.' },
    ],
  },
  {
    version: '1.0.8',
    date: '2026-12-02',
    title: { it: 'Scegli la tua lingua', en: 'Choose your language' },
    items: [
      { it: 'La prima cosa che vedi, prima ancora dell’accesso, è la scelta della lingua: italiano o inglese.', en: 'The very first thing you see, even before signing in, is the choice of language: Italian or English.' },
      { it: 'Puoi cambiarla quando vuoi da Impostazioni → Aspetto.', en: 'You can change it any time from Settings → Appearance.' },
      { it: 'La descrizione dell’app ora è «L’app ufficiale del Coach Francesco Marziali».', en: 'The app description is now “The official app of Coach Francesco Marziali”.' },
    ],
  },
  {
    version: '1.0.7',
    date: '2026-12-02',
    title: { it: 'FM Coach ha il suo indirizzo', en: 'FM Coach has its own address' },
    items: [
      { it: 'Ora l’app si apre da fm-coach.it.', en: 'The app now opens at fm-coach.it.' },
      { it: 'Se l’avevi aggiunta alla schermata Home dal vecchio indirizzo, rimuovila e aggiungila di nuovo da fm-coach.it.', en: 'If you had added it to your Home Screen from the old address, remove it and add it again from fm-coach.it.' },
    ],
  },
  {
    version: '1.0.6',
    date: '2026-12-02',
    title: { it: 'Nuove mascotte per gli atleti', en: 'New mascots for athletes' },
    items: [
      { it: 'Le mascotte degli atleti sono due tennisti con la fascia e la racchetta: un tennista e una tennista.', en: 'The athletes’ mascots are now two tennis players with a headband and a racket: a man and a woman.' },
      { it: 'Il coach può scegliere la mascotte di ogni atleta e di ogni gruppo: dall’icona delle impostazioni sulla scheda, alla voce Mascotte.', en: 'The coach can choose the mascot of each athlete and group: use the settings icon on the card, under Mascot.' },
      { it: 'La Modalità Nostalgia ha una mascotte nuova, con un’aria di superiorità.', en: 'Nostalgia Mode has a new mascot, with an air of superiority.' },
      { it: 'Il messaggio di benvenuto del tour guidato ora è dedicato a Francesco Marziali.', en: 'The welcome message of the guided tour is now dedicated to Francesco Marziali.' },
    ],
  },
  {
    version: '1.0.5',
    date: '2026-12-02',
    title: { it: 'Una nuova icona', en: 'A new icon' },
    items: [
      { it: 'L’icona di FM Coach ora è il mezzobusto del coach con il cappellino, su sfondo grigio scuro, con la scritta FM Coach.', en: 'The FM Coach icon is now the coach’s bust with the cap on a dark grey background, with the FM Coach name underneath.' },
      { it: 'Per vederla sulla schermata Home, aggiungi di nuovo l’app: le icone già installate si aggiornano da sole solo in parte.', en: 'To see it on your Home Screen, add the app again: icons that are already installed only partly update on their own.' },
    ],
  },
  {
    version: '1.0.4',
    date: '2026-12-01',
    title: { it: 'Una guida sola, e la Home a portata di mano', en: 'One guide, and the Home Screen at hand' },
    items: [
      { it: 'Il tour guidato ora spiega come aggiungere FM Coach alla schermata Home, con istruzioni separate per iPhone/iPad e Android.', en: 'The guided tour now explains how to add FM Coach to your Home Screen, with separate instructions for iPhone/iPad and Android.' },
      { it: 'Così si apre a schermo intero, anche senza connessione, e su iPhone puoi ricevere le notifiche.', en: 'This way it opens full screen, even offline, and on iPhone you can receive notifications.' },
      { it: 'Il tutorial iniziale non c’è più: la guida di benvenuto è il tour guidato, che parte da solo alla prima apertura e si rivede da Impostazioni.', en: 'The initial tutorial is gone: the welcome guide is now the guided tour, which starts on its own the first time you open the app and can be replayed from Settings.' },
    ],
  },
  {
    version: '1.0.3',
    date: '2026-12-01',
    title: { it: 'Rifiniture', en: 'Polish' },
    items: [
      { it: 'Piccoli aggiustamenti interni per tenere l’app in ordine.', en: 'Small internal tweaks to keep the app tidy.' },
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-01',
    title: { it: 'Sempre aggiornato', en: 'Always up to date' },
    items: [
      { it: 'Da ora, a ogni aggiornamento, qui trovi cosa è cambiato.', en: 'From now on, every update will tell you here what changed.' },
      { it: 'La versione dell’app si vede in fondo alle Impostazioni.', en: 'The app version is shown at the bottom of Settings.' },
      { it: 'Il logo ora dice FM Coach in ogni schermata.', en: 'The logo now reads FM Coach on every screen.' },
    ],
  },
  {
    version: '1.0.1',
    date: '2026-12-01',
    title: { it: 'Nasce FM Coach', en: 'Meet FM Coach' },
    items: [
      { it: 'Nuovo nome e nuova identità: l’app si chiama FM Coach.', en: 'New name and identity: the app is now called FM Coach.' },
    ],
  },
]
