.pragma library
// Everything the widget computes, without QML: texts in every language, date
// labels and groups, the new item built from the quick-add field, and the local
// copy with its outbox. tests/logic.test.mjs runs this file under Node.

// ── texts (generated from shared/i18n by shared/i18n/generate.mjs – edit the .json files) ──

// [code, name], in the order the language pickers show them
var LANGUAGES = [["bs","Bosanski"],["ca","Català"],["cs","Čeština"],["da","Dansk"],["de","Deutsch"],["et","Eesti"],["en","English"],["es","Español"],["fr","Français"],["ga","Gaeilge"],["gl","Galego"],["hr","Hrvatski"],["it","Italiano"],["lv","Latviešu"],["lt","Lietuvių"],["hu","Magyar"],["nl","Nederlands"],["nb","Norsk bokmål"],["pl","Polski"],["pt","Português"],["ro","Română"],["sq","Shqip"],["sk","Slovenčina"],["sl","Slovenščina"],["fi","Suomi"],["sv","Svenska"],["tr","Türkçe"],["el","Ελληνικά"],["be","Беларуская"],["bg","Български"],["mk","Македонски"],["ru","Русский"],["sr","Српски"],["uk","Українська"]];
var TEXTS = {
    en: {
        add_placeholder: "Add a task…",
        add_on: ["Add a task for Monday {d} {monthOf}…","Add a task for Tuesday {d} {monthOf}…","Add a task for Wednesday {d} {monthOf}…","Add a task for Thursday {d} {monthOf}…","Add a task for Friday {d} {monthOf}…","Add a task for Saturday {d} {monthOf}…","Add a task for Sunday {d} {monthOf}…"],
        date: "Date",
        time: "Time",
        reminder: "Reminder",
        needs_date: "select a date first",
        today: "Today",
        tomorrow: "Tomorrow",
        no_date: "No date",
        no_time: "No time",
        other_time: "Other time",
        ok: "OK",
        add_hint: "Enter adds the task · Esc cancels",
        yesterday: "Yesterday",
        empty: "No open tasks",
        nothing_soon: "No tasks today or tomorrow",
        offline: "Server unavailable",
        waiting: "Unsent changes: {n}",
        error: "Server error: {error}",
        refused: "The server rejected the task: {title}",
        not_configured: "Server not configured",
        not_configured_help: "Enter the server address and the access token in the widget settings.",
        configure: "Configure…",
        mark_done: "Mark as done",
        undo_deleted: "Deleted: {title}",
        undo_next: "Next date: {when}",
        until: "until {when}",
        group_overdue: "Overdue",
        group_today: "Today",
        group_tomorrow: "Tomorrow",
        group_week: "Next 7 days",
        group_later: "Later",
        group_nodate: "No date",
        reminder_none: "No reminder",
        reminder_at: "At start",
        reminder_minutes: "{n} min before",
        reminder_hour: "1 h before",
        reminder_day: "1 day before",
        reminder_day0: "On the day at 9:00",
        reminder_day1: "Day before at 9:00",
        reminder_day2: "2 days before at 9:00",
        title_countdowns: "Countdowns",
        add_countdown_placeholder: "Add a countdown…",
        countdowns_empty: "No countdowns",
        add_countdown: "Add a countdown",
        edit_countdown: "Edit countdown",
        edit_task: "Edit task",
        add_task: "Add a task",
        name: "Title",
        birthday: "Birthday",
        year_known: "Year known",
        give_year: "Include the year",
        reminders: "Reminders",
        countdown_reminders: "3 days before and on the day",
        countdown_hint: "Enter adds · Esc cancels",
        pick_date: "Select a date",
        will_be: "turns {n}",
        anniversary: {"one":"{n} year","other":"{n} years"},
        every_year: "every year",
        days_0: "today",
        days: {"one":"day","other":"days"},
        repeat: "Repeat",
        repeat_end: "End of repeat",
        repeat_until: "On a date",
        repeat_count: "Number of occurrences",
        repeat_never: "Never",
        repeat_DAILY: "Daily",
        repeat_WEEKLY: "Weekly",
        repeat_MONTHLY: "Monthly",
        repeat_YEARLY: "Yearly",
        repeat_every_DAILY: {"one":"Every {n} day","other":"Every {n} days"},
        repeat_every_WEEKLY: {"one":"Every {n} week","other":"Every {n} weeks"},
        repeat_every_MONTHLY: {"one":"Every {n} month","other":"Every {n} months"},
        repeat_every_YEARLY: {"one":"Every {n} year","other":"Every {n} years"},
        repeat_custom: "Custom",
        delete: "Delete",
        cancel: "Cancel",
        save: "Save",
        reminder_other: "Other (from TickTick)",
        untitled: "untitled",
        all_day: "all day",
        read_only: "{calendar} · read-only",
        color: "Colour",
        calendars_hint: "Click a calendar to edit it, drag it to change the order. The order sets the display priority. Changes apply on all devices.",
        replace_address: "The calendar will no longer be downloaded from its address and its events will be replaced by the file. Continue?",
        color_unsupported: "The server does not support this colour. Select another colour or update the server.",
        place: "Location",
        hide_failed: "The calendar could not be hidden: {error}",
        close: "Close",
        settings: "Settings",
        more_settings: "More settings",
        server: "Server",
        server_url: "Server address",
        server_url_tooltip: "The CheckThat server, e.g. http://server:16384",
        security_title: "Connection security",
        security_text: "The operator of the server is responsible for securing the connection. It is strongly recommended to use CheckThat only on a local network, through a secure tunnel (VPN) or over HTTPS.",
        token: "Access token",
        token_help: "Create the token on the server with the command: checkthat token create <device name>",
        look: "Appearance",
        language: "Language",
        language_system: "System language",
        background: "Background calendars",
        opacity: "Card opacity (%)",
        start_at_login: "Start at sign-in",
        shortcut: "Keyboard shortcut for adding",
        shortcut_press: "Press the new shortcut…",
        shortcut_taken: "The shortcut {shortcut} is already in use. Choose another.",
        quit: "Quit",
        version: "Version {version}",
        custom_time: "Other time",
        form_label: "{label}:",
        plasma_description: "Open tasks from the CheckThat server",
        start: "Start",
        end: "End",
        add: "Add",
        remove_end: "Remove the end",
        end_before_start: "The end is before the start",
        recognized: "Recognized:",
        note: "Note",
        back: "Back",
        undo: "Undo",
        sync: "Sync",
        syncing: "Syncing…",
        synced: "Synced",
        title_calendar: "Calendar",
        nothing_planned: "No planned items",
        done_lower: "done",
        over: "over",
        create_task: "Create as a task",
        hide_calendar: "Hide calendar",
        times_more: "{n}× more",
        title: "Tasks",
        agenda: "Agenda",
        visibility: "Visibility",
        tab_named: "{name} tab",
        rangeOff: "Do not show",
        rangeShort: "Today and tomorrow",
        rangeWeek: "Today, tomorrow and 7 days",
        rangeMonth: "Today and 30 days",
        rangeAll: "All",
        calendars_shown: "Showing {n} of {total}",
        no_calendars: "No calendars",
        connect_calendar: "Connect an external calendar",
        background_intro: "Events from external calendars (.ics) are shown together with your items and are read-only. The calendars are stored on the server and available on all devices.",
        add_calendar: "Add calendar",
        edit_calendar: "Edit calendar",
        from_address: "From an address",
        from_file: "From a file",
        calendar_url: "Calendar address (.ics)",
        calendar_url_hint: "webcal:// links are also supported. The server downloads the calendar immediately and then every hour.",
        pick_file: "Choose an .ics file",
        file_hint: "The events are stored unchanged. A newer file can be uploaded to the same calendar later.",
        name_from_calendar: "From the calendar",
        color_names: ["Teal","Orange","Pink","Light blue","Green","Red","Yellow","Grey","Blue","Violet","Lime","Brown","Burgundy","Salmon","Mint","Lavender"],
        wallpaper_color: "Material You, colour {place} of {total}",
        sample_event: "Maths lecture",
        upload_newer: "Upload a newer file",
        refresh_now: "Refresh now",
        delete_calendars: {"one":"Delete {n} calendar?","other":"Delete {n} calendars?"},
        delete_calendars_hint: "The events will be removed from all devices.",
        move_up: "Move up",
        move_down: "Move down",
        show_calendar: "Show {name}",
        uploaded_file: "Uploaded file",
        updated: "updated {ago}",
        just_now: "just now",
        minutes_ago: "{n} min ago",
        hours_ago: "{n} h ago",
        today_lower: "today",
        yesterday_lower: "yesterday",
        retry_in_an_hour: "next attempt in an hour",
        needs_server: "Server unavailable. Try again once the connection is restored.",
        calendar_error_invalid_url: "Invalid calendar address",
        calendar_error_unreachable: "The address is not responding",
        calendar_error_http_status: "The address responded with an error",
        calendar_error_not_ical: "Not an .ics calendar",
        calendar_error_too_large: "The calendar exceeds the allowed size",
        calendar_error_too_many_events: "The calendar exceeds the allowed number of events",
        calendar_error_invalid_name: "Enter a name",
        calendar_error_name_taken: "A calendar with this name already exists",
        calendar_error_other: "The operation failed",
        after_interval: "",
        every_DAILY: "Every",
        unit_DAILY: {"one":"day","other":"days"},
        every_WEEKLY: "Every",
        unit_WEEKLY: {"one":"week","other":"weeks"},
        every_MONTHLY: "Every",
        unit_MONTHLY: {"one":"month","other":"months"},
        every_YEARLY: "Every",
        unit_YEARLY: {"one":"year","other":"years"},
        weekdays: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
        weekdays_long: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
        months: ["January","February","March","April","May","June","July","August","September","October","November","December"],
        months_of: ["January","February","March","April","May","June","July","August","September","October","November","December"],
        months_short: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "W{n}",
        plural: "one",
        ordinal: "en",
        ordinal_forms: {"one":"{n}st","two":"{n}nd","few":"{n}rd","other":"{n}th"},
        rec_today: ["today","tonight"],
        rec_tomorrow: ["tomorrow","tmrw"],
        rec_after_tomorrow: ["day after tomorrow","the day after tomorrow"],
        rec_before: ["at","on","from","until","till","by","for"]
    },
    cs: {
        add_placeholder: "Přidat úkol…",
        add_on: ["Přidat na pondělí {d}. {monthOf}…","Přidat na úterý {d}. {monthOf}…","Přidat na středu {d}. {monthOf}…","Přidat na čtvrtek {d}. {monthOf}…","Přidat na pátek {d}. {monthOf}…","Přidat na sobotu {d}. {monthOf}…","Přidat na neděli {d}. {monthOf}…"],
        date: "Datum",
        time: "Čas",
        reminder: "Připomínka",
        needs_date: "nejprve vyberte datum",
        today: "Dnes",
        tomorrow: "Zítra",
        no_date: "Bez data",
        no_time: "Bez času",
        other_time: "Jiný čas",
        ok: "OK",
        add_hint: "Enter přidá úkol · Esc zruší",
        yesterday: "Včera",
        empty: "Žádné otevřené položky",
        nothing_soon: "Žádné položky na dnes a zítra",
        offline: "Server není dostupný",
        waiting: "Neodeslané změny: {n}",
        error: "Chyba serveru: {error}",
        refused: "Server položku odmítl: {title}",
        not_configured: "Server není nastaven",
        not_configured_help: "Zadejte adresu serveru a přístupový token v nastavení widgetu.",
        configure: "Nastavit…",
        mark_done: "Označit jako hotové",
        undo_deleted: "Smazáno: {title}",
        undo_next: "Další termín: {when}",
        until: "do {when}",
        group_overdue: "Prošlé",
        group_today: "Dnes",
        group_tomorrow: "Zítra",
        group_week: "Příštích 7 dní",
        group_later: "Později",
        group_nodate: "Bez data",
        reminder_none: "Bez připomínky",
        reminder_at: "V čas",
        reminder_minutes: "{n} min předem",
        reminder_hour: "1 h předem",
        reminder_day: "1 den předem",
        reminder_day0: "V den v 9:00",
        reminder_day1: "Den předem v 9:00",
        reminder_day2: "2 dny předem v 9:00",
        title_countdowns: "Odpočty",
        add_countdown_placeholder: "Přidat odpočet…",
        countdowns_empty: "Žádné odpočty",
        add_countdown: "Přidat odpočet",
        edit_countdown: "Upravit odpočet",
        edit_task: "Upravit úkol",
        add_task: "Přidat úkol",
        name: "Název",
        birthday: "Narozeniny",
        year_known: "Známý rok",
        give_year: "Uvést rok",
        reminders: "Připomínky",
        countdown_reminders: "3 dny předem a v den",
        countdown_hint: "Enter přidá · Esc zruší",
        pick_date: "Vyberte datum",
        will_be: "{n}. narozeniny",
        anniversary: "{n}. výročí",
        every_year: "každý rok",
        days_0: "dnes",
        days: {"one":"den","few":"dny","other":"dní"},
        repeat: "Opakování",
        repeat_end: "Konec opakování",
        repeat_until: "K datu",
        repeat_count: "Počet opakování",
        repeat_never: "Nikdy",
        repeat_DAILY: "Denně",
        repeat_WEEKLY: "Týdně",
        repeat_MONTHLY: "Měsíčně",
        repeat_YEARLY: "Ročně",
        repeat_every_DAILY: "Každý {n}. den",
        repeat_every_WEEKLY: "Každý {n}. týden",
        repeat_every_MONTHLY: "Každý {n}. měsíc",
        repeat_every_YEARLY: "Každý {n}. rok",
        repeat_custom: "Vlastní",
        delete: "Smazat",
        cancel: "Zrušit",
        save: "Uložit",
        reminder_other: "Jiná (z TickTicku)",
        untitled: "bez názvu",
        all_day: "celý den",
        read_only: "{calendar} · pouze pro čtení",
        color: "Barva",
        calendars_hint: "Klepnutím kalendář upravíte, tažením změníte pořadí. Pořadí určuje prioritu zobrazení. Změny platí na všech zařízeních.",
        replace_address: "Kalendář se přestane stahovat z adresy a jeho události se nahradí obsahem souboru. Pokračovat?",
        color_unsupported: "Server tuto barvu nepodporuje. Zvolte jinou barvu nebo aktualizujte server.",
        place: "Místo",
        hide_failed: "Kalendář se nepodařilo skrýt: {error}",
        close: "Zavřít",
        settings: "Nastavení",
        more_settings: "Další nastavení",
        server: "Server",
        server_url: "Adresa serveru",
        server_url_tooltip: "Server CheckThat, např. http://server:16384",
        security_title: "Zabezpečení spojení",
        security_text: "Za zabezpečení spojení odpovídá provozovatel serveru. Důrazně se doporučuje používat CheckThat pouze v místní síti, prostřednictvím zabezpečeného tunelu (VPN) nebo přes HTTPS.",
        token: "Přístupový token",
        token_help: "Token vytvoříte na serveru příkazem: checkthat token create <název zařízení>",
        look: "Vzhled",
        language: "Jazyk",
        language_system: "Podle systému",
        background: "Podkladové kalendáře",
        opacity: "Krytí karty (%)",
        start_at_login: "Spouštět po přihlášení",
        shortcut: "Klávesová zkratka pro přidání",
        shortcut_press: "Stiskněte novou zkratku…",
        shortcut_taken: "Zkratka {shortcut} je již obsazena. Zvolte jinou.",
        quit: "Ukončit",
        version: "Verze {version}",
        custom_time: "Jiný čas",
        form_label: "{label}:",
        plasma_description: "Otevřené úkoly ze serveru CheckThat",
        start: "Začátek",
        end: "Konec",
        add: "Přidat",
        remove_end: "Odebrat konec",
        end_before_start: "Konec je před začátkem",
        recognized: "Rozpoznáno:",
        note: "Poznámka",
        back: "Zpět",
        undo: "Vrátit zpět",
        sync: "Synchronizovat",
        syncing: "Probíhá synchronizace…",
        synced: "Synchronizováno",
        title_calendar: "Kalendář",
        nothing_planned: "Žádné naplánované položky",
        done_lower: "hotovo",
        over: "proběhlo",
        create_task: "Vytvořit jako úkol",
        hide_calendar: "Skrýt kalendář",
        times_more: "ještě {n}×",
        title: "Úkoly",
        agenda: "Agenda",
        visibility: "Viditelnost",
        tab_named: "Záložka {name}",
        rangeOff: "Nezobrazovat",
        rangeShort: "Dnes a zítra",
        rangeWeek: "Dnes, zítra a 7 dní",
        rangeMonth: "Dnes a 30 dní",
        rangeAll: "Všechny",
        calendars_shown: {"one":"Zobrazeno {n} z {total}","few":"Zobrazeno {n} ze {total}","other":"Zobrazeno {n} z {total}"},
        no_calendars: "Žádné kalendáře",
        connect_calendar: "Připojte externí kalendář",
        background_intro: "Události z externích kalendářů (.ics) se zobrazují společně s vašimi položkami a jsou určeny pouze ke čtení. Kalendáře jsou uloženy na serveru a dostupné na všech zařízeních.",
        add_calendar: "Přidat kalendář",
        edit_calendar: "Upravit kalendář",
        from_address: "Z adresy",
        from_file: "Ze souboru",
        calendar_url: "Adresa kalendáře (.ics)",
        calendar_url_hint: "Podporovány jsou i odkazy webcal://. Server kalendář stáhne ihned a poté každou hodinu.",
        pick_file: "Vybrat soubor .ics",
        file_hint: "Události se uloží beze změn. Novější soubor lze později nahrát do stejného kalendáře.",
        name_from_calendar: "Podle kalendáře",
        color_names: ["Tyrkysová","Oranžová","Růžová","Světle modrá","Zelená","Červená","Žlutá","Šedá","Modrá","Fialová","Limetková","Hnědá","Vínová","Lososová","Mátová","Levandulová"],
        wallpaper_color: "Material You, barva {place} z {total}",
        sample_event: "Matematika – přednáška",
        upload_newer: "Nahrát novější soubor",
        refresh_now: "Obnovit nyní",
        delete_calendars: {"one":"Smazat {n} kalendář?","few":"Smazat {n} kalendáře?","other":"Smazat {n} kalendářů?"},
        delete_calendars_hint: "Události budou odstraněny ze všech zařízení.",
        move_up: "Posunout výš",
        move_down: "Posunout níž",
        show_calendar: "Zobrazovat {name}",
        uploaded_file: "Nahraný soubor",
        updated: "aktualizováno {ago}",
        just_now: "právě teď",
        minutes_ago: "před {n} min",
        hours_ago: "před {n} h",
        today_lower: "dnes",
        yesterday_lower: "včera",
        retry_in_an_hour: "další pokus za hodinu",
        needs_server: "Server není dostupný. Opakujte akci po obnovení připojení.",
        calendar_error_invalid_url: "Neplatná adresa kalendáře",
        calendar_error_unreachable: "Adresa neodpovídá",
        calendar_error_http_status: "Adresa odpověděla chybou",
        calendar_error_not_ical: "Soubor není kalendář .ics",
        calendar_error_too_large: "Kalendář překračuje povolenou velikost",
        calendar_error_too_many_events: "Kalendář překračuje povolený počet událostí",
        calendar_error_invalid_name: "Zadejte název",
        calendar_error_name_taken: "Kalendář s tímto názvem již existuje",
        calendar_error_other: "Operace se nezdařila",
        after_interval: ".",
        every_DAILY: "Každý",
        unit_DAILY: "den",
        every_WEEKLY: "Každý",
        unit_WEEKLY: "týden",
        every_MONTHLY: "Každý",
        unit_MONTHLY: "měsíc",
        every_YEARLY: "Každý",
        unit_YEARLY: "rok",
        weekdays: ["po","út","st","čt","pá","so","ne"],
        weekdays_long: ["pondělí","úterý","středa","čtvrtek","pátek","sobota","neděle"],
        months: ["leden","únor","březen","duben","květen","červen","červenec","srpen","září","říjen","listopad","prosinec"],
        months_of: ["ledna","února","března","dubna","května","června","července","srpna","září","října","listopadu","prosince"],
        months_short: ["led","úno","bře","dub","kvě","čvn","čvc","srp","zář","říj","lis","pro"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}",
        fmt_long_date: "{weekday} {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "T{n}",
        plural: "cs",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["dnes","dneska"],
        rec_tomorrow: ["zítra","zitra","zejtra"],
        rec_after_tomorrow: ["pozítří","pozitri"],
        rec_before: ["v","ve","od","do","na","o"]
    },
    de: {
        add_placeholder: "Aufgabe hinzufügen…",
        add_on: ["Hinzufügen für Montag, {d}. {monthOf}…","Hinzufügen für Dienstag, {d}. {monthOf}…","Hinzufügen für Mittwoch, {d}. {monthOf}…","Hinzufügen für Donnerstag, {d}. {monthOf}…","Hinzufügen für Freitag, {d}. {monthOf}…","Hinzufügen für Samstag, {d}. {monthOf}…","Hinzufügen für Sonntag, {d}. {monthOf}…"],
        date: "Datum",
        time: "Uhrzeit",
        reminder: "Erinnerung",
        needs_date: "erst ein Datum wählen",
        today: "Heute",
        tomorrow: "Morgen",
        no_date: "Ohne Datum",
        no_time: "Ohne Uhrzeit",
        other_time: "Andere Uhrzeit",
        ok: "OK",
        add_hint: "Enter fügt hinzu · Esc bricht ab",
        yesterday: "Gestern",
        empty: "Keine offenen Aufgaben",
        nothing_soon: "Keine Aufgaben für heute und morgen",
        offline: "Server nicht verfügbar",
        waiting: "Nicht gesendete Änderungen: {n}",
        error: "Der Server hat mit einem Fehler geantwortet: {error}",
        refused: "Der Server hat die Aufgabe abgelehnt: {title}",
        not_configured: "Server nicht eingerichtet",
        not_configured_help: "Geben Sie die Serveradresse und das Zugriffstoken in den Einstellungen des Widgets ein.",
        configure: "Einrichten…",
        mark_done: "Als erledigt markieren",
        undo_deleted: "Gelöscht: {title}",
        undo_next: "Nächster Termin: {when}",
        until: "bis {when}",
        group_overdue: "Überfällig",
        group_today: "Heute",
        group_tomorrow: "Morgen",
        group_week: "Nächste 7 Tage",
        group_later: "Später",
        group_nodate: "Ohne Datum",
        reminder_none: "Keine Erinnerung",
        reminder_at: "Zum Beginn",
        reminder_minutes: "{n} Min. vorher",
        reminder_hour: "1 Std. vorher",
        reminder_day: "1 Tag vorher",
        reminder_day0: "Am Tag um 9:00",
        reminder_day1: "Am Vortag um 9:00",
        reminder_day2: "2 Tage vorher um 9:00",
        title_countdowns: "Countdowns",
        add_countdown_placeholder: "Countdown hinzufügen…",
        countdowns_empty: "Keine Countdowns",
        add_countdown: "Countdown hinzufügen",
        edit_countdown: "Countdown bearbeiten",
        edit_task: "Aufgabe bearbeiten",
        add_task: "Aufgabe hinzufügen",
        name: "Titel",
        birthday: "Geburtstag",
        year_known: "Jahr bekannt",
        give_year: "Jahr angeben",
        reminders: "Erinnerungen",
        countdown_reminders: "3 Tage vorher und am Tag",
        countdown_hint: "Enter fügt hinzu · Esc bricht ab",
        pick_date: "Datum wählen",
        will_be: "{n}. Geburtstag",
        anniversary: "{n}. Jahrestag",
        every_year: "jedes Jahr",
        days_0: "heute",
        days: {"one":"Tag","other":"Tage"},
        repeat: "Wiederholen",
        repeat_end: "Ende der Wiederholung",
        repeat_until: "An einem Datum",
        repeat_count: "Anzahl der Wiederholungen",
        repeat_never: "Nie",
        repeat_DAILY: "Täglich",
        repeat_WEEKLY: "Wöchentlich",
        repeat_MONTHLY: "Monatlich",
        repeat_YEARLY: "Jährlich",
        repeat_every_DAILY: {"one":"Alle {n} Tag","other":"Alle {n} Tage"},
        repeat_every_WEEKLY: {"one":"Alle {n} Woche","other":"Alle {n} Wochen"},
        repeat_every_MONTHLY: {"one":"Alle {n} Monat","other":"Alle {n} Monate"},
        repeat_every_YEARLY: {"one":"Alle {n} Jahr","other":"Alle {n} Jahre"},
        repeat_custom: "Benutzerdefiniert",
        delete: "Löschen",
        cancel: "Abbrechen",
        save: "Speichern",
        reminder_other: "Andere (aus TickTick)",
        untitled: "ohne Titel",
        all_day: "ganztägig",
        read_only: "{calendar} · schreibgeschützt",
        color: "Farbe",
        calendars_hint: "Zum Bearbeiten auf einen Kalender klicken, zum Ändern der Reihenfolge ziehen. Die Reihenfolge bestimmt die Anzeigepriorität. Änderungen gelten auf allen Geräten.",
        replace_address: "Der Kalender wird nicht mehr von der Adresse heruntergeladen und seine Termine werden durch die Datei ersetzt. Fortfahren?",
        color_unsupported: "Der Server unterstützt diese Farbe nicht. Wählen Sie eine andere Farbe oder aktualisieren Sie den Server.",
        place: "Ort",
        hide_failed: "Der Kalender ließ sich nicht ausblenden: {error}",
        close: "Schließen",
        settings: "Einstellungen",
        more_settings: "Weitere Einstellungen",
        server: "Server",
        server_url: "Serveradresse",
        server_url_tooltip: "Der CheckThat-Server, z. B. http://server:16384",
        security_title: "Verbindungssicherheit",
        security_text: "Für die Sicherung der Verbindung ist der Betreiber des Servers verantwortlich. Es wird dringend empfohlen, CheckThat nur im lokalen Netzwerk, über einen sicheren Tunnel (VPN) oder über HTTPS zu verwenden.",
        token: "Zugriffstoken",
        token_help: "Erstellen Sie das Token auf dem Server mit dem Befehl: checkthat token create <Gerätename>",
        look: "Darstellung",
        language: "Sprache",
        language_system: "Systemsprache",
        background: "Hintergrundkalender",
        opacity: "Deckkraft der Karte (%)",
        start_at_login: "Bei der Anmeldung starten",
        shortcut: "Tastenkürzel zum Hinzufügen",
        shortcut_press: "Neues Tastenkürzel drücken…",
        shortcut_taken: "Das Tastenkürzel {shortcut} ist bereits belegt. Wählen Sie ein anderes.",
        quit: "Beenden",
        version: "Version {version}",
        custom_time: "Andere Uhrzeit",
        form_label: "{label}:",
        plasma_description: "Offene Aufgaben vom CheckThat-Server",
        start: "Beginn",
        end: "Ende",
        add: "Hinzufügen",
        remove_end: "Ende entfernen",
        end_before_start: "Das Ende liegt vor dem Beginn",
        recognized: "Erkannt:",
        note: "Notiz",
        back: "Zurück",
        undo: "Rückgängig",
        sync: "Synchronisieren",
        syncing: "Wird synchronisiert…",
        synced: "Synchronisiert",
        title_calendar: "Kalender",
        nothing_planned: "Nichts geplant",
        done_lower: "erledigt",
        over: "vorbei",
        create_task: "Als Aufgabe erstellen",
        hide_calendar: "Kalender ausblenden",
        times_more: "noch {n}×",
        title: "Aufgaben",
        agenda: "Agenda",
        visibility: "Sichtbarkeit",
        tab_named: "Tab „{name}“",
        rangeOff: "Nicht anzeigen",
        rangeShort: "Heute und morgen",
        rangeWeek: "Heute, morgen und 7 Tage",
        rangeMonth: "Heute und 30 Tage",
        rangeAll: "Alle",
        calendars_shown: "Angezeigt: {n} von {total}",
        no_calendars: "Keine Kalender",
        connect_calendar: "Externen Kalender verbinden",
        background_intro: "Termine aus externen Kalendern (.ics) werden zusammen mit Ihren Einträgen angezeigt und sind schreibgeschützt. Die Kalender werden auf dem Server gespeichert und sind auf allen Geräten verfügbar.",
        add_calendar: "Kalender hinzufügen",
        edit_calendar: "Kalender bearbeiten",
        from_address: "Von Adresse",
        from_file: "Aus Datei",
        calendar_url: "Kalenderadresse (.ics)",
        calendar_url_hint: "webcal://-Links werden ebenfalls unterstützt. Der Server lädt den Kalender sofort und danach stündlich herunter.",
        pick_file: ".ics-Datei auswählen",
        file_hint: "Die Termine werden unverändert gespeichert. Eine neuere Datei lässt sich später in denselben Kalender hochladen.",
        name_from_calendar: "Aus dem Kalender",
        color_names: ["Türkis","Orange","Rosa","Hellblau","Grün","Rot","Gelb","Grau","Blau","Violett","Limette","Braun","Weinrot","Lachs","Mint","Lavendel"],
        wallpaper_color: "Material You, Farbe {place} von {total}",
        sample_event: "Mathematik-Vorlesung",
        upload_newer: "Neuere Datei laden",
        refresh_now: "Jetzt aktualisieren",
        delete_calendars: {"one":"{n} Kalender löschen?","other":"{n} Kalender löschen?"},
        delete_calendars_hint: "Die Termine werden von allen Geräten entfernt.",
        move_up: "Nach oben",
        move_down: "Nach unten",
        show_calendar: "{name} anzeigen",
        uploaded_file: "Hochgeladene Datei",
        updated: "aktualisiert {ago}",
        just_now: "gerade eben",
        minutes_ago: "vor {n} Min.",
        hours_ago: "vor {n} Std.",
        today_lower: "heute",
        yesterday_lower: "gestern",
        retry_in_an_hour: "neuer Versuch in einer Stunde",
        needs_server: "Server nicht verfügbar. Wiederholen Sie den Vorgang, sobald die Verbindung wiederhergestellt ist.",
        calendar_error_invalid_url: "Ungültige Kalenderadresse",
        calendar_error_unreachable: "Die Adresse antwortet nicht",
        calendar_error_http_status: "Die Adresse antwortet mit einem Fehler",
        calendar_error_not_ical: "Kein .ics-Kalender",
        calendar_error_too_large: "Der Kalender überschreitet die zulässige Größe",
        calendar_error_too_many_events: "Der Kalender überschreitet die zulässige Anzahl von Terminen",
        calendar_error_invalid_name: "Geben Sie einen Namen ein",
        calendar_error_name_taken: "Ein Kalender mit diesem Namen existiert bereits",
        calendar_error_other: "Vorgang fehlgeschlagen",
        after_interval: "",
        every_DAILY: "Alle",
        unit_DAILY: {"one":"Tag","other":"Tage"},
        every_WEEKLY: "Alle",
        unit_WEEKLY: {"one":"Woche","other":"Wochen"},
        every_MONTHLY: "Alle",
        unit_MONTHLY: {"one":"Monat","other":"Monate"},
        every_YEARLY: "Alle",
        unit_YEARLY: {"one":"Jahr","other":"Jahre"},
        weekdays: ["Mo","Di","Mi","Do","Fr","Sa","So"],
        weekdays_long: ["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"],
        months: ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],
        months_of: ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"],
        months_short: ["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"],
        fmt_date: "{d}.{m}.",
        fmt_date_year: "{d}.{m}.{y}",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "KW{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["heute","heute abend"],
        rec_tomorrow: ["morgen"],
        rec_after_tomorrow: ["übermorgen","uebermorgen"],
        rec_before: ["um","am","ab","bis"]
    },
    fr: {
        add_placeholder: "Ajouter une tâche…",
        add_on: ["Ajouter pour le lundi {d} {monthOf}…","Ajouter pour le mardi {d} {monthOf}…","Ajouter pour le mercredi {d} {monthOf}…","Ajouter pour le jeudi {d} {monthOf}…","Ajouter pour le vendredi {d} {monthOf}…","Ajouter pour le samedi {d} {monthOf}…","Ajouter pour le dimanche {d} {monthOf}…"],
        date: "Date",
        time: "Heure",
        reminder: "Rappel",
        needs_date: "choisissez d’abord une date",
        today: "Aujourd’hui",
        tomorrow: "Demain",
        no_date: "Sans date",
        no_time: "Sans heure",
        other_time: "Autre heure",
        ok: "OK",
        add_hint: "Entrée ajoute la tâche · Échap annule",
        yesterday: "Hier",
        empty: "Aucune tâche ouverte",
        nothing_soon: "Aucune tâche aujourd’hui ni demain",
        offline: "Serveur indisponible",
        waiting: "Modifications non envoyées : {n}",
        error: "Le serveur a répondu par une erreur : {error}",
        refused: "Le serveur a refusé la tâche : {title}",
        not_configured: "Serveur non configuré",
        not_configured_help: "Saisissez l’adresse du serveur et le jeton d’accès dans les paramètres du widget.",
        configure: "Configurer…",
        mark_done: "Marquer comme terminée",
        undo_deleted: "Supprimé : {title}",
        undo_next: "Prochaine date : {when}",
        until: "jusqu’à {when}",
        group_overdue: "En retard",
        group_today: "Aujourd’hui",
        group_tomorrow: "Demain",
        group_week: "7 prochains jours",
        group_later: "Plus tard",
        group_nodate: "Sans date",
        reminder_none: "Aucun rappel",
        reminder_at: "Au début",
        reminder_minutes: "{n} min avant",
        reminder_hour: "1 h avant",
        reminder_day: "1 jour avant",
        reminder_day0: "Le jour même à 9:00",
        reminder_day1: "La veille à 9:00",
        reminder_day2: "2 jours avant à 9:00",
        title_countdowns: "Comptes à rebours",
        add_countdown_placeholder: "Ajouter un compte à rebours…",
        countdowns_empty: "Aucun compte à rebours",
        add_countdown: "Ajouter un compte à rebours",
        edit_countdown: "Modifier le compte à rebours",
        edit_task: "Modifier la tâche",
        add_task: "Ajouter une tâche",
        name: "Titre",
        birthday: "Anniversaire",
        year_known: "Année connue",
        give_year: "Indiquer l’année",
        reminders: "Rappels",
        countdown_reminders: "3 jours avant et le jour même",
        countdown_hint: "Entrée ajoute · Échap annule",
        pick_date: "Choisir une date",
        will_be: "aura {n} ans",
        anniversary: {"one":"{n} an","other":"{n} ans"},
        every_year: "chaque année",
        days_0: "aujourd’hui",
        days: {"one":"jour","other":"jours"},
        repeat: "Répétition",
        repeat_end: "Fin de la répétition",
        repeat_until: "À une date",
        repeat_count: "Nombre de répétitions",
        repeat_never: "Jamais",
        repeat_DAILY: "Tous les jours",
        repeat_WEEKLY: "Toutes les semaines",
        repeat_MONTHLY: "Tous les mois",
        repeat_YEARLY: "Tous les ans",
        repeat_every_DAILY: "Tous les {n} jours",
        repeat_every_WEEKLY: "Toutes les {n} semaines",
        repeat_every_MONTHLY: "Tous les {n} mois",
        repeat_every_YEARLY: "Tous les {n} ans",
        repeat_custom: "Personnalisée",
        delete: "Supprimer",
        cancel: "Annuler",
        save: "Enregistrer",
        reminder_other: "Autre (de TickTick)",
        untitled: "sans titre",
        all_day: "toute la journée",
        read_only: "{calendar} · lecture seule",
        color: "Couleur",
        calendars_hint: "Cliquez sur un calendrier pour le modifier, faites-le glisser pour changer l’ordre. L’ordre détermine la priorité d’affichage. Les modifications s’appliquent à tous les appareils.",
        replace_address: "Le calendrier ne sera plus téléchargé depuis son adresse et ses événements seront remplacés par le contenu du fichier. Continuer ?",
        color_unsupported: "Le serveur ne prend pas en charge cette couleur. Choisissez-en une autre ou mettez le serveur à jour.",
        place: "Lieu",
        hide_failed: "Impossible de masquer le calendrier : {error}",
        close: "Fermer",
        settings: "Paramètres",
        more_settings: "Autres paramètres",
        server: "Serveur",
        server_url: "Adresse du serveur",
        server_url_tooltip: "Le serveur CheckThat, p. ex. http://server:16384",
        security_title: "Sécurité de la connexion",
        security_text: "La sécurité de la connexion relève de l’exploitant du serveur. Il est vivement recommandé d’utiliser CheckThat uniquement sur un réseau local, par un tunnel sécurisé (VPN) ou en HTTPS.",
        token: "Jeton d’accès",
        token_help: "Créez le jeton sur le serveur avec la commande : checkthat token create <nom de l’appareil>",
        look: "Apparence",
        language: "Langue",
        language_system: "Langue du système",
        background: "Calendriers d’arrière-plan",
        opacity: "Opacité de la carte (%)",
        start_at_login: "Lancer à l’ouverture de session",
        shortcut: "Raccourci pour ajouter",
        shortcut_press: "Appuyez sur le nouveau raccourci…",
        shortcut_taken: "Le raccourci {shortcut} est déjà utilisé. Choisissez-en un autre.",
        quit: "Quitter",
        version: "Version {version}",
        custom_time: "Autre heure",
        form_label: "{label} :",
        plasma_description: "Tâches ouvertes du serveur CheckThat",
        start: "Début",
        end: "Fin",
        add: "Ajouter",
        remove_end: "Retirer la fin",
        end_before_start: "La fin est avant le début",
        recognized: "Reconnu :",
        note: "Note",
        back: "Retour",
        undo: "Annuler",
        sync: "Synchroniser",
        syncing: "Synchronisation…",
        synced: "Synchronisé",
        title_calendar: "Calendrier",
        nothing_planned: "Rien de prévu",
        done_lower: "terminé",
        over: "passé",
        create_task: "Créer comme tâche",
        hide_calendar: "Masquer le calendrier",
        times_more: "encore {n} fois",
        title: "Tâches",
        agenda: "Agenda",
        visibility: "Visibilité",
        tab_named: "Onglet « {name} »",
        rangeOff: "Ne pas afficher",
        rangeShort: "Aujourd’hui et demain",
        rangeWeek: "Aujourd’hui, demain et 7 jours",
        rangeMonth: "Aujourd’hui et 30 jours",
        rangeAll: "Tout",
        calendars_shown: "Affichés : {n} sur {total}",
        no_calendars: "Aucun calendrier",
        connect_calendar: "Connecter un calendrier externe",
        background_intro: "Les événements des calendriers externes (.ics) s’affichent avec vos éléments, en lecture seule. Les calendriers sont enregistrés sur le serveur et disponibles sur tous les appareils.",
        add_calendar: "Ajouter un calendrier",
        edit_calendar: "Modifier le calendrier",
        from_address: "Depuis une adresse",
        from_file: "Depuis un fichier",
        calendar_url: "Adresse du calendrier (.ics)",
        calendar_url_hint: "Les liens webcal:// sont également pris en charge. Le serveur télécharge le calendrier immédiatement, puis toutes les heures.",
        pick_file: "Choisir un fichier .ics",
        file_hint: "Les événements sont conservés tels quels. Un fichier plus récent peut être envoyé plus tard dans le même calendrier.",
        name_from_calendar: "Selon le calendrier",
        color_names: ["Turquoise","Orange","Rose","Bleu clair","Vert","Rouge","Jaune","Gris","Bleu","Violet","Citron vert","Marron","Bordeaux","Saumon","Menthe","Lavande"],
        wallpaper_color: "Material You, couleur {place} sur {total}",
        sample_event: "Cours de maths",
        upload_newer: "Fichier plus récent",
        refresh_now: "Actualiser maintenant",
        delete_calendars: {"one":"Supprimer {n} calendrier ?","other":"Supprimer {n} calendriers ?"},
        delete_calendars_hint: "Les événements seront supprimés de tous les appareils.",
        move_up: "Monter",
        move_down: "Descendre",
        show_calendar: "Afficher {name}",
        uploaded_file: "Fichier envoyé",
        updated: "mis à jour {ago}",
        just_now: "à l’instant",
        minutes_ago: "il y a {n} min",
        hours_ago: "il y a {n} h",
        today_lower: "aujourd’hui",
        yesterday_lower: "hier",
        retry_in_an_hour: "nouvel essai dans une heure",
        needs_server: "Serveur indisponible. Réessayez une fois la connexion rétablie.",
        calendar_error_invalid_url: "Adresse de calendrier non valide",
        calendar_error_unreachable: "L’adresse ne répond pas",
        calendar_error_http_status: "L’adresse répond par une erreur",
        calendar_error_not_ical: "Ce n’est pas un calendrier .ics",
        calendar_error_too_large: "Le calendrier dépasse la taille autorisée",
        calendar_error_too_many_events: "Le calendrier dépasse le nombre d’événements autorisé",
        calendar_error_invalid_name: "Saisissez un nom",
        calendar_error_name_taken: "Un calendrier porte déjà ce nom",
        calendar_error_other: "L’opération a échoué",
        after_interval: "",
        every_DAILY: {"one":"Chaque","other":"Tous les"},
        unit_DAILY: {"one":"jour","other":"jours"},
        every_WEEKLY: {"one":"Chaque","other":"Toutes les"},
        unit_WEEKLY: {"one":"semaine","other":"semaines"},
        every_MONTHLY: {"one":"Chaque","other":"Tous les"},
        unit_MONTHLY: {"one":"mois","other":"mois"},
        every_YEARLY: {"one":"Chaque","other":"Tous les"},
        unit_YEARLY: {"one":"an","other":"ans"},
        weekdays: ["lun.","mar.","mer.","jeu.","ven.","sam.","dim."],
        weekdays_long: ["lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche"],
        months: ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
        months_of: ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"],
        months_short: ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "S{n}",
        plural: "fr",
        ordinal: "fr",
        ordinal_forms: {"one":"{n}er","other":"{n}e"},
        rec_today: ["aujourd’hui","aujourd'hui","ce soir"],
        rec_tomorrow: ["demain"],
        rec_after_tomorrow: ["après-demain","apres-demain","après demain"],
        rec_before: ["à","dès","pour","jusqu’à","jusqu'à"]
    },
    es: {
        add_placeholder: "Añadir una tarea…",
        add_on: ["Añadir para el lunes, {d} de {monthOf}…","Añadir para el martes, {d} de {monthOf}…","Añadir para el miércoles, {d} de {monthOf}…","Añadir para el jueves, {d} de {monthOf}…","Añadir para el viernes, {d} de {monthOf}…","Añadir para el sábado, {d} de {monthOf}…","Añadir para el domingo, {d} de {monthOf}…"],
        date: "Fecha",
        time: "Hora",
        reminder: "Recordatorio",
        needs_date: "seleccione antes una fecha",
        today: "Hoy",
        tomorrow: "Mañana",
        no_date: "Sin fecha",
        no_time: "Sin hora",
        other_time: "Otra hora",
        ok: "Aceptar",
        add_hint: "Intro añade la tarea · Esc cancela",
        yesterday: "Ayer",
        empty: "No hay tareas pendientes",
        nothing_soon: "No hay tareas para hoy ni para mañana",
        offline: "Servidor no disponible",
        waiting: "Cambios sin enviar: {n}",
        error: "El servidor ha respondido con un error: {error}",
        refused: "El servidor ha rechazado la tarea: {title}",
        not_configured: "Servidor no configurado",
        not_configured_help: "Introduzca la dirección del servidor y el token de acceso en los ajustes del widget.",
        configure: "Configurar…",
        mark_done: "Marcar como hecha",
        undo_deleted: "Eliminado: {title}",
        undo_next: "Próxima fecha: {when}",
        until: "hasta {when}",
        group_overdue: "Vencidas",
        group_today: "Hoy",
        group_tomorrow: "Mañana",
        group_week: "Próximos 7 días",
        group_later: "Más adelante",
        group_nodate: "Sin fecha",
        reminder_none: "Sin recordatorio",
        reminder_at: "Al empezar",
        reminder_minutes: "{n} min antes",
        reminder_hour: "1 h antes",
        reminder_day: "1 día antes",
        reminder_day0: "El mismo día a las 9:00",
        reminder_day1: "El día anterior a las 9:00",
        reminder_day2: "2 días antes a las 9:00",
        title_countdowns: "Cuentas atrás",
        add_countdown_placeholder: "Añadir una cuenta atrás…",
        countdowns_empty: "No hay cuentas atrás",
        add_countdown: "Añadir una cuenta atrás",
        edit_countdown: "Editar la cuenta atrás",
        edit_task: "Editar la tarea",
        add_task: "Añadir una tarea",
        name: "Título",
        birthday: "Cumpleaños",
        year_known: "Año conocido",
        give_year: "Indicar el año",
        reminders: "Recordatorios",
        countdown_reminders: "3 días antes y el mismo día",
        countdown_hint: "Intro añade · Esc cancela",
        pick_date: "Elegir una fecha",
        will_be: "cumple {n}",
        anniversary: {"one":"{n} año","other":"{n} años"},
        every_year: "cada año",
        days_0: "hoy",
        days: {"one":"día","other":"días"},
        repeat: "Repetición",
        repeat_end: "Fin de la repetición",
        repeat_until: "En una fecha",
        repeat_count: "Número de repeticiones",
        repeat_never: "Nunca",
        repeat_DAILY: "Cada día",
        repeat_WEEKLY: "Cada semana",
        repeat_MONTHLY: "Cada mes",
        repeat_YEARLY: "Cada año",
        repeat_every_DAILY: {"one":"Cada {n} día","other":"Cada {n} días"},
        repeat_every_WEEKLY: {"one":"Cada {n} semana","other":"Cada {n} semanas"},
        repeat_every_MONTHLY: {"one":"Cada {n} mes","other":"Cada {n} meses"},
        repeat_every_YEARLY: {"one":"Cada {n} año","other":"Cada {n} años"},
        repeat_custom: "Personalizada",
        delete: "Eliminar",
        cancel: "Cancelar",
        save: "Guardar",
        reminder_other: "Otro (de TickTick)",
        untitled: "sin título",
        all_day: "todo el día",
        read_only: "{calendar} · solo lectura",
        color: "Color",
        calendars_hint: "Haga clic en un calendario para editarlo y arrástrelo para cambiar el orden. El orden determina la prioridad de visualización. Los cambios se aplican en todos los dispositivos.",
        replace_address: "El calendario dejará de descargarse de su dirección y sus eventos se sustituirán por el contenido del archivo. ¿Continuar?",
        color_unsupported: "El servidor no admite este color. Seleccione otro color o actualice el servidor.",
        place: "Lugar",
        hide_failed: "No se ha podido ocultar el calendario: {error}",
        close: "Cerrar",
        settings: "Ajustes",
        more_settings: "Más ajustes",
        server: "Servidor",
        server_url: "Dirección del servidor",
        server_url_tooltip: "El servidor de CheckThat, p. ej. http://server:16384",
        security_title: "Seguridad de la conexión",
        security_text: "El operador del servidor es responsable de proteger la conexión. Se recomienda encarecidamente usar CheckThat solo en una red local, mediante un túnel seguro (VPN) o por HTTPS.",
        token: "Token de acceso",
        token_help: "Cree el token en el servidor con el comando: checkthat token create <nombre del dispositivo>",
        look: "Aspecto",
        language: "Idioma",
        language_system: "Idioma del sistema",
        background: "Calendarios de fondo",
        opacity: "Opacidad de la tarjeta (%)",
        start_at_login: "Iniciar al iniciar sesión",
        shortcut: "Atajo para añadir",
        shortcut_press: "Pulse el nuevo atajo…",
        shortcut_taken: "El atajo {shortcut} ya está en uso. Elija otro.",
        quit: "Salir",
        version: "Versión {version}",
        custom_time: "Otra hora",
        form_label: "{label}:",
        plasma_description: "Tareas pendientes del servidor CheckThat",
        start: "Inicio",
        end: "Fin",
        add: "Añadir",
        remove_end: "Quitar el fin",
        end_before_start: "El fin es anterior al inicio",
        recognized: "Reconocido:",
        note: "Nota",
        back: "Atrás",
        undo: "Deshacer",
        sync: "Sincronizar",
        syncing: "Sincronizando…",
        synced: "Sincronizado",
        title_calendar: "Calendario",
        nothing_planned: "Nada programado",
        done_lower: "hecha",
        over: "terminado",
        create_task: "Crear como tarea",
        hide_calendar: "Ocultar el calendario",
        times_more: "{n} veces más",
        title: "Tareas",
        agenda: "Agenda",
        visibility: "Visibilidad",
        tab_named: "Pestaña «{name}»",
        rangeOff: "No mostrar",
        rangeShort: "Hoy y mañana",
        rangeWeek: "Hoy, mañana y 7 días",
        rangeMonth: "Hoy y 30 días",
        rangeAll: "Todo",
        calendars_shown: "Se muestran: {n} de {total}",
        no_calendars: "No hay calendarios",
        connect_calendar: "Conecte un calendario externo",
        background_intro: "Los eventos de calendarios externos (.ics) se muestran junto con sus elementos y son de solo lectura. Los calendarios se guardan en el servidor y están disponibles en todos los dispositivos.",
        add_calendar: "Añadir un calendario",
        edit_calendar: "Editar el calendario",
        from_address: "Desde una dirección",
        from_file: "Desde un archivo",
        calendar_url: "Dirección del calendario (.ics)",
        calendar_url_hint: "También se admiten enlaces webcal://. El servidor descarga el calendario inmediatamente y después cada hora.",
        pick_file: "Elegir un archivo .ics",
        file_hint: "Los eventos se guardan tal cual. Más adelante se puede subir un archivo más reciente al mismo calendario.",
        name_from_calendar: "Del calendario",
        color_names: ["Turquesa","Naranja","Rosa","Azul claro","Verde","Rojo","Amarillo","Gris","Azul","Violeta","Lima","Marrón","Burdeos","Salmón","Menta","Lavanda"],
        wallpaper_color: "Material You, color {place} de {total}",
        sample_event: "Clase de matemáticas",
        upload_newer: "Archivo más reciente",
        refresh_now: "Actualizar ahora",
        delete_calendars: {"one":"¿Eliminar {n} calendario?","other":"¿Eliminar {n} calendarios?"},
        delete_calendars_hint: "Los eventos se eliminarán de todos los dispositivos.",
        move_up: "Mover arriba",
        move_down: "Mover abajo",
        show_calendar: "Mostrar {name}",
        uploaded_file: "Archivo subido",
        updated: "actualizado {ago}",
        just_now: "ahora mismo",
        minutes_ago: "hace {n} min",
        hours_ago: "hace {n} h",
        today_lower: "hoy",
        yesterday_lower: "ayer",
        retry_in_an_hour: "se reintentará dentro de una hora",
        needs_server: "Servidor no disponible. Vuelva a intentarlo cuando se restablezca la conexión.",
        calendar_error_invalid_url: "Dirección de calendario no válida",
        calendar_error_unreachable: "La dirección no responde",
        calendar_error_http_status: "La dirección responde con un error",
        calendar_error_not_ical: "No es un calendario .ics",
        calendar_error_too_large: "El calendario supera el tamaño permitido",
        calendar_error_too_many_events: "El calendario supera el número de eventos permitido",
        calendar_error_invalid_name: "Introduzca un nombre",
        calendar_error_name_taken: "Ya hay un calendario con este nombre",
        calendar_error_other: "No se ha podido completar la operación",
        after_interval: "",
        every_DAILY: "Cada",
        unit_DAILY: {"one":"día","other":"días"},
        every_WEEKLY: "Cada",
        unit_WEEKLY: {"one":"semana","other":"semanas"},
        every_MONTHLY: "Cada",
        unit_MONTHLY: {"one":"mes","other":"meses"},
        every_YEARLY: "Cada",
        unit_YEARLY: {"one":"año","other":"años"},
        weekdays: ["lun","mar","mié","jue","vie","sáb","dom"],
        weekdays_long: ["lunes","martes","miércoles","jueves","viernes","sábado","domingo"],
        months: ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"],
        months_of: ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"],
        months_short: ["ene","feb","mar","abr","may","jun","jul","ago","sept","oct","nov","dic"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} de {monthOf}",
        fmt_month_title: "{month} de {y}",
        fmt_week: "S{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}.º"},
        rec_today: ["hoy","esta noche"],
        rec_tomorrow: ["mañana","manana"],
        rec_after_tomorrow: ["pasado mañana","pasado manana"],
        rec_before: ["a las","a la","desde las","hasta las","para"]
    },
    it: {
        add_placeholder: "Aggiungi un’attività…",
        add_on: ["Aggiungi per lunedì {d} {monthOf}…","Aggiungi per martedì {d} {monthOf}…","Aggiungi per mercoledì {d} {monthOf}…","Aggiungi per giovedì {d} {monthOf}…","Aggiungi per venerdì {d} {monthOf}…","Aggiungi per sabato {d} {monthOf}…","Aggiungi per domenica {d} {monthOf}…"],
        date: "Data",
        time: "Ora",
        reminder: "Promemoria",
        needs_date: "scegli prima una data",
        today: "Oggi",
        tomorrow: "Domani",
        no_date: "Senza data",
        no_time: "Senza ora",
        other_time: "Altro orario",
        ok: "OK",
        add_hint: "Invio aggiunge l’attività · Esc annulla",
        yesterday: "Ieri",
        empty: "Nessuna attività aperta",
        nothing_soon: "Nessuna attività per oggi e domani",
        offline: "Server non disponibile",
        waiting: "Modifiche non inviate: {n}",
        error: "Il server ha risposto con un errore: {error}",
        refused: "Il server ha rifiutato l’attività: {title}",
        not_configured: "Server non configurato",
        not_configured_help: "Inserisci l’indirizzo del server e il token di accesso nelle impostazioni del widget.",
        configure: "Configura…",
        mark_done: "Segna come completata",
        undo_deleted: "Eliminato: {title}",
        undo_next: "Prossima data: {when}",
        until: "fino a {when}",
        group_overdue: "Scadute",
        group_today: "Oggi",
        group_tomorrow: "Domani",
        group_week: "Prossimi 7 giorni",
        group_later: "Più avanti",
        group_nodate: "Senza data",
        reminder_none: "Nessun promemoria",
        reminder_at: "All’inizio",
        reminder_minutes: "{n} min prima",
        reminder_hour: "1 h prima",
        reminder_day: "1 giorno prima",
        reminder_day0: "Il giorno stesso alle 9:00",
        reminder_day1: "Il giorno prima alle 9:00",
        reminder_day2: "2 giorni prima alle 9:00",
        title_countdowns: "Conti alla rovescia",
        add_countdown_placeholder: "Aggiungi un conto alla rovescia…",
        countdowns_empty: "Nessun conto alla rovescia",
        add_countdown: "Aggiungi un conto alla rovescia",
        edit_countdown: "Modifica il conto alla rovescia",
        edit_task: "Modifica l’attività",
        add_task: "Aggiungi un’attività",
        name: "Titolo",
        birthday: "Compleanno",
        year_known: "Anno noto",
        give_year: "Indica l’anno",
        reminders: "Promemoria",
        countdown_reminders: "3 giorni prima e il giorno stesso",
        countdown_hint: "Invio aggiunge · Esc annulla",
        pick_date: "Scegli una data",
        will_be: "compie {n} anni",
        anniversary: {"one":"{n} anno","other":"{n} anni"},
        every_year: "ogni anno",
        days_0: "oggi",
        days: {"one":"giorno","other":"giorni"},
        repeat: "Ripetizione",
        repeat_end: "Fine della ripetizione",
        repeat_until: "In una data",
        repeat_count: "Numero di ripetizioni",
        repeat_never: "Mai",
        repeat_DAILY: "Ogni giorno",
        repeat_WEEKLY: "Ogni settimana",
        repeat_MONTHLY: "Ogni mese",
        repeat_YEARLY: "Ogni anno",
        repeat_every_DAILY: {"one":"Ogni {n} giorno","other":"Ogni {n} giorni"},
        repeat_every_WEEKLY: {"one":"Ogni {n} settimana","other":"Ogni {n} settimane"},
        repeat_every_MONTHLY: {"one":"Ogni {n} mese","other":"Ogni {n} mesi"},
        repeat_every_YEARLY: {"one":"Ogni {n} anno","other":"Ogni {n} anni"},
        repeat_custom: "Personalizzata",
        delete: "Elimina",
        cancel: "Annulla",
        save: "Salva",
        reminder_other: "Altro (da TickTick)",
        untitled: "senza titolo",
        all_day: "tutto il giorno",
        read_only: "{calendar} · sola lettura",
        color: "Colore",
        calendars_hint: "Fare clic su un calendario per modificarlo, trascinarlo per cambiare l’ordine. L’ordine determina la priorità di visualizzazione. Le modifiche valgono su tutti i dispositivi.",
        replace_address: "Il calendario non verrà più scaricato dall’indirizzo e i suoi eventi saranno sostituiti dal contenuto del file. Continuare?",
        color_unsupported: "Il server non supporta questo colore. Selezionare un altro colore o aggiornare il server.",
        place: "Luogo",
        hide_failed: "Impossibile nascondere il calendario: {error}",
        close: "Chiudi",
        settings: "Impostazioni",
        more_settings: "Altre impostazioni",
        server: "Server",
        server_url: "Indirizzo del server",
        server_url_tooltip: "Il server CheckThat, ad es. http://server:16384",
        security_title: "Sicurezza della connessione",
        security_text: "La protezione della connessione è responsabilità del gestore del server. Si raccomanda vivamente di utilizzare CheckThat solo in una rete locale, tramite un tunnel sicuro (VPN) o tramite HTTPS.",
        token: "Token di accesso",
        token_help: "Crea il token sul server con il comando: checkthat token create <nome del dispositivo>",
        look: "Aspetto",
        language: "Lingua",
        language_system: "Lingua del sistema",
        background: "Calendari di sfondo",
        opacity: "Opacità della scheda (%)",
        start_at_login: "Avvia all’accesso",
        shortcut: "Scorciatoia per aggiungere",
        shortcut_press: "Premi la nuova scorciatoia…",
        shortcut_taken: "La scorciatoia {shortcut} è già in uso. Sceglierne un’altra.",
        quit: "Esci",
        version: "Versione {version}",
        custom_time: "Altro orario",
        form_label: "{label}:",
        plasma_description: "Attività aperte del server CheckThat",
        start: "Inizio",
        end: "Fine",
        add: "Aggiungi",
        remove_end: "Rimuovi la fine",
        end_before_start: "La fine è prima dell’inizio",
        recognized: "Riconosciuto:",
        note: "Nota",
        back: "Indietro",
        undo: "Annulla",
        sync: "Sincronizza",
        syncing: "Sincronizzazione…",
        synced: "Sincronizzato",
        title_calendar: "Calendario",
        nothing_planned: "Niente in programma",
        done_lower: "completata",
        over: "concluso",
        create_task: "Crea come attività",
        hide_calendar: "Nascondi il calendario",
        times_more: "ancora {n} volte",
        title: "Attività",
        agenda: "Agenda",
        visibility: "Visibilità",
        tab_named: "Scheda «{name}»",
        rangeOff: "Non mostrare",
        rangeShort: "Oggi e domani",
        rangeWeek: "Oggi, domani e 7 giorni",
        rangeMonth: "Oggi e 30 giorni",
        rangeAll: "Tutto",
        calendars_shown: "Visualizzati: {n} di {total}",
        no_calendars: "Nessun calendario",
        connect_calendar: "Collegare un calendario esterno",
        background_intro: "Gli eventi dei calendari esterni (.ics) vengono mostrati insieme agli altri elementi e sono di sola lettura. I calendari sono salvati sul server e disponibili su tutti i dispositivi.",
        add_calendar: "Aggiungi un calendario",
        edit_calendar: "Modifica il calendario",
        from_address: "Da un indirizzo",
        from_file: "Da un file",
        calendar_url: "Indirizzo del calendario (.ics)",
        calendar_url_hint: "Sono supportati anche i link webcal://. Il server scarica il calendario immediatamente e poi ogni ora.",
        pick_file: "Scegli un file .ics",
        file_hint: "Gli eventi vengono conservati così come sono. In seguito si può caricare un file più recente nello stesso calendario.",
        name_from_calendar: "Dal calendario",
        color_names: ["Turchese","Arancione","Rosa","Azzurro","Verde","Rosso","Giallo","Grigio","Blu","Viola","Lime","Marrone","Bordeaux","Salmone","Menta","Lavanda"],
        wallpaper_color: "Material You, colore {place} di {total}",
        sample_event: "Lezione di matematica",
        upload_newer: "File più recente",
        refresh_now: "Aggiorna ora",
        delete_calendars: {"one":"Eliminare {n} calendario?","other":"Eliminare {n} calendari?"},
        delete_calendars_hint: "Gli eventi verranno rimossi da tutti i dispositivi.",
        move_up: "Sposta su",
        move_down: "Sposta giù",
        show_calendar: "Mostra {name}",
        uploaded_file: "File caricato",
        updated: "aggiornato {ago}",
        just_now: "proprio ora",
        minutes_ago: "{n} min fa",
        hours_ago: "{n} h fa",
        today_lower: "oggi",
        yesterday_lower: "ieri",
        retry_in_an_hour: "nuovo tentativo tra un’ora",
        needs_server: "Server non disponibile. Riprova quando la connessione sarà ripristinata.",
        calendar_error_invalid_url: "Indirizzo del calendario non valido",
        calendar_error_unreachable: "L’indirizzo non risponde",
        calendar_error_http_status: "L’indirizzo risponde con un errore",
        calendar_error_not_ical: "Non è un calendario .ics",
        calendar_error_too_large: "Il calendario supera la dimensione consentita",
        calendar_error_too_many_events: "Il calendario supera il numero di eventi consentito",
        calendar_error_invalid_name: "Inserisci un nome",
        calendar_error_name_taken: "Esiste già un calendario con questo nome",
        calendar_error_other: "Operazione non riuscita",
        after_interval: "",
        every_DAILY: "Ogni",
        unit_DAILY: {"one":"giorno","other":"giorni"},
        every_WEEKLY: "Ogni",
        unit_WEEKLY: {"one":"settimana","other":"settimane"},
        every_MONTHLY: "Ogni",
        unit_MONTHLY: {"one":"mese","other":"mesi"},
        every_YEARLY: "Ogni",
        unit_YEARLY: {"one":"anno","other":"anni"},
        weekdays: ["lun","mar","mer","gio","ven","sab","dom"],
        weekdays_long: ["lunedì","martedì","mercoledì","giovedì","venerdì","sabato","domenica"],
        months: ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"],
        months_of: ["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"],
        months_short: ["gen","feb","mar","apr","mag","giu","lug","ago","set","ott","nov","dic"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "S{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}º"},
        rec_today: ["oggi","stasera","stanotte"],
        rec_tomorrow: ["domani"],
        rec_after_tomorrow: ["dopodomani","dopo domani"],
        rec_before: ["alle","all’","all'","dalle","fino alle","per"]
    },
    pt: {
        add_placeholder: "Adicionar uma tarefa…",
        add_on: ["Adicionar para segunda-feira, {d} de {monthOf}…","Adicionar para terça-feira, {d} de {monthOf}…","Adicionar para quarta-feira, {d} de {monthOf}…","Adicionar para quinta-feira, {d} de {monthOf}…","Adicionar para sexta-feira, {d} de {monthOf}…","Adicionar para sábado, {d} de {monthOf}…","Adicionar para domingo, {d} de {monthOf}…"],
        date: "Data",
        time: "Hora",
        reminder: "Lembrete",
        needs_date: "escolha primeiro uma data",
        today: "Hoje",
        tomorrow: "Amanhã",
        no_date: "Sem data",
        no_time: "Sem hora",
        other_time: "Outra hora",
        ok: "OK",
        add_hint: "Enter adiciona a tarefa · Esc cancela",
        yesterday: "Ontem",
        empty: "Sem tarefas em aberto",
        nothing_soon: "Sem tarefas para hoje e amanhã",
        offline: "Servidor indisponível",
        waiting: "Alterações por enviar: {n}",
        error: "O servidor respondeu com um erro: {error}",
        refused: "O servidor recusou a tarefa: {title}",
        not_configured: "Servidor não configurado",
        not_configured_help: "Introduza o endereço do servidor e o token de acesso nas definições do widget.",
        configure: "Configurar…",
        mark_done: "Marcar como concluída",
        undo_deleted: "Eliminado: {title}",
        undo_next: "Próxima data: {when}",
        until: "até {when}",
        group_overdue: "Em atraso",
        group_today: "Hoje",
        group_tomorrow: "Amanhã",
        group_week: "Próximos 7 dias",
        group_later: "Mais tarde",
        group_nodate: "Sem data",
        reminder_none: "Sem lembrete",
        reminder_at: "No início",
        reminder_minutes: "{n} min antes",
        reminder_hour: "1 h antes",
        reminder_day: "1 dia antes",
        reminder_day0: "No próprio dia às 9:00",
        reminder_day1: "Na véspera às 9:00",
        reminder_day2: "2 dias antes às 9:00",
        title_countdowns: "Contagens decrescentes",
        add_countdown_placeholder: "Adicionar uma contagem…",
        countdowns_empty: "Sem contagens decrescentes",
        add_countdown: "Adicionar uma contagem",
        edit_countdown: "Editar a contagem",
        edit_task: "Editar a tarefa",
        add_task: "Adicionar uma tarefa",
        name: "Título",
        birthday: "Aniversário",
        year_known: "Ano conhecido",
        give_year: "Indicar o ano",
        reminders: "Lembretes",
        countdown_reminders: "3 dias antes e no próprio dia",
        countdown_hint: "Enter adiciona · Esc cancela",
        pick_date: "Escolher uma data",
        will_be: "faz {n} anos",
        anniversary: {"one":"{n} ano","other":"{n} anos"},
        every_year: "todos os anos",
        days_0: "hoje",
        days: {"one":"dia","other":"dias"},
        repeat: "Repetição",
        repeat_end: "Fim da repetição",
        repeat_until: "Numa data",
        repeat_count: "Número de repetições",
        repeat_never: "Nunca",
        repeat_DAILY: "Todos os dias",
        repeat_WEEKLY: "Todas as semanas",
        repeat_MONTHLY: "Todos os meses",
        repeat_YEARLY: "Todos os anos",
        repeat_every_DAILY: "De {n} em {n} dias",
        repeat_every_WEEKLY: "De {n} em {n} semanas",
        repeat_every_MONTHLY: "De {n} em {n} meses",
        repeat_every_YEARLY: "De {n} em {n} anos",
        repeat_custom: "Personalizada",
        delete: "Eliminar",
        cancel: "Cancelar",
        save: "Guardar",
        reminder_other: "Outro (do TickTick)",
        untitled: "sem título",
        all_day: "todo o dia",
        read_only: "{calendar} · só de leitura",
        color: "Cor",
        calendars_hint: "Clique num calendário para o editar e arraste-o para alterar a ordem. A ordem determina a prioridade de apresentação. As alterações aplicam-se a todos os dispositivos.",
        replace_address: "O calendário deixará de ser transferido do endereço e os seus eventos serão substituídos pelo conteúdo do ficheiro. Continuar?",
        color_unsupported: "O servidor não suporta esta cor. Selecione outra cor ou atualize o servidor.",
        place: "Local",
        hide_failed: "Não foi possível ocultar o calendário: {error}",
        close: "Fechar",
        settings: "Definições",
        more_settings: "Mais definições",
        server: "Servidor",
        server_url: "Endereço do servidor",
        server_url_tooltip: "O servidor CheckThat, p. ex. http://server:16384",
        security_title: "Segurança da ligação",
        security_text: "O operador do servidor é responsável por proteger a ligação. Recomenda-se vivamente utilizar o CheckThat apenas numa rede local, através de um túnel seguro (VPN) ou por HTTPS.",
        token: "Token de acesso",
        token_help: "Crie o token no servidor com o comando: checkthat token create <nome do dispositivo>",
        look: "Aspeto",
        language: "Idioma",
        language_system: "Idioma do sistema",
        background: "Calendários de fundo",
        opacity: "Opacidade do cartão (%)",
        start_at_login: "Iniciar ao iniciar sessão",
        shortcut: "Atalho para adicionar",
        shortcut_press: "Prima o novo atalho…",
        shortcut_taken: "O atalho {shortcut} já está em uso. Escolha outro.",
        quit: "Sair",
        version: "Versão {version}",
        custom_time: "Outra hora",
        form_label: "{label}:",
        plasma_description: "Tarefas em aberto do servidor CheckThat",
        start: "Início",
        end: "Fim",
        add: "Adicionar",
        remove_end: "Remover o fim",
        end_before_start: "O fim é anterior ao início",
        recognized: "Reconhecido:",
        note: "Nota",
        back: "Voltar",
        undo: "Anular",
        sync: "Sincronizar",
        syncing: "A sincronizar…",
        synced: "Sincronizado",
        title_calendar: "Calendário",
        nothing_planned: "Nada planeado",
        done_lower: "concluída",
        over: "terminado",
        create_task: "Criar como tarefa",
        hide_calendar: "Ocultar o calendário",
        times_more: "mais {n} vezes",
        title: "Tarefas",
        agenda: "Agenda",
        visibility: "Visibilidade",
        tab_named: "Separador «{name}»",
        rangeOff: "Não mostrar",
        rangeShort: "Hoje e amanhã",
        rangeWeek: "Hoje, amanhã e 7 dias",
        rangeMonth: "Hoje e 30 dias",
        rangeAll: "Tudo",
        calendars_shown: "Apresentados: {n} de {total}",
        no_calendars: "Sem calendários",
        connect_calendar: "Ligar um calendário externo",
        background_intro: "Os eventos de calendários externos (.ics) são apresentados juntamente com os seus itens, apenas para leitura. Os calendários são guardados no servidor e estão disponíveis em todos os dispositivos.",
        add_calendar: "Adicionar um calendário",
        edit_calendar: "Editar o calendário",
        from_address: "De um endereço",
        from_file: "De um ficheiro",
        calendar_url: "Endereço do calendário (.ics)",
        calendar_url_hint: "As ligações webcal:// também são suportadas. O servidor transfere o calendário imediatamente e depois a cada hora.",
        pick_file: "Escolher um ficheiro .ics",
        file_hint: "Os eventos são guardados tal como estão. Mais tarde pode carregar um ficheiro mais recente para o mesmo calendário.",
        name_from_calendar: "Do calendário",
        color_names: ["Turquesa","Laranja","Rosa","Azul-claro","Verde","Vermelho","Amarelo","Cinzento","Azul","Violeta","Lima","Castanho","Bordô","Salmão","Menta","Lavanda"],
        wallpaper_color: "Material You, cor {place} de {total}",
        sample_event: "Aula de matemática",
        upload_newer: "Ficheiro mais recente",
        refresh_now: "Atualizar agora",
        delete_calendars: {"one":"Eliminar {n} calendário?","other":"Eliminar {n} calendários?"},
        delete_calendars_hint: "Os eventos serão removidos de todos os dispositivos.",
        move_up: "Mover para cima",
        move_down: "Mover para baixo",
        show_calendar: "Mostrar {name}",
        uploaded_file: "Ficheiro carregado",
        updated: "atualizado {ago}",
        just_now: "agora mesmo",
        minutes_ago: "há {n} min",
        hours_ago: "há {n} h",
        today_lower: "hoje",
        yesterday_lower: "ontem",
        retry_in_an_hour: "nova tentativa daqui a uma hora",
        needs_server: "Servidor indisponível. Tente novamente quando a ligação for restabelecida.",
        calendar_error_invalid_url: "Endereço de calendário inválido",
        calendar_error_unreachable: "O endereço não responde",
        calendar_error_http_status: "O endereço responde com um erro",
        calendar_error_not_ical: "Não é um calendário .ics",
        calendar_error_too_large: "O calendário excede o tamanho permitido",
        calendar_error_too_many_events: "O calendário excede o número de eventos permitido",
        calendar_error_invalid_name: "Introduza um nome",
        calendar_error_name_taken: "Já existe um calendário com este nome",
        calendar_error_other: "A operação falhou",
        after_interval: "",
        every_DAILY: "A cada",
        unit_DAILY: {"one":"dia","other":"dias"},
        every_WEEKLY: "A cada",
        unit_WEEKLY: {"one":"semana","other":"semanas"},
        every_MONTHLY: "A cada",
        unit_MONTHLY: {"one":"mês","other":"meses"},
        every_YEARLY: "A cada",
        unit_YEARLY: {"one":"ano","other":"anos"},
        weekdays: ["seg","ter","qua","qui","sex","sáb","dom"],
        weekdays_long: ["segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado","domingo"],
        months: ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],
        months_of: ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"],
        months_short: ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"],
        fmt_date: "{d}/{m}",
        fmt_date_year: "{d}/{m}/{y}",
        fmt_long_date: "{weekday}, {d} de {monthOf}",
        fmt_month_title: "{month} de {y}",
        fmt_week: "S{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}.º"},
        rec_today: ["hoje","esta noite","logo à noite"],
        rec_tomorrow: ["amanhã","amanha"],
        rec_after_tomorrow: ["depois de amanhã","depois de amanha"],
        rec_before: ["às","à","a partir das","até às","para"]
    },
    nl: {
        add_placeholder: "Taak toevoegen…",
        add_on: ["Toevoegen voor maandag {d} {monthOf}…","Toevoegen voor dinsdag {d} {monthOf}…","Toevoegen voor woensdag {d} {monthOf}…","Toevoegen voor donderdag {d} {monthOf}…","Toevoegen voor vrijdag {d} {monthOf}…","Toevoegen voor zaterdag {d} {monthOf}…","Toevoegen voor zondag {d} {monthOf}…"],
        date: "Datum",
        time: "Tijd",
        reminder: "Herinnering",
        needs_date: "kies eerst een datum",
        today: "Vandaag",
        tomorrow: "Morgen",
        no_date: "Geen datum",
        no_time: "Geen tijd",
        other_time: "Andere tijd",
        ok: "OK",
        add_hint: "Enter voegt de taak toe · Esc annuleert",
        yesterday: "Gisteren",
        empty: "Geen open taken",
        nothing_soon: "Geen taken voor vandaag en morgen",
        offline: "Server niet beschikbaar",
        waiting: "Niet-verzonden wijzigingen: {n}",
        error: "De server antwoordde met een fout: {error}",
        refused: "De server weigerde de taak: {title}",
        not_configured: "Server niet ingesteld",
        not_configured_help: "Voer het serveradres en het toegangstoken in bij de instellingen van de widget.",
        configure: "Instellen…",
        mark_done: "Markeren als klaar",
        undo_deleted: "Verwijderd: {title}",
        undo_next: "Volgende datum: {when}",
        until: "tot {when}",
        group_overdue: "Te laat",
        group_today: "Vandaag",
        group_tomorrow: "Morgen",
        group_week: "Komende 7 dagen",
        group_later: "Later",
        group_nodate: "Geen datum",
        reminder_none: "Geen herinnering",
        reminder_at: "Bij de start",
        reminder_minutes: "{n} min van tevoren",
        reminder_hour: "1 uur van tevoren",
        reminder_day: "1 dag van tevoren",
        reminder_day0: "Op de dag om 9:00",
        reminder_day1: "De dag ervoor om 9:00",
        reminder_day2: "2 dagen van tevoren om 9:00",
        title_countdowns: "Aftellers",
        add_countdown_placeholder: "Afteller toevoegen…",
        countdowns_empty: "Geen aftellers",
        add_countdown: "Afteller toevoegen",
        edit_countdown: "Afteller bewerken",
        edit_task: "Taak bewerken",
        add_task: "Taak toevoegen",
        name: "Titel",
        birthday: "Verjaardag",
        year_known: "Jaar bekend",
        give_year: "Jaar vermelden",
        reminders: "Herinneringen",
        countdown_reminders: "3 dagen van tevoren en op de dag",
        countdown_hint: "Enter voegt toe · Esc annuleert",
        pick_date: "Kies een datum",
        will_be: "wordt {n}",
        anniversary: {"one":"{n} jaar","other":"{n} jaar"},
        every_year: "elk jaar",
        days_0: "vandaag",
        days: {"one":"dag","other":"dagen"},
        repeat: "Herhalen",
        repeat_end: "Einde van de herhaling",
        repeat_until: "Op een datum",
        repeat_count: "Aantal herhalingen",
        repeat_never: "Nooit",
        repeat_DAILY: "Dagelijks",
        repeat_WEEKLY: "Wekelijks",
        repeat_MONTHLY: "Maandelijks",
        repeat_YEARLY: "Jaarlijks",
        repeat_every_DAILY: {"one":"Elke {n} dag","other":"Elke {n} dagen"},
        repeat_every_WEEKLY: {"one":"Elke {n} week","other":"Elke {n} weken"},
        repeat_every_MONTHLY: {"one":"Elke {n} maand","other":"Elke {n} maanden"},
        repeat_every_YEARLY: {"one":"Elk {n} jaar","other":"Elke {n} jaar"},
        repeat_custom: "Aangepast",
        delete: "Verwijderen",
        cancel: "Annuleren",
        save: "Opslaan",
        reminder_other: "Andere (uit TickTick)",
        untitled: "naamloos",
        all_day: "hele dag",
        read_only: "{calendar} · alleen-lezen",
        color: "Kleur",
        calendars_hint: "Klik op een agenda om deze te bewerken, sleep om de volgorde te wijzigen. De volgorde bepaalt de weergaveprioriteit. Wijzigingen gelden op alle apparaten.",
        replace_address: "De agenda wordt niet langer van het adres gedownload en de afspraken worden vervangen door het bestand. Doorgaan?",
        color_unsupported: "De server ondersteunt deze kleur niet. Selecteer een andere kleur of werk de server bij.",
        place: "Locatie",
        hide_failed: "De agenda kon niet worden verborgen: {error}",
        close: "Sluiten",
        settings: "Instellingen",
        more_settings: "Meer instellingen",
        server: "Server",
        server_url: "Serveradres",
        server_url_tooltip: "De CheckThat-server, bijv. http://server:16384",
        security_title: "Beveiliging van de verbinding",
        security_text: "De beheerder van de server is verantwoordelijk voor de beveiliging van de verbinding. Het wordt sterk aanbevolen CheckThat alleen te gebruiken op een lokaal netwerk, via een beveiligde tunnel (VPN) of via HTTPS.",
        token: "Toegangstoken",
        token_help: "Maak het token op de server aan met de opdracht: checkthat token create <apparaatnaam>",
        look: "Uiterlijk",
        language: "Taal",
        language_system: "Systeemtaal",
        background: "Achtergrondagenda’s",
        opacity: "Dekking van de kaart (%)",
        start_at_login: "Starten bij aanmelden",
        shortcut: "Sneltoets om toe te voegen",
        shortcut_press: "Druk op de nieuwe sneltoets…",
        shortcut_taken: "De sneltoets {shortcut} is al in gebruik. Kies een andere.",
        quit: "Afsluiten",
        version: "Versie {version}",
        custom_time: "Andere tijd",
        form_label: "{label}:",
        plasma_description: "Open taken van de CheckThat-server",
        start: "Begin",
        end: "Einde",
        add: "Toevoegen",
        remove_end: "Einde verwijderen",
        end_before_start: "Het einde ligt vóór het begin",
        recognized: "Herkend:",
        note: "Notitie",
        back: "Terug",
        undo: "Ongedaan maken",
        sync: "Synchroniseren",
        syncing: "Synchroniseren…",
        synced: "Gesynchroniseerd",
        title_calendar: "Agenda",
        nothing_planned: "Niets gepland",
        done_lower: "klaar",
        over: "voorbij",
        create_task: "Als taak maken",
        hide_calendar: "Agenda verbergen",
        times_more: "nog {n}×",
        title: "Taken",
        agenda: "Overzicht",
        visibility: "Zichtbaarheid",
        tab_named: "Tabblad {name}",
        rangeOff: "Niet tonen",
        rangeShort: "Vandaag en morgen",
        rangeWeek: "Vandaag, morgen en 7 dagen",
        rangeMonth: "Vandaag en 30 dagen",
        rangeAll: "Alle",
        calendars_shown: "Weergegeven: {n} van {total}",
        no_calendars: "Geen agenda’s",
        connect_calendar: "Een externe agenda koppelen",
        background_intro: "Afspraken uit externe agenda’s (.ics) worden samen met de andere items weergegeven en zijn alleen-lezen. De agenda’s worden op de server bewaard en zijn beschikbaar op alle apparaten.",
        add_calendar: "Agenda toevoegen",
        edit_calendar: "Agenda bewerken",
        from_address: "Van een adres",
        from_file: "Uit een bestand",
        calendar_url: "Agenda-adres (.ics)",
        calendar_url_hint: "webcal://-links worden ook ondersteund. De server downloadt de agenda meteen en daarna elk uur.",
        pick_file: "Kies een .ics-bestand",
        file_hint: "De afspraken worden ongewijzigd bewaard. Een nieuwer bestand kan later naar dezelfde agenda worden geüpload.",
        name_from_calendar: "Uit de agenda",
        color_names: ["Turquoise","Oranje","Roze","Lichtblauw","Groen","Rood","Geel","Grijs","Blauw","Violet","Limoen","Bruin","Bordeaux","Zalm","Mint","Lavendel"],
        wallpaper_color: "Material You, kleur {place} van {total}",
        sample_event: "College wiskunde",
        upload_newer: "Nieuwer bestand",
        refresh_now: "Nu vernieuwen",
        delete_calendars: {"one":"{n} agenda verwijderen?","other":"{n} agenda's verwijderen?"},
        delete_calendars_hint: "De afspraken worden van alle apparaten verwijderd.",
        move_up: "Omhoog",
        move_down: "Omlaag",
        show_calendar: "{name} tonen",
        uploaded_file: "Geüpload bestand",
        updated: "bijgewerkt {ago}",
        just_now: "zojuist",
        minutes_ago: "{n} min geleden",
        hours_ago: "{n} uur geleden",
        today_lower: "vandaag",
        yesterday_lower: "gisteren",
        retry_in_an_hour: "nieuwe poging over een uur",
        needs_server: "Server niet beschikbaar. Probeer het opnieuw zodra de verbinding is hersteld.",
        calendar_error_invalid_url: "Ongeldig agenda-adres",
        calendar_error_unreachable: "Het adres antwoordt niet",
        calendar_error_http_status: "Het adres antwoordt met een fout",
        calendar_error_not_ical: "Geen .ics-agenda",
        calendar_error_too_large: "De agenda overschrijdt de toegestane grootte",
        calendar_error_too_many_events: "De agenda overschrijdt het toegestane aantal afspraken",
        calendar_error_invalid_name: "Voer een naam in",
        calendar_error_name_taken: "Er bestaat al een agenda met deze naam",
        calendar_error_other: "De bewerking is mislukt",
        after_interval: "",
        every_DAILY: "Elke",
        unit_DAILY: {"one":"dag","other":"dagen"},
        every_WEEKLY: "Elke",
        unit_WEEKLY: {"one":"week","other":"weken"},
        every_MONTHLY: "Elke",
        unit_MONTHLY: {"one":"maand","other":"maanden"},
        every_YEARLY: {"one":"Elk","other":"Elke"},
        unit_YEARLY: {"one":"jaar","other":"jaar"},
        weekdays: ["ma","di","wo","do","vr","za","zo"],
        weekdays_long: ["maandag","dinsdag","woensdag","donderdag","vrijdag","zaterdag","zondag"],
        months: ["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"],
        months_of: ["januari","februari","maart","april","mei","juni","juli","augustus","september","oktober","november","december"],
        months_short: ["jan","feb","mrt","apr","mei","jun","jul","aug","sep","okt","nov","dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "W{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}e"},
        rec_today: ["vandaag","vanavond"],
        rec_tomorrow: ["morgen"],
        rec_after_tomorrow: ["overmorgen"],
        rec_before: ["om","op","vanaf","tot"]
    },
    pl: {
        add_placeholder: "Dodaj zadanie…",
        add_on: ["Dodaj na poniedziałek, {d} {monthOf}…","Dodaj na wtorek, {d} {monthOf}…","Dodaj na środę, {d} {monthOf}…","Dodaj na czwartek, {d} {monthOf}…","Dodaj na piątek, {d} {monthOf}…","Dodaj na sobotę, {d} {monthOf}…","Dodaj na niedzielę, {d} {monthOf}…"],
        date: "Data",
        time: "Godzina",
        reminder: "Przypomnienie",
        needs_date: "najpierw wybierz datę",
        today: "Dziś",
        tomorrow: "Jutro",
        no_date: "Bez daty",
        no_time: "Bez godziny",
        other_time: "Inna godzina",
        ok: "OK",
        add_hint: "Enter dodaje zadanie · Esc anuluje",
        yesterday: "Wczoraj",
        empty: "Brak otwartych zadań",
        nothing_soon: "Brak zadań na dziś i jutro",
        offline: "Serwer niedostępny",
        waiting: "Niewysłane zmiany: {n}",
        error: "Serwer odpowiedział błędem: {error}",
        refused: "Serwer odrzucił zadanie: {title}",
        not_configured: "Serwer nie jest skonfigurowany",
        not_configured_help: "Wprowadź adres serwera i token dostępu w ustawieniach widżetu.",
        configure: "Skonfiguruj…",
        mark_done: "Oznacz jako wykonane",
        undo_deleted: "Usunięto: {title}",
        undo_next: "Następny termin: {when}",
        until: "do {when}",
        group_overdue: "Zaległe",
        group_today: "Dziś",
        group_tomorrow: "Jutro",
        group_week: "Najbliższe 7 dni",
        group_later: "Później",
        group_nodate: "Bez daty",
        reminder_none: "Bez przypomnienia",
        reminder_at: "Na początku",
        reminder_minutes: "{n} min wcześniej",
        reminder_hour: "1 godz. wcześniej",
        reminder_day: "1 dzień wcześniej",
        reminder_day0: "W dniu o 9:00",
        reminder_day1: "Dzień wcześniej o 9:00",
        reminder_day2: "2 dni wcześniej o 9:00",
        title_countdowns: "Odliczania",
        add_countdown_placeholder: "Dodaj odliczanie…",
        countdowns_empty: "Brak odliczań",
        add_countdown: "Dodaj odliczanie",
        edit_countdown: "Edytuj odliczanie",
        edit_task: "Edytuj zadanie",
        add_task: "Dodaj zadanie",
        name: "Tytuł",
        birthday: "Urodziny",
        year_known: "Znany rok",
        give_year: "Podaj rok",
        reminders: "Przypomnienia",
        countdown_reminders: "3 dni wcześniej i w dniu",
        countdown_hint: "Enter dodaje · Esc anuluje",
        pick_date: "Wybierz datę",
        will_be: "{n}. urodziny",
        anniversary: "{n}. rocznica",
        every_year: "co roku",
        days_0: "dziś",
        days: {"one":"dzień","few":"dni","many":"dni"},
        repeat: "Powtarzanie",
        repeat_end: "Koniec powtarzania",
        repeat_until: "W dniu",
        repeat_count: "Liczba powtórzeń",
        repeat_never: "Nigdy",
        repeat_DAILY: "Codziennie",
        repeat_WEEKLY: "Co tydzień",
        repeat_MONTHLY: "Co miesiąc",
        repeat_YEARLY: "Co roku",
        repeat_every_DAILY: {"one":"Co {n} dzień","few":"Co {n} dni","many":"Co {n} dni"},
        repeat_every_WEEKLY: {"one":"Co {n} tydzień","few":"Co {n} tygodnie","many":"Co {n} tygodni"},
        repeat_every_MONTHLY: {"one":"Co {n} miesiąc","few":"Co {n} miesiące","many":"Co {n} miesięcy"},
        repeat_every_YEARLY: {"one":"Co {n} rok","few":"Co {n} lata","many":"Co {n} lat"},
        repeat_custom: "Niestandardowe",
        delete: "Usuń",
        cancel: "Anuluj",
        save: "Zapisz",
        reminder_other: "Inne (z TickTick)",
        untitled: "bez tytułu",
        all_day: "cały dzień",
        read_only: "{calendar} · tylko do odczytu",
        color: "Kolor",
        calendars_hint: "Kliknięcie kalendarza otwiera edycję, przeciągnięcie zmienia kolejność. Kolejność określa priorytet wyświetlania. Zmiany obowiązują na wszystkich urządzeniach.",
        replace_address: "Kalendarz nie będzie już pobierany z adresu, a jego wydarzenia zostaną zastąpione zawartością pliku. Kontynuować?",
        color_unsupported: "Serwer nie obsługuje tego koloru. Należy wybrać inny kolor lub zaktualizować serwer.",
        place: "Miejsce",
        hide_failed: "Nie udało się ukryć kalendarza: {error}",
        close: "Zamknij",
        settings: "Ustawienia",
        more_settings: "Więcej ustawień",
        server: "Serwer",
        server_url: "Adres serwera",
        server_url_tooltip: "Serwer CheckThat, np. http://server:16384",
        security_title: "Bezpieczeństwo połączenia",
        security_text: "Za zabezpieczenie połączenia odpowiada operator serwera. Zdecydowanie zaleca się korzystanie z CheckThat wyłącznie w sieci lokalnej, przez bezpieczny tunel (VPN) lub przez HTTPS.",
        token: "Token dostępu",
        token_help: "Utwórz token na serwerze poleceniem: checkthat token create <nazwa urządzenia>",
        look: "Wygląd",
        language: "Język",
        language_system: "Język systemu",
        background: "Kalendarze w tle",
        opacity: "Krycie karty (%)",
        start_at_login: "Uruchamiaj po zalogowaniu",
        shortcut: "Skrót do dodawania",
        shortcut_press: "Naciśnij nowy skrót…",
        shortcut_taken: "Skrót {shortcut} jest już używany. Wybierz inny.",
        quit: "Zakończ",
        version: "Wersja {version}",
        custom_time: "Inna godzina",
        form_label: "{label}:",
        plasma_description: "Otwarte zadania z serwera CheckThat",
        start: "Początek",
        end: "Koniec",
        add: "Dodaj",
        remove_end: "Usuń koniec",
        end_before_start: "Koniec jest przed początkiem",
        recognized: "Rozpoznano:",
        note: "Notatka",
        back: "Wstecz",
        undo: "Cofnij",
        sync: "Synchronizuj",
        syncing: "Synchronizacja…",
        synced: "Zsynchronizowano",
        title_calendar: "Kalendarz",
        nothing_planned: "Nic nie zaplanowano",
        done_lower: "wykonane",
        over: "minęło",
        create_task: "Utwórz jako zadanie",
        hide_calendar: "Ukryj kalendarz",
        times_more: "jeszcze {n}×",
        title: "Zadania",
        agenda: "Agenda",
        visibility: "Widoczność",
        tab_named: "Karta „{name}”",
        rangeOff: "Nie pokazuj",
        rangeShort: "Dziś i jutro",
        rangeWeek: "Dziś, jutro i 7 dni",
        rangeMonth: "Dziś i 30 dni",
        rangeAll: "Wszystkie",
        calendars_shown: "Wyświetlane: {n} z {total}",
        no_calendars: "Brak kalendarzy",
        connect_calendar: "Podłączanie kalendarza zewnętrznego",
        background_intro: "Wydarzenia z kalendarzy zewnętrznych (.ics) są wyświetlane razem z pozostałymi pozycjami i dostępne tylko do odczytu. Kalendarze są przechowywane na serwerze i dostępne na wszystkich urządzeniach.",
        add_calendar: "Dodaj kalendarz",
        edit_calendar: "Edytuj kalendarz",
        from_address: "Z adresu",
        from_file: "Z pliku",
        calendar_url: "Adres kalendarza (.ics)",
        calendar_url_hint: "Obsługiwane są również linki webcal://. Serwer pobiera kalendarz od razu, a następnie co godzinę.",
        pick_file: "Wybierz plik .ics",
        file_hint: "Wydarzenia zostaną zapisane bez zmian. Nowszy plik można później przesłać do tego samego kalendarza.",
        name_from_calendar: "Z kalendarza",
        color_names: ["Turkusowy","Pomarańczowy","Różowy","Jasnoniebieski","Zielony","Czerwony","Żółty","Szary","Niebieski","Fioletowy","Limonkowy","Brązowy","Bordowy","Łososiowy","Miętowy","Lawendowy"],
        wallpaper_color: "Material You, kolor {place} z {total}",
        sample_event: "Wykład z matematyki",
        upload_newer: "Nowszy plik",
        refresh_now: "Odśwież teraz",
        delete_calendars: {"one":"Usunąć {n} kalendarz?","few":"Usunąć {n} kalendarze?","many":"Usunąć {n} kalendarzy?"},
        delete_calendars_hint: "Wydarzenia zostaną usunięte ze wszystkich urządzeń.",
        move_up: "Przenieś wyżej",
        move_down: "Przenieś niżej",
        show_calendar: "Pokazuj {name}",
        uploaded_file: "Przesłany plik",
        updated: "zaktualizowano {ago}",
        just_now: "przed chwilą",
        minutes_ago: "{n} min temu",
        hours_ago: "{n} godz. temu",
        today_lower: "dziś",
        yesterday_lower: "wczoraj",
        retry_in_an_hour: "ponowna próba za godzinę",
        needs_server: "Serwer niedostępny. Spróbuj ponownie po przywróceniu połączenia.",
        calendar_error_invalid_url: "Nieprawidłowy adres kalendarza",
        calendar_error_unreachable: "Adres nie odpowiada",
        calendar_error_http_status: "Adres odpowiada błędem",
        calendar_error_not_ical: "To nie jest kalendarz .ics",
        calendar_error_too_large: "Kalendarz przekracza dozwolony rozmiar",
        calendar_error_too_many_events: "Kalendarz przekracza dozwoloną liczbę wydarzeń",
        calendar_error_invalid_name: "Wprowadź nazwę",
        calendar_error_name_taken: "Kalendarz o tej nazwie już istnieje",
        calendar_error_other: "Operacja nie powiodła się",
        after_interval: "",
        every_DAILY: "Co",
        unit_DAILY: {"one":"dzień","few":"dni","many":"dni"},
        every_WEEKLY: "Co",
        unit_WEEKLY: {"one":"tydzień","few":"tygodnie","many":"tygodni"},
        every_MONTHLY: "Co",
        unit_MONTHLY: {"one":"miesiąc","few":"miesiące","many":"miesięcy"},
        every_YEARLY: "Co",
        unit_YEARLY: {"one":"rok","few":"lata","many":"lat"},
        weekdays: ["pon","wt","śr","czw","pt","sob","ndz"],
        weekdays_long: ["poniedziałek","wtorek","środa","czwartek","piątek","sobota","niedziela"],
        months: ["styczeń","luty","marzec","kwiecień","maj","czerwiec","lipiec","sierpień","wrzesień","październik","listopad","grudzień"],
        months_of: ["stycznia","lutego","marca","kwietnia","maja","czerwca","lipca","sierpnia","września","października","listopada","grudnia"],
        months_short: ["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "T{n}",
        plural: "pl",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["dziś","dzisiaj","dzis","dziś wieczorem"],
        rec_tomorrow: ["jutro"],
        rec_after_tomorrow: ["pojutrze"],
        rec_before: ["o","na","od","do"]
    },
    sk: {
        add_placeholder: "Pridať úlohu…",
        add_on: ["Pridať na pondelok {d}. {monthOf}…","Pridať na utorok {d}. {monthOf}…","Pridať na stredu {d}. {monthOf}…","Pridať na štvrtok {d}. {monthOf}…","Pridať na piatok {d}. {monthOf}…","Pridať na sobotu {d}. {monthOf}…","Pridať na nedeľu {d}. {monthOf}…"],
        date: "Dátum",
        time: "Čas",
        reminder: "Pripomienka",
        needs_date: "najprv vyberte dátum",
        today: "Dnes",
        tomorrow: "Zajtra",
        no_date: "Bez dátumu",
        no_time: "Bez času",
        other_time: "Iný čas",
        ok: "OK",
        add_hint: "Enter pridá úlohu · Esc zruší",
        yesterday: "Včera",
        empty: "Žiadne otvorené položky",
        nothing_soon: "Žiadne položky na dnes a zajtra",
        offline: "Server nie je dostupný",
        waiting: "Neodoslané zmeny: {n}",
        error: "Server odpovedal chybou: {error}",
        refused: "Server položku neprijal: {title}",
        not_configured: "Server nie je nastavený",
        not_configured_help: "Zadajte adresu servera a prístupový token v nastaveniach widgetu.",
        configure: "Nastaviť…",
        mark_done: "Označiť ako hotové",
        undo_deleted: "Odstránené: {title}",
        undo_next: "Ďalší termín: {when}",
        until: "do {when}",
        group_overdue: "Po termíne",
        group_today: "Dnes",
        group_tomorrow: "Zajtra",
        group_week: "Nasledujúcich 7 dní",
        group_later: "Neskôr",
        group_nodate: "Bez dátumu",
        reminder_none: "Bez pripomienky",
        reminder_at: "V čase začiatku",
        reminder_minutes: "{n} min vopred",
        reminder_hour: "1 h vopred",
        reminder_day: "1 deň vopred",
        reminder_day0: "V deň o 9:00",
        reminder_day1: "Deň vopred o 9:00",
        reminder_day2: "2 dni vopred o 9:00",
        title_countdowns: "Odpočty",
        add_countdown_placeholder: "Pridať odpočet…",
        countdowns_empty: "Žiadne odpočty",
        add_countdown: "Pridať odpočet",
        edit_countdown: "Upraviť odpočet",
        edit_task: "Upraviť úlohu",
        add_task: "Pridať úlohu",
        name: "Názov",
        birthday: "Narodeniny",
        year_known: "Známy rok",
        give_year: "Uviesť rok",
        reminders: "Pripomienky",
        countdown_reminders: "3 dni vopred a v deň",
        countdown_hint: "Enter pridá · Esc zruší",
        pick_date: "Vyberte dátum",
        will_be: "{n}. narodeniny",
        anniversary: "{n}. výročie",
        every_year: "každý rok",
        days_0: "dnes",
        days: {"one":"deň","few":"dni","other":"dní"},
        repeat: "Opakovanie",
        repeat_end: "Koniec opakovania",
        repeat_until: "K dátumu",
        repeat_count: "Počet opakovaní",
        repeat_never: "Nikdy",
        repeat_DAILY: "Denne",
        repeat_WEEKLY: "Týždenne",
        repeat_MONTHLY: "Mesačne",
        repeat_YEARLY: "Ročne",
        repeat_every_DAILY: "Každý {n}. deň",
        repeat_every_WEEKLY: "Každý {n}. týždeň",
        repeat_every_MONTHLY: "Každý {n}. mesiac",
        repeat_every_YEARLY: "Každý {n}. rok",
        repeat_custom: "Vlastné",
        delete: "Odstrániť",
        cancel: "Zrušiť",
        save: "Uložiť",
        reminder_other: "Iná (z TickTicku)",
        untitled: "bez názvu",
        all_day: "celý deň",
        read_only: "{calendar} · len na čítanie",
        color: "Farba",
        calendars_hint: "Kliknutím kalendár upravíte, potiahnutím zmeníte poradie. Poradie určuje prioritu zobrazenia. Zmeny platia na všetkých zariadeniach.",
        replace_address: "Kalendár sa prestane sťahovať z adresy a jeho udalosti sa nahradia obsahom súboru. Pokračovať?",
        color_unsupported: "Server túto farbu nepodporuje. Vyberte inú farbu alebo aktualizujte server.",
        place: "Miesto",
        hide_failed: "Kalendár sa nepodarilo skryť: {error}",
        close: "Zavrieť",
        settings: "Nastavenia",
        more_settings: "Ďalšie nastavenia",
        server: "Server",
        server_url: "Adresa servera",
        server_url_tooltip: "Server CheckThat, napr. http://server:16384",
        security_title: "Zabezpečenie spojenia",
        security_text: "Za zabezpečenie spojenia zodpovedá prevádzkovateľ servera. Dôrazne sa odporúča používať CheckThat iba v miestnej sieti, prostredníctvom zabezpečeného tunela (VPN) alebo cez HTTPS.",
        token: "Prístupový token",
        token_help: "Token vytvoríte na serveri príkazom: checkthat token create <názov zariadenia>",
        look: "Vzhľad",
        language: "Jazyk",
        language_system: "Podľa systému",
        background: "Podkladové kalendáre",
        opacity: "Krytie karty (%)",
        start_at_login: "Spúšťať po prihlásení",
        shortcut: "Klávesová skratka na pridanie",
        shortcut_press: "Stlačte novú skratku…",
        shortcut_taken: "Skratka {shortcut} je už obsadená. Zvoľte inú.",
        quit: "Ukončiť",
        version: "Verzia {version}",
        custom_time: "Iný čas",
        form_label: "{label}:",
        plasma_description: "Otvorené úlohy zo servera CheckThat",
        start: "Začiatok",
        end: "Koniec",
        add: "Pridať",
        remove_end: "Odobrať koniec",
        end_before_start: "Koniec je pred začiatkom",
        recognized: "Rozpoznané:",
        note: "Poznámka",
        back: "Späť",
        undo: "Vrátiť späť",
        sync: "Synchronizovať",
        syncing: "Synchronizujem…",
        synced: "Synchronizované",
        title_calendar: "Kalendár",
        nothing_planned: "Žiadne naplánované položky",
        done_lower: "hotovo",
        over: "prebehlo",
        create_task: "Vytvoriť ako úlohu",
        hide_calendar: "Skryť kalendár",
        times_more: "ešte {n}×",
        title: "Úlohy",
        agenda: "Agenda",
        visibility: "Viditeľnosť",
        tab_named: "Karta {name}",
        rangeOff: "Nezobrazovať",
        rangeShort: "Dnes a zajtra",
        rangeWeek: "Dnes, zajtra a 7 dní",
        rangeMonth: "Dnes a 30 dní",
        rangeAll: "Všetky",
        calendars_shown: "Zobrazené: {n}/{total}",
        no_calendars: "Žiadne kalendáre",
        connect_calendar: "Pripojte externý kalendár",
        background_intro: "Udalosti z externých kalendárov (.ics) sa zobrazujú spolu s vašimi položkami a sú určené len na čítanie. Kalendáre sú uložené na serveri a dostupné na všetkých zariadeniach.",
        add_calendar: "Pridať kalendár",
        edit_calendar: "Upraviť kalendár",
        from_address: "Z adresy",
        from_file: "Zo súboru",
        calendar_url: "Adresa kalendára (.ics)",
        calendar_url_hint: "Podporované sú aj odkazy webcal://. Server kalendár stiahne ihneď a potom každú hodinu.",
        pick_file: "Vybrať súbor .ics",
        file_hint: "Udalosti sa uložia bez zmien. Novší súbor je možné neskôr nahrať do toho istého kalendára.",
        name_from_calendar: "Podľa kalendára",
        color_names: ["Tyrkysová","Oranžová","Ružová","Svetlomodrá","Zelená","Červená","Žltá","Sivá","Modrá","Fialová","Limetková","Hnedá","Vínová","Lososová","Mätová","Levanduľová"],
        wallpaper_color: "Material You, farba {place} z {total}",
        sample_event: "Matematika – prednáška",
        upload_newer: "Nahrať novší súbor",
        refresh_now: "Obnoviť teraz",
        delete_calendars: {"one":"Odstrániť {n} kalendár?","few":"Odstrániť {n} kalendáre?","other":"Odstrániť {n} kalendárov?"},
        delete_calendars_hint: "Udalosti budú odstránené zo všetkých zariadení.",
        move_up: "Posunúť vyššie",
        move_down: "Posunúť nižšie",
        show_calendar: "Zobrazovať {name}",
        uploaded_file: "Nahraný súbor",
        updated: "aktualizované {ago}",
        just_now: "práve teraz",
        minutes_ago: "pred {n} min",
        hours_ago: "pred {n} h",
        today_lower: "dnes",
        yesterday_lower: "včera",
        retry_in_an_hour: "ďalší pokus o hodinu",
        needs_server: "Server nie je dostupný. Zopakujte akciu po obnovení pripojenia.",
        calendar_error_invalid_url: "Neplatná adresa kalendára",
        calendar_error_unreachable: "Adresa neodpovedá",
        calendar_error_http_status: "Adresa odpovedala chybou",
        calendar_error_not_ical: "Nie je to kalendár .ics",
        calendar_error_too_large: "Kalendár prekračuje povolenú veľkosť",
        calendar_error_too_many_events: "Kalendár prekračuje povolený počet udalostí",
        calendar_error_invalid_name: "Zadajte názov",
        calendar_error_name_taken: "Kalendár s týmto názvom už existuje",
        calendar_error_other: "Operácia zlyhala",
        after_interval: ".",
        every_DAILY: "Každý",
        unit_DAILY: "deň",
        every_WEEKLY: "Každý",
        unit_WEEKLY: "týždeň",
        every_MONTHLY: "Každý",
        unit_MONTHLY: "mesiac",
        every_YEARLY: "Každý",
        unit_YEARLY: "rok",
        weekdays: ["po","ut","st","št","pi","so","ne"],
        weekdays_long: ["pondelok","utorok","streda","štvrtok","piatok","sobota","nedeľa"],
        months: ["január","február","marec","apríl","máj","jún","júl","august","september","október","november","december"],
        months_of: ["januára","februára","marca","apríla","mája","júna","júla","augusta","septembra","októbra","novembra","decembra"],
        months_short: ["jan","feb","mar","apr","máj","jún","júl","aug","sep","okt","nov","dec"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}",
        fmt_long_date: "{weekday} {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "T{n}",
        plural: "cs",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["dnes","dneska"],
        rec_tomorrow: ["zajtra"],
        rec_after_tomorrow: ["pozajtra"],
        rec_before: ["o","v","vo","od","do","na"]
    },
    hu: {
        add_placeholder: "Feladat hozzáadása…",
        add_on: ["Feladat hozzáadása: {monthOf} {d}., hétfő…","Feladat hozzáadása: {monthOf} {d}., kedd…","Feladat hozzáadása: {monthOf} {d}., szerda…","Feladat hozzáadása: {monthOf} {d}., csütörtök…","Feladat hozzáadása: {monthOf} {d}., péntek…","Feladat hozzáadása: {monthOf} {d}., szombat…","Feladat hozzáadása: {monthOf} {d}., vasárnap…"],
        date: "Dátum",
        time: "Időpont",
        reminder: "Emlékeztető",
        needs_date: "előbb válasszon dátumot",
        today: "Ma",
        tomorrow: "Holnap",
        no_date: "Nincs dátum",
        no_time: "Nincs időpont",
        other_time: "Más időpont",
        ok: "OK",
        add_hint: "Az Enter hozzáadja · Az Esc megszakítja",
        yesterday: "Tegnap",
        empty: "Nincs nyitott feladat",
        nothing_soon: "Nincs feladat mára és holnapra",
        offline: "A szerver nem érhető el",
        waiting: "Elküldetlen módosítások: {n}",
        error: "A szerver hibával válaszolt: {error}",
        refused: "A szerver elutasította a feladatot: {title}",
        not_configured: "A szerver nincs beállítva",
        not_configured_help: "Adja meg a szerver címét és a hozzáférési tokent a widget beállításaiban.",
        configure: "Beállítás…",
        mark_done: "Megjelölés készként",
        undo_deleted: "Törölve: {title}",
        undo_next: "Következő időpont: {when}",
        until: "eddig: {when}",
        group_overdue: "Lejárt",
        group_today: "Ma",
        group_tomorrow: "Holnap",
        group_week: "Következő 7 nap",
        group_later: "Később",
        group_nodate: "Nincs dátum",
        reminder_none: "Nincs emlékeztető",
        reminder_at: "A kezdéskor",
        reminder_minutes: "{n} perccel előtte",
        reminder_hour: "1 órával előtte",
        reminder_day: "1 nappal előtte",
        reminder_day0: "Aznap 9:00-kor",
        reminder_day1: "Előző nap 9:00-kor",
        reminder_day2: "2 nappal előtte 9:00-kor",
        title_countdowns: "Visszaszámlálások",
        add_countdown_placeholder: "Visszaszámlálás hozzáadása…",
        countdowns_empty: "Nincs visszaszámlálás",
        add_countdown: "Visszaszámlálás hozzáadása",
        edit_countdown: "Visszaszámlálás szerkesztése",
        edit_task: "Feladat szerkesztése",
        add_task: "Feladat hozzáadása",
        name: "Cím",
        birthday: "Születésnap",
        year_known: "Ismert év",
        give_year: "Évvel együtt",
        reminders: "Emlékeztetők",
        countdown_reminders: "3 nappal előtte és aznap",
        countdown_hint: "Az Enter hozzáadja · Az Esc megszakítja",
        pick_date: "Válasszon dátumot",
        will_be: "{n}. születésnap",
        anniversary: "{n}. évforduló",
        every_year: "minden évben",
        days_0: "ma",
        days: "nap",
        repeat: "Ismétlés",
        repeat_end: "Ismétlés vége",
        repeat_until: "Megadott dátumon",
        repeat_count: "Ismétlések száma",
        repeat_never: "Soha",
        repeat_DAILY: "Naponta",
        repeat_WEEKLY: "Hetente",
        repeat_MONTHLY: "Havonta",
        repeat_YEARLY: "Évente",
        repeat_every_DAILY: "{n} naponta",
        repeat_every_WEEKLY: "{n} hetente",
        repeat_every_MONTHLY: "{n} havonta",
        repeat_every_YEARLY: "{n} évente",
        repeat_custom: "Egyéni",
        delete: "Törlés",
        cancel: "Mégse",
        save: "Mentés",
        reminder_other: "Egyéb (a TickTickből)",
        untitled: "névtelen",
        all_day: "egész nap",
        read_only: "{calendar} · csak olvasható",
        color: "Szín",
        calendars_hint: "Kattintással szerkesztheti a naptárt, húzással módosíthatja a sorrendet. A sorrend határozza meg a megjelenítés prioritását. A módosítások minden eszközön érvényesek.",
        replace_address: "A naptár letöltése a címről megszűnik, és az eseményeit a fájl tartalma váltja fel. Folytatja?",
        color_unsupported: "A kiszolgáló nem támogatja ezt a színt. Válasszon másik színt, vagy frissítse a kiszolgálót.",
        place: "Helyszín",
        hide_failed: "Nem sikerült elrejteni a naptárat: {error}",
        close: "Bezárás",
        settings: "Beállítások",
        more_settings: "További beállítások",
        server: "Szerver",
        server_url: "Szerver címe",
        server_url_tooltip: "A CheckThat szerver, pl. http://server:16384",
        security_title: "A kapcsolat biztonsága",
        security_text: "A kapcsolat biztonságáért a szerver üzemeltetője felel. A CheckThat használata kifejezetten csak helyi hálózaton, biztonságos alagúton (VPN) vagy HTTPS-en keresztül ajánlott.",
        token: "Hozzáférési token",
        token_help: "Hozza létre a tokent a szerveren ezzel a paranccsal: checkthat token create <eszköz neve>",
        look: "Megjelenés",
        language: "Nyelv",
        language_system: "A rendszer nyelve",
        background: "Háttérnaptárak",
        opacity: "Kártya átlátszatlansága (%)",
        start_at_login: "Indítás bejelentkezéskor",
        shortcut: "Billentyűparancs a hozzáadáshoz",
        shortcut_press: "Nyomja le az új billentyűparancsot…",
        shortcut_taken: "A(z) {shortcut} billentyűparancs már foglalt. Válasszon másikat.",
        quit: "Kilépés",
        version: "Verzió: {version}",
        custom_time: "Más időpont",
        form_label: "{label}:",
        plasma_description: "Nyitott feladatok a CheckThat szerverről",
        start: "Kezdés",
        end: "Befejezés",
        add: "Hozzáadás",
        remove_end: "Befejezés törlése",
        end_before_start: "A befejezés a kezdés előtt van",
        recognized: "Felismerve:",
        note: "Jegyzet",
        back: "Vissza",
        undo: "Visszavonás",
        sync: "Szinkronizálás",
        syncing: "Szinkronizálás…",
        synced: "Szinkronizálva",
        title_calendar: "Naptár",
        nothing_planned: "Nincs tervezett elem",
        done_lower: "kész",
        over: "lezajlott",
        create_task: "Létrehozás feladatként",
        hide_calendar: "Naptár elrejtése",
        times_more: "még {n}×",
        title: "Feladatok",
        agenda: "Napirend",
        visibility: "Láthatóság",
        tab_named: "„{name}” lap",
        rangeOff: "Ne jelenjen meg",
        rangeShort: "Ma és holnap",
        rangeWeek: "Ma, holnap és 7 nap",
        rangeMonth: "Ma és 30 nap",
        rangeAll: "Mind",
        calendars_shown: "Megjelenítve: {n}/{total}",
        no_calendars: "Nincsenek naptárak",
        connect_calendar: "Külső naptár csatlakoztatása",
        background_intro: "A külső naptárak (.ics) eseményei az Ön elemeivel együtt, csak olvasható módon jelennek meg. A naptárak a szerveren tárolódnak, és minden eszközön elérhetők.",
        add_calendar: "Naptár hozzáadása",
        edit_calendar: "Naptár szerkesztése",
        from_address: "Címről",
        from_file: "Fájlból",
        calendar_url: "A naptár címe (.ics)",
        calendar_url_hint: "A webcal:// hivatkozások is támogatottak. A szerver azonnal, majd óránként letölti a naptárat.",
        pick_file: ".ics fájl kiválasztása",
        file_hint: "Az események változatlanul tárolódnak. Később újabb fájl tölthető fel ugyanabba a naptárba.",
        name_from_calendar: "A naptár alapján",
        color_names: ["Türkiz","Narancs","Rózsaszín","Világoskék","Zöld","Piros","Sárga","Szürke","Kék","Lila","Lime","Barna","Bordó","Lazac","Menta","Levendula"],
        wallpaper_color: "Material You, szín: {place}/{total}",
        sample_event: "Matematika-előadás",
        upload_newer: "Újabb fájl feltöltése",
        refresh_now: "Frissítés most",
        delete_calendars: "Törölsz {n} naptárat?",
        delete_calendars_hint: "Az események minden eszközről törlődnek.",
        move_up: "Mozgatás feljebb",
        move_down: "Mozgatás lejjebb",
        show_calendar: "{name} megjelenítése",
        uploaded_file: "Feltöltött fájl",
        updated: "frissítve: {ago}",
        just_now: "épp most",
        minutes_ago: "{n} perce",
        hours_ago: "{n} órája",
        today_lower: "ma",
        yesterday_lower: "tegnap",
        retry_in_an_hour: "új kísérlet egy óra múlva",
        needs_server: "A szerver nem érhető el. Próbálja újra a kapcsolat helyreállása után.",
        calendar_error_invalid_url: "Érvénytelen naptárcím",
        calendar_error_unreachable: "A cím nem válaszol",
        calendar_error_http_status: "A cím hibával válaszol",
        calendar_error_not_ical: "Nem .ics naptár",
        calendar_error_too_large: "A naptár meghaladja a megengedett méretet",
        calendar_error_too_many_events: "A naptár meghaladja az események megengedett számát",
        calendar_error_invalid_name: "Adjon meg egy nevet",
        calendar_error_name_taken: "Már van ilyen nevű naptár",
        calendar_error_other: "A művelet nem sikerült",
        after_interval: ".",
        every_DAILY: "Minden",
        unit_DAILY: "nap",
        every_WEEKLY: "Minden",
        unit_WEEKLY: "hét",
        every_MONTHLY: "Minden",
        unit_MONTHLY: "hónap",
        every_YEARLY: "Minden",
        unit_YEARLY: "év",
        weekdays: ["H","K","Sze","Cs","P","Szo","V"],
        weekdays_long: ["hétfő","kedd","szerda","csütörtök","péntek","szombat","vasárnap"],
        months: ["január","február","március","április","május","június","július","augusztus","szeptember","október","november","december"],
        months_of: ["január","február","március","április","május","június","július","augusztus","szeptember","október","november","december"],
        months_short: ["jan.","febr.","márc.","ápr.","máj.","jún.","júl.","aug.","szept.","okt.","nov.","dec."],
        fmt_date: "{mon} {d}.",
        fmt_date_year: "{y}. {mon} {d}.",
        fmt_long_date: "{monthOf} {d}., {weekday}",
        fmt_month_title: "{y}. {month}",
        fmt_week: "H{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["ma","ma este"],
        rec_tomorrow: ["holnap"],
        rec_after_tomorrow: ["holnapután"],
        rec_before: []
    },
    ro: {
        add_placeholder: "Adaugă o sarcină…",
        add_on: ["Adaugă pentru luni, {d} {monthOf}…","Adaugă pentru marți, {d} {monthOf}…","Adaugă pentru miercuri, {d} {monthOf}…","Adaugă pentru joi, {d} {monthOf}…","Adaugă pentru vineri, {d} {monthOf}…","Adaugă pentru sâmbătă, {d} {monthOf}…","Adaugă pentru duminică, {d} {monthOf}…"],
        date: "Data",
        time: "Ora",
        reminder: "Memento",
        needs_date: "selectați întâi o dată",
        today: "Azi",
        tomorrow: "Mâine",
        no_date: "Fără dată",
        no_time: "Fără oră",
        other_time: "Altă oră",
        ok: "OK",
        add_hint: "Enter adaugă sarcina · Esc anulează",
        yesterday: "Ieri",
        empty: "Nicio sarcină deschisă",
        nothing_soon: "Nicio sarcină pentru azi și mâine",
        offline: "Server indisponibil",
        waiting: "Modificări netrimise: {n}",
        error: "Serverul a răspuns cu o eroare: {error}",
        refused: "Serverul a refuzat sarcina: {title}",
        not_configured: "Serverul nu este configurat",
        not_configured_help: "Introduceți adresa serverului și tokenul de acces în setările widgetului.",
        configure: "Configurează…",
        mark_done: "Marchează ca făcută",
        undo_deleted: "Șters: {title}",
        undo_next: "Următoarea dată: {when}",
        until: "până la {when}",
        group_overdue: "Restante",
        group_today: "Azi",
        group_tomorrow: "Mâine",
        group_week: "Următoarele 7 zile",
        group_later: "Mai târziu",
        group_nodate: "Fără dată",
        reminder_none: "Fără memento",
        reminder_at: "La început",
        reminder_minutes: "Cu {n} min înainte",
        reminder_hour: "Cu 1 oră înainte",
        reminder_day: "Cu 1 zi înainte",
        reminder_day0: "În ziua respectivă la 9:00",
        reminder_day1: "Cu o zi înainte la 9:00",
        reminder_day2: "Cu 2 zile înainte la 9:00",
        title_countdowns: "Numărători inverse",
        add_countdown_placeholder: "Adaugă o numărătoare inversă…",
        countdowns_empty: "Nicio numărătoare inversă",
        add_countdown: "Adaugă o numărătoare inversă",
        edit_countdown: "Editează numărătoarea inversă",
        edit_task: "Editează sarcina",
        add_task: "Adaugă o sarcină",
        name: "Titlu",
        birthday: "Zi de naștere",
        year_known: "An cunoscut",
        give_year: "Include anul",
        reminders: "Mementouri",
        countdown_reminders: "Cu 3 zile înainte și în ziua respectivă",
        countdown_hint: "Enter adaugă · Esc anulează",
        pick_date: "Selectați o dată",
        will_be: {"one":"împlinește {n} an","few":"împlinește {n} ani","other":"împlinește {n} de ani"},
        anniversary: {"one":"{n} an","few":"{n} ani","other":"{n} de ani"},
        every_year: "în fiecare an",
        days_0: "azi",
        days: {"one":"zi","few":"zile","other":"de zile"},
        repeat: "Repetare",
        repeat_end: "Sfârșitul repetării",
        repeat_until: "La o dată",
        repeat_count: "Numărul de repetări",
        repeat_never: "Niciodată",
        repeat_DAILY: "Zilnic",
        repeat_WEEKLY: "Săptămânal",
        repeat_MONTHLY: "Lunar",
        repeat_YEARLY: "Anual",
        repeat_every_DAILY: {"one":"La fiecare {n} zi","few":"La fiecare {n} zile","other":"La fiecare {n} de zile"},
        repeat_every_WEEKLY: {"one":"La fiecare {n} săptămână","few":"La fiecare {n} săptămâni","other":"La fiecare {n} de săptămâni"},
        repeat_every_MONTHLY: {"one":"La fiecare {n} lună","few":"La fiecare {n} luni","other":"La fiecare {n} de luni"},
        repeat_every_YEARLY: {"one":"La fiecare {n} an","few":"La fiecare {n} ani","other":"La fiecare {n} de ani"},
        repeat_custom: "Personalizată",
        delete: "Șterge",
        cancel: "Anulează",
        save: "Salvează",
        reminder_other: "Altul (din TickTick)",
        untitled: "fără titlu",
        all_day: "toată ziua",
        read_only: "{calendar} · doar citire",
        color: "Culoare",
        calendars_hint: "Faceți clic pe un calendar pentru a-l edita, trageți-l pentru a schimba ordinea. Ordinea stabilește prioritatea afișării. Modificările se aplică pe toate dispozitivele.",
        replace_address: "Calendarul nu va mai fi descărcat de la adresă, iar evenimentele sale vor fi înlocuite cu conținutul fișierului. Continuați?",
        color_unsupported: "Serverul nu acceptă această culoare. Selectați altă culoare sau actualizați serverul.",
        place: "Loc",
        hide_failed: "Calendarul nu a putut fi ascuns: {error}",
        close: "Închide",
        settings: "Setări",
        more_settings: "Mai multe setări",
        server: "Server",
        server_url: "Adresa serverului",
        server_url_tooltip: "Serverul CheckThat, de ex. http://server:16384",
        security_title: "Securitatea conexiunii",
        security_text: "Operatorul serverului răspunde de securizarea conexiunii. Se recomandă insistent utilizarea CheckThat numai într-o rețea locală, printr-un tunel securizat (VPN) sau prin HTTPS.",
        token: "Token de acces",
        token_help: "Creați tokenul pe server cu comanda: checkthat token create <numele dispozitivului>",
        look: "Aspect",
        language: "Limbă",
        language_system: "Limba sistemului",
        background: "Calendare de fundal",
        opacity: "Opacitatea cardului (%)",
        start_at_login: "Pornește la autentificare",
        shortcut: "Comandă rapidă pentru adăugare",
        shortcut_press: "Apăsați noua comandă rapidă…",
        shortcut_taken: "Comanda rapidă {shortcut} este deja folosită. Alegeți alta.",
        quit: "Ieșire",
        version: "Versiunea {version}",
        custom_time: "Altă oră",
        form_label: "{label}:",
        plasma_description: "Sarcinile deschise de pe serverul CheckThat",
        start: "Început",
        end: "Sfârșit",
        add: "Adaugă",
        remove_end: "Elimină sfârșitul",
        end_before_start: "Sfârșitul este înaintea începutului",
        recognized: "Recunoscut:",
        note: "Notă",
        back: "Înapoi",
        undo: "Anulează",
        sync: "Sincronizează",
        syncing: "Se sincronizează…",
        synced: "Sincronizat",
        title_calendar: "Calendar",
        nothing_planned: "Nimic planificat",
        done_lower: "făcută",
        over: "încheiat",
        create_task: "Creează ca sarcină",
        hide_calendar: "Ascunde calendarul",
        times_more: {"one":"încă o dată","few":"încă de {n} ori","other":"încă de {n} de ori"},
        title: "Sarcini",
        agenda: "Agendă",
        visibility: "Vizibilitate",
        tab_named: "Fila „{name}”",
        rangeOff: "Nu se afișează",
        rangeShort: "Azi și mâine",
        rangeWeek: "Azi, mâine și 7 zile",
        rangeMonth: "Azi și 30 de zile",
        rangeAll: "Tot",
        calendars_shown: "Afișate: {n} din {total}",
        no_calendars: "Niciun calendar",
        connect_calendar: "Conectarea unui calendar extern",
        background_intro: "Evenimentele din calendarele externe (.ics) sunt afișate împreună cu elementele dvs. și pot fi doar citite. Calendarele sunt stocate pe server și disponibile pe toate dispozitivele.",
        add_calendar: "Adaugă un calendar",
        edit_calendar: "Editează calendarul",
        from_address: "De la o adresă",
        from_file: "Dintr-un fișier",
        calendar_url: "Adresa calendarului (.ics)",
        calendar_url_hint: "Sunt acceptate și linkurile webcal://. Serverul descarcă imediat calendarul, apoi în fiecare oră.",
        pick_file: "Alege un fișier .ics",
        file_hint: "Evenimentele sunt păstrate fără modificări. Ulterior se poate încărca un fișier mai nou în același calendar.",
        name_from_calendar: "Din calendar",
        color_names: ["Turcoaz","Portocaliu","Roz","Albastru deschis","Verde","Roșu","Galben","Gri","Albastru","Violet","Lime","Maro","Vișiniu","Somon","Mentă","Lavandă"],
        wallpaper_color: "Material You, culoarea {place} din {total}",
        sample_event: "Curs de matematică",
        upload_newer: "Fișier mai nou",
        refresh_now: "Reîmprospătează acum",
        delete_calendars: {"one":"Ștergi {n} calendar?","few":"Ștergi {n} calendare?","other":"Ștergi {n} de calendare?"},
        delete_calendars_hint: "Evenimentele vor fi eliminate de pe toate dispozitivele.",
        move_up: "Mută mai sus",
        move_down: "Mută mai jos",
        show_calendar: "Afișează {name}",
        uploaded_file: "Fișier încărcat",
        updated: "actualizat {ago}",
        just_now: "chiar acum",
        minutes_ago: "acum {n} min",
        hours_ago: "acum {n} h",
        today_lower: "azi",
        yesterday_lower: "ieri",
        retry_in_an_hour: "nouă încercare peste o oră",
        needs_server: "Server indisponibil. Încercați din nou după restabilirea conexiunii.",
        calendar_error_invalid_url: "Adresă de calendar nevalidă",
        calendar_error_unreachable: "Adresa nu răspunde",
        calendar_error_http_status: "Adresa răspunde cu o eroare",
        calendar_error_not_ical: "Nu este un calendar .ics",
        calendar_error_too_large: "Calendarul depășește dimensiunea permisă",
        calendar_error_too_many_events: "Calendarul depășește numărul permis de evenimente",
        calendar_error_invalid_name: "Introduceți un nume",
        calendar_error_name_taken: "Există deja un calendar cu acest nume",
        calendar_error_other: "Operația nu a reușit",
        after_interval: "",
        every_DAILY: "La fiecare",
        unit_DAILY: {"one":"zi","few":"zile","other":"de zile"},
        every_WEEKLY: "La fiecare",
        unit_WEEKLY: {"one":"săptămână","few":"săptămâni","other":"de săptămâni"},
        every_MONTHLY: "La fiecare",
        unit_MONTHLY: {"one":"lună","few":"luni","other":"de luni"},
        every_YEARLY: "La fiecare",
        unit_YEARLY: {"one":"an","few":"ani","other":"de ani"},
        weekdays: ["lun","mar","mie","joi","vin","sâm","dum"],
        weekdays_long: ["luni","marți","miercuri","joi","vineri","sâmbătă","duminică"],
        months: ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"],
        months_of: ["ianuarie","februarie","martie","aprilie","mai","iunie","iulie","august","septembrie","octombrie","noiembrie","decembrie"],
        months_short: ["ian","feb","mar","apr","mai","iun","iul","aug","sept","oct","nov","dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "S{n}",
        plural: "ro",
        ordinal: "fr",
        ordinal_forms: {"one":"primul","other":"al {n}-lea"},
        rec_today: ["azi","astăzi","astazi","diseară","diseara"],
        rec_tomorrow: ["mâine","maine"],
        rec_after_tomorrow: ["poimâine","poimaine"],
        rec_before: ["la","de la","până la","pana la","pe"]
    },
    bg: {
        add_placeholder: "Добавяне на задача…",
        add_on: ["Добавяне за понеделник, {d} {monthOf}…","Добавяне за вторник, {d} {monthOf}…","Добавяне за сряда, {d} {monthOf}…","Добавяне за четвъртък, {d} {monthOf}…","Добавяне за петък, {d} {monthOf}…","Добавяне за събота, {d} {monthOf}…","Добавяне за неделя, {d} {monthOf}…"],
        date: "Дата",
        time: "Час",
        reminder: "Напомняне",
        needs_date: "първо изберете дата",
        today: "Днес",
        tomorrow: "Утре",
        no_date: "Без дата",
        no_time: "Без час",
        other_time: "Друг час",
        ok: "OK",
        add_hint: "Enter добавя задачата · Esc отказва",
        yesterday: "Вчера",
        empty: "Няма отворени задачи",
        nothing_soon: "Няма задачи за днес и утре",
        offline: "Сървърът не е достъпен",
        waiting: "Неизпратени промени: {n}",
        error: "Сървърът отговори с грешка: {error}",
        refused: "Сървърът отказа задачата: {title}",
        not_configured: "Сървърът не е настроен",
        not_configured_help: "Въведете адреса на сървъра и токена за достъп в настройките на уиджета.",
        configure: "Настройване…",
        mark_done: "Отбелязване като готова",
        undo_deleted: "Изтрито: {title}",
        undo_next: "Следваща дата: {when}",
        until: "до {when}",
        group_overdue: "Просрочени",
        group_today: "Днес",
        group_tomorrow: "Утре",
        group_week: "Следващите 7 дни",
        group_later: "По-късно",
        group_nodate: "Без дата",
        reminder_none: "Без напомняне",
        reminder_at: "В началото",
        reminder_minutes: "{n} мин по-рано",
        reminder_hour: "1 ч по-рано",
        reminder_day: "1 ден по-рано",
        reminder_day0: "В деня в 9:00",
        reminder_day1: "Предния ден в 9:00",
        reminder_day2: "2 дни по-рано в 9:00",
        title_countdowns: "Обратни броения",
        add_countdown_placeholder: "Добавяне на обратно броене…",
        countdowns_empty: "Няма обратни броения",
        add_countdown: "Добавяне на обратно броене",
        edit_countdown: "Редактиране на обратното броене",
        edit_task: "Редактиране на задачата",
        add_task: "Добавяне на задача",
        name: "Заглавие",
        birthday: "Рожден ден",
        year_known: "Известна година",
        give_year: "С годината",
        reminders: "Напомняния",
        countdown_reminders: "3 дни по-рано и в деня",
        countdown_hint: "Enter добавя · Esc отказва",
        pick_date: "Изберете дата",
        will_be: "навършва {n}",
        anniversary: {"one":"{n} година","other":"{n} години"},
        every_year: "всяка година",
        days_0: "днес",
        days: {"one":"ден","other":"дни"},
        repeat: "Повторение",
        repeat_end: "Край на повторението",
        repeat_until: "До дата",
        repeat_count: "Брой повторения",
        repeat_never: "Никога",
        repeat_DAILY: "Ежедневно",
        repeat_WEEKLY: "Ежеседмично",
        repeat_MONTHLY: "Ежемесечно",
        repeat_YEARLY: "Ежегодно",
        repeat_every_DAILY: {"one":"На всеки {n} ден","other":"На всеки {n} дни"},
        repeat_every_WEEKLY: {"one":"На всяка {n} седмица","other":"На всеки {n} седмици"},
        repeat_every_MONTHLY: {"one":"На всеки {n} месец","other":"На всеки {n} месеца"},
        repeat_every_YEARLY: {"one":"На всяка {n} година","other":"На всеки {n} години"},
        repeat_custom: "Персонализирано",
        delete: "Изтриване",
        cancel: "Отказ",
        save: "Запазване",
        reminder_other: "Друго (от TickTick)",
        untitled: "без заглавие",
        all_day: "цял ден",
        read_only: "{calendar} · само за четене",
        color: "Цвят",
        calendars_hint: "Щракнете върху календар, за да го редактирате, плъзнете го, за да промените реда. Редът определя приоритета на показване. Промените важат на всички устройства.",
        replace_address: "Календарът повече няма да се изтегля от адреса, а събитията му ще бъдат заменени със съдържанието на файла. Продължаване?",
        color_unsupported: "Сървърът не поддържа този цвят. Изберете друг цвят или актуализирайте сървъра.",
        place: "Място",
        hide_failed: "Календарът не можа да бъде скрит: {error}",
        close: "Затваряне",
        settings: "Настройки",
        more_settings: "Още настройки",
        server: "Сървър",
        server_url: "Адрес на сървъра",
        server_url_tooltip: "Сървърът CheckThat, напр. http://server:16384",
        security_title: "Сигурност на връзката",
        security_text: "За сигурността на връзката отговаря операторът на сървъра. Силно се препоръчва CheckThat да се използва само в локална мрежа, през защитен тунел (VPN) или през HTTPS.",
        token: "Токен за достъп",
        token_help: "Създайте токена на сървъра с командата: checkthat token create <име на устройството>",
        look: "Изглед",
        language: "Език",
        language_system: "Езикът на системата",
        background: "Фонови календари",
        opacity: "Плътност на картата (%)",
        start_at_login: "Стартиране при влизане",
        shortcut: "Клавишна комбинация за добавяне",
        shortcut_press: "Натиснете новата комбинация…",
        shortcut_taken: "Комбинацията {shortcut} вече се използва. Изберете друга.",
        quit: "Изход",
        version: "Версия {version}",
        custom_time: "Друг час",
        form_label: "{label}:",
        plasma_description: "Отворени задачи от сървъра CheckThat",
        start: "Начало",
        end: "Край",
        add: "Добавяне",
        remove_end: "Премахване на края",
        end_before_start: "Краят е преди началото",
        recognized: "Разпознато:",
        note: "Бележка",
        back: "Назад",
        undo: "Отмяна",
        sync: "Синхронизиране",
        syncing: "Синхронизиране…",
        synced: "Синхронизирано",
        title_calendar: "Календар",
        nothing_planned: "Нищо не е планирано",
        done_lower: "готово",
        over: "отминало",
        create_task: "Създаване като задача",
        hide_calendar: "Скриване на календара",
        times_more: "още {n} пъти",
        title: "Задачи",
        agenda: "Програма",
        visibility: "Видимост",
        tab_named: "Раздел „{name}“",
        rangeOff: "Да не се показва",
        rangeShort: "Днес и утре",
        rangeWeek: "Днес, утре и 7 дни",
        rangeMonth: "Днес и 30 дни",
        rangeAll: "Всички",
        calendars_shown: "Показани: {n} от {total}",
        no_calendars: "Няма календари",
        connect_calendar: "Свързване на външен календар",
        background_intro: "Събитията от външни календари (.ics) се показват заедно с вашите елементи и са само за четене. Календарите се съхраняват на сървъра и са достъпни на всички устройства.",
        add_calendar: "Добавяне на календар",
        edit_calendar: "Редактиране на календара",
        from_address: "От адрес",
        from_file: "От файл",
        calendar_url: "Адрес на календара (.ics)",
        calendar_url_hint: "Поддържат се и връзки webcal://. Сървърът изтегля календара веднага и след това всеки час.",
        pick_file: "Избор на файл .ics",
        file_hint: "Събитията се запазват такива, каквито са. По-късно може да се качи по-нов файл в същия календар.",
        name_from_calendar: "От календара",
        color_names: ["Тюркоазен","Оранжев","Розов","Светлосин","Зелен","Червен","Жълт","Сив","Син","Виолетов","Лайм","Кафяв","Бордо","Сьомга","Мента","Лавандула"],
        wallpaper_color: "Material You, цвят {place} от {total}",
        sample_event: "Лекция по математика",
        upload_newer: "По-нов файл",
        refresh_now: "Обновяване сега",
        delete_calendars: {"one":"Изтриване на {n} календар?","other":"Изтриване на {n} календара?"},
        delete_calendars_hint: "Събитията ще бъдат премахнати от всички устройства.",
        move_up: "Преместване нагоре",
        move_down: "Преместване надолу",
        show_calendar: "Показване на {name}",
        uploaded_file: "Качен файл",
        updated: "обновено {ago}",
        just_now: "току-що",
        minutes_ago: "преди {n} мин",
        hours_ago: "преди {n} ч",
        today_lower: "днес",
        yesterday_lower: "вчера",
        retry_in_an_hour: "нов опит след един час",
        needs_server: "Сървърът не е достъпен. Опитайте отново след възстановяване на връзката.",
        calendar_error_invalid_url: "Невалиден адрес на календар",
        calendar_error_unreachable: "Адресът не отговаря",
        calendar_error_http_status: "Адресът отговаря с грешка",
        calendar_error_not_ical: "Не е календар .ics",
        calendar_error_too_large: "Календарът надвишава разрешения размер",
        calendar_error_too_many_events: "Календарът надвишава разрешения брой събития",
        calendar_error_invalid_name: "Въведете име",
        calendar_error_name_taken: "Вече има календар с това име",
        calendar_error_other: "Операцията е неуспешна",
        after_interval: "",
        every_DAILY: "На всеки",
        unit_DAILY: {"one":"ден","other":"дни"},
        every_WEEKLY: {"one":"На всяка","other":"На всеки"},
        unit_WEEKLY: {"one":"седмица","other":"седмици"},
        every_MONTHLY: "На всеки",
        unit_MONTHLY: {"one":"месец","other":"месеца"},
        every_YEARLY: {"one":"На всяка","other":"На всеки"},
        unit_YEARLY: {"one":"година","other":"години"},
        weekdays: ["пн","вт","ср","чт","пт","сб","нд"],
        weekdays_long: ["понеделник","вторник","сряда","четвъртък","петък","събота","неделя"],
        months: ["януари","февруари","март","април","май","юни","юли","август","септември","октомври","ноември","декември"],
        months_of: ["януари","февруари","март","април","май","юни","юли","август","септември","октомври","ноември","декември"],
        months_short: ["яну","фев","мар","апр","май","юни","юли","авг","сеп","окт","ное","дек"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y} г.",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y} г.",
        fmt_week: "С{n}",
        plural: "one",
        ordinal: "bg",
        ordinal_forms: {"one":"{n}-ви","two":"{n}-ри","few":"{n}-ти","many":"{n}-ми","other":"{n}-и"},
        rec_today: ["днес","довечера"],
        rec_tomorrow: ["утре"],
        rec_after_tomorrow: ["вдругиден","други ден"],
        rec_before: ["в","във","от","до","за"]
    },
    el: {
        add_placeholder: "Προσθήκη εργασίας…",
        add_on: ["Προσθήκη για Δευτέρα {d} {monthOf}…","Προσθήκη για Τρίτη {d} {monthOf}…","Προσθήκη για Τετάρτη {d} {monthOf}…","Προσθήκη για Πέμπτη {d} {monthOf}…","Προσθήκη για Παρασκευή {d} {monthOf}…","Προσθήκη για Σάββατο {d} {monthOf}…","Προσθήκη για Κυριακή {d} {monthOf}…"],
        date: "Ημερομηνία",
        time: "Ώρα",
        reminder: "Υπενθύμιση",
        needs_date: "επιλέξτε πρώτα ημερομηνία",
        today: "Σήμερα",
        tomorrow: "Αύριο",
        no_date: "Χωρίς ημερομηνία",
        no_time: "Χωρίς ώρα",
        other_time: "Άλλη ώρα",
        ok: "OK",
        add_hint: "Το Enter προσθέτει · Το Esc ακυρώνει",
        yesterday: "Χθες",
        empty: "Καμία ανοιχτή εργασία",
        nothing_soon: "Καμία εργασία για σήμερα και αύριο",
        offline: "Ο διακομιστής δεν είναι διαθέσιμος",
        waiting: "Μη απεσταλμένες αλλαγές: {n}",
        error: "Ο διακομιστής απάντησε με σφάλμα: {error}",
        refused: "Ο διακομιστής απέρριψε την εργασία: {title}",
        not_configured: "Ο διακομιστής δεν έχει ρυθμιστεί",
        not_configured_help: "Εισαγάγετε τη διεύθυνση του διακομιστή και το token πρόσβασης στις ρυθμίσεις του widget.",
        configure: "Ρύθμιση…",
        mark_done: "Σήμανση ως ολοκληρωμένης",
        undo_deleted: "Διαγράφηκε: {title}",
        undo_next: "Επόμενη ημερομηνία: {when}",
        until: "έως {when}",
        group_overdue: "Εκπρόθεσμες",
        group_today: "Σήμερα",
        group_tomorrow: "Αύριο",
        group_week: "Επόμενες 7 ημέρες",
        group_later: "Αργότερα",
        group_nodate: "Χωρίς ημερομηνία",
        reminder_none: "Χωρίς υπενθύμιση",
        reminder_at: "Στην έναρξη",
        reminder_minutes: "{n} λεπτά πριν",
        reminder_hour: "1 ώρα πριν",
        reminder_day: "1 ημέρα πριν",
        reminder_day0: "Την ίδια μέρα στις 9:00",
        reminder_day1: "Την προηγούμενη μέρα στις 9:00",
        reminder_day2: "2 ημέρες πριν στις 9:00",
        title_countdowns: "Αντίστροφες μετρήσεις",
        add_countdown_placeholder: "Προσθήκη αντίστροφης μέτρησης…",
        countdowns_empty: "Καμία αντίστροφη μέτρηση",
        add_countdown: "Προσθήκη αντίστροφης μέτρησης",
        edit_countdown: "Επεξεργασία αντίστροφης μέτρησης",
        edit_task: "Επεξεργασία εργασίας",
        add_task: "Προσθήκη εργασίας",
        name: "Τίτλος",
        birthday: "Γενέθλια",
        year_known: "Γνωστό έτος",
        give_year: "Με το έτος",
        reminders: "Υπενθυμίσεις",
        countdown_reminders: "3 ημέρες πριν και την ίδια μέρα",
        countdown_hint: "Το Enter προσθέτει · Το Esc ακυρώνει",
        pick_date: "Επιλογή ημερομηνίας",
        will_be: "γίνεται {n}",
        anniversary: {"one":"{n} έτους","other":"{n} ετών"},
        every_year: "κάθε χρόνο",
        days_0: "σήμερα",
        days: {"one":"ημέρα","other":"ημέρες"},
        repeat: "Επανάληψη",
        repeat_end: "Λήξη επανάληψης",
        repeat_until: "Σε ημερομηνία",
        repeat_count: "Αριθμός επαναλήψεων",
        repeat_never: "Ποτέ",
        repeat_DAILY: "Καθημερινά",
        repeat_WEEKLY: "Εβδομαδιαία",
        repeat_MONTHLY: "Μηνιαία",
        repeat_YEARLY: "Ετήσια",
        repeat_every_DAILY: {"one":"Κάθε {n} ημέρα","other":"Κάθε {n} ημέρες"},
        repeat_every_WEEKLY: {"one":"Κάθε {n} εβδομάδα","other":"Κάθε {n} εβδομάδες"},
        repeat_every_MONTHLY: {"one":"Κάθε {n} μήνα","other":"Κάθε {n} μήνες"},
        repeat_every_YEARLY: {"one":"Κάθε {n} έτος","other":"Κάθε {n} έτη"},
        repeat_custom: "Προσαρμοσμένη",
        delete: "Διαγραφή",
        cancel: "Ακύρωση",
        save: "Αποθήκευση",
        reminder_other: "Άλλη (από το TickTick)",
        untitled: "χωρίς τίτλο",
        all_day: "ολοήμερο",
        read_only: "{calendar} · μόνο ανάγνωση",
        color: "Χρώμα",
        calendars_hint: "Κάντε κλικ σε ένα ημερολόγιο για επεξεργασία, σύρετέ το για αλλαγή της σειράς. Η σειρά καθορίζει την προτεραιότητα εμφάνισης. Οι αλλαγές ισχύουν σε όλες τις συσκευές.",
        replace_address: "Το ημερολόγιο δεν θα λαμβάνεται πλέον από τη διεύθυνση και τα συμβάντα του θα αντικατασταθούν από το αρχείο. Συνέχεια;",
        color_unsupported: "Ο διακομιστής δεν υποστηρίζει αυτό το χρώμα. Επιλέξτε άλλο χρώμα ή ενημερώστε τον διακομιστή.",
        place: "Τοποθεσία",
        hide_failed: "Δεν ήταν δυνατή η απόκρυψη του ημερολογίου: {error}",
        close: "Κλείσιμο",
        settings: "Ρυθμίσεις",
        more_settings: "Περισσότερες ρυθμίσεις",
        server: "Διακομιστής",
        server_url: "Διεύθυνση διακομιστή",
        server_url_tooltip: "Ο διακομιστής CheckThat, π.χ. http://server:16384",
        security_title: "Ασφάλεια σύνδεσης",
        security_text: "Για την ασφάλεια της σύνδεσης ευθύνεται ο διαχειριστής του διακομιστή. Συνιστάται ιδιαιτέρως η χρήση του CheckThat μόνο σε τοπικό δίκτυο, μέσω ασφαλούς σήραγγας (VPN) ή μέσω HTTPS.",
        token: "Token πρόσβασης",
        token_help: "Δημιουργήστε το token στον διακομιστή με την εντολή: checkthat token create <όνομα συσκευής>",
        look: "Εμφάνιση",
        language: "Γλώσσα",
        language_system: "Γλώσσα συστήματος",
        background: "Ημερολόγια φόντου",
        opacity: "Αδιαφάνεια κάρτας (%)",
        start_at_login: "Εκκίνηση κατά τη σύνδεση",
        shortcut: "Συντόμευση για προσθήκη",
        shortcut_press: "Πατήστε τη νέα συντόμευση…",
        shortcut_taken: "Η συντόμευση {shortcut} χρησιμοποιείται ήδη. Επιλέξτε άλλη.",
        quit: "Έξοδος",
        version: "Έκδοση {version}",
        custom_time: "Άλλη ώρα",
        form_label: "{label}:",
        plasma_description: "Ανοιχτές εργασίες από τον διακομιστή CheckThat",
        start: "Έναρξη",
        end: "Λήξη",
        add: "Προσθήκη",
        remove_end: "Αφαίρεση λήξης",
        end_before_start: "Η λήξη είναι πριν από την έναρξη",
        recognized: "Αναγνωρίστηκε:",
        note: "Σημείωση",
        back: "Πίσω",
        undo: "Αναίρεση",
        sync: "Συγχρονισμός",
        syncing: "Συγχρονισμός…",
        synced: "Συγχρονίστηκε",
        title_calendar: "Ημερολόγιο",
        nothing_planned: "Κανένα προγραμματισμένο στοιχείο",
        done_lower: "ολοκληρωμένη",
        over: "έληξε",
        create_task: "Δημιουργία ως εργασίας",
        hide_calendar: "Απόκρυψη ημερολογίου",
        times_more: {"one":"άλλη {n} φορά","other":"άλλες {n} φορές"},
        title: "Εργασίες",
        agenda: "Ατζέντα",
        visibility: "Ορατότητα",
        tab_named: "Καρτέλα «{name}»",
        rangeOff: "Χωρίς εμφάνιση",
        rangeShort: "Σήμερα και αύριο",
        rangeWeek: "Σήμερα, αύριο και 7 ημέρες",
        rangeMonth: "Σήμερα και 30 ημέρες",
        rangeAll: "Όλα",
        calendars_shown: "Εμφανίζονται: {n} από {total}",
        no_calendars: "Κανένα ημερολόγιο",
        connect_calendar: "Σύνδεση εξωτερικού ημερολογίου",
        background_intro: "Τα συμβάντα εξωτερικών ημερολογίων (.ics) εμφανίζονται μαζί με τα στοιχεία σας και είναι μόνο για ανάγνωση. Τα ημερολόγια αποθηκεύονται στον διακομιστή και είναι διαθέσιμα σε όλες τις συσκευές.",
        add_calendar: "Προσθήκη ημερολογίου",
        edit_calendar: "Επεξεργασία ημερολογίου",
        from_address: "Από διεύθυνση",
        from_file: "Από αρχείο",
        calendar_url: "Διεύθυνση ημερολογίου (.ics)",
        calendar_url_hint: "Υποστηρίζονται και σύνδεσμοι webcal://. Ο διακομιστής λαμβάνει το ημερολόγιο αμέσως και μετά κάθε ώρα.",
        pick_file: "Επιλογή αρχείου .ics",
        file_hint: "Τα συμβάντα αποθηκεύονται όπως είναι. Αργότερα μπορεί να ανέβει νεότερο αρχείο στο ίδιο ημερολόγιο.",
        name_from_calendar: "Από το ημερολόγιο",
        color_names: ["Τιρκουάζ","Πορτοκαλί","Ροζ","Γαλάζιο","Πράσινο","Κόκκινο","Κίτρινο","Γκρι","Μπλε","Βιολετί","Λάιμ","Καφέ","Μπορντό","Σομόν","Μέντα","Λεβάντα"],
        wallpaper_color: "Material You, χρώμα {place} από {total}",
        sample_event: "Διάλεξη μαθηματικών",
        upload_newer: "Νεότερο αρχείο",
        refresh_now: "Ανανέωση τώρα",
        delete_calendars: {"one":"Διαγραφή {n} ημερολογίου;","other":"Διαγραφή {n} ημερολογίων;"},
        delete_calendars_hint: "Τα συμβάντα θα αφαιρεθούν από όλες τις συσκευές.",
        move_up: "Μετακίνηση πάνω",
        move_down: "Μετακίνηση κάτω",
        show_calendar: "Εμφάνιση {name}",
        uploaded_file: "Ανεβασμένο αρχείο",
        updated: "ενημερώθηκε {ago}",
        just_now: "μόλις τώρα",
        minutes_ago: "πριν από {n} λεπτά",
        hours_ago: "πριν από {n} ώρες",
        today_lower: "σήμερα",
        yesterday_lower: "χθες",
        retry_in_an_hour: "νέα προσπάθεια σε μία ώρα",
        needs_server: "Ο διακομιστής δεν είναι διαθέσιμος. Δοκιμάστε ξανά μετά την αποκατάσταση της σύνδεσης.",
        calendar_error_invalid_url: "Μη έγκυρη διεύθυνση ημερολογίου",
        calendar_error_unreachable: "Η διεύθυνση δεν απαντά",
        calendar_error_http_status: "Η διεύθυνση απαντά με σφάλμα",
        calendar_error_not_ical: "Δεν είναι ημερολόγιο .ics",
        calendar_error_too_large: "Το ημερολόγιο υπερβαίνει το επιτρεπόμενο μέγεθος",
        calendar_error_too_many_events: "Το ημερολόγιο υπερβαίνει τον επιτρεπόμενο αριθμό συμβάντων",
        calendar_error_invalid_name: "Εισαγάγετε όνομα",
        calendar_error_name_taken: "Υπάρχει ήδη ημερολόγιο με αυτό το όνομα",
        calendar_error_other: "Η ενέργεια απέτυχε",
        after_interval: "",
        every_DAILY: "Κάθε",
        unit_DAILY: {"one":"ημέρα","other":"ημέρες"},
        every_WEEKLY: "Κάθε",
        unit_WEEKLY: {"one":"εβδομάδα","other":"εβδομάδες"},
        every_MONTHLY: "Κάθε",
        unit_MONTHLY: {"one":"μήνα","other":"μήνες"},
        every_YEARLY: "Κάθε",
        unit_YEARLY: {"one":"έτος","other":"έτη"},
        weekdays: ["Δευ","Τρί","Τετ","Πέμ","Παρ","Σάβ","Κυρ"],
        weekdays_long: ["Δευτέρα","Τρίτη","Τετάρτη","Πέμπτη","Παρασκευή","Σάββατο","Κυριακή"],
        months: ["Ιανουάριος","Φεβρουάριος","Μάρτιος","Απρίλιος","Μάιος","Ιούνιος","Ιούλιος","Αύγουστος","Σεπτέμβριος","Οκτώβριος","Νοέμβριος","Δεκέμβριος"],
        months_of: ["Ιανουαρίου","Φεβρουαρίου","Μαρτίου","Απριλίου","Μαΐου","Ιουνίου","Ιουλίου","Αυγούστου","Σεπτεμβρίου","Οκτωβρίου","Νοεμβρίου","Δεκεμβρίου"],
        months_short: ["Ιαν","Φεβ","Μαρ","Απρ","Μαΐ","Ιουν","Ιουλ","Αυγ","Σεπ","Οκτ","Νοε","Δεκ"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "Ε{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}ος"},
        rec_today: ["σήμερα","σημερα","απόψε","αποψε"],
        rec_tomorrow: ["αύριο","αυριο"],
        rec_after_tomorrow: ["μεθαύριο","μεθαυριο"],
        rec_before: ["στις","από τις","ως τις","έως τις"]
    },
    sv: {
        add_placeholder: "Lägg till en uppgift…",
        add_on: ["Lägg till för måndag {d} {monthOf}…","Lägg till för tisdag {d} {monthOf}…","Lägg till för onsdag {d} {monthOf}…","Lägg till för torsdag {d} {monthOf}…","Lägg till för fredag {d} {monthOf}…","Lägg till för lördag {d} {monthOf}…","Lägg till för söndag {d} {monthOf}…"],
        date: "Datum",
        time: "Tid",
        reminder: "Påminnelse",
        needs_date: "välj ett datum först",
        today: "Idag",
        tomorrow: "Imorgon",
        no_date: "Inget datum",
        no_time: "Ingen tid",
        other_time: "Annan tid",
        ok: "OK",
        add_hint: "Enter lägger till · Esc avbryter",
        yesterday: "Igår",
        empty: "Inga öppna uppgifter",
        nothing_soon: "Inga uppgifter idag eller imorgon",
        offline: "Servern är inte tillgänglig",
        waiting: "Ändringar som inte skickats: {n}",
        error: "Servern svarade med ett fel: {error}",
        refused: "Servern avvisade uppgiften: {title}",
        not_configured: "Servern är inte konfigurerad",
        not_configured_help: "Ange serveradressen och åtkomsttoken i widgetens inställningar.",
        configure: "Ställ in…",
        mark_done: "Markera som klar",
        undo_deleted: "Raderat: {title}",
        undo_next: "Nästa datum: {when}",
        until: "till {when}",
        group_overdue: "Försenade",
        group_today: "Idag",
        group_tomorrow: "Imorgon",
        group_week: "Kommande 7 dagar",
        group_later: "Senare",
        group_nodate: "Inget datum",
        reminder_none: "Ingen påminnelse",
        reminder_at: "Vid start",
        reminder_minutes: "{n} min innan",
        reminder_hour: "1 tim innan",
        reminder_day: "1 dag innan",
        reminder_day0: "Samma dag kl. 9:00",
        reminder_day1: "Dagen innan kl. 9:00",
        reminder_day2: "2 dagar innan kl. 9:00",
        title_countdowns: "Nedräkningar",
        add_countdown_placeholder: "Lägg till en nedräkning…",
        countdowns_empty: "Inga nedräkningar",
        add_countdown: "Lägg till en nedräkning",
        edit_countdown: "Redigera nedräkning",
        edit_task: "Redigera uppgift",
        add_task: "Lägg till en uppgift",
        name: "Titel",
        birthday: "Födelsedag",
        year_known: "Känt år",
        give_year: "Ange året",
        reminders: "Påminnelser",
        countdown_reminders: "3 dagar innan och samma dag",
        countdown_hint: "Enter lägger till · Esc avbryter",
        pick_date: "Välj ett datum",
        will_be: "fyller {n}",
        anniversary: {"one":"{n} år","other":"{n} år"},
        every_year: "varje år",
        days_0: "idag",
        days: {"one":"dag","other":"dagar"},
        repeat: "Upprepning",
        repeat_end: "Slut på upprepning",
        repeat_until: "På ett datum",
        repeat_count: "Antal upprepningar",
        repeat_never: "Aldrig",
        repeat_DAILY: "Varje dag",
        repeat_WEEKLY: "Varje vecka",
        repeat_MONTHLY: "Varje månad",
        repeat_YEARLY: "Varje år",
        repeat_every_DAILY: "Var {nth} dag",
        repeat_every_WEEKLY: "Var {nth} vecka",
        repeat_every_MONTHLY: "Var {nth} månad",
        repeat_every_YEARLY: "Vart {nth} år",
        repeat_custom: "Anpassad",
        delete: "Radera",
        cancel: "Avbryt",
        save: "Spara",
        reminder_other: "Annan (från TickTick)",
        untitled: "namnlös",
        all_day: "heldag",
        read_only: "{calendar} · skrivskyddad",
        color: "Färg",
        calendars_hint: "Klicka på en kalender för att redigera den, dra för att ändra ordningen. Ordningen avgör visningsprioriteten. Ändringarna gäller på alla enheter.",
        replace_address: "Kalendern hämtas inte längre från adressen och dess händelser ersätts med filens innehåll. Fortsätta?",
        color_unsupported: "Servern stöder inte den här färgen. Välj en annan färg eller uppdatera servern.",
        place: "Plats",
        hide_failed: "Kalendern kunde inte döljas: {error}",
        close: "Stäng",
        settings: "Inställningar",
        more_settings: "Fler inställningar",
        server: "Server",
        server_url: "Serveradress",
        server_url_tooltip: "CheckThat-servern, t.ex. http://server:16384",
        security_title: "Anslutningens säkerhet",
        security_text: "Den som driver servern ansvarar för att säkra anslutningen. Det rekommenderas starkt att använda CheckThat endast i ett lokalt nätverk, genom en säker tunnel (VPN) eller över HTTPS.",
        token: "Åtkomsttoken",
        token_help: "Skapa en token på servern med kommandot: checkthat token create <enhetens namn>",
        look: "Utseende",
        language: "Språk",
        language_system: "Systemets språk",
        background: "Bakgrundskalendrar",
        opacity: "Kortets opacitet (%)",
        start_at_login: "Starta vid inloggning",
        shortcut: "Kortkommando för att lägga till",
        shortcut_press: "Tryck på det nya kortkommandot…",
        shortcut_taken: "Kortkommandot {shortcut} används redan. Välj ett annat.",
        quit: "Avsluta",
        version: "Version {version}",
        custom_time: "Annan tid",
        form_label: "{label}:",
        plasma_description: "Öppna uppgifter från CheckThat-servern",
        start: "Start",
        end: "Slut",
        add: "Lägg till",
        remove_end: "Ta bort slutet",
        end_before_start: "Slutet ligger före starten",
        recognized: "Känt igen:",
        note: "Anteckning",
        back: "Tillbaka",
        undo: "Ångra",
        sync: "Synkronisera",
        syncing: "Synkroniserar…",
        synced: "Synkroniserad",
        title_calendar: "Kalender",
        nothing_planned: "Inget planerat",
        done_lower: "klar",
        over: "över",
        create_task: "Skapa som uppgift",
        hide_calendar: "Dölj kalendern",
        times_more: "{n} gånger till",
        title: "Uppgifter",
        agenda: "Agenda",
        visibility: "Synlighet",
        tab_named: "Fliken {name}",
        rangeOff: "Visa inte",
        rangeShort: "Idag och imorgon",
        rangeWeek: "Idag, imorgon och 7 dagar",
        rangeMonth: "Idag och 30 dagar",
        rangeAll: "Alla",
        calendars_shown: "Visas: {n} av {total}",
        no_calendars: "Inga kalendrar",
        connect_calendar: "Anslut en extern kalender",
        background_intro: "Händelser från externa kalendrar (.ics) visas tillsammans med övriga poster och är skrivskyddade. Kalendrarna lagras på servern och är tillgängliga på alla enheter.",
        add_calendar: "Lägg till kalender",
        edit_calendar: "Redigera kalender",
        from_address: "Från en adress",
        from_file: "Från en fil",
        calendar_url: "Kalenderns adress (.ics)",
        calendar_url_hint: "Även webcal://-länkar stöds. Servern hämtar kalendern direkt och därefter varje timme.",
        pick_file: "Välj en .ics-fil",
        file_hint: "Händelserna sparas som de är. En nyare fil kan senare laddas upp till samma kalender.",
        name_from_calendar: "Från kalendern",
        color_names: ["Turkos","Orange","Rosa","Ljusblå","Grön","Röd","Gul","Grå","Blå","Violett","Lime","Brun","Vinröd","Lax","Mint","Lavendel"],
        wallpaper_color: "Material You, färg {place} av {total}",
        sample_event: "Föreläsning i matematik",
        upload_newer: "Nyare fil",
        refresh_now: "Uppdatera nu",
        delete_calendars: {"one":"Radera {n} kalender?","other":"Radera {n} kalendrar?"},
        delete_calendars_hint: "Händelserna tas bort från alla enheter.",
        move_up: "Flytta upp",
        move_down: "Flytta ned",
        show_calendar: "Visa {name}",
        uploaded_file: "Uppladdad fil",
        updated: "uppdaterad {ago}",
        just_now: "nyss",
        minutes_ago: "för {n} min sedan",
        hours_ago: "för {n} tim sedan",
        today_lower: "idag",
        yesterday_lower: "igår",
        retry_in_an_hour: "nytt försök om en timme",
        needs_server: "Servern är inte tillgänglig. Försök igen när anslutningen har återställts.",
        calendar_error_invalid_url: "Ogiltig kalenderadress",
        calendar_error_unreachable: "Adressen svarar inte",
        calendar_error_http_status: "Adressen svarar med ett fel",
        calendar_error_not_ical: "Inte en .ics-kalender",
        calendar_error_too_large: "Kalendern överskrider den tillåtna storleken",
        calendar_error_too_many_events: "Kalendern överskrider det tillåtna antalet händelser",
        calendar_error_invalid_name: "Ange ett namn",
        calendar_error_name_taken: "Det finns redan en kalender med det namnet",
        calendar_error_other: "Åtgärden misslyckades",
        after_interval: ":e",
        every_DAILY: "Var",
        unit_DAILY: "dag",
        every_WEEKLY: "Var",
        unit_WEEKLY: "vecka",
        every_MONTHLY: "Var",
        unit_MONTHLY: "månad",
        every_YEARLY: "Vart",
        unit_YEARLY: "år",
        weekdays: ["mån","tis","ons","tors","fre","lör","sön"],
        weekdays_long: ["måndag","tisdag","onsdag","torsdag","fredag","lördag","söndag"],
        months: ["januari","februari","mars","april","maj","juni","juli","augusti","september","oktober","november","december"],
        months_of: ["januari","februari","mars","april","maj","juni","juli","augusti","september","oktober","november","december"],
        months_short: ["jan","feb","mars","apr","maj","juni","juli","aug","sep","okt","nov","dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "v.{n}",
        plural: "one",
        ordinal: "sv",
        ordinal_forms: {"one":"{n}:a","other":"{n}:e"},
        rec_today: ["idag","i dag","ikväll","i kväll"],
        rec_tomorrow: ["imorgon","i morgon","imorn","i morn"],
        rec_after_tomorrow: ["i övermorgon","övermorgon"],
        rec_before: ["kl.","kl","klockan","på","från","till"]
    },
    da: {
        add_placeholder: "Tilføj en opgave…",
        add_on: ["Tilføj til mandag d. {d}. {monthOf}…","Tilføj til tirsdag d. {d}. {monthOf}…","Tilføj til onsdag d. {d}. {monthOf}…","Tilføj til torsdag d. {d}. {monthOf}…","Tilføj til fredag d. {d}. {monthOf}…","Tilføj til lørdag d. {d}. {monthOf}…","Tilføj til søndag d. {d}. {monthOf}…"],
        date: "Dato",
        time: "Tidspunkt",
        reminder: "Påmindelse",
        needs_date: "vælg først en dato",
        today: "I dag",
        tomorrow: "I morgen",
        no_date: "Ingen dato",
        no_time: "Intet tidspunkt",
        other_time: "Andet tidspunkt",
        ok: "OK",
        add_hint: "Enter tilføjer opgaven · Esc annullerer",
        yesterday: "I går",
        empty: "Ingen åbne opgaver",
        nothing_soon: "Ingen opgaver i dag eller i morgen",
        offline: "Serveren er ikke tilgængelig",
        waiting: "Ikke-sendte ændringer: {n}",
        error: "Serveren svarede med en fejl: {error}",
        refused: "Serveren afviste opgaven: {title}",
        not_configured: "Serveren er ikke konfigureret",
        not_configured_help: "Angiv serveradressen og adgangstokenet i widgettens indstillinger.",
        configure: "Indstil…",
        mark_done: "Markér som udført",
        undo_deleted: "Slettet: {title}",
        undo_next: "Næste dato: {when}",
        until: "til {when}",
        group_overdue: "Forfaldne",
        group_today: "I dag",
        group_tomorrow: "I morgen",
        group_week: "Næste 7 dage",
        group_later: "Senere",
        group_nodate: "Ingen dato",
        reminder_none: "Ingen påmindelse",
        reminder_at: "Ved start",
        reminder_minutes: "{n} min før",
        reminder_hour: "1 time før",
        reminder_day: "1 dag før",
        reminder_day0: "Samme dag kl. 9:00",
        reminder_day1: "Dagen før kl. 9:00",
        reminder_day2: "2 dage før kl. 9:00",
        title_countdowns: "Nedtællinger",
        add_countdown_placeholder: "Tilføj en nedtælling…",
        countdowns_empty: "Ingen nedtællinger",
        add_countdown: "Tilføj en nedtælling",
        edit_countdown: "Rediger nedtælling",
        edit_task: "Rediger opgave",
        add_task: "Tilføj en opgave",
        name: "Titel",
        birthday: "Fødselsdag",
        year_known: "Kendt år",
        give_year: "Angiv året",
        reminders: "Påmindelser",
        countdown_reminders: "3 dage før og samme dag",
        countdown_hint: "Enter tilføjer · Esc annullerer",
        pick_date: "Vælg en dato",
        will_be: "fylder {n}",
        anniversary: "{n}. årsdag",
        every_year: "hvert år",
        days_0: "i dag",
        days: {"one":"dag","other":"dage"},
        repeat: "Gentagelse",
        repeat_end: "Slut på gentagelse",
        repeat_until: "På en dato",
        repeat_count: "Antal gentagelser",
        repeat_never: "Aldrig",
        repeat_DAILY: "Dagligt",
        repeat_WEEKLY: "Ugentligt",
        repeat_MONTHLY: "Månedligt",
        repeat_YEARLY: "Årligt",
        repeat_every_DAILY: "Hver {n}. dag",
        repeat_every_WEEKLY: "Hver {n}. uge",
        repeat_every_MONTHLY: "Hver {n}. måned",
        repeat_every_YEARLY: "Hvert {n}. år",
        repeat_custom: "Tilpasset",
        delete: "Slet",
        cancel: "Annuller",
        save: "Gem",
        reminder_other: "Anden (fra TickTick)",
        untitled: "uden titel",
        all_day: "hele dagen",
        read_only: "{calendar} · skrivebeskyttet",
        color: "Farve",
        calendars_hint: "Klik på en kalender for at redigere den, træk for at ændre rækkefølgen. Rækkefølgen bestemmer visningsprioriteten. Ændringer gælder på alle enheder.",
        replace_address: "Kalenderen hentes ikke længere fra adressen, og dens begivenheder erstattes af filens indhold. Fortsæt?",
        color_unsupported: "Serveren understøtter ikke denne farve. Vælg en anden farve, eller opdater serveren.",
        place: "Sted",
        hide_failed: "Kalenderen kunne ikke skjules: {error}",
        close: "Luk",
        settings: "Indstillinger",
        more_settings: "Flere indstillinger",
        server: "Server",
        server_url: "Serveradresse",
        server_url_tooltip: "CheckThat-serveren, f.eks. http://server:16384",
        security_title: "Forbindelsens sikkerhed",
        security_text: "Serverens administrator er ansvarlig for at sikre forbindelsen. Det anbefales på det kraftigste kun at bruge CheckThat på et lokalt netværk, gennem en sikker tunnel (VPN) eller over HTTPS.",
        token: "Adgangstoken",
        token_help: "Opret tokenet på serveren med kommandoen: checkthat token create <enhedens navn>",
        look: "Udseende",
        language: "Sprog",
        language_system: "Systemets sprog",
        background: "Baggrundskalendere",
        opacity: "Kortets uigennemsigtighed (%)",
        start_at_login: "Start ved login",
        shortcut: "Genvej til at tilføje",
        shortcut_press: "Tryk på den nye genvej…",
        shortcut_taken: "Genvejen {shortcut} bruges allerede. Vælg en anden.",
        quit: "Afslut",
        version: "Version {version}",
        custom_time: "Andet tidspunkt",
        form_label: "{label}:",
        plasma_description: "Åbne opgaver fra CheckThat-serveren",
        start: "Start",
        end: "Slut",
        add: "Tilføj",
        remove_end: "Fjern slutningen",
        end_before_start: "Slutningen ligger før starten",
        recognized: "Genkendt:",
        note: "Note",
        back: "Tilbage",
        undo: "Fortryd",
        sync: "Synkroniser",
        syncing: "Synkroniserer…",
        synced: "Synkroniseret",
        title_calendar: "Kalender",
        nothing_planned: "Intet planlagt",
        done_lower: "udført",
        over: "overstået",
        create_task: "Opret som opgave",
        hide_calendar: "Skjul kalenderen",
        times_more: "{n} gange mere",
        title: "Opgaver",
        agenda: "Agenda",
        visibility: "Synlighed",
        tab_named: "Fanen {name}",
        rangeOff: "Vis ikke",
        rangeShort: "I dag og i morgen",
        rangeWeek: "I dag, i morgen og 7 dage",
        rangeMonth: "I dag og 30 dage",
        rangeAll: "Alle",
        calendars_shown: "Vist: {n} af {total}",
        no_calendars: "Ingen kalendere",
        connect_calendar: "Tilslut en ekstern kalender",
        background_intro: "Begivenheder fra eksterne kalendere (.ics) vises sammen med de øvrige punkter og er skrivebeskyttede. Kalenderne gemmes på serveren og er tilgængelige på alle enheder.",
        add_calendar: "Tilføj kalender",
        edit_calendar: "Rediger kalender",
        from_address: "Fra en adresse",
        from_file: "Fra en fil",
        calendar_url: "Kalenderens adresse (.ics)",
        calendar_url_hint: "webcal://-links understøttes også. Serveren henter kalenderen med det samme og derefter hver time.",
        pick_file: "Vælg en .ics-fil",
        file_hint: "Begivenhederne gemmes, som de er. En nyere fil kan senere uploades til den samme kalender.",
        name_from_calendar: "Fra kalenderen",
        color_names: ["Turkis","Orange","Lyserød","Lyseblå","Grøn","Rød","Gul","Grå","Blå","Violet","Lime","Brun","Bordeaux","Laks","Mint","Lavendel"],
        wallpaper_color: "Material You, farve {place} af {total}",
        sample_event: "Forelæsning i matematik",
        upload_newer: "Nyere fil",
        refresh_now: "Opdater nu",
        delete_calendars: {"one":"Slet {n} kalender?","other":"Slet {n} kalendere?"},
        delete_calendars_hint: "Begivenhederne fjernes fra alle enheder.",
        move_up: "Flyt op",
        move_down: "Flyt ned",
        show_calendar: "Vis {name}",
        uploaded_file: "Uploadet fil",
        updated: "opdateret {ago}",
        just_now: "lige nu",
        minutes_ago: "for {n} min siden",
        hours_ago: "for {n} t siden",
        today_lower: "i dag",
        yesterday_lower: "i går",
        retry_in_an_hour: "nyt forsøg om en time",
        needs_server: "Serveren er ikke tilgængelig. Prøv igen, når forbindelsen er genoprettet.",
        calendar_error_invalid_url: "Ugyldig kalenderadresse",
        calendar_error_unreachable: "Adressen svarer ikke",
        calendar_error_http_status: "Adressen svarer med en fejl",
        calendar_error_not_ical: "Ikke en .ics-kalender",
        calendar_error_too_large: "Kalenderen overskrider den tilladte størrelse",
        calendar_error_too_many_events: "Kalenderen overskrider det tilladte antal begivenheder",
        calendar_error_invalid_name: "Angiv et navn",
        calendar_error_name_taken: "Der findes allerede en kalender med det navn",
        calendar_error_other: "Handlingen mislykkedes",
        after_interval: ".",
        every_DAILY: "Hver",
        unit_DAILY: "dag",
        every_WEEKLY: "Hver",
        unit_WEEKLY: "uge",
        every_MONTHLY: "Hver",
        unit_MONTHLY: "måned",
        every_YEARLY: "Hvert",
        unit_YEARLY: "år",
        weekdays: ["man","tir","ons","tor","fre","lør","søn"],
        weekdays_long: ["mandag","tirsdag","onsdag","torsdag","fredag","lørdag","søndag"],
        months: ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"],
        months_of: ["januar","februar","marts","april","maj","juni","juli","august","september","oktober","november","december"],
        months_short: ["jan","feb","mar","apr","maj","jun","jul","aug","sep","okt","nov","dec"],
        fmt_date: "{d}. {mon}",
        fmt_date_year: "{d}. {mon} {y}",
        fmt_long_date: "{weekday} d. {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "U{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["i dag","idag","i aften"],
        rec_tomorrow: ["i morgen","imorgen"],
        rec_after_tomorrow: ["i overmorgen","overmorgen"],
        rec_before: ["kl.","kl","klokken","på","fra","til"]
    },
    nb: {
        add_placeholder: "Legg til en oppgave…",
        add_on: ["Legg til for mandag {d}. {monthOf}…","Legg til for tirsdag {d}. {monthOf}…","Legg til for onsdag {d}. {monthOf}…","Legg til for torsdag {d}. {monthOf}…","Legg til for fredag {d}. {monthOf}…","Legg til for lørdag {d}. {monthOf}…","Legg til for søndag {d}. {monthOf}…"],
        date: "Dato",
        time: "Tidspunkt",
        reminder: "Påminnelse",
        needs_date: "velg en dato først",
        today: "I dag",
        tomorrow: "I morgen",
        no_date: "Ingen dato",
        no_time: "Uten tidspunkt",
        other_time: "Annet tidspunkt",
        ok: "OK",
        add_hint: "Enter legger til · Esc avbryter",
        yesterday: "I går",
        empty: "Ingen åpne oppgaver",
        nothing_soon: "Ingen oppgaver i dag eller i morgen",
        offline: "Serveren er ikke tilgjengelig",
        waiting: "Endringer som ikke er sendt: {n}",
        error: "Serveren svarte med en feil: {error}",
        refused: "Serveren avviste oppgaven: {title}",
        not_configured: "Serveren er ikke konfigurert",
        not_configured_help: "Angi serveradressen og tilgangstokenet i innstillingene for modulen.",
        configure: "Still inn…",
        mark_done: "Merk som fullført",
        undo_deleted: "Slettet: {title}",
        undo_next: "Neste dato: {when}",
        until: "til {when}",
        group_overdue: "Forfalt",
        group_today: "I dag",
        group_tomorrow: "I morgen",
        group_week: "Neste 7 dager",
        group_later: "Senere",
        group_nodate: "Ingen dato",
        reminder_none: "Ingen påminnelse",
        reminder_at: "Ved start",
        reminder_minutes: "{n} min før",
        reminder_hour: "1 time før",
        reminder_day: "1 dag før",
        reminder_day0: "Samme dag kl. 9:00",
        reminder_day1: "Dagen før kl. 9:00",
        reminder_day2: "2 dager før kl. 9:00",
        title_countdowns: "Nedtellinger",
        add_countdown_placeholder: "Legg til en nedtelling…",
        countdowns_empty: "Ingen nedtellinger",
        add_countdown: "Legg til en nedtelling",
        edit_countdown: "Rediger nedtelling",
        edit_task: "Rediger oppgave",
        add_task: "Legg til en oppgave",
        name: "Tittel",
        birthday: "Bursdag",
        year_known: "Kjent år",
        give_year: "Oppgi året",
        reminders: "Påminnelser",
        countdown_reminders: "3 dager før og samme dag",
        countdown_hint: "Enter legger til · Esc avbryter",
        pick_date: "Velg en dato",
        will_be: "fyller {n}",
        anniversary: "{n}. årsdag",
        every_year: "hvert år",
        days_0: "i dag",
        days: {"one":"dag","other":"dager"},
        repeat: "Gjentakelse",
        repeat_end: "Slutt på gjentakelse",
        repeat_until: "På en dato",
        repeat_count: "Antall gjentakelser",
        repeat_never: "Aldri",
        repeat_DAILY: "Daglig",
        repeat_WEEKLY: "Ukentlig",
        repeat_MONTHLY: "Månedlig",
        repeat_YEARLY: "Årlig",
        repeat_every_DAILY: "Hver {n}. dag",
        repeat_every_WEEKLY: "Hver {n}. uke",
        repeat_every_MONTHLY: "Hver {n}. måned",
        repeat_every_YEARLY: "Hvert {n}. år",
        repeat_custom: "Tilpasset",
        delete: "Slett",
        cancel: "Avbryt",
        save: "Lagre",
        reminder_other: "Annen (fra TickTick)",
        untitled: "uten tittel",
        all_day: "hele dagen",
        read_only: "{calendar} · skrivebeskyttet",
        color: "Farge",
        calendars_hint: "Klikk på en kalender for å redigere den, dra for å endre rekkefølgen. Rekkefølgen bestemmer visningsprioriteten. Endringer gjelder på alle enheter.",
        replace_address: "Kalenderen lastes ikke lenger ned fra adressen, og hendelsene erstattes av innholdet i filen. Fortsette?",
        color_unsupported: "Serveren støtter ikke denne fargen. Velg en annen farge eller oppdater serveren.",
        place: "Sted",
        hide_failed: "Kunne ikke skjule kalenderen: {error}",
        close: "Lukk",
        settings: "Innstillinger",
        more_settings: "Flere innstillinger",
        server: "Server",
        server_url: "Serveradresse",
        server_url_tooltip: "CheckThat-serveren, f.eks. http://server:16384",
        security_title: "Tilkoblingssikkerhet",
        security_text: "Den som drifter serveren, er ansvarlig for å sikre tilkoblingen. Det anbefales på det sterkeste å bruke CheckThat bare på et lokalt nettverk, gjennom en sikker tunnel (VPN) eller over HTTPS.",
        token: "Tilgangstoken",
        token_help: "Opprett tokenet på serveren med kommandoen: checkthat token create <enhetsnavn>",
        look: "Utseende",
        language: "Språk",
        language_system: "Systemspråk",
        background: "Bakgrunnskalendere",
        opacity: "Kortets dekkevne (%)",
        start_at_login: "Start ved pålogging",
        shortcut: "Snarvei for å legge til",
        shortcut_press: "Trykk den nye snarveien…",
        shortcut_taken: "Snarveien {shortcut} er allerede i bruk. Velg en annen.",
        quit: "Avslutt",
        version: "Versjon {version}",
        custom_time: "Annet tidspunkt",
        form_label: "{label}:",
        plasma_description: "Åpne oppgaver fra CheckThat-serveren",
        start: "Start",
        end: "Slutt",
        add: "Legg til",
        remove_end: "Fjern slutten",
        end_before_start: "Slutten er før starten",
        recognized: "Gjenkjent:",
        note: "Notat",
        back: "Tilbake",
        undo: "Angre",
        sync: "Synkroniser",
        syncing: "Synkroniserer…",
        synced: "Synkronisert",
        title_calendar: "Kalender",
        nothing_planned: "Ingenting planlagt",
        done_lower: "fullført",
        over: "over",
        create_task: "Opprett som oppgave",
        hide_calendar: "Skjul kalenderen",
        times_more: "{n} ganger til",
        title: "Oppgaver",
        agenda: "Agenda",
        visibility: "Synlighet",
        tab_named: "Fanen {name}",
        rangeOff: "Ikke vis",
        rangeShort: "I dag og i morgen",
        rangeWeek: "I dag, i morgen og 7 dager",
        rangeMonth: "I dag og 30 dager",
        rangeAll: "Alle",
        calendars_shown: "Vises: {n} av {total}",
        no_calendars: "Ingen kalendere",
        connect_calendar: "Koble til en ekstern kalender",
        background_intro: "Hendelser fra eksterne kalendere (.ics) vises sammen med de øvrige elementene og er skrivebeskyttet. Kalenderne lagres på serveren og er tilgjengelige på alle enheter.",
        add_calendar: "Legg til kalender",
        edit_calendar: "Rediger kalender",
        from_address: "Fra en adresse",
        from_file: "Fra en fil",
        calendar_url: "Kalenderadresse (.ics)",
        calendar_url_hint: "webcal://-lenker støttes også. Serveren laster ned kalenderen med en gang og deretter hver time.",
        pick_file: "Velg en .ics-fil",
        file_hint: "Hendelsene lagres som de er. En nyere fil kan senere lastes opp til samme kalender.",
        name_from_calendar: "Fra kalenderen",
        color_names: ["Turkis","Oransje","Rosa","Lyseblå","Grønn","Rød","Gul","Grå","Blå","Fiolett","Lime","Brun","Vinrød","Laks","Mint","Lavendel"],
        wallpaper_color: "Material You, farge {place} av {total}",
        sample_event: "Forelesning i matematikk",
        upload_newer: "Nyere fil",
        refresh_now: "Oppdater nå",
        delete_calendars: {"one":"Slette {n} kalender?","other":"Slette {n} kalendere?"},
        delete_calendars_hint: "Hendelsene fjernes fra alle enheter.",
        move_up: "Flytt opp",
        move_down: "Flytt ned",
        show_calendar: "Vis {name}",
        uploaded_file: "Opplastet fil",
        updated: "oppdatert {ago}",
        just_now: "akkurat nå",
        minutes_ago: "for {n} min siden",
        hours_ago: "for {n} t siden",
        today_lower: "i dag",
        yesterday_lower: "i går",
        retry_in_an_hour: "nytt forsøk om en time",
        needs_server: "Serveren er ikke tilgjengelig. Prøv igjen når tilkoblingen er gjenopprettet.",
        calendar_error_invalid_url: "Ugyldig kalenderadresse",
        calendar_error_unreachable: "Adressen svarer ikke",
        calendar_error_http_status: "Adressen svarer med en feil",
        calendar_error_not_ical: "Ikke en .ics-kalender",
        calendar_error_too_large: "Kalenderen overskrider den tillatte størrelsen",
        calendar_error_too_many_events: "Kalenderen overskrider det tillatte antallet hendelser",
        calendar_error_invalid_name: "Angi et navn",
        calendar_error_name_taken: "Det finnes allerede en kalender med dette navnet",
        calendar_error_other: "Handlingen mislyktes",
        after_interval: ".",
        every_DAILY: "Hver",
        unit_DAILY: "dag",
        every_WEEKLY: "Hver",
        unit_WEEKLY: "uke",
        every_MONTHLY: "Hver",
        unit_MONTHLY: "måned",
        every_YEARLY: "Hvert",
        unit_YEARLY: "år",
        weekdays: ["man","tir","ons","tor","fre","lør","søn"],
        weekdays_long: ["mandag","tirsdag","onsdag","torsdag","fredag","lørdag","søndag"],
        months: ["januar","februar","mars","april","mai","juni","juli","august","september","oktober","november","desember"],
        months_of: ["januar","februar","mars","april","mai","juni","juli","august","september","oktober","november","desember"],
        months_short: ["jan","feb","mar","apr","mai","jun","jul","aug","sep","okt","nov","des"],
        fmt_date: "{d}. {mon}",
        fmt_date_year: "{d}. {mon} {y}",
        fmt_long_date: "{weekday} {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "U{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["i dag","idag","i kveld","ikveld"],
        rec_tomorrow: ["i morgen","imorgen"],
        rec_after_tomorrow: ["i overmorgen","overmorgen"],
        rec_before: ["kl.","kl","klokka","klokken","på","fra","til"]
    },
    fi: {
        add_placeholder: "Lisää tehtävä…",
        add_on: ["Lisää tehtävä: maanantai {d}. {monthOf}…","Lisää tehtävä: tiistai {d}. {monthOf}…","Lisää tehtävä: keskiviikko {d}. {monthOf}…","Lisää tehtävä: torstai {d}. {monthOf}…","Lisää tehtävä: perjantai {d}. {monthOf}…","Lisää tehtävä: lauantai {d}. {monthOf}…","Lisää tehtävä: sunnuntai {d}. {monthOf}…"],
        date: "Päivämäärä",
        time: "Aika",
        reminder: "Muistutus",
        needs_date: "valitse ensin päivämäärä",
        today: "Tänään",
        tomorrow: "Huomenna",
        no_date: "Ei päivämäärää",
        no_time: "Ei kellonaikaa",
        other_time: "Muu aika",
        ok: "OK",
        add_hint: "Enter lisää tehtävän · Esc peruuttaa",
        yesterday: "Eilen",
        empty: "Ei avoimia tehtäviä",
        nothing_soon: "Ei tehtäviä tänään eikä huomenna",
        offline: "Palvelin ei ole käytettävissä",
        waiting: "Lähettämättömät muutokset: {n}",
        error: "Palvelin vastasi virheellä: {error}",
        refused: "Palvelin hylkäsi tehtävän: {title}",
        not_configured: "Palvelinta ei ole määritetty",
        not_configured_help: "Anna palvelimen osoite ja käyttöoikeustunnus pienoisohjelman asetuksissa.",
        configure: "Määritä…",
        mark_done: "Merkitse tehdyksi",
        undo_deleted: "Poistettu: {title}",
        undo_next: "Seuraava ajankohta: {when}",
        until: "{when} asti",
        group_overdue: "Myöhässä",
        group_today: "Tänään",
        group_tomorrow: "Huomenna",
        group_week: "Seuraavat 7 päivää",
        group_later: "Myöhemmin",
        group_nodate: "Ei päivämäärää",
        reminder_none: "Ei muistutusta",
        reminder_at: "Alkaessa",
        reminder_minutes: "{n} min ennen",
        reminder_hour: "1 t ennen",
        reminder_day: "1 päivä ennen",
        reminder_day0: "Samana päivänä klo 9:00",
        reminder_day1: "Edellisenä päivänä klo 9:00",
        reminder_day2: "2 päivää ennen klo 9:00",
        title_countdowns: "Laskurit",
        add_countdown_placeholder: "Lisää laskuri…",
        countdowns_empty: "Ei laskureita",
        add_countdown: "Lisää laskuri",
        edit_countdown: "Muokkaa laskuria",
        edit_task: "Muokkaa tehtävää",
        add_task: "Lisää tehtävä",
        name: "Otsikko",
        birthday: "Syntymäpäivä",
        year_known: "Vuosi tiedossa",
        give_year: "Näytä vuosi",
        reminders: "Muistutukset",
        countdown_reminders: "3 päivää ennen ja samana päivänä",
        countdown_hint: "Enter lisää · Esc peruuttaa",
        pick_date: "Valitse päivämäärä",
        will_be: "täyttää {n}",
        anniversary: "{n}. vuosipäivä",
        every_year: "joka vuosi",
        days_0: "tänään",
        days: {"one":"päivä","other":"päivää"},
        repeat: "Toisto",
        repeat_end: "Toiston loppu",
        repeat_until: "Päivämääränä",
        repeat_count: "Toistojen määrä",
        repeat_never: "Ei koskaan",
        repeat_DAILY: "Päivittäin",
        repeat_WEEKLY: "Viikoittain",
        repeat_MONTHLY: "Kuukausittain",
        repeat_YEARLY: "Vuosittain",
        repeat_every_DAILY: "Joka {n}. päivä",
        repeat_every_WEEKLY: "Joka {n}. viikko",
        repeat_every_MONTHLY: "Joka {n}. kuukausi",
        repeat_every_YEARLY: "Joka {n}. vuosi",
        repeat_custom: "Mukautettu",
        delete: "Poista",
        cancel: "Peruuta",
        save: "Tallenna",
        reminder_other: "Muu (TickTickistä)",
        untitled: "nimetön",
        all_day: "koko päivän",
        read_only: "{calendar} · vain luku",
        color: "Väri",
        calendars_hint: "Muokkaa kalenteria napsauttamalla, muuta järjestystä vetämällä. Järjestys määrää näyttämisen etusijan. Muutokset koskevat kaikkia laitteita.",
        replace_address: "Kalenteria ei enää ladata osoitteesta, ja sen tapahtumat korvataan tiedoston sisällöllä. Jatketaanko?",
        color_unsupported: "Palvelin ei tue tätä väriä. Valitse toinen väri tai päivitä palvelin.",
        place: "Paikka",
        hide_failed: "Kalenterin piilottaminen epäonnistui: {error}",
        close: "Sulje",
        settings: "Asetukset",
        more_settings: "Lisää asetuksia",
        server: "Palvelin",
        server_url: "Palvelimen osoite",
        server_url_tooltip: "CheckThat-palvelin, esim. http://server:16384",
        security_title: "Yhteyden suojaus",
        security_text: "Palvelimen ylläpitäjä vastaa yhteyden suojaamisesta. CheckThatin käyttöä suositellaan vahvasti vain paikallisverkossa, suojatun tunnelin (VPN) kautta tai HTTPS-yhteydellä.",
        token: "Käyttöoikeustunnus",
        token_help: "Luo tunnus palvelimella komennolla: checkthat token create <laitteen nimi>",
        look: "Ulkoasu",
        language: "Kieli",
        language_system: "Järjestelmän kieli",
        background: "Taustakalenterit",
        opacity: "Kortin peittävyys (%)",
        start_at_login: "Käynnistä kirjautuessa",
        shortcut: "Pikanäppäin lisäämiseen",
        shortcut_press: "Paina uutta pikanäppäintä…",
        shortcut_taken: "Pikanäppäin {shortcut} on jo käytössä. Valitse toinen.",
        quit: "Lopeta",
        version: "Versio {version}",
        custom_time: "Muu aika",
        form_label: "{label}:",
        plasma_description: "Avoimet tehtävät CheckThat-palvelimelta",
        start: "Alku",
        end: "Loppu",
        add: "Lisää",
        remove_end: "Poista loppu",
        end_before_start: "Loppu on ennen alkua",
        recognized: "Tunnistettu:",
        note: "Muistiinpano",
        back: "Takaisin",
        undo: "Kumoa",
        sync: "Synkronoi",
        syncing: "Synkronoidaan…",
        synced: "Synkronoitu",
        title_calendar: "Kalenteri",
        nothing_planned: "Ei suunniteltuja kohteita",
        done_lower: "tehty",
        over: "päättynyt",
        create_task: "Luo tehtävänä",
        hide_calendar: "Piilota kalenteri",
        times_more: "vielä {n} kertaa",
        title: "Tehtävät",
        agenda: "Agenda",
        visibility: "Näkyvyys",
        tab_named: "Välilehti: {name}",
        rangeOff: "Ei näytetä",
        rangeShort: "Tänään ja huomenna",
        rangeWeek: "Tänään, huomenna ja 7 päivää",
        rangeMonth: "Tänään ja 30 päivää",
        rangeAll: "Kaikki",
        calendars_shown: "Näkyvissä: {n}/{total}",
        no_calendars: "Ei kalentereita",
        connect_calendar: "Yhdistä ulkoinen kalenteri",
        background_intro: "Ulkoisten kalenterien (.ics) tapahtumat näytetään muiden kohteiden kanssa, ja ne ovat vain luettavissa. Kalenterit tallennetaan palvelimelle ja ovat käytettävissä kaikilla laitteilla.",
        add_calendar: "Lisää kalenteri",
        edit_calendar: "Muokkaa kalenteria",
        from_address: "Osoitteesta",
        from_file: "Tiedostosta",
        calendar_url: "Kalenterin osoite (.ics)",
        calendar_url_hint: "Myös webcal://-linkkejä tuetaan. Palvelin lataa kalenterin heti ja sen jälkeen tunnin välein.",
        pick_file: "Valitse .ics-tiedosto",
        file_hint: "Tapahtumat tallennetaan sellaisinaan. Uudemman tiedoston voi myöhemmin ladata samaan kalenteriin.",
        name_from_calendar: "Kalenterista",
        color_names: ["Turkoosi","Oranssi","Pinkki","Vaaleansininen","Vihreä","Punainen","Keltainen","Harmaa","Sininen","Violetti","Limetti","Ruskea","Viininpunainen","Lohi","Minttu","Laventeli"],
        wallpaper_color: "Material You, väri {place}/{total}",
        sample_event: "Matematiikan luento",
        upload_newer: "Lataa uudempi tiedosto",
        refresh_now: "Päivitä nyt",
        delete_calendars: {"one":"Poistetaanko {n} kalenteri?","other":"Poistetaanko {n} kalenteria?"},
        delete_calendars_hint: "Tapahtumat poistetaan kaikilta laitteilta.",
        move_up: "Siirrä ylös",
        move_down: "Siirrä alas",
        show_calendar: "Näytä {name}",
        uploaded_file: "Ladattu tiedosto",
        updated: "päivitetty {ago}",
        just_now: "juuri nyt",
        minutes_ago: "{n} min sitten",
        hours_ago: "{n} t sitten",
        today_lower: "tänään",
        yesterday_lower: "eilen",
        retry_in_an_hour: "uusi yritys tunnin päästä",
        needs_server: "Palvelin ei ole käytettävissä. Yritä uudelleen, kun yhteys on palautunut.",
        calendar_error_invalid_url: "Virheellinen kalenterin osoite",
        calendar_error_unreachable: "Osoite ei vastaa",
        calendar_error_http_status: "Osoite vastaa virheellä",
        calendar_error_not_ical: "Ei .ics-kalenteri",
        calendar_error_too_large: "Kalenteri ylittää sallitun koon",
        calendar_error_too_many_events: "Kalenteri ylittää sallitun tapahtumamäärän",
        calendar_error_invalid_name: "Anna nimi",
        calendar_error_name_taken: "Tämänniminen kalenteri on jo olemassa",
        calendar_error_other: "Toiminto epäonnistui",
        after_interval: ".",
        every_DAILY: "Joka",
        unit_DAILY: "päivä",
        every_WEEKLY: "Joka",
        unit_WEEKLY: "viikko",
        every_MONTHLY: "Joka",
        unit_MONTHLY: "kuukausi",
        every_YEARLY: "Joka",
        unit_YEARLY: "vuosi",
        weekdays: ["ma","ti","ke","to","pe","la","su"],
        weekdays_long: ["maanantai","tiistai","keskiviikko","torstai","perjantai","lauantai","sunnuntai"],
        months: ["tammikuu","helmikuu","maaliskuu","huhtikuu","toukokuu","kesäkuu","heinäkuu","elokuu","syyskuu","lokakuu","marraskuu","joulukuu"],
        months_of: ["tammikuuta","helmikuuta","maaliskuuta","huhtikuuta","toukokuuta","kesäkuuta","heinäkuuta","elokuuta","syyskuuta","lokakuuta","marraskuuta","joulukuuta"],
        months_short: ["tammi","helmi","maalis","huhti","touko","kesä","heinä","elo","syys","loka","marras","joulu"],
        fmt_date: "{d}.{m}.",
        fmt_date_year: "{d}.{m}.{y}",
        fmt_long_date: "{weekday} {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "vk{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["tänään","tanaan","tänä iltana","illalla"],
        rec_tomorrow: ["huomenna"],
        rec_after_tomorrow: ["ylihuomenna"],
        rec_before: ["klo","kello"]
    },
    et: {
        add_placeholder: "Lisa ülesanne…",
        add_on: ["Lisa ülesanne: esmaspäev, {d}. {monthOf}…","Lisa ülesanne: teisipäev, {d}. {monthOf}…","Lisa ülesanne: kolmapäev, {d}. {monthOf}…","Lisa ülesanne: neljapäev, {d}. {monthOf}…","Lisa ülesanne: reede, {d}. {monthOf}…","Lisa ülesanne: laupäev, {d}. {monthOf}…","Lisa ülesanne: pühapäev, {d}. {monthOf}…"],
        date: "Kuupäev",
        time: "Kellaaeg",
        reminder: "Meeldetuletus",
        needs_date: "valige esmalt kuupäev",
        today: "Täna",
        tomorrow: "Homme",
        no_date: "Kuupäevata",
        no_time: "Kellaajata",
        other_time: "Muu kellaaeg",
        ok: "OK",
        add_hint: "Enter lisab ülesande · Esc tühistab",
        yesterday: "Eile",
        empty: "Avatud ülesandeid pole",
        nothing_soon: "Tänaseks ja homseks ülesandeid pole",
        offline: "Server pole saadaval",
        waiting: "Saatmata muudatused: {n}",
        error: "Server vastas veaga: {error}",
        refused: "Server lükkas ülesande tagasi: {title}",
        not_configured: "Server pole seadistatud",
        not_configured_help: "Sisestage vidina seadetes serveri aadress ja juurdepääsutõend.",
        configure: "Seadista…",
        mark_done: "Märgi tehtuks",
        undo_deleted: "Kustutatud: {title}",
        undo_next: "Järgmine kuupäev: {when}",
        until: "kuni {when}",
        group_overdue: "Hilinenud",
        group_today: "Täna",
        group_tomorrow: "Homme",
        group_week: "Järgmised 7 päeva",
        group_later: "Hiljem",
        group_nodate: "Kuupäevata",
        reminder_none: "Meeldetuletuseta",
        reminder_at: "Algusajal",
        reminder_minutes: "{n} min enne",
        reminder_hour: "1 t enne",
        reminder_day: "1 päev enne",
        reminder_day0: "Samal päeval kell 9:00",
        reminder_day1: "Eelmisel päeval kell 9:00",
        reminder_day2: "2 päeva enne kell 9:00",
        title_countdowns: "Loendurid",
        add_countdown_placeholder: "Lisa loendur…",
        countdowns_empty: "Loendureid pole",
        add_countdown: "Lisa loendur",
        edit_countdown: "Muuda loendurit",
        edit_task: "Muuda ülesannet",
        add_task: "Lisa ülesanne",
        name: "Pealkiri",
        birthday: "Sünnipäev",
        year_known: "Aasta teada",
        give_year: "Näita aastat",
        reminders: "Meeldetuletused",
        countdown_reminders: "3 päeva enne ja samal päeval",
        countdown_hint: "Enter lisab · Esc tühistab",
        pick_date: "Valige kuupäev",
        will_be: "{n}. sünnipäev",
        anniversary: "{n}. aastapäev",
        every_year: "igal aastal",
        days_0: "täna",
        days: {"one":"päev","other":"päeva"},
        repeat: "Kordus",
        repeat_end: "Korduse lõpp",
        repeat_until: "Kuupäeval",
        repeat_count: "Korduste arv",
        repeat_never: "Mitte kunagi",
        repeat_DAILY: "Iga päev",
        repeat_WEEKLY: "Iga nädal",
        repeat_MONTHLY: "Iga kuu",
        repeat_YEARLY: "Iga aasta",
        repeat_every_DAILY: "Iga {n} päeva järel",
        repeat_every_WEEKLY: "Iga {n} nädala järel",
        repeat_every_MONTHLY: "Iga {n} kuu järel",
        repeat_every_YEARLY: "Iga {n} aasta järel",
        repeat_custom: "Kohandatud",
        delete: "Kustuta",
        cancel: "Loobu",
        save: "Salvesta",
        reminder_other: "Muu (TickTickist)",
        untitled: "pealkirjata",
        all_day: "terve päev",
        read_only: "{calendar} · kirjutuskaitstud",
        color: "Värv",
        calendars_hint: "Klõpsake kalendrit selle muutmiseks, lohistage järjestuse muutmiseks. Järjestus määrab kuvamise prioriteedi. Muudatused kehtivad kõigis seadmetes.",
        replace_address: "Kalendrit ei laadita enam aadressilt alla ja selle sündmused asendatakse faili sisuga. Kas jätkata?",
        color_unsupported: "Server ei toeta seda värvi. Valige muu värv või värskendage serverit.",
        place: "Asukoht",
        hide_failed: "Kalendrit ei õnnestunud peita: {error}",
        close: "Sulge",
        settings: "Seaded",
        more_settings: "Rohkem seadeid",
        server: "Server",
        server_url: "Serveri aadress",
        server_url_tooltip: "CheckThati server, nt http://server:16384",
        security_title: "Ühenduse turvalisus",
        security_text: "Ühenduse turvamise eest vastutab serveri haldaja. Tungivalt on soovitatav kasutada CheckThati ainult kohalikus võrgus, turvalise tunneli (VPN) kaudu või HTTPS-i kaudu.",
        token: "Juurdepääsutõend",
        token_help: "Looge tõend serveris käsuga: checkthat token create <seadme nimi>",
        look: "Välimus",
        language: "Keel",
        language_system: "Süsteemi keel",
        background: "Taustakalendrid",
        opacity: "Kaardi läbipaistmatus (%)",
        start_at_login: "Käivita sisselogimisel",
        shortcut: "Lisamise kiirklahv",
        shortcut_press: "Vajutage uut kiirklahvi…",
        shortcut_taken: "Kiirklahv {shortcut} on juba kasutusel. Valige teine.",
        quit: "Välju",
        version: "Versioon {version}",
        custom_time: "Muu kellaaeg",
        form_label: "{label}:",
        plasma_description: "Avatud ülesanded CheckThati serverist",
        start: "Algus",
        end: "Lõpp",
        add: "Lisa",
        remove_end: "Eemalda lõpp",
        end_before_start: "Lõpp on enne algust",
        recognized: "Tuvastatud:",
        note: "Märkus",
        back: "Tagasi",
        undo: "Võta tagasi",
        sync: "Sünkrooni",
        syncing: "Sünkroonin…",
        synced: "Sünkroonitud",
        title_calendar: "Kalender",
        nothing_planned: "Plaanitud kirjeid pole",
        done_lower: "tehtud",
        over: "möödas",
        create_task: "Loo ülesandena",
        hide_calendar: "Peida kalender",
        times_more: "veel {n} korda",
        title: "Ülesanded",
        agenda: "Päevakava",
        visibility: "Nähtavus",
        tab_named: "Vahekaart „{name}“",
        rangeOff: "Ära kuva",
        rangeShort: "Täna ja homme",
        rangeWeek: "Täna, homme ja 7 päeva",
        rangeMonth: "Täna ja 30 päeva",
        rangeAll: "Kõik",
        calendars_shown: "Kuvatud: {n}/{total}",
        no_calendars: "Kalendreid pole",
        connect_calendar: "Ühendage väline kalender",
        background_intro: "Väliste kalendrite (.ics) sündmused kuvatakse koos teie kirjetega ja on ainult lugemiseks. Kalendrid salvestatakse serverisse ja on saadaval kõigis seadmetes.",
        add_calendar: "Lisa kalender",
        edit_calendar: "Muuda kalendrit",
        from_address: "Aadressilt",
        from_file: "Failist",
        calendar_url: "Kalendri aadress (.ics)",
        calendar_url_hint: "Toetatud on ka webcal://-lingid. Server laadib kalendri alla kohe ja seejärel iga tund.",
        pick_file: "Vali .ics-fail",
        file_hint: "Sündmused salvestatakse muutmata kujul. Hiljem saab samasse kalendrisse uuema faili üles laadida.",
        name_from_calendar: "Kalendrist",
        color_names: ["Türkiis","Oranž","Roosa","Helesinine","Roheline","Punane","Kollane","Hall","Sinine","Violetne","Laimiroheline","Pruun","Veinipunane","Lõheroosa","Mündiroheline","Lavendlisinine"],
        wallpaper_color: "Material You, värv {place}/{total}",
        sample_event: "Matemaatika loeng",
        upload_newer: "Uuem fail",
        refresh_now: "Värskenda kohe",
        delete_calendars: {"one":"Kas kustutada {n} kalender?","other":"Kas kustutada {n} kalendrit?"},
        delete_calendars_hint: "Sündmused eemaldatakse kõigist seadmetest.",
        move_up: "Liiguta üles",
        move_down: "Liiguta alla",
        show_calendar: "Näita: {name}",
        uploaded_file: "Üles laaditud fail",
        updated: "uuendatud {ago}",
        just_now: "just praegu",
        minutes_ago: "{n} min tagasi",
        hours_ago: "{n} t tagasi",
        today_lower: "täna",
        yesterday_lower: "eile",
        retry_in_an_hour: "uus katse tunni pärast",
        needs_server: "Server pole saadaval. Proovige uuesti, kui ühendus on taastunud.",
        calendar_error_invalid_url: "Vigane kalendri aadress",
        calendar_error_unreachable: "Aadress ei vasta",
        calendar_error_http_status: "Aadress vastab veaga",
        calendar_error_not_ical: "See pole .ics-kalender",
        calendar_error_too_large: "Kalender ületab lubatud suuruse",
        calendar_error_too_many_events: "Kalender ületab lubatud sündmuste arvu",
        calendar_error_invalid_name: "Sisestage nimi",
        calendar_error_name_taken: "Selle nimega kalender on juba olemas",
        calendar_error_other: "Toiming ebaõnnestus",
        after_interval: "",
        every_DAILY: "Iga",
        unit_DAILY: "päeva järel",
        every_WEEKLY: "Iga",
        unit_WEEKLY: "nädala järel",
        every_MONTHLY: "Iga",
        unit_MONTHLY: "kuu järel",
        every_YEARLY: "Iga",
        unit_YEARLY: "aasta järel",
        weekdays: ["E","T","K","N","R","L","P"],
        weekdays_long: ["esmaspäev","teisipäev","kolmapäev","neljapäev","reede","laupäev","pühapäev"],
        months: ["jaanuar","veebruar","märts","aprill","mai","juuni","juuli","august","september","oktoober","november","detsember"],
        months_of: ["jaanuar","veebruar","märts","aprill","mai","juuni","juuli","august","september","oktoober","november","detsember"],
        months_short: ["jaan","veebr","märts","apr","mai","juuni","juuli","aug","sept","okt","nov","dets"],
        fmt_date: "{d}. {mon}",
        fmt_date_year: "{d}. {mon} {y}",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "N{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["täna","tana","täna õhtul"],
        rec_tomorrow: ["homme"],
        rec_after_tomorrow: ["ülehomme","ulehomme"],
        rec_before: ["kell"]
    },
    lv: {
        add_placeholder: "Pievienot uzdevumu…",
        add_on: ["Pievienot uzdevumu: pirmdiena, {d}. {monthOf}…","Pievienot uzdevumu: otrdiena, {d}. {monthOf}…","Pievienot uzdevumu: trešdiena, {d}. {monthOf}…","Pievienot uzdevumu: ceturtdiena, {d}. {monthOf}…","Pievienot uzdevumu: piektdiena, {d}. {monthOf}…","Pievienot uzdevumu: sestdiena, {d}. {monthOf}…","Pievienot uzdevumu: svētdiena, {d}. {monthOf}…"],
        date: "Datums",
        time: "Laiks",
        reminder: "Atgādinājums",
        needs_date: "vispirms izvēlieties datumu",
        today: "Šodien",
        tomorrow: "Rīt",
        no_date: "Bez datuma",
        no_time: "Bez laika",
        other_time: "Cits laiks",
        ok: "Labi",
        add_hint: "Enter pievieno uzdevumu · Esc atceļ",
        yesterday: "Vakar",
        empty: "Nav atvērtu uzdevumu",
        nothing_soon: "Šodien un rīt nav uzdevumu",
        offline: "Serveris nav pieejams",
        waiting: "Nenosūtītās izmaiņas: {n}",
        error: "Serveris atbildēja ar kļūdu: {error}",
        refused: "Serveris noraidīja uzdevumu: {title}",
        not_configured: "Serveris nav iestatīts",
        not_configured_help: "Ievadiet servera adresi un piekļuves marķieri logrīka iestatījumos.",
        configure: "Iestatīt…",
        mark_done: "Atzīmēt kā paveiktu",
        undo_deleted: "Dzēsts: {title}",
        undo_next: "Nākamais datums: {when}",
        until: "līdz {when}",
        group_overdue: "Nokavēti",
        group_today: "Šodien",
        group_tomorrow: "Rīt",
        group_week: "Nākamās 7 dienas",
        group_later: "Vēlāk",
        group_nodate: "Bez datuma",
        reminder_none: "Bez atgādinājuma",
        reminder_at: "Sākumā",
        reminder_minutes: "{n} min iepriekš",
        reminder_hour: "1 h iepriekš",
        reminder_day: "1 dienu iepriekš",
        reminder_day0: "Tajā pašā dienā plkst. 9:00",
        reminder_day1: "Dienu iepriekš plkst. 9:00",
        reminder_day2: "2 dienas iepriekš plkst. 9:00",
        title_countdowns: "Atpakaļskaitīšanas",
        add_countdown_placeholder: "Pievienot atpakaļskaitīšanu…",
        countdowns_empty: "Nav atpakaļskaitīšanu",
        add_countdown: "Pievienot atpakaļskaitīšanu",
        edit_countdown: "Rediģēt atpakaļskaitīšanu",
        edit_task: "Rediģēt uzdevumu",
        add_task: "Pievienot uzdevumu",
        name: "Nosaukums",
        birthday: "Dzimšanas diena",
        year_known: "Gads zināms",
        give_year: "Norādīt gadu",
        reminders: "Atgādinājumi",
        countdown_reminders: "3 dienas iepriekš un tajā pašā dienā",
        countdown_hint: "Enter pievieno · Esc atceļ",
        pick_date: "Izvēlieties datumu",
        will_be: "{n}. dzimšanas diena",
        anniversary: "{n}. gadadiena",
        every_year: "katru gadu",
        days_0: "šodien",
        days: {"zero":"dienas","one":"diena","other":"dienas"},
        repeat: "Atkārtošana",
        repeat_end: "Atkārtošanas beigas",
        repeat_until: "Noteiktā datumā",
        repeat_count: "Atkārtojumu skaits",
        repeat_never: "Nekad",
        repeat_DAILY: "Katru dienu",
        repeat_WEEKLY: "Katru nedēļu",
        repeat_MONTHLY: "Katru mēnesi",
        repeat_YEARLY: "Katru gadu",
        repeat_every_DAILY: "Katru {n}. dienu",
        repeat_every_WEEKLY: "Katru {n}. nedēļu",
        repeat_every_MONTHLY: "Katru {n}. mēnesi",
        repeat_every_YEARLY: "Katru {n}. gadu",
        repeat_custom: "Pielāgota",
        delete: "Dzēst",
        cancel: "Atcelt",
        save: "Saglabāt",
        reminder_other: "Cits (no TickTick)",
        untitled: "bez nosaukuma",
        all_day: "visu dienu",
        read_only: "{calendar} · tikai lasāms",
        color: "Krāsa",
        calendars_hint: "Noklikšķiniet uz kalendāra, lai to rediģētu, velciet, lai mainītu secību. Secība nosaka rādīšanas prioritāti. Izmaiņas attiecas uz visām ierīcēm.",
        replace_address: "Kalendārs vairs netiks lejupielādēts no adreses, un tā notikumi tiks aizstāti ar faila saturu. Vai turpināt?",
        color_unsupported: "Serveris neatbalsta šo krāsu. Izvēlieties citu krāsu vai atjauniniet serveri.",
        place: "Vieta",
        hide_failed: "Kalendāru neizdevās paslēpt: {error}",
        close: "Aizvērt",
        settings: "Iestatījumi",
        more_settings: "Citi iestatījumi",
        server: "Serveris",
        server_url: "Servera adrese",
        server_url_tooltip: "CheckThat serveris, piem., http://server:16384",
        security_title: "Savienojuma drošība",
        security_text: "Par savienojuma drošību atbild servera uzturētājs. Stingri ieteicams izmantot CheckThat tikai lokālajā tīklā, caur drošu tuneli (VPN) vai caur HTTPS.",
        token: "Piekļuves marķieris",
        token_help: "Izveidojiet marķieri serverī ar komandu: checkthat token create <ierīces nosaukums>",
        look: "Izskats",
        language: "Valoda",
        language_system: "Sistēmas valoda",
        background: "Fona kalendāri",
        opacity: "Kartītes necaurredzamība (%)",
        start_at_login: "Palaist pēc pieteikšanās",
        shortcut: "Īsinājumtaustiņš pievienošanai",
        shortcut_press: "Nospiediet jauno īsinājumtaustiņu…",
        shortcut_taken: "Īsinājumtaustiņš {shortcut} jau tiek izmantots. Izvēlieties citu.",
        quit: "Iziet",
        version: "Versija {version}",
        custom_time: "Cits laiks",
        form_label: "{label}:",
        plasma_description: "Atvērtie uzdevumi no CheckThat servera",
        start: "Sākums",
        end: "Beigas",
        add: "Pievienot",
        remove_end: "Noņemt beigas",
        end_before_start: "Beigas ir pirms sākuma",
        recognized: "Atpazīts:",
        note: "Piezīme",
        back: "Atpakaļ",
        undo: "Atsaukt",
        sync: "Sinhronizēt",
        syncing: "Sinhronizē…",
        synced: "Sinhronizēts",
        title_calendar: "Kalendārs",
        nothing_planned: "Nekas nav ieplānots",
        done_lower: "paveikts",
        over: "beidzies",
        create_task: "Izveidot kā uzdevumu",
        hide_calendar: "Paslēpt kalendāru",
        times_more: "vēl {n} reizes",
        title: "Uzdevumi",
        agenda: "Darba kārtība",
        visibility: "Redzamība",
        tab_named: "Cilne “{name}”",
        rangeOff: "Nerādīt",
        rangeShort: "Šodien un rīt",
        rangeWeek: "Šodien, rīt un 7 dienas",
        rangeMonth: "Šodien un 30 dienas",
        rangeAll: "Viss",
        calendars_shown: "Rāda: {n} no {total}",
        no_calendars: "Nav kalendāru",
        connect_calendar: "Ārēja kalendāra pievienošana",
        background_intro: "Ārējo kalendāru (.ics) notikumi tiek rādīti kopā ar jūsu ierakstiem un ir tikai lasāmi. Kalendāri tiek glabāti serverī un ir pieejami visās ierīcēs.",
        add_calendar: "Pievienot kalendāru",
        edit_calendar: "Rediģēt kalendāru",
        from_address: "No adreses",
        from_file: "No faila",
        calendar_url: "Kalendāra adrese (.ics)",
        calendar_url_hint: "Tiek atbalstītas arī webcal:// saites. Serveris lejupielādē kalendāru uzreiz un pēc tam katru stundu.",
        pick_file: "Izvēlēties .ics failu",
        file_hint: "Notikumi tiek saglabāti, kādi tie ir. Vēlāk tajā pašā kalendārā var augšupielādēt jaunāku failu.",
        name_from_calendar: "No kalendāra",
        color_names: ["Tirkīza","Oranža","Rozā","Gaiši zila","Zaļa","Sarkana","Dzeltena","Pelēka","Zila","Violeta","Laima","Brūna","Bordo","Laša","Piparmētru","Lavandas"],
        wallpaper_color: "Material You, krāsa {place} no {total}",
        sample_event: "Matemātikas lekcija",
        upload_newer: "Jaunāks fails",
        refresh_now: "Atsvaidzināt tagad",
        delete_calendars: {"zero":"Dzēst {n} kalendārus?","one":"Dzēst {n} kalendāru?","other":"Dzēst {n} kalendārus?"},
        delete_calendars_hint: "Notikumi tiks noņemti no visām ierīcēm.",
        move_up: "Pārvietot augstāk",
        move_down: "Pārvietot zemāk",
        show_calendar: "Rādīt {name}",
        uploaded_file: "Augšupielādēts fails",
        updated: "atjaunināts {ago}",
        just_now: "tikko",
        minutes_ago: "pirms {n} min",
        hours_ago: "pirms {n} h",
        today_lower: "šodien",
        yesterday_lower: "vakar",
        retry_in_an_hour: "atkārtots mēģinājums pēc stundas",
        needs_server: "Serveris nav pieejams. Mēģiniet vēlreiz, kad savienojums būs atjaunots.",
        calendar_error_invalid_url: "Nederīga kalendāra adrese",
        calendar_error_unreachable: "Adrese neatbild",
        calendar_error_http_status: "Adrese atbild ar kļūdu",
        calendar_error_not_ical: "Šis nav .ics kalendārs",
        calendar_error_too_large: "Kalendārs pārsniedz atļauto lielumu",
        calendar_error_too_many_events: "Kalendārs pārsniedz atļauto notikumu skaitu",
        calendar_error_invalid_name: "Ievadiet nosaukumu",
        calendar_error_name_taken: "Kalendārs ar šādu nosaukumu jau ir",
        calendar_error_other: "Darbība neizdevās",
        after_interval: ".",
        every_DAILY: "Katru",
        unit_DAILY: "dienu",
        every_WEEKLY: "Katru",
        unit_WEEKLY: "nedēļu",
        every_MONTHLY: "Katru",
        unit_MONTHLY: "mēnesi",
        every_YEARLY: "Katru",
        unit_YEARLY: "gadu",
        weekdays: ["Pr","Ot","Tr","Ce","Pk","Se","Sv"],
        weekdays_long: ["pirmdiena","otrdiena","trešdiena","ceturtdiena","piektdiena","sestdiena","svētdiena"],
        months: ["janvāris","februāris","marts","aprīlis","maijs","jūnijs","jūlijs","augusts","septembris","oktobris","novembris","decembris"],
        months_of: ["janvāris","februāris","marts","aprīlis","maijs","jūnijs","jūlijs","augusts","septembris","oktobris","novembris","decembris"],
        months_short: ["janv","febr","marts","apr","maijs","jūn","jūl","aug","sept","okt","nov","dec"],
        fmt_date: "{d}.{m}.",
        fmt_date_year: "{d}.{m}.{y}.",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{y}. gada {month}",
        fmt_week: "N{n}",
        plural: "lv",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["šodien","sodien","šovakar","sovakar"],
        rec_tomorrow: ["rīt","rit"],
        rec_after_tomorrow: ["parīt","parit"],
        rec_before: ["plkst.","plkst","no","līdz"]
    },
    lt: {
        add_placeholder: "Pridėti užduotį…",
        add_on: ["Pridėti užduotį: {monthOf} {d} d., pirmadienis…","Pridėti užduotį: {monthOf} {d} d., antradienis…","Pridėti užduotį: {monthOf} {d} d., trečiadienis…","Pridėti užduotį: {monthOf} {d} d., ketvirtadienis…","Pridėti užduotį: {monthOf} {d} d., penktadienis…","Pridėti užduotį: {monthOf} {d} d., šeštadienis…","Pridėti užduotį: {monthOf} {d} d., sekmadienis…"],
        date: "Data",
        time: "Laikas",
        reminder: "Priminimas",
        needs_date: "pirmiausia pasirinkite datą",
        today: "Šiandien",
        tomorrow: "Rytoj",
        no_date: "Be datos",
        no_time: "Be laiko",
        other_time: "Kitas laikas",
        ok: "Gerai",
        add_hint: "Enter prideda užduotį · Esc atšaukia",
        yesterday: "Vakar",
        empty: "Nėra atvirų užduočių",
        nothing_soon: "Šiandien ir rytoj užduočių nėra",
        offline: "Serveris nepasiekiamas",
        waiting: "Neišsiųsti pakeitimai: {n}",
        error: "Serveris atsakė klaida: {error}",
        refused: "Serveris atmetė užduotį: {title}",
        not_configured: "Serveris nenustatytas",
        not_configured_help: "Valdiklio nustatymuose įveskite serverio adresą ir prieigos raktą.",
        configure: "Nustatyti…",
        mark_done: "Pažymėti kaip atliktą",
        undo_deleted: "Ištrinta: {title}",
        undo_next: "Kita data: {when}",
        until: "iki {when}",
        group_overdue: "Pavėluotos",
        group_today: "Šiandien",
        group_tomorrow: "Rytoj",
        group_week: "Kitos 7 dienos",
        group_later: "Vėliau",
        group_nodate: "Be datos",
        reminder_none: "Be priminimo",
        reminder_at: "Pradžioje",
        reminder_minutes: "Prieš {n} min",
        reminder_hour: "Prieš 1 val.",
        reminder_day: "Prieš 1 dieną",
        reminder_day0: "Tą dieną 9:00",
        reminder_day1: "Dieną prieš 9:00",
        reminder_day2: "Prieš 2 dienas 9:00",
        title_countdowns: "Atgalinės atskaitos",
        add_countdown_placeholder: "Pridėti atgalinę atskaitą…",
        countdowns_empty: "Nėra atgalinių atskaitų",
        add_countdown: "Pridėti atgalinę atskaitą",
        edit_countdown: "Redaguoti atgalinę atskaitą",
        edit_task: "Redaguoti užduotį",
        add_task: "Pridėti užduotį",
        name: "Pavadinimas",
        birthday: "Gimtadienis",
        year_known: "Žinomi metai",
        give_year: "Nurodyti metus",
        reminders: "Priminimai",
        countdown_reminders: "Prieš 3 dienas ir tą dieną",
        countdown_hint: "Enter prideda · Esc atšaukia",
        pick_date: "Pasirinkite datą",
        will_be: {"one":"sukaks {n} metai","few":"sukaks {n} metai","other":"sukaks {n} metų"},
        anniversary: {"one":"{n} metai","few":"{n} metai","other":"{n} metų"},
        every_year: "kasmet",
        days_0: "šiandien",
        days: {"one":"diena","few":"dienos","other":"dienų"},
        repeat: "Kartojimas",
        repeat_end: "Kartojimo pabaiga",
        repeat_until: "Nurodytą dieną",
        repeat_count: "Kartojimų skaičius",
        repeat_never: "Niekada",
        repeat_DAILY: "Kasdien",
        repeat_WEEKLY: "Kas savaitę",
        repeat_MONTHLY: "Kas mėnesį",
        repeat_YEARLY: "Kasmet",
        repeat_every_DAILY: {"one":"Kas {n} dieną","few":"Kas {n} dienas","other":"Kas {n} dienų"},
        repeat_every_WEEKLY: {"one":"Kas {n} savaitę","few":"Kas {n} savaites","other":"Kas {n} savaičių"},
        repeat_every_MONTHLY: {"one":"Kas {n} mėnesį","few":"Kas {n} mėnesius","other":"Kas {n} mėnesių"},
        repeat_every_YEARLY: {"one":"Kas {n} metus","few":"Kas {n} metus","other":"Kas {n} metų"},
        repeat_custom: "Pasirinktinis",
        delete: "Ištrinti",
        cancel: "Atšaukti",
        save: "Įrašyti",
        reminder_other: "Kitas (iš TickTick)",
        untitled: "be pavadinimo",
        all_day: "visą dieną",
        read_only: "{calendar} · tik skaityti",
        color: "Spalva",
        calendars_hint: "Spustelėkite kalendorių, kad jį redaguotumėte, vilkite, kad pakeistumėte tvarką. Tvarka lemia rodymo pirmenybę. Pakeitimai galioja visuose įrenginiuose.",
        replace_address: "Kalendorius nebebus atsisiunčiamas iš adreso, o jo įvykiai bus pakeisti failo turiniu. Tęsti?",
        color_unsupported: "Serveris nepalaiko šios spalvos. Pasirinkite kitą spalvą arba atnaujinkite serverį.",
        place: "Vieta",
        hide_failed: "Nepavyko paslėpti kalendoriaus: {error}",
        close: "Uždaryti",
        settings: "Nustatymai",
        more_settings: "Kiti nustatymai",
        server: "Serveris",
        server_url: "Serverio adresas",
        server_url_tooltip: "CheckThat serveris, pvz., http://server:16384",
        security_title: "Ryšio sauga",
        security_text: "Už ryšio apsaugą atsako serverio valdytojas. Primygtinai rekomenduojama „CheckThat“ naudoti tik vietiniame tinkle, per saugų tunelį (VPN) arba per HTTPS.",
        token: "Prieigos raktas",
        token_help: "Sukurkite raktą serveryje komanda: checkthat token create <įrenginio pavadinimas>",
        look: "Išvaizda",
        language: "Kalba",
        language_system: "Sistemos kalba",
        background: "Foniniai kalendoriai",
        opacity: "Kortelės neskaidrumas (%)",
        start_at_login: "Paleisti prisijungus",
        shortcut: "Spartusis klavišas pridėti",
        shortcut_press: "Paspauskite naują spartųjį klavišą…",
        shortcut_taken: "Spartusis klavišas {shortcut} jau naudojamas. Pasirinkite kitą.",
        quit: "Išeiti",
        version: "Versija {version}",
        custom_time: "Kitas laikas",
        form_label: "{label}:",
        plasma_description: "Atviros užduotys iš CheckThat serverio",
        start: "Pradžia",
        end: "Pabaiga",
        add: "Pridėti",
        remove_end: "Pašalinti pabaigą",
        end_before_start: "Pabaiga yra prieš pradžią",
        recognized: "Atpažinta:",
        note: "Pastaba",
        back: "Atgal",
        undo: "Anuliuoti",
        sync: "Sinchronizuoti",
        syncing: "Sinchronizuojama…",
        synced: "Sinchronizuota",
        title_calendar: "Kalendorius",
        nothing_planned: "Suplanuotų įrašų nėra",
        done_lower: "atlikta",
        over: "praėjo",
        create_task: "Sukurti kaip užduotį",
        hide_calendar: "Slėpti kalendorių",
        times_more: "dar {n} k.",
        title: "Užduotys",
        agenda: "Darbotvarkė",
        visibility: "Matomumas",
        tab_named: "Kortelė „{name}“",
        rangeOff: "Nerodyti",
        rangeShort: "Šiandien ir rytoj",
        rangeWeek: "Šiandien, rytoj ir 7 dienos",
        rangeMonth: "Šiandien ir 30 dienų",
        rangeAll: "Viskas",
        calendars_shown: "Rodoma: {n} iš {total}",
        no_calendars: "Kalendorių nėra",
        connect_calendar: "Išorinio kalendoriaus prijungimas",
        background_intro: "Išorinių kalendorių (.ics) įvykiai rodomi kartu su jūsų įrašais ir yra tik skaitomi. Kalendoriai saugomi serveryje ir pasiekiami visuose įrenginiuose.",
        add_calendar: "Pridėti kalendorių",
        edit_calendar: "Redaguoti kalendorių",
        from_address: "Iš adreso",
        from_file: "Iš failo",
        calendar_url: "Kalendoriaus adresas (.ics)",
        calendar_url_hint: "Palaikomos ir webcal:// nuorodos. Serveris atsisiunčia kalendorių iš karto, o vėliau kas valandą.",
        pick_file: "Pasirinkti .ics failą",
        file_hint: "Įvykiai išsaugomi tokie, kokie yra. Vėliau į tą patį kalendorių galima įkelti naujesnį failą.",
        name_from_calendar: "Iš kalendoriaus",
        color_names: ["Turkio","Oranžinė","Rožinė","Šviesiai mėlyna","Žalia","Raudona","Geltona","Pilka","Mėlyna","Violetinė","Laimo","Ruda","Bordo","Lašišinė","Mėtinė","Levandų"],
        wallpaper_color: "Material You, spalva {place} iš {total}",
        sample_event: "Matematikos paskaita",
        upload_newer: "Naujesnis failas",
        refresh_now: "Atnaujinti dabar",
        delete_calendars: {"one":"Ištrinti {n} kalendorių?","few":"Ištrinti {n} kalendorius?","other":"Ištrinti {n} kalendorių?"},
        delete_calendars_hint: "Įvykiai bus pašalinti iš visų įrenginių.",
        move_up: "Perkelti aukštyn",
        move_down: "Perkelti žemyn",
        show_calendar: "Rodyti {name}",
        uploaded_file: "Įkeltas failas",
        updated: "atnaujinta {ago}",
        just_now: "ką tik",
        minutes_ago: "prieš {n} min",
        hours_ago: "prieš {n} val.",
        today_lower: "šiandien",
        yesterday_lower: "vakar",
        retry_in_an_hour: "bus bandoma po valandos",
        needs_server: "Serveris nepasiekiamas. Bandykite dar kartą, kai ryšys bus atkurtas.",
        calendar_error_invalid_url: "Netinkamas kalendoriaus adresas",
        calendar_error_unreachable: "Adresas neatsako",
        calendar_error_http_status: "Adresas atsako klaida",
        calendar_error_not_ical: "Tai ne .ics kalendorius",
        calendar_error_too_large: "Kalendorius viršija leidžiamą dydį",
        calendar_error_too_many_events: "Kalendorius viršija leidžiamą įvykių skaičių",
        calendar_error_invalid_name: "Įveskite pavadinimą",
        calendar_error_name_taken: "Kalendorius tokiu pavadinimu jau yra",
        calendar_error_other: "Operacija nepavyko",
        after_interval: "",
        every_DAILY: "Kas",
        unit_DAILY: {"one":"dieną","few":"dienas","other":"dienų"},
        every_WEEKLY: "Kas",
        unit_WEEKLY: {"one":"savaitę","few":"savaites","other":"savaičių"},
        every_MONTHLY: "Kas",
        unit_MONTHLY: {"one":"mėnesį","few":"mėnesius","other":"mėnesių"},
        every_YEARLY: "Kas",
        unit_YEARLY: {"one":"metus","few":"metus","other":"metų"},
        weekdays: ["pr","an","tr","kt","pn","št","sk"],
        weekdays_long: ["pirmadienis","antradienis","trečiadienis","ketvirtadienis","penktadienis","šeštadienis","sekmadienis"],
        months: ["sausis","vasaris","kovas","balandis","gegužė","birželis","liepa","rugpjūtis","rugsėjis","spalis","lapkritis","gruodis"],
        months_of: ["sausio","vasario","kovo","balandžio","gegužės","birželio","liepos","rugpjūčio","rugsėjo","spalio","lapkričio","gruodžio"],
        months_short: ["saus.","vas.","kov.","bal.","geg.","birž.","liep.","rugp.","rugs.","spal.","lapkr.","gruod."],
        fmt_date: "{mon} {d} d.",
        fmt_date_year: "{y} m. {mon} {d} d.",
        fmt_long_date: "{monthOf} {d} d., {weekday}",
        fmt_month_title: "{y} m. {month}",
        fmt_week: "S{n}",
        plural: "lt",
        ordinal: "none",
        ordinal_forms: {"other":"{n}-asis"},
        rec_today: ["šiandien","siandien","šįvakar","sivakar"],
        rec_tomorrow: ["rytoj"],
        rec_after_tomorrow: ["poryt"],
        rec_before: ["nuo","iki"]
    },
    sl: {
        add_placeholder: "Dodaj opravilo…",
        add_on: ["Dodaj za ponedeljek, {d}. {monthOf}…","Dodaj za torek, {d}. {monthOf}…","Dodaj za sredo, {d}. {monthOf}…","Dodaj za četrtek, {d}. {monthOf}…","Dodaj za petek, {d}. {monthOf}…","Dodaj za soboto, {d}. {monthOf}…","Dodaj za nedeljo, {d}. {monthOf}…"],
        date: "Datum",
        time: "Čas",
        reminder: "Opomnik",
        needs_date: "najprej izberite datum",
        today: "Danes",
        tomorrow: "Jutri",
        no_date: "Brez datuma",
        no_time: "Brez časa",
        other_time: "Drug čas",
        ok: "V redu",
        add_hint: "Enter doda opravilo · Esc prekliče",
        yesterday: "Včeraj",
        empty: "Ni odprtih opravil",
        nothing_soon: "Ni opravil za danes in jutri",
        offline: "Strežnik ni na voljo",
        waiting: "Neposlane spremembe: {n}",
        error: "Strežnik je odgovoril z napako: {error}",
        refused: "Strežnik je zavrnil opravilo: {title}",
        not_configured: "Strežnik ni nastavljen",
        not_configured_help: "V nastavitvah gradnika vnesite naslov strežnika in žeton za dostop.",
        configure: "Nastavi…",
        mark_done: "Označi kot opravljeno",
        undo_deleted: "Izbrisano: {title}",
        undo_next: "Naslednji datum: {when}",
        until: "do {when}",
        group_overdue: "Zamujena",
        group_today: "Danes",
        group_tomorrow: "Jutri",
        group_week: "Naslednjih 7 dni",
        group_later: "Kasneje",
        group_nodate: "Brez datuma",
        reminder_none: "Brez opomnika",
        reminder_at: "Ob začetku",
        reminder_minutes: "{n} min prej",
        reminder_hour: "1 h prej",
        reminder_day: "1 dan prej",
        reminder_day0: "Na dan ob 9:00",
        reminder_day1: "Dan prej ob 9:00",
        reminder_day2: "2 dni prej ob 9:00",
        title_countdowns: "Odštevanja",
        add_countdown_placeholder: "Dodaj odštevanje…",
        countdowns_empty: "Ni odštevanj",
        add_countdown: "Dodaj odštevanje",
        edit_countdown: "Uredi odštevanje",
        edit_task: "Uredi opravilo",
        add_task: "Dodaj opravilo",
        name: "Naslov",
        birthday: "Rojstni dan",
        year_known: "Znano leto",
        give_year: "Navedba leta",
        reminders: "Opomniki",
        countdown_reminders: "3 dni prej in na dan",
        countdown_hint: "Enter doda · Esc prekliče",
        pick_date: "Izberite datum",
        will_be: "{n}. rojstni dan",
        anniversary: "{n}. obletnica",
        every_year: "vsako leto",
        days_0: "danes",
        days: {"one":"dan","two":"dneva","few":"dnevi","other":"dni"},
        repeat: "Ponavljanje",
        repeat_end: "Konec ponavljanja",
        repeat_until: "Na datum",
        repeat_count: "Število ponovitev",
        repeat_never: "Nikoli",
        repeat_DAILY: "Vsak dan",
        repeat_WEEKLY: "Vsak teden",
        repeat_MONTHLY: "Vsak mesec",
        repeat_YEARLY: "Vsako leto",
        repeat_every_DAILY: "Vsak {n}. dan",
        repeat_every_WEEKLY: "Vsak {n}. teden",
        repeat_every_MONTHLY: "Vsak {n}. mesec",
        repeat_every_YEARLY: "Vsako {n}. leto",
        repeat_custom: "Po meri",
        delete: "Izbriši",
        cancel: "Prekliči",
        save: "Shrani",
        reminder_other: "Drug (iz TickTicka)",
        untitled: "brez naslova",
        all_day: "ves dan",
        read_only: "{calendar} · samo za branje",
        color: "Barva",
        calendars_hint: "Kliknite koledar za urejanje, povlecite ga za spremembo vrstnega reda. Vrstni red določa prednost prikaza. Spremembe veljajo v vseh napravah.",
        replace_address: "Koledar se ne bo več prenašal z naslova, njegove dogodke pa bo nadomestila vsebina datoteke. Želite nadaljevati?",
        color_unsupported: "Strežnik ne podpira te barve. Izberite drugo barvo ali posodobite strežnik.",
        place: "Kraj",
        hide_failed: "Koledarja ni bilo mogoče skriti: {error}",
        close: "Zapri",
        settings: "Nastavitve",
        more_settings: "Več nastavitev",
        server: "Strežnik",
        server_url: "Naslov strežnika",
        server_url_tooltip: "Strežnik CheckThat, npr. http://server:16384",
        security_title: "Varnost povezave",
        security_text: "Za varnost povezave odgovarja upravljavec strežnika. Močno priporočljivo je, da se CheckThat uporablja samo v lokalnem omrežju, prek varnega tunela (VPN) ali prek HTTPS.",
        token: "Žeton za dostop",
        token_help: "Žeton ustvarite na strežniku z ukazom: checkthat token create <ime naprave>",
        look: "Videz",
        language: "Jezik",
        language_system: "Jezik sistema",
        background: "Ozadni koledarji",
        opacity: "Prekrivnost kartice (%)",
        start_at_login: "Zaženi ob prijavi",
        shortcut: "Bližnjica za dodajanje",
        shortcut_press: "Pritisnite novo bližnjico…",
        shortcut_taken: "Bližnjica {shortcut} je že v uporabi. Izberite drugo.",
        quit: "Končaj",
        version: "Različica {version}",
        custom_time: "Drug čas",
        form_label: "{label}:",
        plasma_description: "Odprta opravila s strežnika CheckThat",
        start: "Začetek",
        end: "Konec",
        add: "Dodaj",
        remove_end: "Odstrani konec",
        end_before_start: "Konec je pred začetkom",
        recognized: "Prepoznano:",
        note: "Opomba",
        back: "Nazaj",
        undo: "Razveljavi",
        sync: "Sinhroniziraj",
        syncing: "Sinhroniziram…",
        synced: "Sinhronizirano",
        title_calendar: "Koledar",
        nothing_planned: "Ni načrtovanih elementov",
        done_lower: "opravljeno",
        over: "minilo",
        create_task: "Ustvari kot opravilo",
        hide_calendar: "Skrij koledar",
        times_more: "še {n}-krat",
        title: "Opravila",
        agenda: "Dnevni red",
        visibility: "Vidnost",
        tab_named: "Zavihek »{name}«",
        rangeOff: "Ne prikaži",
        rangeShort: "Danes in jutri",
        rangeWeek: "Danes, jutri in 7 dni",
        rangeMonth: "Danes in 30 dni",
        rangeAll: "Vse",
        calendars_shown: "Prikazano: {n} od {total}",
        no_calendars: "Ni koledarjev",
        connect_calendar: "Povezava zunanjega koledarja",
        background_intro: "Dogodki iz zunanjih koledarjev (.ics) so prikazani skupaj z vašimi elementi in so samo za branje. Koledarji so shranjeni na strežniku in na voljo v vseh napravah.",
        add_calendar: "Dodaj koledar",
        edit_calendar: "Uredi koledar",
        from_address: "Z naslova",
        from_file: "Iz datoteke",
        calendar_url: "Naslov koledarja (.ics)",
        calendar_url_hint: "Podprte so tudi povezave webcal://. Strežnik prenese koledar takoj in nato vsako uro.",
        pick_file: "Izberi datoteko .ics",
        file_hint: "Dogodki se shranijo brez sprememb. Novejšo datoteko je pozneje mogoče naložiti v isti koledar.",
        name_from_calendar: "Iz koledarja",
        color_names: ["Turkizna","Oranžna","Rožnata","Svetlo modra","Zelena","Rdeča","Rumena","Siva","Modra","Vijolična","Limetina","Rjava","Bordo","Lososova","Metina","Sivkina"],
        wallpaper_color: "Material You, barva {place} od {total}",
        sample_event: "Predavanje iz matematike",
        upload_newer: "Novejša datoteka",
        refresh_now: "Osveži zdaj",
        delete_calendars: {"one":"Izbrišem {n} koledar?","two":"Izbrišem {n} koledarja?","few":"Izbrišem {n} koledarje?","other":"Izbrišem {n} koledarjev?"},
        delete_calendars_hint: "Dogodki bodo odstranjeni iz vseh naprav.",
        move_up: "Premakni višje",
        move_down: "Premakni nižje",
        show_calendar: "Prikaži {name}",
        uploaded_file: "Naložena datoteka",
        updated: "posodobljeno {ago}",
        just_now: "pravkar",
        minutes_ago: "pred {n} min",
        hours_ago: "pred {n} h",
        today_lower: "danes",
        yesterday_lower: "včeraj",
        retry_in_an_hour: "nov poskus čez eno uro",
        needs_server: "Strežnik ni na voljo. Poskusite znova, ko bo povezava obnovljena.",
        calendar_error_invalid_url: "Neveljaven naslov koledarja",
        calendar_error_unreachable: "Naslov se ne odziva",
        calendar_error_http_status: "Naslov odgovarja z napako",
        calendar_error_not_ical: "To ni koledar .ics",
        calendar_error_too_large: "Koledar presega dovoljeno velikost",
        calendar_error_too_many_events: "Koledar presega dovoljeno število dogodkov",
        calendar_error_invalid_name: "Vnesite ime",
        calendar_error_name_taken: "Koledar s tem imenom že obstaja",
        calendar_error_other: "Dejanje ni uspelo",
        after_interval: ".",
        every_DAILY: "Vsak",
        unit_DAILY: "dan",
        every_WEEKLY: "Vsak",
        unit_WEEKLY: "teden",
        every_MONTHLY: "Vsak",
        unit_MONTHLY: "mesec",
        every_YEARLY: "Vsako",
        unit_YEARLY: "leto",
        weekdays: ["pon","tor","sre","čet","pet","sob","ned"],
        weekdays_long: ["ponedeljek","torek","sreda","četrtek","petek","sobota","nedelja"],
        months: ["januar","februar","marec","april","maj","junij","julij","avgust","september","oktober","november","december"],
        months_of: ["januar","februar","marec","april","maj","junij","julij","avgust","september","oktober","november","december"],
        months_short: ["jan","feb","mar","apr","maj","jun","jul","avg","sep","okt","nov","dec"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "T{n}",
        plural: "sl",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["danes","nocoj","zvečer"],
        rec_tomorrow: ["jutri"],
        rec_after_tomorrow: ["pojutrišnjem","pojutrisnjem"],
        rec_before: ["ob","od","do"]
    },
    hr: {
        add_placeholder: "Dodaj zadatak…",
        add_on: ["Dodaj za ponedjeljak, {d}. {monthOf}…","Dodaj za utorak, {d}. {monthOf}…","Dodaj za srijedu, {d}. {monthOf}…","Dodaj za četvrtak, {d}. {monthOf}…","Dodaj za petak, {d}. {monthOf}…","Dodaj za subotu, {d}. {monthOf}…","Dodaj za nedjelju, {d}. {monthOf}…"],
        date: "Datum",
        time: "Vrijeme",
        reminder: "Podsjetnik",
        needs_date: "najprije odaberite datum",
        today: "Danas",
        tomorrow: "Sutra",
        no_date: "Bez datuma",
        no_time: "Bez vremena",
        other_time: "Drugo vrijeme",
        ok: "U redu",
        add_hint: "Enter dodaje zadatak · Esc odustaje",
        yesterday: "Jučer",
        empty: "Nema otvorenih zadataka",
        nothing_soon: "Nema zadataka za danas i sutra",
        offline: "Poslužitelj nije dostupan",
        waiting: "Neposlane promjene: {n}",
        error: "Poslužitelj je odgovorio pogreškom: {error}",
        refused: "Poslužitelj je odbio zadatak: {title}",
        not_configured: "Poslužitelj nije postavljen",
        not_configured_help: "U postavkama widgeta unesite adresu poslužitelja i pristupni token.",
        configure: "Postavi…",
        mark_done: "Označi kao gotovo",
        undo_deleted: "Izbrisano: {title}",
        undo_next: "Sljedeći datum: {when}",
        until: "do {when}",
        group_overdue: "Zakašnjelo",
        group_today: "Danas",
        group_tomorrow: "Sutra",
        group_week: "Sljedećih 7 dana",
        group_later: "Kasnije",
        group_nodate: "Bez datuma",
        reminder_none: "Bez podsjetnika",
        reminder_at: "Na početku",
        reminder_minutes: "{n} min prije",
        reminder_hour: "1 h prije",
        reminder_day: "1 dan prije",
        reminder_day0: "Na dan u 9:00",
        reminder_day1: "Dan prije u 9:00",
        reminder_day2: "2 dana prije u 9:00",
        title_countdowns: "Odbrojavanja",
        add_countdown_placeholder: "Dodaj odbrojavanje…",
        countdowns_empty: "Nema odbrojavanja",
        add_countdown: "Dodaj odbrojavanje",
        edit_countdown: "Uredi odbrojavanje",
        edit_task: "Uredi zadatak",
        add_task: "Dodaj zadatak",
        name: "Naslov",
        birthday: "Rođendan",
        year_known: "Poznata godina",
        give_year: "Navođenje godine",
        reminders: "Podsjetnici",
        countdown_reminders: "3 dana prije i na dan",
        countdown_hint: "Enter dodaje · Esc odustaje",
        pick_date: "Odaberite datum",
        will_be: "{n}. rođendan",
        anniversary: "{n}. godišnjica",
        every_year: "svake godine",
        days_0: "danas",
        days: {"one":"dan","few":"dana","other":"dana"},
        repeat: "Ponavljanje",
        repeat_end: "Kraj ponavljanja",
        repeat_until: "Do datuma",
        repeat_count: "Broj ponavljanja",
        repeat_never: "Nikad",
        repeat_DAILY: "Svaki dan",
        repeat_WEEKLY: "Svaki tjedan",
        repeat_MONTHLY: "Svaki mjesec",
        repeat_YEARLY: "Svake godine",
        repeat_every_DAILY: "Svaki {n}. dan",
        repeat_every_WEEKLY: "Svaki {n}. tjedan",
        repeat_every_MONTHLY: "Svaki {n}. mjesec",
        repeat_every_YEARLY: "Svake {n}. godine",
        repeat_custom: "Prilagođeno",
        delete: "Izbriši",
        cancel: "Odustani",
        save: "Spremi",
        reminder_other: "Drugi (iz TickTicka)",
        untitled: "bez naslova",
        all_day: "cijeli dan",
        read_only: "{calendar} · samo za čitanje",
        color: "Boja",
        calendars_hint: "Kliknite kalendar da biste ga uredili, povucite ga da biste promijenili redoslijed. Redoslijed određuje prioritet prikaza. Promjene vrijede na svim uređajima.",
        replace_address: "Kalendar se više neće preuzimati s adrese, a njegovi će se događaji zamijeniti sadržajem datoteke. Nastaviti?",
        color_unsupported: "Poslužitelj ne podržava ovu boju. Odaberite drugu boju ili ažurirajte poslužitelj.",
        place: "Mjesto",
        hide_failed: "Kalendar se nije mogao sakriti: {error}",
        close: "Zatvori",
        settings: "Postavke",
        more_settings: "Više postavki",
        server: "Poslužitelj",
        server_url: "Adresa poslužitelja",
        server_url_tooltip: "Poslužitelj CheckThat, npr. http://server:16384",
        security_title: "Sigurnost veze",
        security_text: "Za sigurnost veze odgovoran je operater poslužitelja. Izričito se preporučuje upotreba aplikacije CheckThat samo u lokalnoj mreži, putem sigurnog tunela (VPN) ili putem HTTPS-a.",
        token: "Pristupni token",
        token_help: "Token izradite na poslužitelju naredbom: checkthat token create <naziv uređaja>",
        look: "Izgled",
        language: "Jezik",
        language_system: "Jezik sustava",
        background: "Pozadinski kalendari",
        opacity: "Neprozirnost kartice (%)",
        start_at_login: "Pokreni pri prijavi",
        shortcut: "Prečac za dodavanje",
        shortcut_press: "Pritisnite novi prečac…",
        shortcut_taken: "Prečac {shortcut} već se koristi. Odaberite drugi.",
        quit: "Zatvori program",
        version: "Verzija {version}",
        custom_time: "Drugo vrijeme",
        form_label: "{label}:",
        plasma_description: "Otvoreni zadaci s poslužitelja CheckThat",
        start: "Početak",
        end: "Kraj",
        add: "Dodaj",
        remove_end: "Ukloni kraj",
        end_before_start: "Kraj je prije početka",
        recognized: "Prepoznato:",
        note: "Bilješka",
        back: "Natrag",
        undo: "Poništi",
        sync: "Sinkroniziraj",
        syncing: "Sinkronizacija…",
        synced: "Sinkronizirano",
        title_calendar: "Kalendar",
        nothing_planned: "Nema planiranih stavki",
        done_lower: "gotovo",
        over: "prošlo",
        create_task: "Izradi kao zadatak",
        hide_calendar: "Sakrij kalendar",
        times_more: "još {n} puta",
        title: "Zadaci",
        agenda: "Raspored",
        visibility: "Vidljivost",
        tab_named: "Kartica „{name}“",
        rangeOff: "Ne prikazuj",
        rangeShort: "Danas i sutra",
        rangeWeek: "Danas, sutra i 7 dana",
        rangeMonth: "Danas i 30 dana",
        rangeAll: "Sve",
        calendars_shown: "Prikazano: {n} od {total}",
        no_calendars: "Nema kalendara",
        connect_calendar: "Povezivanje vanjskog kalendara",
        background_intro: "Događaji iz vanjskih kalendara (.ics) prikazuju se zajedno s vašim stavkama i služe samo za čitanje. Kalendari se pohranjuju na poslužitelju i dostupni su na svim uređajima.",
        add_calendar: "Dodaj kalendar",
        edit_calendar: "Uredi kalendar",
        from_address: "S adrese",
        from_file: "Iz datoteke",
        calendar_url: "Adresa kalendara (.ics)",
        calendar_url_hint: "Podržane su i poveznice webcal://. Poslužitelj preuzima kalendar odmah, a zatim svaki sat.",
        pick_file: "Odaberi datoteku .ics",
        file_hint: "Događaji se spremaju bez promjena. Novija datoteka kasnije se može prenijeti u isti kalendar.",
        name_from_calendar: "Iz kalendara",
        color_names: ["Tirkizna","Narančasta","Ružičasta","Svijetloplava","Zelena","Crvena","Žuta","Siva","Plava","Ljubičasta","Limeta","Smeđa","Bordo","Losos","Menta","Lavanda"],
        wallpaper_color: "Material You, boja {place} od {total}",
        sample_event: "Predavanje iz matematike",
        upload_newer: "Novija datoteka",
        refresh_now: "Osvježi sada",
        delete_calendars: {"one":"Izbrisati {n} kalendar?","few":"Izbrisati {n} kalendara?","other":"Izbrisati {n} kalendara?"},
        delete_calendars_hint: "Događaji će se ukloniti sa svih uređaja.",
        move_up: "Pomakni gore",
        move_down: "Pomakni dolje",
        show_calendar: "Prikaži {name}",
        uploaded_file: "Prenesena datoteka",
        updated: "ažurirano {ago}",
        just_now: "upravo sada",
        minutes_ago: "prije {n} min",
        hours_ago: "prije {n} h",
        today_lower: "danas",
        yesterday_lower: "jučer",
        retry_in_an_hour: "novi pokušaj za sat vremena",
        needs_server: "Poslužitelj nije dostupan. Pokušajte ponovno nakon uspostave veze.",
        calendar_error_invalid_url: "Nevažeća adresa kalendara",
        calendar_error_unreachable: "Adresa ne odgovara",
        calendar_error_http_status: "Adresa odgovara pogreškom",
        calendar_error_not_ical: "Ovo nije kalendar .ics",
        calendar_error_too_large: "Kalendar premašuje dopuštenu veličinu",
        calendar_error_too_many_events: "Kalendar premašuje dopušteni broj događaja",
        calendar_error_invalid_name: "Unesite naziv",
        calendar_error_name_taken: "Kalendar s tim nazivom već postoji",
        calendar_error_other: "Radnja nije uspjela",
        after_interval: ".",
        every_DAILY: "Svaki",
        unit_DAILY: "dan",
        every_WEEKLY: "Svaki",
        unit_WEEKLY: "tjedan",
        every_MONTHLY: "Svaki",
        unit_MONTHLY: "mjesec",
        every_YEARLY: "Svake",
        unit_YEARLY: "godine",
        weekdays: ["pon","uto","sri","čet","pet","sub","ned"],
        weekdays_long: ["ponedjeljak","utorak","srijeda","četvrtak","petak","subota","nedjelja"],
        months: ["siječanj","veljača","ožujak","travanj","svibanj","lipanj","srpanj","kolovoz","rujan","listopad","studeni","prosinac"],
        months_of: ["siječnja","veljače","ožujka","travnja","svibnja","lipnja","srpnja","kolovoza","rujna","listopada","studenoga","prosinca"],
        months_short: ["sij","velj","ožu","tra","svi","lip","srp","kol","ruj","lis","stu","pro"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}.",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}.",
        fmt_week: "T{n}",
        plural: "hr",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["danas","večeras","veceras"],
        rec_tomorrow: ["sutra"],
        rec_after_tomorrow: ["prekosutra"],
        rec_before: ["u","od","do"]
    },
    sr: {
        add_placeholder: "Додај задатак…",
        add_on: ["Додај за понедељак, {d}. {monthOf}…","Додај за уторак, {d}. {monthOf}…","Додај за среду, {d}. {monthOf}…","Додај за четвртак, {d}. {monthOf}…","Додај за петак, {d}. {monthOf}…","Додај за суботу, {d}. {monthOf}…","Додај за недељу, {d}. {monthOf}…"],
        date: "Датум",
        time: "Време",
        reminder: "Подсетник",
        needs_date: "прво изаберите датум",
        today: "Данас",
        tomorrow: "Сутра",
        no_date: "Без датума",
        no_time: "Без времена",
        other_time: "Друго време",
        ok: "У реду",
        add_hint: "Enter додаје задатак · Esc одустаје",
        yesterday: "Јуче",
        empty: "Нема отворених задатака",
        nothing_soon: "Нема задатака за данас и сутра",
        offline: "Сервер није доступан",
        waiting: "Непослате промене: {n}",
        error: "Сервер је одговорио грешком: {error}",
        refused: "Сервер је одбио задатак: {title}",
        not_configured: "Сервер није подешен",
        not_configured_help: "У подешавањима виџета унесите адресу сервера и приступни токен.",
        configure: "Подеси…",
        mark_done: "Означи као урађено",
        undo_deleted: "Избрисано: {title}",
        undo_next: "Следећи датум: {when}",
        until: "до {when}",
        group_overdue: "Закаснело",
        group_today: "Данас",
        group_tomorrow: "Сутра",
        group_week: "Следећих 7 дана",
        group_later: "Касније",
        group_nodate: "Без датума",
        reminder_none: "Без подсетника",
        reminder_at: "На почетку",
        reminder_minutes: "{n} мин раније",
        reminder_hour: "1 ч раније",
        reminder_day: "1 дан раније",
        reminder_day0: "Тог дана у 9:00",
        reminder_day1: "Дан раније у 9:00",
        reminder_day2: "2 дана раније у 9:00",
        title_countdowns: "Одбројавања",
        add_countdown_placeholder: "Додај одбројавање…",
        countdowns_empty: "Нема одбројавања",
        add_countdown: "Додај одбројавање",
        edit_countdown: "Уреди одбројавање",
        edit_task: "Уреди задатак",
        add_task: "Додај задатак",
        name: "Наслов",
        birthday: "Рођендан",
        year_known: "Позната година",
        give_year: "Навођење године",
        reminders: "Подсетници",
        countdown_reminders: "3 дана раније и тог дана",
        countdown_hint: "Enter додаје · Esc одустаје",
        pick_date: "Изаберите датум",
        will_be: "{n}. рођендан",
        anniversary: "{n}. годишњица",
        every_year: "сваке године",
        days_0: "данас",
        days: {"one":"дан","few":"дана","other":"дана"},
        repeat: "Понављање",
        repeat_end: "Крај понављања",
        repeat_until: "До датума",
        repeat_count: "Број понављања",
        repeat_never: "Никад",
        repeat_DAILY: "Сваког дана",
        repeat_WEEKLY: "Сваке недеље",
        repeat_MONTHLY: "Сваког месеца",
        repeat_YEARLY: "Сваке године",
        repeat_every_DAILY: "Сваког {n}. дана",
        repeat_every_WEEKLY: "Сваке {n}. недеље",
        repeat_every_MONTHLY: "Сваког {n}. месеца",
        repeat_every_YEARLY: "Сваке {n}. године",
        repeat_custom: "Прилагођено",
        delete: "Избриши",
        cancel: "Откажи",
        save: "Сачувај",
        reminder_other: "Други (из TickTick-а)",
        untitled: "без наслова",
        all_day: "цео дан",
        read_only: "{calendar} · само за читање",
        color: "Боја",
        calendars_hint: "Кликните на календар да бисте га уредили, превуците га да бисте променили редослед. Редослед одређује приоритет приказа. Промене важе на свим уређајима.",
        replace_address: "Календар се више неће преузимати са адресе, а његови догађаји биће замењени садржајем датотеке. Наставити?",
        color_unsupported: "Сервер не подржава ову боју. Изаберите другу боју или ажурирајте сервер.",
        place: "Место",
        hide_failed: "Календар није могао да се сакрије: {error}",
        close: "Затвори",
        settings: "Подешавања",
        more_settings: "Више подешавања",
        server: "Сервер",
        server_url: "Адреса сервера",
        server_url_tooltip: "Сервер CheckThat, нпр. http://server:16384",
        security_title: "Безбедност везе",
        security_text: "За безбедност везе одговоран је оператер сервера. Изричито се препоручује коришћење апликације CheckThat само у локалној мрежи, преко безбедног тунела (VPN) или преко HTTPS-а.",
        token: "Приступни токен",
        token_help: "Токен направите на серверу командом: checkthat token create <назив уређаја>",
        look: "Изглед",
        language: "Језик",
        language_system: "Језик система",
        background: "Позадински календари",
        opacity: "Непровидност картице (%)",
        start_at_login: "Покрени при пријави",
        shortcut: "Пречица за додавање",
        shortcut_press: "Притисните нову пречицу…",
        shortcut_taken: "Пречица {shortcut} се већ користи. Изаберите другу.",
        quit: "Изађи",
        version: "Верзија {version}",
        custom_time: "Друго време",
        form_label: "{label}:",
        plasma_description: "Отворени задаци са CheckThat сервера",
        start: "Почетак",
        end: "Крај",
        add: "Додај",
        remove_end: "Уклони крај",
        end_before_start: "Крај је пре почетка",
        recognized: "Препознато:",
        note: "Белешка",
        back: "Назад",
        undo: "Опозови",
        sync: "Синхронизуј",
        syncing: "Синхронизација…",
        synced: "Синхронизовано",
        title_calendar: "Календар",
        nothing_planned: "Нема планираних ставки",
        done_lower: "урађено",
        over: "прошло",
        create_task: "Направи као задатак",
        hide_calendar: "Сакриј календар",
        times_more: "још {n} пута",
        title: "Задаци",
        agenda: "Распоред",
        visibility: "Видљивост",
        tab_named: "Картица „{name}“",
        rangeOff: "Не приказуј",
        rangeShort: "Данас и сутра",
        rangeWeek: "Данас, сутра и 7 дана",
        rangeMonth: "Данас и 30 дана",
        rangeAll: "Све",
        calendars_shown: "Приказано: {n} од {total}",
        no_calendars: "Нема календара",
        connect_calendar: "Повезивање спољног календара",
        background_intro: "Догађаји из спољних календара (.ics) приказују се заједно са вашим ставкама и служе само за читање. Календари се чувају на серверу и доступни су на свим уређајима.",
        add_calendar: "Додај календар",
        edit_calendar: "Уреди календар",
        from_address: "Са адресе",
        from_file: "Из датотеке",
        calendar_url: "Адреса календара (.ics)",
        calendar_url_hint: "Подржани су и линкови webcal://. Сервер преузима календар одмах, а затим сваког сата.",
        pick_file: "Изабери датотеку .ics",
        file_hint: "Догађаји се чувају без измена. Новија датотека касније може да се отпреми у исти календар.",
        name_from_calendar: "Из календара",
        color_names: ["Тиркизна","Наранџаста","Ружичаста","Светлоплава","Зелена","Црвена","Жута","Сива","Плава","Љубичаста","Лимета","Браон","Бордо","Лосос","Мента","Лаванда"],
        wallpaper_color: "Material You, боја {place} од {total}",
        sample_event: "Предавање из математике",
        upload_newer: "Новија датотека",
        refresh_now: "Освежи сада",
        delete_calendars: {"one":"Избрисати {n} календар?","few":"Избрисати {n} календара?","other":"Избрисати {n} календара?"},
        delete_calendars_hint: "Догађаји ће бити уклоњени са свих уређаја.",
        move_up: "Помери нагоре",
        move_down: "Помери надоле",
        show_calendar: "Прикажи {name}",
        uploaded_file: "Отпремљена датотека",
        updated: "ажурирано {ago}",
        just_now: "управо сада",
        minutes_ago: "пре {n} мин",
        hours_ago: "пре {n} ч",
        today_lower: "данас",
        yesterday_lower: "јуче",
        retry_in_an_hour: "нови покушај за сат времена",
        needs_server: "Сервер није доступан. Покушајте поново када се веза успостави.",
        calendar_error_invalid_url: "Неважећа адреса календара",
        calendar_error_unreachable: "Адреса не одговара",
        calendar_error_http_status: "Адреса одговара грешком",
        calendar_error_not_ical: "Ово није календар .ics",
        calendar_error_too_large: "Календар премашује дозвољену величину",
        calendar_error_too_many_events: "Календар премашује дозвољени број догађаја",
        calendar_error_invalid_name: "Унесите назив",
        calendar_error_name_taken: "Календар са тим називом већ постоји",
        calendar_error_other: "Радња није успела",
        after_interval: ".",
        every_DAILY: "Сваког",
        unit_DAILY: "дана",
        every_WEEKLY: "Сваке",
        unit_WEEKLY: "недеље",
        every_MONTHLY: "Сваког",
        unit_MONTHLY: "месеца",
        every_YEARLY: "Сваке",
        unit_YEARLY: "године",
        weekdays: ["пон","уто","сре","чет","пет","суб","нед"],
        weekdays_long: ["понедељак","уторак","среда","четвртак","петак","субота","недеља"],
        months: ["јануар","фебруар","март","април","мај","јун","јул","август","септембар","октобар","новембар","децембар"],
        months_of: ["јануар","фебруар","март","април","мај","јун","јул","август","септембар","октобар","новембар","децембар"],
        months_short: ["јан","феб","мар","апр","мај","јун","јул","авг","сеп","окт","нов","дец"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}.",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}.",
        fmt_week: "Н{n}",
        plural: "hr",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["данас","вечерас","danas","večeras","veceras"],
        rec_tomorrow: ["сутра","sutra"],
        rec_after_tomorrow: ["прекосутра","prekosutra"],
        rec_before: ["у","од","до","u","od","do"]
    },
    bs: {
        add_placeholder: "Dodaj zadatak…",
        add_on: ["Dodaj za ponedjeljak, {d}. {monthOf}…","Dodaj za utorak, {d}. {monthOf}…","Dodaj za srijedu, {d}. {monthOf}…","Dodaj za četvrtak, {d}. {monthOf}…","Dodaj za petak, {d}. {monthOf}…","Dodaj za subotu, {d}. {monthOf}…","Dodaj za nedjelju, {d}. {monthOf}…"],
        date: "Datum",
        time: "Vrijeme",
        reminder: "Podsjetnik",
        needs_date: "prvo odaberite datum",
        today: "Danas",
        tomorrow: "Sutra",
        no_date: "Bez datuma",
        no_time: "Bez vremena",
        other_time: "Drugo vrijeme",
        ok: "U redu",
        add_hint: "Enter dodaje zadatak · Esc odustaje",
        yesterday: "Jučer",
        empty: "Nema otvorenih zadataka",
        nothing_soon: "Nema zadataka za danas i sutra",
        offline: "Server nije dostupan",
        waiting: "Neposlane promjene: {n}",
        error: "Server je odgovorio greškom: {error}",
        refused: "Server je odbio zadatak: {title}",
        not_configured: "Server nije podešen",
        not_configured_help: "U postavkama widgeta unesite adresu servera i pristupni token.",
        configure: "Postavi…",
        mark_done: "Označi kao urađeno",
        undo_deleted: "Izbrisano: {title}",
        undo_next: "Sljedeći datum: {when}",
        until: "do {when}",
        group_overdue: "Zakašnjelo",
        group_today: "Danas",
        group_tomorrow: "Sutra",
        group_week: "Narednih 7 dana",
        group_later: "Kasnije",
        group_nodate: "Bez datuma",
        reminder_none: "Bez podsjetnika",
        reminder_at: "Na početku",
        reminder_minutes: "{n} min ranije",
        reminder_hour: "1 h ranije",
        reminder_day: "1 dan ranije",
        reminder_day0: "Tog dana u 9:00",
        reminder_day1: "Dan ranije u 9:00",
        reminder_day2: "2 dana ranije u 9:00",
        title_countdowns: "Odbrojavanja",
        add_countdown_placeholder: "Dodaj odbrojavanje…",
        countdowns_empty: "Nema odbrojavanja",
        add_countdown: "Dodaj odbrojavanje",
        edit_countdown: "Uredi odbrojavanje",
        edit_task: "Uredi zadatak",
        add_task: "Dodaj zadatak",
        name: "Naslov",
        birthday: "Rođendan",
        year_known: "Poznata godina",
        give_year: "Navođenje godine",
        reminders: "Podsjetnici",
        countdown_reminders: "3 dana ranije i tog dana",
        countdown_hint: "Enter dodaje · Esc odustaje",
        pick_date: "Odaberite datum",
        will_be: "{n}. rođendan",
        anniversary: "{n}. godišnjica",
        every_year: "svake godine",
        days_0: "danas",
        days: {"one":"dan","few":"dana","other":"dana"},
        repeat: "Ponavljanje",
        repeat_end: "Kraj ponavljanja",
        repeat_until: "Do datuma",
        repeat_count: "Broj ponavljanja",
        repeat_never: "Nikad",
        repeat_DAILY: "Svaki dan",
        repeat_WEEKLY: "Svake sedmice",
        repeat_MONTHLY: "Svaki mjesec",
        repeat_YEARLY: "Svake godine",
        repeat_every_DAILY: "Svaki {n}. dan",
        repeat_every_WEEKLY: "Svake {n}. sedmice",
        repeat_every_MONTHLY: "Svaki {n}. mjesec",
        repeat_every_YEARLY: "Svake {n}. godine",
        repeat_custom: "Prilagođeno",
        delete: "Izbriši",
        cancel: "Otkaži",
        save: "Sačuvaj",
        reminder_other: "Drugi (iz TickTicka)",
        untitled: "bez naslova",
        all_day: "cijeli dan",
        read_only: "{calendar} · samo za čitanje",
        color: "Boja",
        calendars_hint: "Kliknite na kalendar da biste ga uredili, povucite ga da biste promijenili redoslijed. Redoslijed određuje prioritet prikaza. Promjene važe na svim uređajima.",
        replace_address: "Kalendar se više neće preuzimati s adrese, a njegovi događaji bit će zamijenjeni sadržajem datoteke. Nastaviti?",
        color_unsupported: "Server ne podržava ovu boju. Odaberite drugu boju ili ažurirajte server.",
        place: "Mjesto",
        hide_failed: "Kalendar se nije mogao sakriti: {error}",
        close: "Zatvori",
        settings: "Postavke",
        more_settings: "Više postavki",
        server: "Server",
        server_url: "Adresa servera",
        server_url_tooltip: "CheckThat server, npr. http://server:16384",
        security_title: "Sigurnost veze",
        security_text: "Za sigurnost veze odgovoran je operater servera. Izričito se preporučuje korištenje aplikacije CheckThat samo u lokalnoj mreži, putem sigurnog tunela (VPN) ili putem HTTPS-a.",
        token: "Pristupni token",
        token_help: "Token napravite na serveru naredbom: checkthat token create <naziv uređaja>",
        look: "Izgled",
        language: "Jezik",
        language_system: "Jezik sistema",
        background: "Pozadinski kalendari",
        opacity: "Neprozirnost kartice (%)",
        start_at_login: "Pokreni pri prijavi",
        shortcut: "Prečica za dodavanje",
        shortcut_press: "Pritisnite novu prečicu…",
        shortcut_taken: "Prečica {shortcut} se već koristi. Odaberite drugu.",
        quit: "Izađi",
        version: "Verzija {version}",
        custom_time: "Drugo vrijeme",
        form_label: "{label}:",
        plasma_description: "Otvoreni zadaci s CheckThat servera",
        start: "Početak",
        end: "Kraj",
        add: "Dodaj",
        remove_end: "Ukloni kraj",
        end_before_start: "Kraj je prije početka",
        recognized: "Prepoznato:",
        note: "Bilješka",
        back: "Nazad",
        undo: "Poništi",
        sync: "Sinhronizuj",
        syncing: "Sinhronizacija…",
        synced: "Sinhronizovano",
        title_calendar: "Kalendar",
        nothing_planned: "Nema planiranih stavki",
        done_lower: "urađeno",
        over: "prošlo",
        create_task: "Napravi kao zadatak",
        hide_calendar: "Sakrij kalendar",
        times_more: "još {n} puta",
        title: "Zadaci",
        agenda: "Raspored",
        visibility: "Vidljivost",
        tab_named: "Kartica „{name}“",
        rangeOff: "Ne prikazuj",
        rangeShort: "Danas i sutra",
        rangeWeek: "Danas, sutra i 7 dana",
        rangeMonth: "Danas i 30 dana",
        rangeAll: "Sve",
        calendars_shown: "Prikazano: {n} od {total}",
        no_calendars: "Nema kalendara",
        connect_calendar: "Povezivanje vanjskog kalendara",
        background_intro: "Događaji iz vanjskih kalendara (.ics) prikazuju se zajedno s vašim stavkama i služe samo za čitanje. Kalendari se čuvaju na serveru i dostupni su na svim uređajima.",
        add_calendar: "Dodaj kalendar",
        edit_calendar: "Uredi kalendar",
        from_address: "S adrese",
        from_file: "Iz datoteke",
        calendar_url: "Adresa kalendara (.ics)",
        calendar_url_hint: "Podržani su i linkovi webcal://. Server preuzima kalendar odmah, a zatim svakog sata.",
        pick_file: "Odaberi datoteku .ics",
        file_hint: "Događaji se čuvaju bez izmjena. Novija datoteka kasnije se može učitati u isti kalendar.",
        name_from_calendar: "Iz kalendara",
        color_names: ["Tirkizna","Narandžasta","Roza","Svijetloplava","Zelena","Crvena","Žuta","Siva","Plava","Ljubičasta","Limeta","Smeđa","Bordo","Losos","Menta","Lavanda"],
        wallpaper_color: "Material You, boja {place} od {total}",
        sample_event: "Predavanje iz matematike",
        upload_newer: "Novija datoteka",
        refresh_now: "Osvježi sada",
        delete_calendars: {"one":"Izbrisati {n} kalendar?","few":"Izbrisati {n} kalendara?","other":"Izbrisati {n} kalendara?"},
        delete_calendars_hint: "Događaji će biti uklonjeni sa svih uređaja.",
        move_up: "Pomjeri gore",
        move_down: "Pomjeri dolje",
        show_calendar: "Prikaži {name}",
        uploaded_file: "Učitana datoteka",
        updated: "ažurirano {ago}",
        just_now: "upravo sada",
        minutes_ago: "prije {n} min",
        hours_ago: "prije {n} h",
        today_lower: "danas",
        yesterday_lower: "jučer",
        retry_in_an_hour: "novi pokušaj za sat vremena",
        needs_server: "Server nije dostupan. Pokušajte ponovo nakon uspostave veze.",
        calendar_error_invalid_url: "Nevažeća adresa kalendara",
        calendar_error_unreachable: "Adresa ne odgovara",
        calendar_error_http_status: "Adresa odgovara greškom",
        calendar_error_not_ical: "Ovo nije kalendar .ics",
        calendar_error_too_large: "Kalendar premašuje dozvoljenu veličinu",
        calendar_error_too_many_events: "Kalendar premašuje dozvoljeni broj događaja",
        calendar_error_invalid_name: "Unesite naziv",
        calendar_error_name_taken: "Kalendar s tim nazivom već postoji",
        calendar_error_other: "Radnja nije uspjela",
        after_interval: ".",
        every_DAILY: "Svaki",
        unit_DAILY: "dan",
        every_WEEKLY: "Svake",
        unit_WEEKLY: "sedmice",
        every_MONTHLY: "Svaki",
        unit_MONTHLY: "mjesec",
        every_YEARLY: "Svake",
        unit_YEARLY: "godine",
        weekdays: ["pon","uto","sri","čet","pet","sub","ned"],
        weekdays_long: ["ponedjeljak","utorak","srijeda","četvrtak","petak","subota","nedjelja"],
        months: ["januar","februar","mart","april","maj","juni","juli","august","septembar","oktobar","novembar","decembar"],
        months_of: ["januar","februar","mart","april","maj","juni","juli","august","septembar","oktobar","novembar","decembar"],
        months_short: ["jan","feb","mar","apr","maj","jun","jul","aug","sep","okt","nov","dec"],
        fmt_date: "{d}. {m}.",
        fmt_date_year: "{d}. {m}. {y}.",
        fmt_long_date: "{weekday}, {d}. {monthOf}",
        fmt_month_title: "{month} {y}.",
        fmt_week: "S{n}",
        plural: "hr",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["danas","večeras","veceras"],
        rec_tomorrow: ["sutra"],
        rec_after_tomorrow: ["prekosutra"],
        rec_before: ["u","od","do"]
    },
    mk: {
        add_placeholder: "Додај задача…",
        add_on: ["Додај за понеделник, {d} {monthOf}…","Додај за вторник, {d} {monthOf}…","Додај за среда, {d} {monthOf}…","Додај за четврток, {d} {monthOf}…","Додај за петок, {d} {monthOf}…","Додај за сабота, {d} {monthOf}…","Додај за недела, {d} {monthOf}…"],
        date: "Датум",
        time: "Време",
        reminder: "Потсетник",
        needs_date: "прво изберете датум",
        today: "Денес",
        tomorrow: "Утре",
        no_date: "Без датум",
        no_time: "Без време",
        other_time: "Друго време",
        ok: "Во ред",
        add_hint: "Enter ја додава задачата · Esc откажува",
        yesterday: "Вчера",
        empty: "Нема отворени задачи",
        nothing_soon: "Нема задачи за денес и утре",
        offline: "Серверот не е достапен",
        waiting: "Неиспратени промени: {n}",
        error: "Серверот одговори со грешка: {error}",
        refused: "Серверот ја одби задачата: {title}",
        not_configured: "Серверот не е поставен",
        not_configured_help: "Во поставките на виџетот внесете ја адресата на серверот и токенот за пристап.",
        configure: "Постави…",
        mark_done: "Означи како завршена",
        undo_deleted: "Избришано: {title}",
        undo_next: "Следен датум: {when}",
        until: "до {when}",
        group_overdue: "Задоцнети",
        group_today: "Денес",
        group_tomorrow: "Утре",
        group_week: "Следните 7 дена",
        group_later: "Подоцна",
        group_nodate: "Без датум",
        reminder_none: "Без потсетник",
        reminder_at: "На почетокот",
        reminder_minutes: "{n} мин порано",
        reminder_hour: "1 ч порано",
        reminder_day: "1 ден порано",
        reminder_day0: "Истиот ден во 9:00",
        reminder_day1: "Ден порано во 9:00",
        reminder_day2: "2 дена порано во 9:00",
        title_countdowns: "Одбројувања",
        add_countdown_placeholder: "Додај одбројување…",
        countdowns_empty: "Нема одбројувања",
        add_countdown: "Додај одбројување",
        edit_countdown: "Уреди одбројување",
        edit_task: "Уреди задача",
        add_task: "Додај задача",
        name: "Наслов",
        birthday: "Роденден",
        year_known: "Позната година",
        give_year: "Наведување година",
        reminders: "Потсетници",
        countdown_reminders: "3 дена порано и истиот ден",
        countdown_hint: "Enter додава · Esc откажува",
        pick_date: "Изберете датум",
        will_be: "{n}. роденден",
        anniversary: "{n}. годишнина",
        every_year: "секоја година",
        days_0: "денес",
        days: {"one":"ден","other":"дена"},
        repeat: "Повторување",
        repeat_end: "Крај на повторувањето",
        repeat_until: "На датум",
        repeat_count: "Број на повторувања",
        repeat_never: "Никогаш",
        repeat_DAILY: "Секој ден",
        repeat_WEEKLY: "Секоја недела",
        repeat_MONTHLY: "Секој месец",
        repeat_YEARLY: "Секоја година",
        repeat_every_DAILY: {"one":"На секој {n} ден","other":"На секои {n} дена"},
        repeat_every_WEEKLY: {"one":"На секоја {n} недела","other":"На секои {n} недели"},
        repeat_every_MONTHLY: {"one":"На секој {n} месец","other":"На секои {n} месеци"},
        repeat_every_YEARLY: {"one":"На секоја {n} година","other":"На секои {n} години"},
        repeat_custom: "Прилагодено",
        delete: "Избриши",
        cancel: "Откажи",
        save: "Зачувај",
        reminder_other: "Друг (од TickTick)",
        untitled: "без наслов",
        all_day: "цел ден",
        read_only: "{calendar} · само за читање",
        color: "Боја",
        calendars_hint: "Кликнете на календар за да го уредите, повлечете го за да го промените редоследот. Редоследот го одредува приоритетот на прикажување. Промените важат на сите уреди.",
        replace_address: "Календарот повеќе нема да се презема од адресата, а неговите настани ќе бидат заменети со содржината на датотеката. Да се продолжи?",
        color_unsupported: "Серверот не ја поддржува оваа боја. Изберете друга боја или ажурирајте го серверот.",
        place: "Место",
        hide_failed: "Календарот не можеше да се скрие: {error}",
        close: "Затвори",
        settings: "Поставки",
        more_settings: "Повеќе поставки",
        server: "Сервер",
        server_url: "Адреса на серверот",
        server_url_tooltip: "Серверот CheckThat, на пр. http://server:16384",
        security_title: "Безбедност на врската",
        security_text: "За безбедноста на врската одговара операторот на серверот. Силно се препорачува CheckThat да се користи само во локална мрежа, преку безбеден тунел (VPN) или преку HTTPS.",
        token: "Токен за пристап",
        token_help: "Создајте го токенот на серверот со командата: checkthat token create <име на уредот>",
        look: "Изглед",
        language: "Јазик",
        language_system: "Јазикот на системот",
        background: "Позадински календари",
        opacity: "Непроѕирност на картичката (%)",
        start_at_login: "Стартувај при најава",
        shortcut: "Кратенка за додавање",
        shortcut_press: "Притиснете ја новата кратенка…",
        shortcut_taken: "Кратенката {shortcut} веќе се користи. Изберете друга.",
        quit: "Излез",
        version: "Верзија {version}",
        custom_time: "Друго време",
        form_label: "{label}:",
        plasma_description: "Отворени задачи од серверот CheckThat",
        start: "Почеток",
        end: "Крај",
        add: "Додај",
        remove_end: "Отстрани крај",
        end_before_start: "Крајот е пред почетокот",
        recognized: "Препознаено:",
        note: "Белешка",
        back: "Назад",
        undo: "Врати",
        sync: "Синхронизирај",
        syncing: "Се синхронизира…",
        synced: "Синхронизирано",
        title_calendar: "Календар",
        nothing_planned: "Нема планирани ставки",
        done_lower: "завршена",
        over: "помина",
        create_task: "Направи како задача",
        hide_calendar: "Скриј го календарот",
        times_more: "уште {n} пати",
        title: "Задачи",
        agenda: "Распоред",
        visibility: "Видливост",
        tab_named: "Картичка „{name}“",
        rangeOff: "Не прикажувај",
        rangeShort: "Денес и утре",
        rangeWeek: "Денес, утре и 7 дена",
        rangeMonth: "Денес и 30 дена",
        rangeAll: "Сите",
        calendars_shown: "Прикажани: {n} од {total}",
        no_calendars: "Нема календари",
        connect_calendar: "Поврзување надворешен календар",
        background_intro: "Настаните од надворешни календари (.ics) се прикажуваат заедно со вашите ставки и се само за читање. Календарите се чуваат на серверот и се достапни на сите уреди.",
        add_calendar: "Додај календар",
        edit_calendar: "Уреди календар",
        from_address: "Од адреса",
        from_file: "Од датотека",
        calendar_url: "Адреса на календарот (.ics)",
        calendar_url_hint: "Поддржани се и врски webcal://. Серверот го презема календарот веднаш, а потоа секој час.",
        pick_file: "Избери датотека .ics",
        file_hint: "Настаните се зачувуваат без промени. Подоцна може да се прикачи понова датотека во истиот календар.",
        name_from_calendar: "Од календарот",
        color_names: ["Тиркизна","Портокалова","Розова","Светлосина","Зелена","Црвена","Жолта","Сива","Сина","Виолетова","Лимета","Кафеава","Бордо","Лосос","Мента","Лаванда"],
        wallpaper_color: "Material You, боја {place} од {total}",
        sample_event: "Предавање по математика",
        upload_newer: "Понова датотека",
        refresh_now: "Освежи сега",
        delete_calendars: {"one":"Да се избрише {n} календар?","other":"Да се избришат {n} календари?"},
        delete_calendars_hint: "Настаните ќе бидат отстранети од сите уреди.",
        move_up: "Помести нагоре",
        move_down: "Помести надолу",
        show_calendar: "Прикажи {name}",
        uploaded_file: "Прикачена датотека",
        updated: "ажурирано {ago}",
        just_now: "штотуку",
        minutes_ago: "пред {n} мин",
        hours_ago: "пред {n} ч",
        today_lower: "денес",
        yesterday_lower: "вчера",
        retry_in_an_hour: "нов обид за еден час",
        needs_server: "Серверот не е достапен. Обидете се повторно кога врската ќе се воспостави.",
        calendar_error_invalid_url: "Неважечка адреса на календар",
        calendar_error_unreachable: "Адресата не одговара",
        calendar_error_http_status: "Адресата одговара со грешка",
        calendar_error_not_ical: "Ова не е календар .ics",
        calendar_error_too_large: "Календарот ја надминува дозволената големина",
        calendar_error_too_many_events: "Календарот го надминува дозволениот број настани",
        calendar_error_invalid_name: "Внесете име",
        calendar_error_name_taken: "Веќе постои календар со тоа име",
        calendar_error_other: "Дејството не успеа",
        after_interval: "",
        every_DAILY: {"one":"На секој","other":"На секои"},
        unit_DAILY: {"one":"ден","other":"дена"},
        every_WEEKLY: {"one":"На секоја","other":"На секои"},
        unit_WEEKLY: {"one":"недела","other":"недели"},
        every_MONTHLY: {"one":"На секој","other":"На секои"},
        unit_MONTHLY: {"one":"месец","other":"месеци"},
        every_YEARLY: {"one":"На секоја","other":"На секои"},
        unit_YEARLY: {"one":"година","other":"години"},
        weekdays: ["пон","вто","сре","чет","пет","саб","нед"],
        weekdays_long: ["понеделник","вторник","среда","четврток","петок","сабота","недела"],
        months: ["јануари","февруари","март","април","мај","јуни","јули","август","септември","октомври","ноември","декември"],
        months_of: ["јануари","февруари","март","април","мај","јуни","јули","август","септември","октомври","ноември","декември"],
        months_short: ["јан","фев","мар","апр","мај","јун","јул","авг","сеп","окт","ное","дек"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "Н{n}",
        plural: "mk",
        ordinal: "mk",
        ordinal_forms: {"one":"{n}-ви","two":"{n}-ри","many":"{n}-ми","other":"{n}-ти"},
        rec_today: ["денес","вечерва"],
        rec_tomorrow: ["утре"],
        rec_after_tomorrow: ["задутре"],
        rec_before: ["во","од","до","в"]
    },
    sq: {
        add_placeholder: "Shto një detyrë…",
        add_on: ["Shto një detyrë: e hënë, {d} {monthOf}…","Shto një detyrë: e martë, {d} {monthOf}…","Shto një detyrë: e mërkurë, {d} {monthOf}…","Shto një detyrë: e enjte, {d} {monthOf}…","Shto një detyrë: e premte, {d} {monthOf}…","Shto një detyrë: e shtunë, {d} {monthOf}…","Shto një detyrë: e diel, {d} {monthOf}…"],
        date: "Data",
        time: "Ora",
        reminder: "Kujtesë",
        needs_date: "zgjidhni fillimisht një datë",
        today: "Sot",
        tomorrow: "Nesër",
        no_date: "Pa datë",
        no_time: "Pa orë",
        other_time: "Orë tjetër",
        ok: "Në rregull",
        add_hint: "Enter e shton detyrën · Esc anulon",
        yesterday: "Dje",
        empty: "Asnjë detyrë e hapur",
        nothing_soon: "Asnjë detyrë për sot dhe nesër",
        offline: "Serveri nuk është i disponueshëm",
        waiting: "Ndryshime të padërguara: {n}",
        error: "Serveri u përgjigj me gabim: {error}",
        refused: "Serveri e refuzoi detyrën: {title}",
        not_configured: "Serveri nuk është konfiguruar",
        not_configured_help: "Shkruani adresën e serverit dhe token-in e hyrjes te cilësimet e widget-it.",
        configure: "Konfiguro…",
        mark_done: "Shëno si të kryer",
        undo_deleted: "U fshi: {title}",
        undo_next: "Data tjetër: {when}",
        until: "deri {when}",
        group_overdue: "Me vonesë",
        group_today: "Sot",
        group_tomorrow: "Nesër",
        group_week: "7 ditët e ardhshme",
        group_later: "Më vonë",
        group_nodate: "Pa datë",
        reminder_none: "Pa kujtesë",
        reminder_at: "Në fillim",
        reminder_minutes: "{n} min më parë",
        reminder_hour: "1 orë më parë",
        reminder_day: "1 ditë më parë",
        reminder_day0: "Po atë ditë në 9:00",
        reminder_day1: "Një ditë më parë në 9:00",
        reminder_day2: "2 ditë më parë në 9:00",
        title_countdowns: "Numërimet mbrapsht",
        add_countdown_placeholder: "Shto një numërim mbrapsht…",
        countdowns_empty: "Asnjë numërim mbrapsht",
        add_countdown: "Shto një numërim mbrapsht",
        edit_countdown: "Ndrysho numërimin mbrapsht",
        edit_task: "Ndrysho detyrën",
        add_task: "Shto një detyrë",
        name: "Titulli",
        birthday: "Ditëlindje",
        year_known: "Viti i njohur",
        give_year: "Përfshirja e vitit",
        reminders: "Kujtesat",
        countdown_reminders: "3 ditë më parë dhe po atë ditë",
        countdown_hint: "Enter shton · Esc anulon",
        pick_date: "Zgjidhni një datë",
        will_be: {"one":"mbush {n} vjet","other":"mbush {n} vjeç"},
        anniversary: {"one":"{n} vjeç","other":"{n} vjeç"},
        every_year: "çdo vit",
        days_0: "sot",
        days: {"one":"ditë","other":"ditë"},
        repeat: "Përsëritja",
        repeat_end: "Mbarimi i përsëritjes",
        repeat_until: "Në një datë",
        repeat_count: "Numri i përsëritjeve",
        repeat_never: "Asnjëherë",
        repeat_DAILY: "Çdo ditë",
        repeat_WEEKLY: "Çdo javë",
        repeat_MONTHLY: "Çdo muaj",
        repeat_YEARLY: "Çdo vit",
        repeat_every_DAILY: "Çdo {n} ditë",
        repeat_every_WEEKLY: "Çdo {n} javë",
        repeat_every_MONTHLY: {"one":"Çdo {n} muaj","other":"Çdo {n} muaj"},
        repeat_every_YEARLY: {"one":"Çdo {n} vit","other":"Çdo {n} vjet"},
        repeat_custom: "E personalizuar",
        delete: "Fshi",
        cancel: "Anulo",
        save: "Ruaj",
        reminder_other: "Tjetër (nga TickTick)",
        untitled: "pa titull",
        all_day: "gjithë ditën",
        read_only: "{calendar} · vetëm për lexim",
        color: "Ngjyra",
        calendars_hint: "Klikoni një kalendar për ta redaktuar, tërhiqeni për të ndryshuar renditjen. Renditja përcakton përparësinë e shfaqjes. Ndryshimet vlejnë në të gjitha pajisjet.",
        replace_address: "Kalendari nuk do të shkarkohet më nga adresa dhe ngjarjet e tij do të zëvendësohen me përmbajtjen e skedarit. Të vazhdohet?",
        color_unsupported: "Serveri nuk e mbështet këtë ngjyrë. Zgjidhni një ngjyrë tjetër ose përditësoni serverin.",
        place: "Vendi",
        hide_failed: "Kalendari nuk u fsheh dot: {error}",
        close: "Mbyll",
        settings: "Cilësimet",
        more_settings: "Më shumë cilësime",
        server: "Serveri",
        server_url: "Adresa e serverit",
        server_url_tooltip: "Serveri CheckThat, p.sh. http://server:16384",
        security_title: "Siguria e lidhjes",
        security_text: "Për sigurinë e lidhjes përgjigjet operatori i serverit. Rekomandohet fuqimisht përdorimi i CheckThat vetëm në një rrjet lokal, përmes një tuneli të sigurt (VPN) ose përmes HTTPS.",
        token: "Token-i i hyrjes",
        token_help: "Krijojeni token-in te serveri me komandën: checkthat token create <emri i pajisjes>",
        look: "Pamja",
        language: "Gjuha",
        language_system: "Gjuha e sistemit",
        background: "Kalendarët në sfond",
        opacity: "Patejdukshmëria e kartës (%)",
        start_at_login: "Nisja pas hyrjes në sistem",
        shortcut: "Shkurtore për të shtuar",
        shortcut_press: "Shtypni shkurtoren e re…",
        shortcut_taken: "Shkurtorja {shortcut} përdoret tashmë. Zgjidhni një tjetër.",
        quit: "Dil",
        version: "Versioni {version}",
        custom_time: "Orë tjetër",
        form_label: "{label}:",
        plasma_description: "Detyrat e hapura nga serveri CheckThat",
        start: "Fillimi",
        end: "Mbarimi",
        add: "Shto",
        remove_end: "Hiq mbarimin",
        end_before_start: "Mbarimi është para fillimit",
        recognized: "U njoh:",
        note: "Shënim",
        back: "Prapa",
        undo: "Zhbëj",
        sync: "Sinkronizo",
        syncing: "Po sinkronizohet…",
        synced: "Sinkronizuar",
        title_calendar: "Kalendari",
        nothing_planned: "Asgjë e planifikuar",
        done_lower: "e kryer",
        over: "përfundoi",
        create_task: "Krijo si detyrë",
        hide_calendar: "Fshih kalendarin",
        times_more: "edhe {n} herë",
        title: "Detyrat",
        agenda: "Axhenda",
        visibility: "Dukshmëria",
        tab_named: "Skeda «{name}»",
        rangeOff: "Mos shfaq",
        rangeShort: "Sot dhe nesër",
        rangeWeek: "Sot, nesër dhe 7 ditë",
        rangeMonth: "Sot dhe 30 ditë",
        rangeAll: "Të gjitha",
        calendars_shown: "Shfaqen: {n} nga {total}",
        no_calendars: "Asnjë kalendar",
        connect_calendar: "Lidhja e një kalendari të jashtëm",
        background_intro: "Ngjarjet nga kalendarët e jashtëm (.ics) shfaqen bashkë me elementet tuaja dhe janë vetëm për lexim. Kalendarët ruhen në server dhe janë të disponueshëm në të gjitha pajisjet.",
        add_calendar: "Shto kalendar",
        edit_calendar: "Ndrysho kalendarin",
        from_address: "Nga një adresë",
        from_file: "Nga një skedar",
        calendar_url: "Adresa e kalendarit (.ics)",
        calendar_url_hint: "Mbështeten edhe lidhjet webcal://. Serveri e shkarkon kalendarin menjëherë dhe pastaj çdo orë.",
        pick_file: "Zgjidh një skedar .ics",
        file_hint: "Ngjarjet ruhen pa ndryshime. Më vonë mund të ngarkohet një skedar më i ri në të njëjtin kalendar.",
        name_from_calendar: "Nga kalendari",
        color_names: ["Bruz","Portokalli","Rozë","Blu e çelët","Jeshile","E kuqe","E verdhë","Gri","Blu","Vjollcë","Lime","Kafe","Bordo","Salmon","Mente","Livando"],
        wallpaper_color: "Material You, ngjyra {place} nga {total}",
        sample_event: "Leksion matematike",
        upload_newer: "Skedar më i ri",
        refresh_now: "Rifresko tani",
        delete_calendars: {"one":"Të fshihet {n} kalendar?","other":"Të fshihen {n} kalendarë?"},
        delete_calendars_hint: "Ngjarjet do të hiqen nga të gjitha pajisjet.",
        move_up: "Lëviz lart",
        move_down: "Lëviz poshtë",
        show_calendar: "Shfaq {name}",
        uploaded_file: "Skedar i ngarkuar",
        updated: "përditësuar {ago}",
        just_now: "tani",
        minutes_ago: "para {n} min",
        hours_ago: "para {n} orësh",
        today_lower: "sot",
        yesterday_lower: "dje",
        retry_in_an_hour: "provë e re pas një ore",
        needs_server: "Serveri nuk është i disponueshëm. Provoni përsëri pasi të rivendoset lidhja.",
        calendar_error_invalid_url: "Adresë kalendari e pavlefshme",
        calendar_error_unreachable: "Adresa nuk përgjigjet",
        calendar_error_http_status: "Adresa përgjigjet me gabim",
        calendar_error_not_ical: "Nuk është kalendar .ics",
        calendar_error_too_large: "Kalendari e tejkalon madhësinë e lejuar",
        calendar_error_too_many_events: "Kalendari e tejkalon numrin e lejuar të ngjarjeve",
        calendar_error_invalid_name: "Shkruani një emër",
        calendar_error_name_taken: "Ka tashmë një kalendar me këtë emër",
        calendar_error_other: "Veprimi dështoi",
        after_interval: "",
        every_DAILY: "Çdo",
        unit_DAILY: "ditë",
        every_WEEKLY: "Çdo",
        unit_WEEKLY: "javë",
        every_MONTHLY: "Çdo",
        unit_MONTHLY: "muaj",
        every_YEARLY: "Çdo",
        unit_YEARLY: {"one":"vit","other":"vjet"},
        weekdays: ["Hën","Mar","Mër","Enj","Pre","Sht","Die"],
        weekdays_long: ["e hënë","e martë","e mërkurë","e enjte","e premte","e shtunë","e diel"],
        months: ["janar","shkurt","mars","prill","maj","qershor","korrik","gusht","shtator","tetor","nëntor","dhjetor"],
        months_of: ["janar","shkurt","mars","prill","maj","qershor","korrik","gusht","shtator","tetor","nëntor","dhjetor"],
        months_short: ["jan","shk","mar","pri","maj","qer","korr","gush","sht","tet","nën","dhj"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "J{n}",
        plural: "one",
        ordinal: "sq",
        ordinal_forms: {"one":"{n}-rë","many":"{n}-t","other":"{n}-të"},
        rec_today: ["sot","sonte"],
        rec_tomorrow: ["nesër","neser"],
        rec_after_tomorrow: ["pasnesër","pasneser"],
        rec_before: ["në","nga","deri në","deri"]
    },
    uk: {
        add_placeholder: "Додати завдання…",
        add_on: ["Додати на понеділок, {d} {monthOf}…","Додати на вівторок, {d} {monthOf}…","Додати на середу, {d} {monthOf}…","Додати на четвер, {d} {monthOf}…","Додати на пʼятницю, {d} {monthOf}…","Додати на суботу, {d} {monthOf}…","Додати на неділю, {d} {monthOf}…"],
        date: "Дата",
        time: "Час",
        reminder: "Нагадування",
        needs_date: "спершу виберіть дату",
        today: "Сьогодні",
        tomorrow: "Завтра",
        no_date: "Без дати",
        no_time: "Без часу",
        other_time: "Інший час",
        ok: "OK",
        add_hint: "Enter додає завдання · Esc скасовує",
        yesterday: "Учора",
        empty: "Немає відкритих завдань",
        nothing_soon: "Немає завдань на сьогодні й завтра",
        offline: "Сервер недоступний",
        waiting: "Ненадіслані зміни: {n}",
        error: "Сервер відповів помилкою: {error}",
        refused: "Сервер відхилив завдання: {title}",
        not_configured: "Сервер не налаштовано",
        not_configured_help: "Укажіть адресу сервера й токен доступу в налаштуваннях віджета.",
        configure: "Налаштувати…",
        mark_done: "Позначити як виконане",
        undo_deleted: "Видалено: {title}",
        undo_next: "Наступна дата: {when}",
        until: "до {when}",
        group_overdue: "Прострочені",
        group_today: "Сьогодні",
        group_tomorrow: "Завтра",
        group_week: "Наступні 7 днів",
        group_later: "Пізніше",
        group_nodate: "Без дати",
        reminder_none: "Без нагадування",
        reminder_at: "На початку",
        reminder_minutes: "За {n} хв",
        reminder_hour: "За 1 год",
        reminder_day: "За 1 день",
        reminder_day0: "Того ж дня о 9:00",
        reminder_day1: "Напередодні о 9:00",
        reminder_day2: "За 2 дні о 9:00",
        title_countdowns: "Зворотні відліки",
        add_countdown_placeholder: "Додати зворотний відлік…",
        countdowns_empty: "Немає зворотних відліків",
        add_countdown: "Додати зворотний відлік",
        edit_countdown: "Змінити зворотний відлік",
        edit_task: "Змінити завдання",
        add_task: "Додати завдання",
        name: "Назва",
        birthday: "День народження",
        year_known: "Рік відомий",
        give_year: "Вказати рік",
        reminders: "Нагадування",
        countdown_reminders: "За 3 дні й того ж дня",
        countdown_hint: "Enter додає · Esc скасовує",
        pick_date: "Виберіть дату",
        will_be: {"one":"виповниться {n} рік","few":"виповниться {n} роки","many":"виповниться {n} років"},
        anniversary: {"one":"{n} рік","few":"{n} роки","many":"{n} років"},
        every_year: "щороку",
        days_0: "сьогодні",
        days: {"one":"день","few":"дні","many":"днів"},
        repeat: "Повторення",
        repeat_end: "Кінець повторення",
        repeat_until: "До дати",
        repeat_count: "Кількість повторень",
        repeat_never: "Ніколи",
        repeat_DAILY: "Щодня",
        repeat_WEEKLY: "Щотижня",
        repeat_MONTHLY: "Щомісяця",
        repeat_YEARLY: "Щороку",
        repeat_every_DAILY: {"one":"Кожен {n} день","few":"Кожні {n} дні","many":"Кожні {n} днів"},
        repeat_every_WEEKLY: {"one":"Кожен {n} тиждень","few":"Кожні {n} тижні","many":"Кожні {n} тижнів"},
        repeat_every_MONTHLY: {"one":"Кожен {n} місяць","few":"Кожні {n} місяці","many":"Кожні {n} місяців"},
        repeat_every_YEARLY: {"one":"Кожен {n} рік","few":"Кожні {n} роки","many":"Кожні {n} років"},
        repeat_custom: "Власне",
        delete: "Видалити",
        cancel: "Скасувати",
        save: "Зберегти",
        reminder_other: "Інше (з TickTick)",
        untitled: "без назви",
        all_day: "весь день",
        read_only: "{calendar} · лише читання",
        color: "Колір",
        calendars_hint: "Клацніть календар, щоб змінити його, перетягніть, щоб змінити порядок. Порядок визначає пріоритет показу. Зміни діють на всіх пристроях.",
        replace_address: "Календар більше не завантажуватиметься з адреси, а його події буде замінено вмістом файлу. Продовжити?",
        color_unsupported: "Сервер не підтримує цей колір. Виберіть інший колір або оновіть сервер.",
        place: "Місце",
        hide_failed: "Не вдалося приховати календар: {error}",
        close: "Закрити",
        settings: "Налаштування",
        more_settings: "Інші налаштування",
        server: "Сервер",
        server_url: "Адреса сервера",
        server_url_tooltip: "Сервер CheckThat, напр. http://server:16384",
        security_title: "Безпека з’єднання",
        security_text: "За безпеку з’єднання відповідає оператор сервера. Наполегливо рекомендується використовувати CheckThat лише в локальній мережі, через захищений тунель (VPN) або через HTTPS.",
        token: "Токен доступу",
        token_help: "Створіть токен на сервері командою: checkthat token create <назва пристрою>",
        look: "Вигляд",
        language: "Мова",
        language_system: "Мова системи",
        background: "Фонові календарі",
        opacity: "Непрозорість картки (%)",
        start_at_login: "Запускати після входу",
        shortcut: "Комбінація клавіш для додавання",
        shortcut_press: "Натисніть нову комбінацію…",
        shortcut_taken: "Комбінація {shortcut} уже використовується. Виберіть іншу.",
        quit: "Вийти",
        version: "Версія {version}",
        custom_time: "Інший час",
        form_label: "{label}:",
        plasma_description: "Відкриті завдання із сервера CheckThat",
        start: "Початок",
        end: "Кінець",
        add: "Додати",
        remove_end: "Прибрати кінець",
        end_before_start: "Кінець раніше за початок",
        recognized: "Розпізнано:",
        note: "Нотатка",
        back: "Назад",
        undo: "Скасувати",
        sync: "Синхронізувати",
        syncing: "Синхронізація…",
        synced: "Синхронізовано",
        title_calendar: "Календар",
        nothing_planned: "Нічого не заплановано",
        done_lower: "виконано",
        over: "минуло",
        create_task: "Створити як завдання",
        hide_calendar: "Приховати календар",
        times_more: {"one":"ще {n} раз","few":"ще {n} рази","many":"ще {n} разів"},
        title: "Завдання",
        agenda: "Розклад",
        visibility: "Видимість",
        tab_named: "Вкладка «{name}»",
        rangeOff: "Не показувати",
        rangeShort: "Сьогодні й завтра",
        rangeWeek: "Сьогодні, завтра і 7 днів",
        rangeMonth: "Сьогодні й 30 днів",
        rangeAll: "Усі",
        calendars_shown: "Показано: {n} з {total}",
        no_calendars: "Немає календарів",
        connect_calendar: "Підключення зовнішнього календаря",
        background_intro: "Події із зовнішніх календарів (.ics) показуються разом із вашими записами й доступні лише для перегляду. Календарі зберігаються на сервері та доступні на всіх пристроях.",
        add_calendar: "Додати календар",
        edit_calendar: "Змінити календар",
        from_address: "З адреси",
        from_file: "З файлу",
        calendar_url: "Адреса календаря (.ics)",
        calendar_url_hint: "Також підтримуються посилання webcal://. Сервер завантажує календар одразу, а потім щогодини.",
        pick_file: "Вибрати файл .ics",
        file_hint: "Події зберігаються як є. Пізніше до того самого календаря можна завантажити новіший файл.",
        name_from_calendar: "З календаря",
        color_names: ["Бірюзовий","Помаранчевий","Рожевий","Блакитний","Зелений","Червоний","Жовтий","Сірий","Синій","Фіолетовий","Лаймовий","Коричневий","Бордовий","Лососевий","М’ятний","Лавандовий"],
        wallpaper_color: "Material You, колір {place} з {total}",
        sample_event: "Лекція з математики",
        upload_newer: "Новіший файл",
        refresh_now: "Оновити зараз",
        delete_calendars: {"one":"Видалити {n} календар?","few":"Видалити {n} календарі?","many":"Видалити {n} календарів?"},
        delete_calendars_hint: "Події буде видалено з усіх пристроїв.",
        move_up: "Перемістити вище",
        move_down: "Перемістити нижче",
        show_calendar: "Показувати «{name}»",
        uploaded_file: "Завантажений файл",
        updated: "оновлено {ago}",
        just_now: "щойно",
        minutes_ago: "{n} хв тому",
        hours_ago: "{n} год тому",
        today_lower: "сьогодні",
        yesterday_lower: "учора",
        retry_in_an_hour: "повтор за годину",
        needs_server: "Сервер недоступний. Повторіть спробу після відновлення зʼєднання.",
        calendar_error_invalid_url: "Недійсна адреса календаря",
        calendar_error_unreachable: "Адреса не відповідає",
        calendar_error_http_status: "Адреса відповідає помилкою",
        calendar_error_not_ical: "Це не календар .ics",
        calendar_error_too_large: "Календар перевищує дозволений розмір",
        calendar_error_too_many_events: "Календар перевищує дозволену кількість подій",
        calendar_error_invalid_name: "Введіть назву",
        calendar_error_name_taken: "Календар із такою назвою вже є",
        calendar_error_other: "Не вдалося виконати операцію",
        after_interval: "",
        every_DAILY: {"one":"Кожен","few":"Кожні","many":"Кожні"},
        unit_DAILY: {"one":"день","few":"дні","many":"днів"},
        every_WEEKLY: {"one":"Кожен","few":"Кожні","many":"Кожні"},
        unit_WEEKLY: {"one":"тиждень","few":"тижні","many":"тижнів"},
        every_MONTHLY: {"one":"Кожен","few":"Кожні","many":"Кожні"},
        unit_MONTHLY: {"one":"місяць","few":"місяці","many":"місяців"},
        every_YEARLY: {"one":"Кожен","few":"Кожні","many":"Кожні"},
        unit_YEARLY: {"one":"рік","few":"роки","many":"років"},
        weekdays: ["пн","вт","ср","чт","пт","сб","нд"],
        weekdays_long: ["понеділок","вівторок","середа","четвер","пʼятниця","субота","неділя"],
        months: ["січень","лютий","березень","квітень","травень","червень","липень","серпень","вересень","жовтень","листопад","грудень"],
        months_of: ["січня","лютого","березня","квітня","травня","червня","липня","серпня","вересня","жовтня","листопада","грудня"],
        months_short: ["січ","лют","бер","квіт","трав","черв","лип","серп","вер","жовт","лист","груд"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "Т{n}",
        plural: "ru",
        ordinal: "uk",
        ordinal_forms: {"few":"{n}-й","other":"{n}-й"},
        rec_today: ["сьогодні","сьогодні ввечері","увечері"],
        rec_tomorrow: ["завтра"],
        rec_after_tomorrow: ["післязавтра"],
        rec_before: ["о","об","з","до","на"]
    },
    ru: {
        add_placeholder: "Добавить задачу…",
        add_on: ["Добавить на понедельник, {d} {monthOf}…","Добавить на вторник, {d} {monthOf}…","Добавить на среду, {d} {monthOf}…","Добавить на четверг, {d} {monthOf}…","Добавить на пятницу, {d} {monthOf}…","Добавить на субботу, {d} {monthOf}…","Добавить на воскресенье, {d} {monthOf}…"],
        date: "Дата",
        time: "Время",
        reminder: "Напоминание",
        needs_date: "сначала выберите дату",
        today: "Сегодня",
        tomorrow: "Завтра",
        no_date: "Без даты",
        no_time: "Без времени",
        other_time: "Другое время",
        ok: "ОК",
        add_hint: "Enter добавляет задачу · Esc отменяет",
        yesterday: "Вчера",
        empty: "Нет открытых задач",
        nothing_soon: "Нет задач на сегодня и завтра",
        offline: "Сервер недоступен",
        waiting: "Неотправленные изменения: {n}",
        error: "Сервер ответил ошибкой: {error}",
        refused: "Сервер отклонил задачу: {title}",
        not_configured: "Сервер не настроен",
        not_configured_help: "Укажите адрес сервера и токен доступа в настройках виджета.",
        configure: "Настроить…",
        mark_done: "Отметить как выполненную",
        undo_deleted: "Удалено: {title}",
        undo_next: "Следующая дата: {when}",
        until: "до {when}",
        group_overdue: "Просрочено",
        group_today: "Сегодня",
        group_tomorrow: "Завтра",
        group_week: "Следующие 7 дней",
        group_later: "Позже",
        group_nodate: "Без даты",
        reminder_none: "Без напоминания",
        reminder_at: "В начале",
        reminder_minutes: "За {n} мин",
        reminder_hour: "За 1 ч",
        reminder_day: "За 1 день",
        reminder_day0: "В тот же день в 9:00",
        reminder_day1: "Накануне в 9:00",
        reminder_day2: "За 2 дня в 9:00",
        title_countdowns: "Обратные отсчёты",
        add_countdown_placeholder: "Добавить обратный отсчёт…",
        countdowns_empty: "Нет обратных отсчётов",
        add_countdown: "Добавить обратный отсчёт",
        edit_countdown: "Изменить обратный отсчёт",
        edit_task: "Изменить задачу",
        add_task: "Добавить задачу",
        name: "Название",
        birthday: "День рождения",
        year_known: "Год известен",
        give_year: "Указать год",
        reminders: "Напоминания",
        countdown_reminders: "За 3 дня и в тот же день",
        countdown_hint: "Enter добавляет · Esc отменяет",
        pick_date: "Выберите дату",
        will_be: {"one":"исполнится {n} год","few":"исполнится {n} года","many":"исполнится {n} лет"},
        anniversary: {"one":"{n} год","few":"{n} года","many":"{n} лет"},
        every_year: "каждый год",
        days_0: "сегодня",
        days: {"one":"день","few":"дня","many":"дней"},
        repeat: "Повтор",
        repeat_end: "Конец повтора",
        repeat_until: "В указанную дату",
        repeat_count: "Количество повторов",
        repeat_never: "Никогда",
        repeat_DAILY: "Ежедневно",
        repeat_WEEKLY: "Еженедельно",
        repeat_MONTHLY: "Ежемесячно",
        repeat_YEARLY: "Ежегодно",
        repeat_every_DAILY: {"one":"Каждый {n} день","few":"Каждые {n} дня","many":"Каждые {n} дней"},
        repeat_every_WEEKLY: {"one":"Каждую {n} неделю","few":"Каждые {n} недели","many":"Каждые {n} недель"},
        repeat_every_MONTHLY: {"one":"Каждый {n} месяц","few":"Каждые {n} месяца","many":"Каждые {n} месяцев"},
        repeat_every_YEARLY: {"one":"Каждый {n} год","few":"Каждые {n} года","many":"Каждые {n} лет"},
        repeat_custom: "Особый",
        delete: "Удалить",
        cancel: "Отмена",
        save: "Сохранить",
        reminder_other: "Другое (из TickTick)",
        untitled: "без названия",
        all_day: "весь день",
        read_only: "{calendar} · только чтение",
        color: "Цвет",
        calendars_hint: "Нажмите на календарь, чтобы изменить его, перетащите, чтобы изменить порядок. Порядок определяет приоритет показа. Изменения действуют на всех устройствах.",
        replace_address: "Календарь больше не будет загружаться по адресу, а его события будут заменены содержимым файла. Продолжить?",
        color_unsupported: "Сервер не поддерживает этот цвет. Выберите другой цвет или обновите сервер.",
        place: "Место",
        hide_failed: "Не удалось скрыть календарь: {error}",
        close: "Закрыть",
        settings: "Настройки",
        more_settings: "Другие настройки",
        server: "Сервер",
        server_url: "Адрес сервера",
        server_url_tooltip: "Сервер CheckThat, например http://server:16384",
        security_title: "Безопасность соединения",
        security_text: "За безопасность соединения отвечает оператор сервера. Настоятельно рекомендуется использовать CheckThat только в локальной сети, через защищённый туннель (VPN) или по HTTPS.",
        token: "Токен доступа",
        token_help: "Создайте токен на сервере командой: checkthat token create <имя устройства>",
        look: "Внешний вид",
        language: "Язык",
        language_system: "Язык системы",
        background: "Фоновые календари",
        opacity: "Непрозрачность карточки (%)",
        start_at_login: "Запускать при входе в систему",
        shortcut: "Сочетание клавиш для добавления",
        shortcut_press: "Нажмите новое сочетание…",
        shortcut_taken: "Сочетание {shortcut} уже используется. Выберите другое.",
        quit: "Выйти",
        version: "Версия {version}",
        custom_time: "Другое время",
        form_label: "{label}:",
        plasma_description: "Открытые задачи с сервера CheckThat",
        start: "Начало",
        end: "Конец",
        add: "Добавить",
        remove_end: "Убрать конец",
        end_before_start: "Конец раньше начала",
        recognized: "Распознано:",
        note: "Заметка",
        back: "Назад",
        undo: "Отменить",
        sync: "Синхронизировать",
        syncing: "Синхронизация…",
        synced: "Синхронизировано",
        title_calendar: "Календарь",
        nothing_planned: "Ничего не запланировано",
        done_lower: "выполнено",
        over: "прошло",
        create_task: "Создать как задачу",
        hide_calendar: "Скрыть календарь",
        times_more: {"one":"ещё {n} раз","few":"ещё {n} раза","many":"ещё {n} раз"},
        title: "Задачи",
        agenda: "Повестка",
        visibility: "Видимость",
        tab_named: "Вкладка «{name}»",
        rangeOff: "Не показывать",
        rangeShort: "Сегодня и завтра",
        rangeWeek: "Сегодня, завтра и 7 дней",
        rangeMonth: "Сегодня и 30 дней",
        rangeAll: "Все",
        calendars_shown: "Показано: {n} из {total}",
        no_calendars: "Нет календарей",
        connect_calendar: "Подключение внешнего календаря",
        background_intro: "События из внешних календарей (.ics) показываются вместе с вашими записями и доступны только для просмотра. Календари хранятся на сервере и доступны на всех устройствах.",
        add_calendar: "Добавить календарь",
        edit_calendar: "Изменить календарь",
        from_address: "По адресу",
        from_file: "Из файла",
        calendar_url: "Адрес календаря (.ics)",
        calendar_url_hint: "Также поддерживаются ссылки webcal://. Сервер загружает календарь сразу, а затем каждый час.",
        pick_file: "Выбрать файл .ics",
        file_hint: "События сохраняются как есть. Позже в тот же календарь можно загрузить более новый файл.",
        name_from_calendar: "Из календаря",
        color_names: ["Бирюзовый","Оранжевый","Розовый","Голубой","Зелёный","Красный","Жёлтый","Серый","Синий","Фиолетовый","Лаймовый","Коричневый","Бордовый","Лососевый","Мятный","Лавандовый"],
        wallpaper_color: "Material You, цвет {place} из {total}",
        sample_event: "Лекция по математике",
        upload_newer: "Новый файл",
        refresh_now: "Обновить сейчас",
        delete_calendars: {"one":"Удалить {n} календарь?","few":"Удалить {n} календаря?","many":"Удалить {n} календарей?"},
        delete_calendars_hint: "События будут удалены со всех устройств.",
        move_up: "Переместить выше",
        move_down: "Переместить ниже",
        show_calendar: "Показывать «{name}»",
        uploaded_file: "Загруженный файл",
        updated: "обновлено {ago}",
        just_now: "только что",
        minutes_ago: "{n} мин назад",
        hours_ago: "{n} ч назад",
        today_lower: "сегодня",
        yesterday_lower: "вчера",
        retry_in_an_hour: "повтор через час",
        needs_server: "Сервер недоступен. Повторите попытку после восстановления соединения.",
        calendar_error_invalid_url: "Недопустимый адрес календаря",
        calendar_error_unreachable: "Адрес не отвечает",
        calendar_error_http_status: "Адрес отвечает ошибкой",
        calendar_error_not_ical: "Это не календарь .ics",
        calendar_error_too_large: "Календарь превышает допустимый размер",
        calendar_error_too_many_events: "Календарь превышает допустимое число событий",
        calendar_error_invalid_name: "Введите название",
        calendar_error_name_taken: "Календарь с таким названием уже есть",
        calendar_error_other: "Не удалось выполнить операцию",
        after_interval: "",
        every_DAILY: {"one":"Каждый","few":"Каждые","many":"Каждые"},
        unit_DAILY: {"one":"день","few":"дня","many":"дней"},
        every_WEEKLY: {"one":"Каждую","few":"Каждые","many":"Каждые"},
        unit_WEEKLY: {"one":"неделю","few":"недели","many":"недель"},
        every_MONTHLY: {"one":"Каждый","few":"Каждые","many":"Каждые"},
        unit_MONTHLY: {"one":"месяц","few":"месяца","many":"месяцев"},
        every_YEARLY: {"one":"Каждый","few":"Каждые","many":"Каждые"},
        unit_YEARLY: {"one":"год","few":"года","many":"лет"},
        weekdays: ["пн","вт","ср","чт","пт","сб","вс"],
        weekdays_long: ["понедельник","вторник","среда","четверг","пятница","суббота","воскресенье"],
        months: ["январь","февраль","март","апрель","май","июнь","июль","август","сентябрь","октябрь","ноябрь","декабрь"],
        months_of: ["января","февраля","марта","апреля","мая","июня","июля","августа","сентября","октября","ноября","декабря"],
        months_short: ["янв","фев","мар","апр","мая","июн","июл","авг","сен","окт","ноя","дек"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "Н{n}",
        plural: "ru",
        ordinal: "none",
        ordinal_forms: {"other":"{n}-й"},
        rec_today: ["сегодня","сегодня вечером"],
        rec_tomorrow: ["завтра"],
        rec_after_tomorrow: ["послезавтра"],
        rec_before: ["в","во","с","до","к"]
    },
    be: {
        add_placeholder: "Дадаць задачу…",
        add_on: ["Дадаць на панядзелак, {d} {monthOf}…","Дадаць на аўторак, {d} {monthOf}…","Дадаць на сераду, {d} {monthOf}…","Дадаць на чацвер, {d} {monthOf}…","Дадаць на пятніцу, {d} {monthOf}…","Дадаць на суботу, {d} {monthOf}…","Дадаць на нядзелю, {d} {monthOf}…"],
        date: "Дата",
        time: "Час",
        reminder: "Напамін",
        needs_date: "спачатку выберыце дату",
        today: "Сёння",
        tomorrow: "Заўтра",
        no_date: "Без даты",
        no_time: "Без часу",
        other_time: "Іншы час",
        ok: "OK",
        add_hint: "Enter дадае задачу · Esc скасоўвае",
        yesterday: "Учора",
        empty: "Няма адкрытых задач",
        nothing_soon: "Няма задач на сёння і заўтра",
        offline: "Сервер недаступны",
        waiting: "Неадпраўленыя змены: {n}",
        error: "Сервер адказаў памылкай: {error}",
        refused: "Сервер адхіліў задачу: {title}",
        not_configured: "Сервер не наладжаны",
        not_configured_help: "Укажыце адрас сервера і токен доступу ў наладах віджэта.",
        configure: "Наладзіць…",
        mark_done: "Адзначыць як выкананую",
        undo_deleted: "Выдалена: {title}",
        undo_next: "Наступная дата: {when}",
        until: "да {when}",
        group_overdue: "Пратэрмінаваныя",
        group_today: "Сёння",
        group_tomorrow: "Заўтра",
        group_week: "Наступныя 7 дзён",
        group_later: "Пазней",
        group_nodate: "Без даты",
        reminder_none: "Без напаміну",
        reminder_at: "У пачатку",
        reminder_minutes: "За {n} хв",
        reminder_hour: "За 1 гадз",
        reminder_day: "За 1 дзень",
        reminder_day0: "У той жа дзень у 9:00",
        reminder_day1: "Напярэдадні ў 9:00",
        reminder_day2: "За 2 дні ў 9:00",
        title_countdowns: "Адваротныя адлікі",
        add_countdown_placeholder: "Дадаць адваротны адлік…",
        countdowns_empty: "Няма адваротных адлікаў",
        add_countdown: "Дадаць адваротны адлік",
        edit_countdown: "Змяніць адваротны адлік",
        edit_task: "Змяніць задачу",
        add_task: "Дадаць задачу",
        name: "Назва",
        birthday: "Дзень нараджэння",
        year_known: "Год вядомы",
        give_year: "Указаць год",
        reminders: "Напаміны",
        countdown_reminders: "За 3 дні і ў той жа дзень",
        countdown_hint: "Enter дадае · Esc скасоўвае",
        pick_date: "Выберыце дату",
        will_be: {"one":"споўніцца {n} год","few":"споўніцца {n} гады","many":"споўніцца {n} гадоў"},
        anniversary: {"one":"{n} год","few":"{n} гады","many":"{n} гадоў"},
        every_year: "штогод",
        days_0: "сёння",
        days: {"one":"дзень","few":"дні","many":"дзён"},
        repeat: "Паўтор",
        repeat_end: "Канец паўтору",
        repeat_until: "Да даты",
        repeat_count: "Колькасць паўтораў",
        repeat_never: "Ніколі",
        repeat_DAILY: "Штодня",
        repeat_WEEKLY: "Штотыдзень",
        repeat_MONTHLY: "Штомесяц",
        repeat_YEARLY: "Штогод",
        repeat_every_DAILY: {"one":"Кожны {n} дзень","few":"Кожныя {n} дні","many":"Кожныя {n} дзён"},
        repeat_every_WEEKLY: {"one":"Кожны {n} тыдзень","few":"Кожныя {n} тыдні","many":"Кожныя {n} тыдняў"},
        repeat_every_MONTHLY: {"one":"Кожны {n} месяц","few":"Кожныя {n} месяцы","many":"Кожныя {n} месяцаў"},
        repeat_every_YEARLY: {"one":"Кожны {n} год","few":"Кожныя {n} гады","many":"Кожныя {n} гадоў"},
        repeat_custom: "Асаблівы",
        delete: "Выдаліць",
        cancel: "Скасаваць",
        save: "Захаваць",
        reminder_other: "Іншы (з TickTick)",
        untitled: "без назвы",
        all_day: "увесь дзень",
        read_only: "{calendar} · толькі чытанне",
        color: "Колер",
        calendars_hint: "Націсніце на каляндар, каб змяніць яго, перацягніце, каб змяніць парадак. Парадак вызначае прыярытэт паказу. Змены дзейнічаюць на ўсіх прыладах.",
        replace_address: "Каляндар больш не будзе спампоўвацца з адраса, а яго падзеі будуць заменены змесцівам файла. Працягнуць?",
        color_unsupported: "Сервер не падтрымлівае гэты колер. Выберыце іншы колер або абнавіце сервер.",
        place: "Месца",
        hide_failed: "Не ўдалося схаваць каляндар: {error}",
        close: "Закрыць",
        settings: "Налады",
        more_settings: "Іншыя налады",
        server: "Сервер",
        server_url: "Адрас сервера",
        server_url_tooltip: "Сервер CheckThat, напрыклад http://server:16384",
        security_title: "Бяспека злучэння",
        security_text: "За бяспеку злучэння адказвае аператар сервера. Настойліва рэкамендуецца выкарыстоўваць CheckThat толькі ў лакальнай сетцы, праз абаронены тунэль (VPN) або праз HTTPS.",
        token: "Токен доступу",
        token_help: "Стварыце токен на серверы камандай: checkthat token create <назва прылады>",
        look: "Выгляд",
        language: "Мова",
        language_system: "Мова сістэмы",
        background: "Фонавыя календары",
        opacity: "Непразрыстасць карткі (%)",
        start_at_login: "Запускаць пры ўваходзе",
        shortcut: "Спалучэнне клавіш для дадавання",
        shortcut_press: "Націсніце новае спалучэнне…",
        shortcut_taken: "Спалучэнне {shortcut} ужо выкарыстоўваецца. Выберыце іншае.",
        quit: "Выйсці",
        version: "Версія {version}",
        custom_time: "Іншы час",
        form_label: "{label}:",
        plasma_description: "Адкрытыя задачы з сервера CheckThat",
        start: "Пачатак",
        end: "Канец",
        add: "Дадаць",
        remove_end: "Прыбраць канец",
        end_before_start: "Канец раней за пачатак",
        recognized: "Распазнана:",
        note: "Нататка",
        back: "Назад",
        undo: "Адрабіць",
        sync: "Сінхранізаваць",
        syncing: "Сінхранізацыя…",
        synced: "Сінхранізавана",
        title_calendar: "Каляндар",
        nothing_planned: "Нічога не запланавана",
        done_lower: "выканана",
        over: "мінула",
        create_task: "Стварыць як задачу",
        hide_calendar: "Схаваць каляндар",
        times_more: {"one":"яшчэ {n} раз","few":"яшчэ {n} разы","many":"яшчэ {n} разоў"},
        title: "Задачы",
        agenda: "Парадак дня",
        visibility: "Бачнасць",
        tab_named: "Укладка «{name}»",
        rangeOff: "Не паказваць",
        rangeShort: "Сёння і заўтра",
        rangeWeek: "Сёння, заўтра і 7 дзён",
        rangeMonth: "Сёння і 30 дзён",
        rangeAll: "Усё",
        calendars_shown: "Паказана: {n} з {total}",
        no_calendars: "Няма календароў",
        connect_calendar: "Падключэнне вонкавага календара",
        background_intro: "Падзеі са знешніх календароў (.ics) паказваюцца разам з вашымі запісамі і даступныя толькі для прагляду. Календары захоўваюцца на серверы і даступныя на ўсіх прыладах.",
        add_calendar: "Дадаць каляндар",
        edit_calendar: "Змяніць каляндар",
        from_address: "З адраса",
        from_file: "З файла",
        calendar_url: "Адрас календара (.ics)",
        calendar_url_hint: "Таксама падтрымліваюцца спасылкі webcal://. Сервер спампоўвае каляндар адразу, а потым штогадзіну.",
        pick_file: "Выбраць файл .ics",
        file_hint: "Падзеі захоўваюцца як ёсць. Пазней у той самы каляндар можна загрузіць навейшы файл.",
        name_from_calendar: "З календара",
        color_names: ["Бірузовы","Аранжавы","Ружовы","Блакітны","Зялёны","Чырвоны","Жоўты","Шэры","Сіні","Фіялетавы","Лаймавы","Карычневы","Бардовы","Ласасёвы","Мятны","Лавандавы"],
        wallpaper_color: "Material You, колер {place} з {total}",
        sample_event: "Лекцыя па матэматыцы",
        upload_newer: "Навейшы файл",
        refresh_now: "Абнавіць зараз",
        delete_calendars: {"one":"Выдаліць {n} каляндар?","few":"Выдаліць {n} календары?","many":"Выдаліць {n} календароў?"},
        delete_calendars_hint: "Падзеі будуць выдалены з усіх прылад.",
        move_up: "Перамясціць вышэй",
        move_down: "Перамясціць ніжэй",
        show_calendar: "Паказваць «{name}»",
        uploaded_file: "Загружаны файл",
        updated: "абноўлена {ago}",
        just_now: "толькі што",
        minutes_ago: "{n} хв таму",
        hours_ago: "{n} гадз таму",
        today_lower: "сёння",
        yesterday_lower: "учора",
        retry_in_an_hour: "паўтор праз гадзіну",
        needs_server: "Сервер недаступны. Паўтарыце спробу пасля аднаўлення злучэння.",
        calendar_error_invalid_url: "Няправільны адрас календара",
        calendar_error_unreachable: "Адрас не адказвае",
        calendar_error_http_status: "Адрас адказвае памылкай",
        calendar_error_not_ical: "Гэта не каляндар .ics",
        calendar_error_too_large: "Каляндар перавышае дазволены памер",
        calendar_error_too_many_events: "Каляндар перавышае дазволеную колькасць падзей",
        calendar_error_invalid_name: "Увядзіце назву",
        calendar_error_name_taken: "Каляндар з такой назвай ужо ёсць",
        calendar_error_other: "Не ўдалося выканаць аперацыю",
        after_interval: "",
        every_DAILY: {"one":"Кожны","few":"Кожныя","many":"Кожныя"},
        unit_DAILY: {"one":"дзень","few":"дні","many":"дзён"},
        every_WEEKLY: {"one":"Кожны","few":"Кожныя","many":"Кожныя"},
        unit_WEEKLY: {"one":"тыдзень","few":"тыдні","many":"тыдняў"},
        every_MONTHLY: {"one":"Кожны","few":"Кожныя","many":"Кожныя"},
        unit_MONTHLY: {"one":"месяц","few":"месяцы","many":"месяцаў"},
        every_YEARLY: {"one":"Кожны","few":"Кожныя","many":"Кожныя"},
        unit_YEARLY: {"one":"год","few":"гады","many":"гадоў"},
        weekdays: ["пн","аў","ср","чц","пт","сб","нд"],
        weekdays_long: ["панядзелак","аўторак","серада","чацвер","пятніца","субота","нядзеля"],
        months: ["студзень","люты","сакавік","красавік","май","чэрвень","ліпень","жнівень","верасень","кастрычнік","лістапад","снежань"],
        months_of: ["студзеня","лютага","сакавіка","красавіка","мая","чэрвеня","ліпеня","жніўня","верасня","кастрычніка","лістапада","снежня"],
        months_short: ["сту","лют","сак","кра","мая","чэр","ліп","жні","вер","кас","ліс","сне"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "Т{n}",
        plural: "ru",
        ordinal: "be",
        ordinal_forms: {"few":"{n}-і","other":"{n}-ы"},
        rec_today: ["сёння","сення","увечары"],
        rec_tomorrow: ["заўтра","заутра"],
        rec_after_tomorrow: ["паслязаўтра","паслязаутра"],
        rec_before: ["у","ў","з","да","на"]
    },
    ca: {
        add_placeholder: "Afegeix una tasca…",
        add_on: ["Afegeix per a dilluns, {d} {monthOf}…","Afegeix per a dimarts, {d} {monthOf}…","Afegeix per a dimecres, {d} {monthOf}…","Afegeix per a dijous, {d} {monthOf}…","Afegeix per a divendres, {d} {monthOf}…","Afegeix per a dissabte, {d} {monthOf}…","Afegeix per a diumenge, {d} {monthOf}…"],
        date: "Data",
        time: "Hora",
        reminder: "Recordatori",
        needs_date: "primer trieu una data",
        today: "Avui",
        tomorrow: "Demà",
        no_date: "Sense data",
        no_time: "Sense hora",
        other_time: "Una altra hora",
        ok: "D’acord",
        add_hint: "Retorn afegeix la tasca · Esc cancel·la",
        yesterday: "Ahir",
        empty: "No hi ha tasques obertes",
        nothing_soon: "Cap tasca per avui ni per demà",
        offline: "Servidor no disponible",
        waiting: "Canvis no enviats: {n}",
        error: "El servidor ha respost amb un error: {error}",
        refused: "El servidor ha rebutjat la tasca: {title}",
        not_configured: "Servidor no configurat",
        not_configured_help: "Introduïu l’adreça del servidor i el testimoni d’accés a la configuració del giny.",
        configure: "Configura…",
        mark_done: "Marca com a feta",
        undo_deleted: "Suprimit: {title}",
        undo_next: "Data següent: {when}",
        until: "fins a {when}",
        group_overdue: "Endarrerides",
        group_today: "Avui",
        group_tomorrow: "Demà",
        group_week: "Propers 7 dies",
        group_later: "Més endavant",
        group_nodate: "Sense data",
        reminder_none: "Sense recordatori",
        reminder_at: "En començar",
        reminder_minutes: "{n} min abans",
        reminder_hour: "1 h abans",
        reminder_day: "1 dia abans",
        reminder_day0: "El mateix dia a les 9:00",
        reminder_day1: "El dia abans a les 9:00",
        reminder_day2: "2 dies abans a les 9:00",
        title_countdowns: "Comptes enrere",
        add_countdown_placeholder: "Afegeix un compte enrere…",
        countdowns_empty: "No hi ha comptes enrere",
        add_countdown: "Afegeix un compte enrere",
        edit_countdown: "Edita el compte enrere",
        edit_task: "Edita la tasca",
        add_task: "Afegeix una tasca",
        name: "Títol",
        birthday: "Aniversari",
        year_known: "Any conegut",
        give_year: "Indica l’any",
        reminders: "Recordatoris",
        countdown_reminders: "3 dies abans i el mateix dia",
        countdown_hint: "Retorn afegeix · Esc cancel·la",
        pick_date: "Trieu una data",
        will_be: "fa {n} anys",
        anniversary: {"one":"{n} any","other":"{n} anys"},
        every_year: "cada any",
        days_0: "avui",
        days: {"one":"dia","other":"dies"},
        repeat: "Repetició",
        repeat_end: "Final de la repetició",
        repeat_until: "Fins a una data",
        repeat_count: "Nombre de repeticions",
        repeat_never: "Mai",
        repeat_DAILY: "Cada dia",
        repeat_WEEKLY: "Cada setmana",
        repeat_MONTHLY: "Cada mes",
        repeat_YEARLY: "Cada any",
        repeat_every_DAILY: {"one":"Cada {n} dia","other":"Cada {n} dies"},
        repeat_every_WEEKLY: {"one":"Cada {n} setmana","other":"Cada {n} setmanes"},
        repeat_every_MONTHLY: {"one":"Cada {n} mes","other":"Cada {n} mesos"},
        repeat_every_YEARLY: {"one":"Cada {n} any","other":"Cada {n} anys"},
        repeat_custom: "Personalitzada",
        delete: "Suprimeix",
        cancel: "Cancel·la",
        save: "Desa",
        reminder_other: "Un altre (de TickTick)",
        untitled: "sense títol",
        all_day: "tot el dia",
        read_only: "{calendar} · només de lectura",
        color: "Color",
        calendars_hint: "Feu clic en un calendari per editar-lo, arrossegueu-lo per canviar l’ordre. L’ordre determina la prioritat de visualització. Els canvis s’apliquen a tots els dispositius.",
        replace_address: "El calendari deixarà de baixar-se de l’adreça i els seus esdeveniments se substituiran pel contingut del fitxer. Voleu continuar?",
        color_unsupported: "El servidor no admet aquest color. Seleccioneu un altre color o actualitzeu el servidor.",
        place: "Lloc",
        hide_failed: "No s’ha pogut amagar el calendari: {error}",
        close: "Tanca",
        settings: "Configuració",
        more_settings: "Més opcions de configuració",
        server: "Servidor",
        server_url: "Adreça del servidor",
        server_url_tooltip: "El servidor de CheckThat, p. ex. http://server:16384",
        security_title: "Seguretat de la connexió",
        security_text: "L’operador del servidor és responsable de protegir la connexió. Es recomana fermament fer servir CheckThat només en una xarxa local, mitjançant un túnel segur (VPN) o per HTTPS.",
        token: "Testimoni d’accés",
        token_help: "Creeu el testimoni al servidor amb l’ordre: checkthat token create <nom del dispositiu>",
        look: "Aspecte",
        language: "Llengua",
        language_system: "Llengua del sistema",
        background: "Calendaris de fons",
        opacity: "Opacitat de la targeta (%)",
        start_at_login: "Inicia en iniciar la sessió",
        shortcut: "Drecera per afegir",
        shortcut_press: "Premeu la nova drecera…",
        shortcut_taken: "La drecera {shortcut} ja està en ús. Trieu-ne una altra.",
        quit: "Surt",
        version: "Versió {version}",
        custom_time: "Una altra hora",
        form_label: "{label}:",
        plasma_description: "Tasques obertes del servidor CheckThat",
        start: "Inici",
        end: "Final",
        add: "Afegeix",
        remove_end: "Treu el final",
        end_before_start: "El final és anterior a l’inici",
        recognized: "Reconegut:",
        note: "Nota",
        back: "Enrere",
        undo: "Desfés",
        sync: "Sincronitza",
        syncing: "S’està sincronitzant…",
        synced: "Sincronitzat",
        title_calendar: "Calendari",
        nothing_planned: "Res previst",
        done_lower: "feta",
        over: "acabat",
        create_task: "Crea com a tasca",
        hide_calendar: "Amaga el calendari",
        times_more: "{n} cops més",
        title: "Tasques",
        agenda: "Agenda",
        visibility: "Visibilitat",
        tab_named: "Pestanya «{name}»",
        rangeOff: "No mostris",
        rangeShort: "Avui i demà",
        rangeWeek: "Avui, demà i 7 dies",
        rangeMonth: "Avui i 30 dies",
        rangeAll: "Tot",
        calendars_shown: "Es mostren: {n} de {total}",
        no_calendars: "Cap calendari",
        connect_calendar: "Connecteu un calendari extern",
        background_intro: "Els esdeveniments de calendaris externs (.ics) es mostren amb els vostres elements i són només de lectura. Els calendaris es desen al servidor i estan disponibles a tots els dispositius.",
        add_calendar: "Afegeix un calendari",
        edit_calendar: "Edita el calendari",
        from_address: "Des d’una adreça",
        from_file: "Des d’un fitxer",
        calendar_url: "Adreça del calendari (.ics)",
        calendar_url_hint: "També s’admeten enllaços webcal://. El servidor baixa el calendari immediatament i després cada hora.",
        pick_file: "Trieu un fitxer .ics",
        file_hint: "Els esdeveniments es desen tal com són. Més endavant es pot pujar un fitxer més recent al mateix calendari.",
        name_from_calendar: "Del calendari",
        color_names: ["Turquesa","Taronja","Rosa","Blau clar","Verd","Vermell","Groc","Gris","Blau","Violeta","Llima","Marró","Bordeus","Salmó","Menta","Lavanda"],
        wallpaper_color: "Material You, color {place} de {total}",
        sample_event: "Classe de matemàtiques",
        upload_newer: "Fitxer més recent",
        refresh_now: "Actualitza ara",
        delete_calendars: {"one":"Voleu suprimir {n} calendari?","other":"Voleu suprimir {n} calendaris?"},
        delete_calendars_hint: "Els esdeveniments se suprimiran de tots els dispositius.",
        move_up: "Mou amunt",
        move_down: "Mou avall",
        show_calendar: "Mostra {name}",
        uploaded_file: "Fitxer pujat",
        updated: "actualitzat {ago}",
        just_now: "ara mateix",
        minutes_ago: "fa {n} min",
        hours_ago: "fa {n} h",
        today_lower: "avui",
        yesterday_lower: "ahir",
        retry_in_an_hour: "es tornarà a provar d’aquí a una hora",
        needs_server: "Servidor no disponible. Torneu-ho a provar quan es restableixi la connexió.",
        calendar_error_invalid_url: "Adreça de calendari no vàlida",
        calendar_error_unreachable: "L’adreça no respon",
        calendar_error_http_status: "L’adreça respon amb un error",
        calendar_error_not_ical: "No és un calendari .ics",
        calendar_error_too_large: "El calendari supera la mida permesa",
        calendar_error_too_many_events: "El calendari supera el nombre d’esdeveniments permès",
        calendar_error_invalid_name: "Introduïu un nom",
        calendar_error_name_taken: "Ja hi ha un calendari amb aquest nom",
        calendar_error_other: "L’operació ha fallat",
        after_interval: "",
        every_DAILY: "Cada",
        unit_DAILY: {"one":"dia","other":"dies"},
        every_WEEKLY: "Cada",
        unit_WEEKLY: {"one":"setmana","other":"setmanes"},
        every_MONTHLY: "Cada",
        unit_MONTHLY: {"one":"mes","other":"mesos"},
        every_YEARLY: "Cada",
        unit_YEARLY: {"one":"any","other":"anys"},
        weekdays: ["dl","dt","dc","dj","dv","ds","dg"],
        weekdays_long: ["dilluns","dimarts","dimecres","dijous","divendres","dissabte","diumenge"],
        months: ["gener","febrer","març","abril","maig","juny","juliol","agost","setembre","octubre","novembre","desembre"],
        months_of: ["de gener","de febrer","de març","d’abril","de maig","de juny","de juliol","d’agost","de setembre","d’octubre","de novembre","de desembre"],
        months_short: ["gen","febr","març","abr","maig","juny","jul","ag","set","oct","nov","des"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} {monthOf}",
        fmt_month_title: "{month} de {y}",
        fmt_week: "S{n}",
        plural: "one",
        ordinal: "ca",
        ordinal_forms: {"one":"{n}r","two":"{n}n","few":"{n}t","other":"{n}è"},
        rec_today: ["avui","aquesta nit","aquest vespre"],
        rec_tomorrow: ["demà","dema"],
        rec_after_tomorrow: ["demà passat","dema passat"],
        rec_before: ["a les","a la","per a les","des de les","fins a les"]
    },
    gl: {
        add_placeholder: "Engadir unha tarefa…",
        add_on: ["Engadir para o luns, {d} de {monthOf}…","Engadir para o martes, {d} de {monthOf}…","Engadir para o mércores, {d} de {monthOf}…","Engadir para o xoves, {d} de {monthOf}…","Engadir para o venres, {d} de {monthOf}…","Engadir para o sábado, {d} de {monthOf}…","Engadir para o domingo, {d} de {monthOf}…"],
        date: "Data",
        time: "Hora",
        reminder: "Lembrete",
        needs_date: "escolle antes unha data",
        today: "Hoxe",
        tomorrow: "Mañá",
        no_date: "Sen data",
        no_time: "Sen hora",
        other_time: "Outra hora",
        ok: "Aceptar",
        add_hint: "Intro engade a tarefa · Esc cancela",
        yesterday: "Onte",
        empty: "Non hai tarefas abertas",
        nothing_soon: "Ningunha tarefa para hoxe nin mañá",
        offline: "Servidor non dispoñible",
        waiting: "Cambios sen enviar: {n}",
        error: "O servidor respondeu cun erro: {error}",
        refused: "O servidor rexeitou a tarefa: {title}",
        not_configured: "Servidor sen configurar",
        not_configured_help: "Introduce o enderezo do servidor e o token de acceso na configuración do widget.",
        configure: "Configurar…",
        mark_done: "Marcar como feita",
        undo_deleted: "Eliminado: {title}",
        undo_next: "Seguinte data: {when}",
        until: "ata {when}",
        group_overdue: "Atrasadas",
        group_today: "Hoxe",
        group_tomorrow: "Mañá",
        group_week: "Próximos 7 días",
        group_later: "Máis adiante",
        group_nodate: "Sen data",
        reminder_none: "Sen lembrete",
        reminder_at: "Ao comezar",
        reminder_minutes: "{n} min antes",
        reminder_hour: "1 h antes",
        reminder_day: "1 día antes",
        reminder_day0: "O mesmo día ás 9:00",
        reminder_day1: "O día anterior ás 9:00",
        reminder_day2: "2 días antes ás 9:00",
        title_countdowns: "Contas atrás",
        add_countdown_placeholder: "Engadir unha conta atrás…",
        countdowns_empty: "Non hai contas atrás",
        add_countdown: "Engadir unha conta atrás",
        edit_countdown: "Editar a conta atrás",
        edit_task: "Editar a tarefa",
        add_task: "Engadir unha tarefa",
        name: "Título",
        birthday: "Aniversario",
        year_known: "Ano coñecido",
        give_year: "Indicar o ano",
        reminders: "Lembretes",
        countdown_reminders: "3 días antes e o mesmo día",
        countdown_hint: "Intro engade · Esc cancela",
        pick_date: "Escoller unha data",
        will_be: "fai {n} anos",
        anniversary: {"one":"{n} ano","other":"{n} anos"},
        every_year: "cada ano",
        days_0: "hoxe",
        days: {"one":"día","other":"días"},
        repeat: "Repetición",
        repeat_end: "Fin da repetición",
        repeat_until: "Nunha data",
        repeat_count: "Número de repeticións",
        repeat_never: "Nunca",
        repeat_DAILY: "Cada día",
        repeat_WEEKLY: "Cada semana",
        repeat_MONTHLY: "Cada mes",
        repeat_YEARLY: "Cada ano",
        repeat_every_DAILY: {"one":"Cada {n} día","other":"Cada {n} días"},
        repeat_every_WEEKLY: {"one":"Cada {n} semana","other":"Cada {n} semanas"},
        repeat_every_MONTHLY: {"one":"Cada {n} mes","other":"Cada {n} meses"},
        repeat_every_YEARLY: {"one":"Cada {n} ano","other":"Cada {n} anos"},
        repeat_custom: "Personalizada",
        delete: "Eliminar",
        cancel: "Cancelar",
        save: "Gardar",
        reminder_other: "Outro (de TickTick)",
        untitled: "sen título",
        all_day: "todo o día",
        read_only: "{calendar} · só lectura",
        color: "Cor",
        calendars_hint: "Prema nun calendario para editalo e arrástreo para cambiar a orde. A orde determina a prioridade de visualización. Os cambios aplícanse en todos os dispositivos.",
        replace_address: "O calendario deixará de descargarse do enderezo e os seus eventos substituiranse polo contido do ficheiro. Continuar?",
        color_unsupported: "O servidor non admite esta cor. Seleccione outra cor ou actualice o servidor.",
        place: "Lugar",
        hide_failed: "Non se puido ocultar o calendario: {error}",
        close: "Pechar",
        settings: "Configuración",
        more_settings: "Máis opcións de configuración",
        server: "Servidor",
        server_url: "Enderezo do servidor",
        server_url_tooltip: "O servidor de CheckThat, p. ex. http://server:16384",
        security_title: "Seguridade da conexión",
        security_text: "O operador do servidor é responsable de protexer a conexión. Recoméndase encarecidamente usar CheckThat só nunha rede local, mediante un túnel seguro (VPN) ou por HTTPS.",
        token: "Token de acceso",
        token_help: "Crea o token no servidor coa orde: checkthat token create <nome do dispositivo>",
        look: "Aparencia",
        language: "Idioma",
        language_system: "Idioma do sistema",
        background: "Calendarios de fondo",
        opacity: "Opacidade da tarxeta (%)",
        start_at_login: "Iniciar ao iniciar sesión",
        shortcut: "Atallo para engadir",
        shortcut_press: "Preme o novo atallo…",
        shortcut_taken: "O atallo {shortcut} xa está en uso. Escolle outro.",
        quit: "Saír",
        version: "Versión {version}",
        custom_time: "Outra hora",
        form_label: "{label}:",
        plasma_description: "Tarefas abertas do servidor CheckThat",
        start: "Inicio",
        end: "Fin",
        add: "Engadir",
        remove_end: "Quitar o fin",
        end_before_start: "O fin é anterior ao inicio",
        recognized: "Recoñecido:",
        note: "Nota",
        back: "Atrás",
        undo: "Desfacer",
        sync: "Sincronizar",
        syncing: "Sincronizando…",
        synced: "Sincronizado",
        title_calendar: "Calendario",
        nothing_planned: "Nada planificado",
        done_lower: "feita",
        over: "rematado",
        create_task: "Crear como tarefa",
        hide_calendar: "Ocultar o calendario",
        times_more: "{n} veces máis",
        title: "Tarefas",
        agenda: "Axenda",
        visibility: "Visibilidade",
        tab_named: "Lapela «{name}»",
        rangeOff: "Non mostrar",
        rangeShort: "Hoxe e mañá",
        rangeWeek: "Hoxe, mañá e 7 días",
        rangeMonth: "Hoxe e 30 días",
        rangeAll: "Todo",
        calendars_shown: "Móstranse: {n} de {total}",
        no_calendars: "Ningún calendario",
        connect_calendar: "Conectar un calendario externo",
        background_intro: "Os eventos de calendarios externos (.ics) móstranse xunto cos demais elementos e son só de lectura. Os calendarios gárdanse no servidor e están dispoñibles en todos os dispositivos.",
        add_calendar: "Engadir un calendario",
        edit_calendar: "Editar o calendario",
        from_address: "Desde un enderezo",
        from_file: "Desde un ficheiro",
        calendar_url: "Enderezo do calendario (.ics)",
        calendar_url_hint: "Tamén se admiten ligazóns webcal://. O servidor descarga o calendario inmediatamente e despois cada hora.",
        pick_file: "Escoller un ficheiro .ics",
        file_hint: "Os eventos gárdanse tal como están. Máis adiante pódese subir un ficheiro máis recente ao mesmo calendario.",
        name_from_calendar: "Do calendario",
        color_names: ["Turquesa","Laranxa","Rosa","Azul claro","Verde","Vermello","Amarelo","Gris","Azul","Violeta","Lima","Marrón","Bordeos","Salmón","Menta","Lavanda"],
        wallpaper_color: "Material You, cor {place} de {total}",
        sample_event: "Clase de matemáticas",
        upload_newer: "Ficheiro máis recente",
        refresh_now: "Actualizar agora",
        delete_calendars: {"one":"Eliminar {n} calendario?","other":"Eliminar {n} calendarios?"},
        delete_calendars_hint: "Os eventos eliminaranse de todos os dispositivos.",
        move_up: "Mover arriba",
        move_down: "Mover abaixo",
        show_calendar: "Mostrar {name}",
        uploaded_file: "Ficheiro subido",
        updated: "actualizado {ago}",
        just_now: "agora mesmo",
        minutes_ago: "hai {n} min",
        hours_ago: "hai {n} h",
        today_lower: "hoxe",
        yesterday_lower: "onte",
        retry_in_an_hour: "novo intento dentro dunha hora",
        needs_server: "Servidor non dispoñible. Téntao de novo cando se restableza a conexión.",
        calendar_error_invalid_url: "Enderezo de calendario non válido",
        calendar_error_unreachable: "O enderezo non responde",
        calendar_error_http_status: "O enderezo responde cun erro",
        calendar_error_not_ical: "Non é un calendario .ics",
        calendar_error_too_large: "O calendario supera o tamaño permitido",
        calendar_error_too_many_events: "O calendario supera o número de eventos permitido",
        calendar_error_invalid_name: "Introduce un nome",
        calendar_error_name_taken: "Xa hai un calendario con este nome",
        calendar_error_other: "Produciuse un erro na operación",
        after_interval: "",
        every_DAILY: "Cada",
        unit_DAILY: {"one":"día","other":"días"},
        every_WEEKLY: "Cada",
        unit_WEEKLY: {"one":"semana","other":"semanas"},
        every_MONTHLY: "Cada",
        unit_MONTHLY: {"one":"mes","other":"meses"},
        every_YEARLY: "Cada",
        unit_YEARLY: {"one":"ano","other":"anos"},
        weekdays: ["lun","mar","mér","xov","ven","sáb","dom"],
        weekdays_long: ["luns","martes","mércores","xoves","venres","sábado","domingo"],
        months: ["xaneiro","febreiro","marzo","abril","maio","xuño","xullo","agosto","setembro","outubro","novembro","decembro"],
        months_of: ["xaneiro","febreiro","marzo","abril","maio","xuño","xullo","agosto","setembro","outubro","novembro","decembro"],
        months_short: ["xan","feb","mar","abr","maio","xuño","xul","ago","set","out","nov","dec"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday}, {d} de {monthOf}",
        fmt_month_title: "{month} de {y}",
        fmt_week: "S{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}.º"},
        rec_today: ["hoxe","esta noite"],
        rec_tomorrow: ["mañá","mana","maña"],
        rec_after_tomorrow: ["pasadomañá","pasado mañá","pasado mana"],
        rec_before: ["ás","á","desde as","ata as","para"]
    },
    tr: {
        add_placeholder: "Görev ekle…",
        add_on: ["Görev ekle: {d} {monthOf} Pazartesi…","Görev ekle: {d} {monthOf} Salı…","Görev ekle: {d} {monthOf} Çarşamba…","Görev ekle: {d} {monthOf} Perşembe…","Görev ekle: {d} {monthOf} Cuma…","Görev ekle: {d} {monthOf} Cumartesi…","Görev ekle: {d} {monthOf} Pazar…"],
        date: "Tarih",
        time: "Saat",
        reminder: "Anımsatıcı",
        needs_date: "önce bir tarih seçin",
        today: "Bugün",
        tomorrow: "Yarın",
        no_date: "Tarih yok",
        no_time: "Saat yok",
        other_time: "Başka bir saat",
        ok: "Tamam",
        add_hint: "Enter görevi ekler · Esc iptal eder",
        yesterday: "Dün",
        empty: "Açık görev yok",
        nothing_soon: "Bugün ve yarın için görev yok",
        offline: "Sunucu kullanılamıyor",
        waiting: "Gönderilmemiş değişiklikler: {n}",
        error: "Sunucu bir hatayla yanıt verdi: {error}",
        refused: "Sunucu görevi reddetti: {title}",
        not_configured: "Sunucu yapılandırılmadı",
        not_configured_help: "Widget ayarlarına sunucu adresini ve erişim belirtecini girin.",
        configure: "Yapılandır…",
        mark_done: "Tamamlandı olarak işaretle",
        undo_deleted: "Silindi: {title}",
        undo_next: "Sonraki tarih: {when}",
        until: "bitiş: {when}",
        group_overdue: "Gecikmiş",
        group_today: "Bugün",
        group_tomorrow: "Yarın",
        group_week: "Sonraki 7 gün",
        group_later: "Daha sonra",
        group_nodate: "Tarih yok",
        reminder_none: "Anımsatıcı yok",
        reminder_at: "Başlangıçta",
        reminder_minutes: "{n} dk önce",
        reminder_hour: "1 sa önce",
        reminder_day: "1 gün önce",
        reminder_day0: "Aynı gün saat 9:00",
        reminder_day1: "Bir gün önce saat 9:00",
        reminder_day2: "2 gün önce saat 9:00",
        title_countdowns: "Geri sayımlar",
        add_countdown_placeholder: "Geri sayım ekle…",
        countdowns_empty: "Geri sayım yok",
        add_countdown: "Geri sayım ekle",
        edit_countdown: "Geri sayımı düzenle",
        edit_task: "Görevi düzenle",
        add_task: "Görev ekle",
        name: "Başlık",
        birthday: "Doğum günü",
        year_known: "Yıl biliniyor",
        give_year: "Yılı belirt",
        reminders: "Anımsatıcılar",
        countdown_reminders: "3 gün önce ve aynı gün",
        countdown_hint: "Enter ekler · Esc iptal eder",
        pick_date: "Tarih seçin",
        will_be: "{n}. yaş günü",
        anniversary: "{n}. yıl dönümü",
        every_year: "her yıl",
        days_0: "bugün",
        days: "gün",
        repeat: "Tekrar",
        repeat_end: "Tekrarın bitişi",
        repeat_until: "Belirli bir tarihte",
        repeat_count: "Tekrar sayısı",
        repeat_never: "Hiçbir zaman",
        repeat_DAILY: "Her gün",
        repeat_WEEKLY: "Her hafta",
        repeat_MONTHLY: "Her ay",
        repeat_YEARLY: "Her yıl",
        repeat_every_DAILY: "{n} günde bir",
        repeat_every_WEEKLY: "{n} haftada bir",
        repeat_every_MONTHLY: "{n} ayda bir",
        repeat_every_YEARLY: "{n} yılda bir",
        repeat_custom: "Özel",
        delete: "Sil",
        cancel: "İptal",
        save: "Kaydet",
        reminder_other: "Diğer (TickTick’ten)",
        untitled: "başlıksız",
        all_day: "tüm gün",
        read_only: "{calendar} · salt okunur",
        color: "Renk",
        calendars_hint: "Düzenlemek için bir takvime tıklayın, sırayı değiştirmek için sürükleyin. Sıra, gösterim önceliğini belirler. Değişiklikler tüm cihazlarda geçerlidir.",
        replace_address: "Takvim artık adresten indirilmeyecek ve etkinlikleri dosyanın içeriğiyle değiştirilecek. Devam edilsin mi?",
        color_unsupported: "Sunucu bu rengi desteklemiyor. Başka bir renk seçin veya sunucuyu güncelleyin.",
        place: "Yer",
        hide_failed: "Takvim gizlenemedi: {error}",
        close: "Kapat",
        settings: "Ayarlar",
        more_settings: "Diğer ayarlar",
        server: "Sunucu",
        server_url: "Sunucu adresi",
        server_url_tooltip: "CheckThat sunucusu, ör. http://server:16384",
        security_title: "Bağlantı güvenliği",
        security_text: "Bağlantının güvenliğinden sunucunun işletmecisi sorumludur. CheckThat’in yalnızca yerel ağda, güvenli bir tünel (VPN) üzerinden veya HTTPS üzerinden kullanılması önemle tavsiye edilir.",
        token: "Erişim belirteci",
        token_help: "Belirteci sunucuda şu komutla oluşturun: checkthat token create <cihaz adı>",
        look: "Görünüm",
        language: "Dil",
        language_system: "Sistem dili",
        background: "Arka plan takvimleri",
        opacity: "Kart opaklığı (%)",
        start_at_login: "Oturum açınca başlat",
        shortcut: "Ekleme kısayolu",
        shortcut_press: "Yeni kısayola basın…",
        shortcut_taken: "{shortcut} kısayolu zaten kullanılıyor. Başka bir kısayol seçin.",
        quit: "Çık",
        version: "Sürüm {version}",
        custom_time: "Başka bir saat",
        form_label: "{label}:",
        plasma_description: "CheckThat sunucusundaki açık görevler",
        start: "Başlangıç",
        end: "Bitiş",
        add: "Ekle",
        remove_end: "Bitişi kaldır",
        end_before_start: "Bitiş, başlangıçtan önce",
        recognized: "Tanındı:",
        note: "Not",
        back: "Geri",
        undo: "Geri al",
        sync: "Eşitle",
        syncing: "Eşitleniyor…",
        synced: "Eşitlendi",
        title_calendar: "Takvim",
        nothing_planned: "Planlanmış öğe yok",
        done_lower: "tamamlandı",
        over: "bitti",
        create_task: "Görev olarak oluştur",
        hide_calendar: "Takvimi gizle",
        times_more: "{n} kez daha",
        title: "Görevler",
        agenda: "Ajanda",
        visibility: "Görünürlük",
        tab_named: "{name} sekmesi",
        rangeOff: "Gösterme",
        rangeShort: "Bugün ve yarın",
        rangeWeek: "Bugün, yarın ve 7 gün",
        rangeMonth: "Bugün ve 30 gün",
        rangeAll: "Tümü",
        calendars_shown: "Gösterilen: {n}/{total}",
        no_calendars: "Takvim yok",
        connect_calendar: "Harici takvim bağlama",
        background_intro: "Harici takvimlerin (.ics) etkinlikleri öğelerinizle birlikte gösterilir ve salt okunurdur. Takvimler sunucuda saklanır ve tüm cihazlarda kullanılabilir.",
        add_calendar: "Takvim ekle",
        edit_calendar: "Takvimi düzenle",
        from_address: "Adresten",
        from_file: "Dosyadan",
        calendar_url: "Takvim adresi (.ics)",
        calendar_url_hint: "webcal:// bağlantıları da desteklenir. Sunucu takvimi hemen, ardından saatte bir indirir.",
        pick_file: ".ics dosyası seçin",
        file_hint: "Etkinlikler olduğu gibi saklanır. Aynı takvime daha sonra daha yeni bir dosya yüklenebilir.",
        name_from_calendar: "Takvimden",
        color_names: ["Turkuaz","Turuncu","Pembe","Açık mavi","Yeşil","Kırmızı","Sarı","Gri","Mavi","Menekşe","Limon yeşili","Kahverengi","Bordo","Somon","Nane","Lavanta"],
        wallpaper_color: "Material You, renk {place}/{total}",
        sample_event: "Matematik dersi",
        upload_newer: "Daha yeni dosya",
        refresh_now: "Şimdi yenile",
        delete_calendars: "{n} takvim silinsin mi?",
        delete_calendars_hint: "Etkinlikler tüm cihazlardan kaldırılır.",
        move_up: "Yukarı taşı",
        move_down: "Aşağı taşı",
        show_calendar: "Göster: {name}",
        uploaded_file: "Yüklenen dosya",
        updated: "güncellendi: {ago}",
        just_now: "az önce",
        minutes_ago: "{n} dk önce",
        hours_ago: "{n} sa önce",
        today_lower: "bugün",
        yesterday_lower: "dün",
        retry_in_an_hour: "bir saat sonra yeniden denenecek",
        needs_server: "Sunucu kullanılamıyor. Bağlantı yeniden kurulduğunda tekrar deneyin.",
        calendar_error_invalid_url: "Geçersiz takvim adresi",
        calendar_error_unreachable: "Adres yanıt vermiyor",
        calendar_error_http_status: "Adres bir hatayla yanıt veriyor",
        calendar_error_not_ical: ".ics takvimi değil",
        calendar_error_too_large: "Takvim izin verilen boyutu aşıyor",
        calendar_error_too_many_events: "Takvim izin verilen etkinlik sayısını aşıyor",
        calendar_error_invalid_name: "Bir ad girin",
        calendar_error_name_taken: "Bu adda bir takvim zaten var",
        calendar_error_other: "İşlem başarısız oldu",
        after_interval: "",
        every_DAILY: "Her",
        unit_DAILY: "günde bir",
        every_WEEKLY: "Her",
        unit_WEEKLY: "haftada bir",
        every_MONTHLY: "Her",
        unit_MONTHLY: "ayda bir",
        every_YEARLY: "Her",
        unit_YEARLY: "yılda bir",
        weekdays: ["Pzt","Sal","Çar","Per","Cum","Cmt","Paz"],
        weekdays_long: ["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"],
        months: ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"],
        months_of: ["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"],
        months_short: ["Oca","Şub","Mar","Nis","May","Haz","Tem","Ağu","Eyl","Eki","Kas","Ara"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{d} {monthOf} {weekday}",
        fmt_month_title: "{month} {y}",
        fmt_week: "H{n}",
        plural: "one",
        ordinal: "none",
        ordinal_forms: {"other":"{n}."},
        rec_today: ["bugün","bugun","bu akşam","bu aksam"],
        rec_tomorrow: ["yarın","yarin"],
        rec_after_tomorrow: ["öbür gün","obur gun","yarından sonra","yarindan sonra"],
        rec_before: ["saat"]
    },
    ga: {
        add_placeholder: "Cuir tasc leis…",
        add_on: ["Cuir tasc leis: Dé Luain {d} {monthOf}…","Cuir tasc leis: Dé Máirt {d} {monthOf}…","Cuir tasc leis: Dé Céadaoin {d} {monthOf}…","Cuir tasc leis: Déardaoin {d} {monthOf}…","Cuir tasc leis: Dé hAoine {d} {monthOf}…","Cuir tasc leis: Dé Sathairn {d} {monthOf}…","Cuir tasc leis: Dé Domhnaigh {d} {monthOf}…"],
        date: "Dáta",
        time: "Am",
        reminder: "Meabhrúchán",
        needs_date: "roghnaigh dáta ar dtús",
        today: "Inniu",
        tomorrow: "Amárach",
        no_date: "Gan dáta",
        no_time: "Gan am",
        other_time: "Am eile",
        ok: "OK",
        add_hint: "Cuireann Enter an tasc leis · Cealaíonn Esc",
        yesterday: "Inné",
        empty: "Níl aon tasc oscailte",
        nothing_soon: "Níl aon tasc ann inniu ná amárach",
        offline: "Níl an freastalaí ar fáil",
        waiting: "Athruithe gan seoladh: {n}",
        error: "D’fhreagair an freastalaí le hearráid: {error}",
        refused: "Dhiúltaigh an freastalaí don tasc: {title}",
        not_configured: "Níl an freastalaí cumraithe",
        not_configured_help: "Cuir seoladh an fhreastalaí agus an comhartha rochtana isteach i socruithe na giuirléide.",
        configure: "Cumraigh…",
        mark_done: "Marcáil mar déanta",
        undo_deleted: "Scriosta: {title}",
        undo_next: "An chéad dáta eile: {when}",
        until: "go dtí {when}",
        group_overdue: "Thar téarma",
        group_today: "Inniu",
        group_tomorrow: "Amárach",
        group_week: "Na 7 lá seo chugainn",
        group_later: "Níos déanaí",
        group_nodate: "Gan dáta",
        reminder_none: "Gan mheabhrúchán",
        reminder_at: "Ag an tús",
        reminder_minutes: "{n} nóim. roimhe",
        reminder_hour: "1 uair roimhe",
        reminder_day: "1 lá roimhe",
        reminder_day0: "An lá féin ag 9:00",
        reminder_day1: "An lá roimhe ag 9:00",
        reminder_day2: "2 lá roimhe ag 9:00",
        title_countdowns: "Comhairimh síos",
        add_countdown_placeholder: "Cuir comhaireamh síos leis…",
        countdowns_empty: "Níl aon chomhaireamh síos",
        add_countdown: "Cuir comhaireamh síos leis",
        edit_countdown: "Cuir an comhaireamh síos in eagar",
        edit_task: "Cuir an tasc in eagar",
        add_task: "Cuir tasc leis",
        name: "Teideal",
        birthday: "Breithlá",
        year_known: "Bliain ar eolas",
        give_year: "Luaigh an bhliain",
        reminders: "Meabhrúcháin",
        countdown_reminders: "3 lá roimhe agus an lá féin",
        countdown_hint: "Cuireann Enter leis · Cealaíonn Esc",
        pick_date: "Roghnaigh dáta",
        will_be: "beidh {n} bliain d’aois",
        anniversary: "{n} bliain",
        every_year: "gach bliain",
        days_0: "inniu",
        days: "lá",
        repeat: "Athdhéanamh",
        repeat_end: "Deireadh an athdhéanta",
        repeat_until: "Ar dháta",
        repeat_count: "Líon na n-athdhéanamh",
        repeat_never: "Riamh",
        repeat_DAILY: "Gach lá",
        repeat_WEEKLY: "Gach seachtain",
        repeat_MONTHLY: "Gach mí",
        repeat_YEARLY: "Gach bliain",
        repeat_every_DAILY: "Gach {n} lá",
        repeat_every_WEEKLY: "Gach {n} seachtain",
        repeat_every_MONTHLY: "Gach {n} mí",
        repeat_every_YEARLY: "Gach {n} bliain",
        repeat_custom: "Saincheaptha",
        delete: "Scrios",
        cancel: "Cealaigh",
        save: "Sábháil",
        reminder_other: "Eile (ó TickTick)",
        untitled: "gan teideal",
        all_day: "an lá ar fad",
        read_only: "{calendar} · inléite amháin",
        color: "Dath",
        calendars_hint: "Cliceáil ar fhéilire chun é a chur in eagar, tarraing é chun an t-ord a athrú. Socraíonn an t-ord an tosaíocht taispeána. Tá feidhm ag na hathruithe ar gach gléas.",
        replace_address: "Ní íoslódálfar an féilire óna sheoladh a thuilleadh agus cuirfear ábhar an chomhaid in ionad a imeachtaí. Lean ar aghaidh?",
        color_unsupported: "Ní thacaíonn an freastalaí leis an dath seo. Roghnaigh dath eile nó nuashonraigh an freastalaí.",
        place: "Áit",
        hide_failed: "Níorbh fhéidir an féilire a fholú: {error}",
        close: "Dún",
        settings: "Socruithe",
        more_settings: "Tuilleadh socruithe",
        server: "Freastalaí",
        server_url: "Seoladh an fhreastalaí",
        server_url_tooltip: "Freastalaí CheckThat, m.sh. http://server:16384",
        security_title: "Slándáil an naisc",
        security_text: "Is é oibreoir an fhreastalaí atá freagrach as an nasc a dhaingniú. Moltar go láidir CheckThat a úsáid ar líonra áitiúil amháin, trí thollán slán (VPN) nó trí HTTPS.",
        token: "Comhartha rochtana",
        token_help: "Cruthaigh an comhartha ar an bhfreastalaí leis an ordú: checkthat token create <ainm an ghléis>",
        look: "Cuma",
        language: "Teanga",
        language_system: "Teanga an chórais",
        background: "Féilirí cúlra",
        opacity: "Teimhneacht an chárta (%)",
        start_at_login: "Tosaigh nuair a shínítear isteach",
        shortcut: "Aicearra le cur leis",
        shortcut_press: "Brúigh an t-aicearra nua…",
        shortcut_taken: "Tá an t-aicearra {shortcut} in úsáid cheana. Roghnaigh ceann eile.",
        quit: "Scoir",
        version: "Leagan {version}",
        custom_time: "Am eile",
        form_label: "{label}:",
        plasma_description: "Tascanna oscailte ón bhfreastalaí CheckThat",
        start: "Tús",
        end: "Deireadh",
        add: "Cuir leis",
        remove_end: "Bain an deireadh",
        end_before_start: "Tá an deireadh roimh an tús",
        recognized: "Aitheanta:",
        note: "Nóta",
        back: "Siar",
        undo: "Cealaigh",
        sync: "Sioncronaigh",
        syncing: "Á shioncronú…",
        synced: "Sioncronaithe",
        title_calendar: "Féilire",
        nothing_planned: "Níl aon mhír beartaithe",
        done_lower: "déanta",
        over: "thart",
        create_task: "Cruthaigh mar thasc",
        hide_calendar: "Folaigh an féilire",
        times_more: "{n} uair eile",
        title: "Tascanna",
        agenda: "Clár",
        visibility: "Infheictheacht",
        tab_named: "Cluaisín „{name}“",
        rangeOff: "Ná taispeáin",
        rangeShort: "Inniu agus amárach",
        rangeWeek: "Inniu, amárach agus 7 lá",
        rangeMonth: "Inniu agus 30 lá",
        rangeAll: "Gach rud",
        calendars_shown: "Ar taispeáint: {n} as {total}",
        no_calendars: "Níl aon fhéilire ann",
        connect_calendar: "Ceangail féilire seachtrach",
        background_intro: "Taispeántar imeachtaí ó fhéilirí seachtracha (.ics) in éineacht le do mhíreanna agus tá siad inléite amháin. Stóráiltear na féilirí ar an bhfreastalaí agus tá siad ar fáil ar gach gléas.",
        add_calendar: "Cuir féilire leis",
        edit_calendar: "Cuir an féilire in eagar",
        from_address: "Ó sheoladh",
        from_file: "Ó chomhad",
        calendar_url: "Seoladh an fhéilire (.ics)",
        calendar_url_hint: "Tacaítear le naisc webcal:// freisin. Íoslódálann an freastalaí an féilire láithreach agus ansin gach uair an chloig.",
        pick_file: "Roghnaigh comhad .ics",
        file_hint: "Coinnítear na himeachtaí mar atá. Is féidir comhad níos nuaí a uaslódáil chuig an bhféilire céanna níos déanaí.",
        name_from_calendar: "Ón bhféilire",
        color_names: ["Turcaid","Oráiste","Bándearg","Bánghorm","Glas","Dearg","Buí","Liath","Gorm","Corcairghorm","Líoma","Donn","Burgúnach","Bradánach","Miontas","Labhandar"],
        wallpaper_color: "Material You, dath {place} as {total}",
        sample_event: "Léacht matamaitice",
        upload_newer: "Comhad níos nuaí",
        refresh_now: "Athnuaigh anois",
        delete_calendars: "Scrios {n} féilire?",
        delete_calendars_hint: "Bainfear na himeachtaí de gach gléas.",
        move_up: "Bog suas",
        move_down: "Bog síos",
        show_calendar: "Taispeáin {name}",
        uploaded_file: "Comhad uaslódáilte",
        updated: "nuashonraithe {ago}",
        just_now: "díreach anois",
        minutes_ago: "{n} nóim. ó shin",
        hours_ago: "{n} uair ó shin",
        today_lower: "inniu",
        yesterday_lower: "inné",
        retry_in_an_hour: "triailfear arís i gceann uaire",
        needs_server: "Níl an freastalaí ar fáil. Bain triail eile as nuair a bheidh an ceangal ar ais.",
        calendar_error_invalid_url: "Seoladh féilire neamhbhailí",
        calendar_error_unreachable: "Níl an seoladh ag freagairt",
        calendar_error_http_status: "Freagraíonn an seoladh le hearráid",
        calendar_error_not_ical: "Ní féilire .ics é",
        calendar_error_too_large: "Sáraíonn an féilire an méid ceadaithe",
        calendar_error_too_many_events: "Sáraíonn an féilire líon ceadaithe na n-imeachtaí",
        calendar_error_invalid_name: "Cuir ainm isteach",
        calendar_error_name_taken: "Tá féilire leis an ainm seo ann cheana",
        calendar_error_other: "Theip ar an oibríocht",
        after_interval: "",
        every_DAILY: "Gach",
        unit_DAILY: "lá",
        every_WEEKLY: "Gach",
        unit_WEEKLY: "seachtain",
        every_MONTHLY: "Gach",
        unit_MONTHLY: "mí",
        every_YEARLY: "Gach",
        unit_YEARLY: "bliain",
        weekdays: ["Luan","Máirt","Céad","Déar","Aoine","Sath","Domh"],
        weekdays_long: ["Dé Luain","Dé Máirt","Dé Céadaoin","Déardaoin","Dé hAoine","Dé Sathairn","Dé Domhnaigh"],
        months: ["Eanáir","Feabhra","Márta","Aibreán","Bealtaine","Meitheamh","Iúil","Lúnasa","Meán Fómhair","Deireadh Fómhair","Samhain","Nollaig"],
        months_of: ["Eanáir","Feabhra","Márta","Aibreán","Bealtaine","Meitheamh","Iúil","Lúnasa","Meán Fómhair","Deireadh Fómhair","Samhain","Nollaig"],
        months_short: ["Ean","Feabh","Márta","Aib","Beal","Meith","Iúil","Lún","MFómh","DFómh","Samh","Noll"],
        fmt_date: "{d} {mon}",
        fmt_date_year: "{d} {mon} {y}",
        fmt_long_date: "{weekday} {d} {monthOf}",
        fmt_month_title: "{month} {y}",
        fmt_week: "S{n}",
        plural: "ga",
        ordinal: "none",
        ordinal_forms: {"other":"{n}ú"},
        rec_today: ["inniu","anocht"],
        rec_tomorrow: ["amárach","amarach"],
        rec_after_tomorrow: ["arú amárach","aru amarach"],
        rec_before: ["ag","ar","ó","go dtí"]
    }
};
// ── end of the generated texts ──
var GROUPS = ["overdue", "today", "tomorrow", "week", "later", "nodate"];
// key → minutes before the start
var TIMED_REMINDERS = [["none", null], ["at", 0], ["5", 5], ["15", 15], ["30", 30], ["60", 60], ["1440", 1440]];
// key → days before, always at 9:00
var DAY_REMINDERS = [["none", null], ["day0", 0], ["day1", 1], ["day2", 2]];
var COMMON_TIMES = [8 * 60, 9 * 60, 10 * 60, 12 * 60, 14 * 60, 16 * 60, 18 * 60, 20 * 60];

// ── texts ──────────────────────────────────────────────────────

// The computer's time zone name (e.g. "Europe/Prague") where the JavaScript engine
// knows it; empty otherwise, and the server then uses its own (TZ).
function systemZone() {
    try {
        var zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        return zone && zone !== "Etc/Unknown" ? String(zone) : "";
    } catch (e) {
        return "";
    }
}

// The language the widget speaks: the one picked in its settings, else the system's
// ("de_DE.UTF-8", "sr-Latn-RS", "nb"…), else English
function language(configured, localeName) {
    if (configured && TEXTS[configured])
        return configured;
    var code = String(localeName || "").toLowerCase().split(/[-_.@]/)[0];
    if (code === "no" || code === "nn")
        code = "nb";
    return TEXTS[code] ? code : "en";
}

// The CLDR plural category of a whole number (the same rules as shared/i18n/rules.mjs)
function pluralCategory(rule, n) {
    n = Math.abs(Math.round(Number(n) || 0));
    var n10 = n % 10, n100 = n % 100;
    var teen = n100 >= 12 && n100 <= 14;
    switch (rule) {
    case "fr": return n === 0 || n === 1 ? "one" : "other";
    case "cs": return n === 1 ? "one" : n >= 2 && n <= 4 ? "few" : "other";
    case "pl": return n === 1 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "many";
    case "ru": return n10 === 1 && n100 !== 11 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "many";
    case "hr": return n10 === 1 && n100 !== 11 ? "one" : n10 >= 2 && n10 <= 4 && !teen ? "few" : "other";
    case "sl": return n100 === 1 ? "one" : n100 === 2 ? "two" : n100 === 3 || n100 === 4 ? "few" : "other";
    case "lt": return n100 >= 11 && n100 <= 19 ? "other" : n10 === 1 ? "one" : n10 >= 2 ? "few" : "other";
    case "lv": return n10 === 0 || (n100 >= 11 && n100 <= 19) ? "zero" : n10 === 1 ? "one" : "other";
    case "ro": return n === 1 ? "one" : n === 0 || (n100 >= 1 && n100 <= 19) ? "few" : "other";
    case "mk": return n10 === 1 && n100 !== 11 ? "one" : "other";
    case "ga": return n === 1 ? "one" : n === 2 ? "two" : n >= 3 && n <= 6 ? "few" : n >= 7 && n <= 10 ? "many" : "other";
    default: return n === 1 ? "one" : "other";
    }
}

// The CLDR ordinal category ('1st', '2nd'…) where the ordinal changes with the number
function ordinalCategory(rule, n) {
    n = Math.abs(Math.round(Number(n) || 0));
    var n10 = n % 10, n100 = n % 100;
    switch (rule) {
    case "en": return n10 === 1 && n100 !== 11 ? "one" : n10 === 2 && n100 !== 12 ? "two" : n10 === 3 && n100 !== 13 ? "few" : "other";
    case "fr": return n === 1 ? "one" : "other";
    case "ca": return n === 1 || n === 3 ? "one" : n === 2 ? "two" : n === 4 ? "few" : "other";
    case "sv": return (n10 === 1 || n10 === 2) && n100 !== 11 && n100 !== 12 ? "one" : "other";
    case "mk": return n10 === 1 && n100 !== 11 ? "one" : n10 === 2 && n100 !== 12 ? "two"
        : (n10 === 7 || n10 === 8) && n100 !== 17 && n100 !== 18 ? "many" : "other";
    case "be": return (n10 === 2 || n10 === 3) && n100 !== 12 && n100 !== 13 ? "few" : "other";
    case "uk": return n10 === 3 && n100 !== 13 ? "few" : "other";
    case "sq": return n === 1 ? "one" : n10 === 4 && n100 !== 14 ? "many" : "other";
    case "bg": return n10 === 1 && n100 !== 11 ? "one" : n10 === 2 && n100 !== 12 ? "two"
        : (n10 === 3 || n10 === 4) && n100 !== 13 && n100 !== 14 ? "few"
        : (n10 === 7 || n10 === 8) && n100 !== 17 && n100 !== 18 ? "many" : "other";
    default: return "other";
    }
}

// A text in the language, {name} filled in; plural forms are chosen by {n} (or by count),
// and {nth} is {n} as an ordinal ('2nd', '2.', '2:a')
function t(lang, key, values, count) {
    var texts = TEXTS[lang] || TEXTS.en;
    var text = texts[key];
    if (text === undefined)
        text = TEXTS.en[key];
    if (text && typeof text === "object" && !(text instanceof Array)) {
        var n = count !== undefined ? count : values ? values.n : 0;
        text = text[pluralCategory(texts.plural, n)] || text.other;
    }
    if (values && values.n !== undefined && text.indexOf("{nth}") >= 0) {
        var forms = texts.ordinal_forms;
        text = text.split("{nth}").join((forms[ordinalCategory(texts.ordinal, values.n)] || forms.other)
            .split("{n}").join(String(values.n)));
    }
    if (values)
        for (var name in values)
            text = text.split("{" + name + "}").join(String(values[name]));
    return text;
}

// A date by the language's pattern: {d} day, {m} month number, {mon} short month name,
// {month} its name, {monthOf} its name in a date, {y} year, {weekday}, {wd} short weekday
function formatDate(pattern, date, lang) {
    var texts = TEXTS[lang] || TEXTS.en;
    var weekday = (date.getDay() + 6) % 7;
    var values = {
        d: date.getDate(), m: date.getMonth() + 1, y: date.getFullYear(),
        mon: texts.months_short[date.getMonth()], month: texts.months[date.getMonth()],
        monthOf: texts.months_of[date.getMonth()],
        weekday: texts.weekdays_long[weekday], wd: texts.weekdays[weekday]
    };
    return pattern.replace(/\{(\w+)\}/g, function (all, name) {
        return values[name] !== undefined ? String(values[name]) : all;
    });
}

function capitalized(text) {
    return text ? text.charAt(0).toUpperCase() + text.slice(1) : text;
}

// ── dates (all in the computer's own time zone) ────────────────

function pad(n) {
    return (n < 10 ? "0" : "") + n;
}

function isoDay(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function parseDay(iso) {
    var p = iso.split("-");
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function addDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function midnight(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function dayDiff(a, b) {
    return Math.round((midnight(a) - midnight(b)) / 86400000);
}

function clockText(minutes) {
    return Math.floor(minutes / 60) + ":" + pad(minutes % 60);
}

function clockOf(date) {
    return clockText(date.getHours() * 60 + date.getMinutes());
}

// 'st 25. 11.' / 'Wed 25 Nov'
function dateLabel(date, lang) {
    return t(lang, "weekdays")[(date.getDay() + 6) % 7] + " " + shortDate(date, lang);
}

// A local time with its offset, as the server wants it: 2026-11-27T14:00:00+01:00
function localIso(date) {
    var offset = -date.getTimezoneOffset();
    var sign = offset >= 0 ? "+" : "-";
    offset = Math.abs(offset);
    return isoDay(date) + "T" + pad(date.getHours()) + ":" + pad(date.getMinutes()) + ":" + pad(date.getSeconds())
        + sign + pad(Math.floor(offset / 60)) + ":" + pad(offset % 60);
}

function nowIso(now) {
    return now.toISOString().replace(/\.\d+Z$/, "Z");
}

// When a record changes again: always later than its last change, a second later
// when that was within this second. Stamps have whole seconds, and two versions
// with the same updated_at would be taken for one (afterSent, the server).
function stampAfter(previous, now) {
    var stamp = nowIso(now);
    var last = previous ? Date.parse(previous) : NaN;
    return !isNaN(last) && last >= Date.parse(stamp) ? nowIso(new Date(last + 1000)) : stamp;
}

// ── items ──────────────────────────────────────────────────────

function moments(item) {
    if (!item.start)
        return null;
    var allDay = !!item.all_day;
    return {
        allDay: allDay,
        start: allDay ? parseDay(item.start) : new Date(item.start),
        end: item.end ? (allDay ? parseDay(item.end) : new Date(item.end)) : null
    };
}

// The moment an item is filed under: its start, or its end once it has begun
function whenOf(item, now) {
    var m = moments(item);
    if (!m)
        return null;
    return m.end && m.start <= now ? m.end : m.start;
}

// The short date on the right of a row, as TickTick shows it:
// '24. 11.' (red), '16:00' (today), 'Zítra 10:00', 'po 14:00', '18. 12. 9:00', '27. 12. – 30. 12.'
function shortDate(date, lang) {
    return formatDate(t(lang, "fmt_date"), date, lang);
}

function shortPoint(when, now, allDay, lang) {
    var diff = dayDiff(when, now);
    var clock = allDay ? "" : clockOf(when);
    var withClock = function (text) { return clock ? text + " " + clock : text; };
    if (diff === -1)
        return { text: t(lang, "yesterday"), tone: "overdue" };
    if (diff < 0)
        return { text: shortDate(when, lang), tone: "overdue" };
    if (diff === 0)
        return { text: clock || t(lang, "today"), tone: "today" };
    if (diff === 1)
        return { text: withClock(t(lang, "tomorrow")), tone: "" };
    if (diff < 7) {
        // 'po 14:00' for a time; a day alone needs its date: 'st 2. 12.'
        var weekday = t(lang, "weekdays")[(when.getDay() + 6) % 7];
        return { text: clock ? weekday + " " + clock : weekday + " " + shortDate(when, lang), tone: "" };
    }
    return { text: withClock(shortDate(when, lang)), tone: "" };
}

function shortLabel(item, now, lang) {
    var m = moments(item);
    if (!m)
        return { text: "", tone: "" };
    if (m.end && isoDay(m.end) !== isoDay(m.start)) {
        if (now < m.start) {
            var first = shortPoint(m.start, now, true, lang);
            return { text: first.text + " – " + shortPoint(m.end, now, true, lang).text, tone: first.tone };
        }
        // Under way: until when ('do 30. 12.'; 'do Zítra' wouldn't read right)
        var last = shortPoint(m.end, now, m.allDay, lang);
        if (last.tone === "overdue")
            return last;
        var endText = shortDate(m.end, lang) + (m.allDay ? "" : " " + clockOf(m.end));
        return { text: t(lang, "until", { when: endText }), tone: last.tone };
    }
    return shortPoint(whenOf(item, now), now, m.allDay, lang);
}

function groupOf(item, now) {
    var when = whenOf(item, now);
    if (!when)
        return "nodate";
    var diff = dayDiff(when, now);
    return diff < 0 ? "overdue" : diff === 0 ? "today" : diff === 1 ? "tomorrow" : diff < 8 ? "week" : "later";
}

function isOpen(item) {
    return !item.done_at && !item.deleted_at;
}

// ── visibility: how far ahead the lists and the calendar show ──

// Tasks: today and tomorrow, 7 days, 30 days, all; background calendars also "none"
var RANGES = ["short", "week", "month", "all"];

function ranges(background) {
    return background ? ["none"].concat(RANGES) : RANGES.slice();
}

function rangeText(range, lang) {
    return t(lang, { none: "rangeOff", short: "rangeShort", week: "rangeWeek", month: "rangeMonth" }[range] || "rangeAll");
}

// The last day a range shows; null: no limit
function rangeEnd(range, now) {
    var days = { short: 1, week: 7, month: 30 }[range];
    return days ? addDays(midnight(now), days) : null;
}

// The rows of the list, in order: [{key, taskId, title, date, tone, note, group, stripe, done}]
// (key: tells the rows apart, see rowKey; done: ticked off just now, one of `ticks`)
// (stripe: the colour of a background event's calendar, "" for the user's own items; place: the calendar's
// position in the user's order, 0 for own items)
// range: overdue ones always show, those without a date only in "all"
function openTasks(items, now, lang, range, ticks) {
    var rows = [];
    var last = rangeEnd(range, now);
    var ticked = {};
    var add = function (item, tick) {
        var when = whenOf(item, now);
        if (last && (!when || midnight(when) > last))
            return;
        var label = shortLabel(item, now, lang);
        var next = tick ? nextText(tick.after, now, lang) : "";
        rows.push({
            key: tick ? tick.key : rowKey(item),
            taskId: item.id,
            title: item.title,
            date: next || label.text,
            tone: next ? "" : label.tone,
            note: String(item.notes || "").split("\n")[0].trim(),
            group: groupOf(item, now),
            order: when ? when.getTime() : Infinity,
            place: 0,
            stripe: "",
            done: !!tick
        });
    };
    // The ticked ones stay as they were; one reopened elsewhere meanwhile isn't there twice
    (ticks || []).forEach(function (tick) {
        ticked[tick.key] = true;
        add(tick.before, tick);
    });
    for (var id in items)
        if (isOpen(items[id]) && !ticked[rowKey(items[id])])
            add(items[id], null);
    return sortRows(rows);
}

function sortRows(rows) {
    rows.sort(function (a, b) {
        return GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group)
            || (a.order === b.order ? 0 : a.order < b.order ? -1 : 1)
            || a.place - b.place
            || a.title.localeCompare(b.title);
    });
    return rows;
}

// The list: the open items and, when shown, the background events still to come
// taskRange, backgroundRange: one of ranges()
// ticks: what was ticked off here and can still be taken back, see tickOff
function listRows(items, calendars, events, now, lang, taskRange, backgroundRange, ticks) {
    var rows = openTasks(items, now, lang, taskRange, ticks);
    return backgroundRange === "none" ? rows : sortRows(rows.concat(backgroundRows(calendars, events, now, lang, backgroundRange)));
}

// For the tooltip: 'Prošlé 1 · Dnes 2'
function summary(counts, lang) {
    var parts = [];
    for (var i = 0; i < 3; i++)
        if (counts[GROUPS[i]])
            parts.push(t(lang, "group_" + GROUPS[i]) + " " + counts[GROUPS[i]]);
    if (parts.length)
        return parts.join(" · ");
    return t(lang, counts.week + counts.later + counts.nodate ? "nothing_soon" : "empty");
}

// What the list shows: a collapsed group keeps only an empty stand-in row, so its heading stays
function visibleRows(rows, collapsed) {
    var shown = [];
    var standIn = {};
    for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        if (collapsed && collapsed[row.group]) {
            if (!standIn[row.group]) {
                standIn[row.group] = true;
                shown.push({ key: "", taskId: "", title: "", date: "", tone: "", note: "", group: row.group, stripe: "",
                             done: false, placeholder: true });
            }
            continue;
        }
        shown.push({ key: row.key, taskId: row.taskId, title: row.title, date: row.date, tone: row.tone, note: row.note,
                     group: row.group, stripe: row.stripe || "", done: !!row.done, placeholder: false });
    }
    return shown;
}

// The rows of the list with a row for every heading: {heading: "today"} before its group (a folded
// group has only that), otherwise the row; key: what tells them apart between two fillings
function listed(rows) {
    var all = [];
    var group = "";
    for (var i = 0; i < rows.length; i++) {
        if (rows[i].group !== group) {
            group = rows[i].group;
            all.push({ key: "group:" + group, heading: group, row: null });
        }
        if (!rows[i].placeholder)
            all.push({ key: rows[i].key, heading: "", row: rows[i] });
    }
    return all;
}

// How a list becomes another, so that only what changed moves: [{op: "remove", at},
// {op: "insert", at}, {op: "move", at, to}] in the order to be done (at: where it is by then;
// what is inserted at a place is what `after` has there). Keys, each at most once.
function listChanges(before, after) {
    var changes = [];
    var wanted = {};
    var now = before.slice();
    var i;
    for (i = 0; i < after.length; i++)
        wanted["k" + after[i]] = i;
    for (i = now.length - 1; i >= 0; i--) {
        if (wanted["k" + now[i]] === undefined) {
            changes.push({ op: "remove", at: i });
            now.splice(i, 1);
        }
    }
    i = 0;
    while (i < after.length) {
        if (now[i] === after[i]) {
            i++;
            continue;
        }
        var at = now.indexOf(after[i], i);
        if (at < 0) {
            changes.push({ op: "insert", at: i });
            now.splice(i, 0, after[i]);
        } else if (at === i + 1 && now.length > i + 2) {
            // The one before it goes further down: one row moves, not all under it
            var to = Math.max(i + 1, Math.min(wanted["k" + now[i]], now.length - 1));
            changes.push({ op: "move", at: i, to: to });
            now.splice(to, 0, now.splice(i, 1)[0]);
        } else {
            changes.push({ op: "move", at: at, to: i });
            now.splice(i, 0, now.splice(at, 1)[0]);
        }
    }
    // (left only when a key was there twice)
    for (i = now.length - 1; i >= after.length; i--)
        changes.push({ op: "remove", at: i });
    return changes;
}

// The user's own open items per group (background events don't count: not in the badge, not in the headings)
function groupCounts(rows) {
    var counts = { overdue: 0, today: 0, tomorrow: 0, week: 0, later: 0, nodate: 0 };
    for (var i = 0; i < rows.length; i++)
        if (!rows[i].stripe && !rows[i].done)
            counts[rows[i].group] += 1;
    return counts;
}

// ── the quick-add field ────────────────────────────────────────

function commonTimes() {
    return COMMON_TIMES.slice();
}

function reminderOptions(hasTime) {
    return (hasTime ? TIMED_REMINDERS : DAY_REMINDERS).map(function (option) { return option[0]; });
}

function validReminder(key, hasTime) {
    return reminderOptions(hasTime).indexOf(key) >= 0;
}

// The choices for a form that opened as `first`: its reminder from TickTick ('other') is one of them
// while the item keeps the kind of time it came with
function reminderChoices(form, first) {
    var keys = reminderOptions(form.minutes >= 0);
    return first.reminder === "other" && (first.minutes >= 0) === (form.minutes >= 0) ? keys.concat(["other"]) : keys;
}

function reminderLabel(key, lang) {
    var named = { none: "reminder_none", at: "reminder_at", "60": "reminder_hour", "1440": "reminder_day",
                  day0: "reminder_day0", day1: "reminder_day1", day2: "reminder_day2", other: "reminder_other" };
    return named[key] ? t(lang, named[key]) : t(lang, "reminder_minutes", { n: key });
}

function pickedLabel(day, minutes, today, lang) {
    if (!day)
        return "";
    var label = dayLabel(day, today, lang);
    return minutes >= 0 ? label + " " + clockText(minutes) : label;
}

function dayLabel(day, today, lang) {
    var date = parseDay(day);
    var diff = dayDiff(date, today);
    if (diff === 0)
        return t(lang, "today");
    if (diff === 1)
        return t(lang, "tomorrow");
    return dateLabel(date, lang);
}

// "14", "14:30", "1430", "9.05" → minutes after midnight, or -1
function parseClock(text) {
    var match = String(text).trim().match(/^(\d{1,2})(?:[:.,\s]?(\d{2}))?$/);
    if (!match)
        return -1;
    var hours = Number(match[1]), minutes = match[2] ? Number(match[2]) : 0;
    return hours < 24 && minutes < 60 ? hours * 60 + minutes : -1;
}

// A time picked without a day: the next time it comes, today or tomorrow
function dayForClock(minutes, now) {
    var nowMinutes = now.getHours() * 60 + now.getMinutes();
    return isoDay(minutes > nowMinutes ? now : addDays(now, 1));
}

// The new item's fields: title, start, all_day, tz, reminders. With `more` (the form) also
// what only the form has: end, rrule, notes
function buildFields(title, day, minutes, reminder, zone, more) {
    var fields = startFields(title, day, minutes, reminder, zone);
    if (!more)
        return fields;
    fields.end = null;
    if (day && more.endDay) {
        // Never before the start
        var end = endBeforeStart(day, minutes, more.endDay, more.endMinutes) ? { day: day, minutes: minutes }
            : { day: more.endDay, minutes: more.endMinutes };
        fields.end = minutes < 0 ? end.day : pointIso(end.day, Math.max(0, end.minutes));
    }
    fields.rrule = day && more.rrule ? ruleFrom(more.rrule, day) : null;
    fields.notes = String(more.notes || "").trim();
    return fields;
}

function pointIso(day, minutes) {
    var date = parseDay(day);
    return localIso(new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(minutes / 60), minutes % 60));
}

function startFields(title, day, minutes, reminder, zone) {
    var fields = { title: String(title).trim(), start: null, all_day: false, tz: zone || systemZone(), reminders: [] };
    if (!day)
        return fields;
    if (minutes < 0) {
        fields.start = day;
        fields.all_day = true;
        for (var i = 0; i < DAY_REMINDERS.length; i++)
            if (DAY_REMINDERS[i][0] === reminder && DAY_REMINDERS[i][1] !== null)
                fields.reminders = [{ kind: "day", days_before: DAY_REMINDERS[i][1], at: "09:00" }];
        return fields;
    }
    fields.start = pointIso(day, minutes);
    for (var j = 0; j < TIMED_REMINDERS.length; j++)
        if (TIMED_REMINDERS[j][0] === reminder && TIMED_REMINDERS[j][1] !== null)
            fields.reminders = [{ kind: "before", minutes: TIMED_REMINDERS[j][1] }];
    return fields;
}

// ── the day and time in the text, the same rules as android/…/logic/Recognize.kt ──
//
// Today, tomorrow and the day after tomorrow in the widget's language and in English
// (shared/i18n/*.json → recognize), a time or a range of times in any language. No lookbehind
// and no \p{L} here: Plasma's JavaScript is not the newest.

function isLetterOrDigit(c) {
    return c !== "" && (/[0-9]/.test(c) || c.toLowerCase() !== c.toUpperCase());
}

// Lower case letter by letter, so that places in it are places in the text ('İ' would become two)
function lowered(text) {
    return text.split("").map(function (c) {
        var low = c.toLowerCase();
        return low.length === 1 ? low : low.charAt(0);
    }).join("");
}

function recognizeWords(lang, key) {
    var all = t(lang, key).concat(t("en", key)).map(function (word) { return lowered(word); });
    return all.filter(function (word, i) { return all.indexOf(word) === i; });
}

// What `pattern` finds where the character before is fine by `allowed`, as with a lookbehind
function findTokens(low, pattern, allowed, make) {
    var found = [];
    var match;
    pattern.lastIndex = 0;
    while ((match = pattern.exec(low)) !== null) {
        var from = match.index;
        var to = from + match[0].length;
        if (isLetterOrDigit(low.charAt(to)) && match[0].slice(-1) === ".")
            to--;  // '9 a.m.' right before a letter: without the last dot
        var token = allowed(low.charAt(from - 1)) ? make(match, low.charAt(to)) : null;
        if (!token) {
            pattern.lastIndex = from + 1;
            continue;
        }
        token.from = from;
        token.to = to;
        found.push(token);
    }
    return found;
}

// {title, day, minutes, endDay, endMinutes}: day "" when nothing was recognised, minutes -1
// without a time, endDay "" without an end. What was recognised is left out of the title.
// onDay: the day of a time that stands alone (the day open in the calendar); else the next time it comes
function recognize(text, now, lang, onDay) {
    text = String(text);
    var low = lowered(text);
    var tokens = [];
    var add = function (token) {
        if (!tokens.some(function (other) { return other.from < token.to && token.from < other.to; }))
            tokens.push(token);
    };

    // The words, the longest first: 'day after tomorrow' before 'tomorrow'
    var words = [];
    [["rec_today", 0], ["rec_tomorrow", 1], ["rec_after_tomorrow", 2]].forEach(function (kind) {
        recognizeWords(lang, kind[0]).forEach(function (word) { words.push({ word: word, days: kind[1] }); });
    });
    words.sort(function (a, b) { return b.word.length - a.word.length || a.days - b.days; });
    for (var i = 0; i < low.length; i++) {
        if (i > 0 && isLetterOrDigit(low.charAt(i - 1)))
            continue;
        for (var j = 0; j < words.length; j++) {
            var end = i + words[j].word.length;
            if (low.substring(i, end) === words[j].word && !isLetterOrDigit(low.charAt(end))) {
                add({ from: i, to: end, days: words[j].days });
                i = end - 1;
                break;
            }
        }
    }

    var notInNumber = function (c) { return !/[0-9.:]/.test(c); };
    // '9am', '2:30 pm', '2.30 p.m.'
    findTokens(low, /(1[0-2]|0?[1-9])(?:[.:]([0-5]\d))?\s?([ap])\.?m\.?/g, notInNumber, function (m, next) {
        return isLetterOrDigit(next) ? null
            : { minutes: (Number(m[1]) % 12 + (m[3] === "p" ? 12 : 0)) * 60 + Number(m[2] || 0) };
    }).forEach(add);
    // '13:30', '13.30'
    findTokens(low, /([01]?\d|2[0-3])[.:]([0-5]\d)/g, notInNumber, function (m, next) {
        return notInNumber(next) ? { minutes: Number(m[1]) * 60 + Number(m[2]) } : null;
    }).forEach(add);
    // '14h', '14 h', '14h30'
    findTokens(low, /([01]?\d|2[0-3])\s?h([0-5]\d)?/g, function (c) { return notInNumber(c) && !isLetterOrDigit(c); }, function (m, next) {
        return isLetterOrDigit(next) ? null : { minutes: Number(m[1]) * 60 + Number(m[2] || 0) };
    }).forEach(add);
    tokens.sort(function (a, b) { return a.from - b.from; });

    // The first day word; the first time, and the end when a dash leads from it to the next one
    var days = -1, minutes = -1, endMinutes = -1;
    var used = [];
    tokens.forEach(function (token, k) {
        if (token.days !== undefined) {
            if (days < 0) {
                days = token.days;
                used.push(token);
            }
            return;
        }
        if (minutes < 0) {
            minutes = token.minutes;
            used.push(token);
            return;
        }
        var before = tokens[k - 1];
        if (endMinutes < 0 && before === used[used.length - 1] && before.minutes !== undefined
                && /^\s*[–—→-]\s*$/.test(low.substring(before.to, token.from))) {
            endMinutes = token.minutes;
            used.push({ from: before.to, to: token.from }, token);
        }
    });

    var result = { title: withoutTokens(text, low, used, lang), day: "", minutes: minutes, endDay: "", endMinutes: endMinutes };
    if (days >= 0)
        result.day = isoDay(addDays(now, days));
    else if (minutes >= 0)
        result.day = onDay || dayForClock(minutes, now);
    // An end before the start is the next morning (a night shift)
    if (endMinutes >= 0)
        result.endDay = endMinutes < minutes ? isoDay(addDays(parseDay(result.day), 1)) : result.day;
    return result;
}

function withoutTokens(text, low, used, lang) {
    var kept = text.split("");
    var before = recognizeWords(lang, "rec_before").sort(function (a, b) { return b.length - a.length; });
    var remove = function (from, to) {
        for (var i = from; i < to; i++)
            kept[i] = " ";
    };
    used.forEach(function (token) {
        remove(token.from, token.to);
        // 'v', 've', 'at', 'um', 'à'… right before what was recognised go with it
        var left = low.substring(0, token.from).replace(/\s+$/, "");
        if (left.length === token.from)
            return;
        for (var i = 0; i < before.length; i++) {
            var from = left.length - before[i].length;
            if (from >= 0 && left.substring(from) === before[i] && !(from > 0 && isLetterOrDigit(left.charAt(from - 1))))
                return remove(from, left.length);
        }
    });
    return kept.join("").replace(/\s+/g, " ").trim().replace(/^[-–—→,·:]+|[-–—→,·:]+$/g, "").trim();
}

// ── the local copy and the outbox ──────────────────────────────

function uuid() {
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
        var r = Math.random() * 16 | 0;
        return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
    });
}

function newItem(fields, now) {
    var stamp = nowIso(now);
    var item = { id: uuid(), title: "", notes: "", start: null, end: null, all_day: false, tz: systemZone(),
                 rrule: null, reminders: [], done_at: null, created_at: stamp, updated_at: stamp, deleted_at: null };
    for (var key in fields)
        item[key] = fields[key];
    return item;
}

// Ticking off: a repeating item moves on to its next occurrence (as in TickTick and the
// Android app), only the last one closes it; anything else is done.
function doneVersion(item, now) {
    var done = copyOf(item);
    var next = nextOccurrence(item);
    if (next) {
        done.start = next.start;
        done.end = next.end;
        done.rrule = next.rrule;
        done.done_at = null;
        done.updated_at = stampAfter(item.updated_at, now);
        return done;
    }
    done.done_at = done.updated_at = stampAfter(item.updated_at, now);
    return done;
}

// Not done after all: the tick of an item in the calendar taken off
function reopenedVersion(item, now) {
    var open = copyOf(item);
    open.done_at = null;
    open.updated_at = stampAfter(item.updated_at, now);
    return open;
}

// ── repeating items (iCalendar RRULE), the same rules as android/…/logic/Repeat.kt ──

var DAY_CODES = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];

function ruleParts(text) {
    return String(text).replace(/^RRULE:/, "").split(";").filter(function (p) { return p.indexOf("=") > 0; })
        .map(function (p) { var i = p.indexOf("="); return [p.substring(0, i).toUpperCase(), p.substring(i + 1)]; });
}

// Null for rules that can't be repeated here (then ticking closes the item)
function parseRule(text) {
    if (!text)
        return null;
    var v = {};
    ruleParts(text).forEach(function (p) { v[p[0]] = p[1]; });
    var freqs = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"];
    if (freqs.indexOf(v.FREQ) < 0)
        return null;
    var ints = function (key) {
        return (v[key] || "").split(",").map(function (x) { return parseInt(x, 10); }).filter(function (x) { return !isNaN(x) && x !== 0; });
    };
    var until = null;
    if (v.UNTIL && /^\d{8}/.test(v.UNTIL)) {
        var u = v.UNTIL;
        until = new Date(Number(u.substring(0, 4)), Number(u.substring(4, 6)) - 1, Number(u.substring(6, 8)));
        if (/^\d{8}T\d{6}Z$/.test(u))
            until = midnight(new Date(Date.UTC(Number(u.substring(0, 4)), Number(u.substring(4, 6)) - 1, Number(u.substring(6, 8)),
                Number(u.substring(9, 11)), Number(u.substring(11, 13)))));
    }
    var byDay = (v.BYDAY || "").split(",").map(function (c) {
        c = c.trim().toUpperCase();
        var wd = DAY_CODES.indexOf(c.slice(-2));
        var nth = c.length > 2 ? parseInt(c.slice(0, -2), 10) : 0;
        return wd < 0 || isNaN(nth) ? null : { nth: nth, wd: wd };
    }).filter(function (x) { return x !== null; });
    return {
        freq: v.FREQ,
        interval: Math.max(1, parseInt(v.INTERVAL || "1", 10) || 1),
        count: v.COUNT ? parseInt(v.COUNT, 10) : null,
        until: until,
        byDay: byDay,
        byMonthDay: ints("BYMONTHDAY").filter(function (x) { return x >= -31 && x <= 31; }),
        byMonth: ints("BYMONTH").filter(function (x) { return x >= 1 && x <= 12; }),
        bySetPos: ints("BYSETPOS")
    };
}

function weekdayOf(date) {
    return (date.getDay() + 6) % 7;
}

function sortDays(days) {
    var seen = {};
    return days.filter(function (d) { var k = isoDay(d); if (seen[k]) return false; seen[k] = true; return true; })
        .sort(function (a, b) { return a - b; });
}

// The days of a month (month 0-based) that a rule picks
function daysOfMonth(year, month, rule, start) {
    var length = new Date(year, month + 1, 0).getDate();
    var monthDays = rule.byMonthDay.map(function (d) { return d < 0 ? length + 1 + d : d; })
        .filter(function (d) { return d >= 1 && d <= length; });
    var days = [];
    if (rule.byDay.length > 0) {
        rule.byDay.forEach(function (b) {
            var all = [];
            for (var d = 1; d <= length; d++)
                if (weekdayOf(new Date(year, month, d)) === b.wd)
                    all.push(new Date(year, month, d));
            if (b.nth === 0) days = days.concat(all);
            else if (b.nth > 0 && all[b.nth - 1]) days.push(all[b.nth - 1]);
            else if (b.nth < 0 && all[all.length + b.nth]) days.push(all[all.length + b.nth]);
        });
        if (monthDays.length > 0)
            days = days.filter(function (d) { return monthDays.indexOf(d.getDate()) >= 0; });
    } else if (monthDays.length > 0) {
        days = monthDays.map(function (d) { return new Date(year, month, d); });
    } else if (start.getDate() <= length) {
        days = [new Date(year, month, start.getDate())];
    }
    return sortDays(days);
}

function setPos(days, rule) {
    if (rule.bySetPos.length === 0)
        return days;
    return sortDays(rule.bySetPos.map(function (p) { return p > 0 ? days[p - 1] : days[days.length + p]; })
        .filter(function (d) { return !!d; }));
}

// The candidate days of the k-th period (day, week, month, year) from the start's
function periodDays(rule, start, k) {
    var step = k * rule.interval;
    var days;
    if (rule.freq === "DAILY") {
        var day = addDays(start, step);
        var ok = (rule.byDay.length === 0 || rule.byDay.some(function (b) { return b.wd === weekdayOf(day); }))
            && (rule.byMonthDay.length === 0 || daysOfMonth(day.getFullYear(), day.getMonth(),
                { byDay: [], byMonthDay: rule.byMonthDay }, start).some(function (d) { return d - day === 0; }));
        days = ok ? [day] : [];
    } else if (rule.freq === "WEEKLY") {
        var monday = addDays(start, -weekdayOf(start) + 7 * step);
        var wds = rule.byDay.length > 0 ? rule.byDay.map(function (b) { return b.wd; }) : [weekdayOf(start)];
        days = setPos(sortDays(wds.map(function (wd) { return addDays(monday, wd); })), rule);
    } else if (rule.freq === "MONTHLY") {
        var m = start.getMonth() + step;
        var first = new Date(start.getFullYear(), m, 1);
        days = setPos(daysOfMonth(first.getFullYear(), first.getMonth(), rule, start), rule);
    } else {
        var year = start.getFullYear() + step;
        var months = rule.byMonth.length > 0 ? rule.byMonth.slice().sort(function (a, b) { return a - b; }) : [start.getMonth() + 1];
        days = [];
        months.forEach(function (mo) { days = days.concat(daysOfMonth(year, mo - 1, rule, start)); });
        return setPos(days, rule);
    }
    if (rule.byMonth.length > 0)
        days = days.filter(function (d) { return rule.byMonth.indexOf(d.getMonth() + 1) >= 0; });
    return days;
}

// The first occurrence after the start: its day, or null
function nextRepeatDay(rule, start) {
    if (rule.count !== null && rule.count <= 1)
        return null;
    for (var k = 0, misses = 0; misses < 5000; k++) {
        var days = periodDays(rule, start, k).filter(function (d) { return d > start; });
        if (days.length === 0) {
            misses++;
            continue;
        }
        var day = days[0];
        if (rule.until && day > rule.until)
            return null;
        return day;
    }
    return null;
}

// The item moved to its next occurrence ({start, end, rrule}), or null when it doesn't repeat (any more)
function nextOccurrence(item) {
    var rule = parseRule(item.rrule);
    var m = moments(item);
    if (!rule || !m)
        return null;
    var startDay = midnight(m.start);
    var day = nextRepeatDay(rule, startDay);
    if (!day)
        return null;
    var shift = function (date) {
        if (m.allDay)
            return isoDay(addDays(day, dayDiff(date, startDay)));
        var d = addDays(day, dayDiff(date, startDay));
        return localIso(new Date(d.getFullYear(), d.getMonth(), d.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()));
    };
    var rrule = item.rrule;
    if (rule.count !== null)
        rrule = ruleParts(item.rrule).map(function (p) { return p[0] + "=" + (p[0] === "COUNT" ? rule.count - 1 : p[1]); }).join(";");
    return { start: shift(m.start), end: m.end ? shift(m.end) : null, rrule: rrule };
}

// The moments of an item (moments()) moved to start on another day, at the same time and as long as before
function shiftedTo(m, day) {
    var from = midnight(m.start);
    var shift = function (date) {
        var d = addDays(day, dayDiff(date, from));
        return new Date(d.getFullYear(), d.getMonth(), d.getDate(), date.getHours(), date.getMinutes(), date.getSeconds());
    };
    return { allDay: m.allDay, start: shift(m.start), end: m.end ? shift(m.end) : null };
}

// The days a rule repeats on up to `last`: the start's first (always, as in iCalendar)
function repeatDays(rule, start, last) {
    var days = start <= last ? [start] : [];
    for (var k = 0, misses = 0; days.length > 0 && misses < 5000 && k < 50000; k++) {
        var next = periodDays(rule, start, k).filter(function (d) { return d > start; });
        misses = next.length === 0 ? misses + 1 : 0;
        for (var i = 0; i < next.length; i++) {
            if (next[i] > last || (rule.until && next[i] > rule.until) || (rule.count !== null && days.length >= rule.count))
                return days;
            days.push(next[i]);
        }
    }
    return days;
}

// ── the repeat in the form ─────────────────────────────────────

// What the form shows for a rule: choice ("never", "DAILY", "WEEKLY", "MONTHLY", "YEARLY", "custom"),
// freq, interval and weekdays (0 = Monday) of a custom one, and its end: until (a day), count, or neither
function repeatForm(rrule) {
    var form = { choice: rrule ? "custom" : "never", freq: "WEEKLY", interval: 1, weekdays: [], until: "", count: 0 };
    var rule = parseRule(rrule);
    if (!rule)
        return form;
    form.freq = rule.freq;
    form.interval = rule.interval;
    form.weekdays = rule.byDay.filter(function (b) { return b.nth === 0; }).map(function (b) { return b.wd; })
        .sort(function (a, b) { return a - b; });
    form.until = rule.until ? isoDay(rule.until) : "";
    form.count = rule.count || 0;
    var rest = ruleParts(rrule).filter(function (p) {
        return p[0] !== "FREQ" && p[0] !== "WKST" && p[0] !== "UNTIL" && p[0] !== "COUNT" && !(p[0] === "INTERVAL" && p[1] === "1");
    });
    if (rest.length === 0)
        form.choice = rule.freq;
    return form;
}

function simpleRule(choice) {
    return ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"].indexOf(choice) >= 0 ? "FREQ=" + choice : null;
}

// Every `interval` days, weeks, months or years; weeks on the weekdays (0 = Monday)
function customRule(freq, interval, weekdays) {
    var days = freq === "WEEKLY" ? weekdays.slice().sort(function (a, b) { return a - b; }) : [];
    return "FREQ=" + freq + (interval > 1 ? ";INTERVAL=" + interval : "")
        + (days.length > 0 ? ";BYDAY=" + days.map(function (wd) { return DAY_CODES[wd]; }).join(",") : "");
}

// The rule ending on a day ("2026-11-30"), after `count` occurrences, or never ("" and 0);
// the rest of it stays, also what the form doesn't know
function withRuleEnd(rrule, until, count) {
    if (!rrule)
        return null;
    var parts = ruleParts(rrule).filter(function (p) { return p[0] !== "UNTIL" && p[0] !== "COUNT"; });
    if (until)
        parts.push(["UNTIL", until.split("-").join("")]);
    else if (count > 0)
        parts.push(["COUNT", String(count)]);
    return parts.map(function (p) { return p.join("="); }).join(";");
}

// The rule for an item that starts on `day`: it doesn't end before that
function ruleFrom(rrule, day) {
    var until = repeatForm(rrule).until;
    return until !== "" && until < day ? withRuleEnd(rrule, day, 0) : rrule;
}

// What the repeat panel shows for the rule of an item that starts on `day`: repeatForm's fields, only a
// week with picked days is 'weekly' here. kept: a custom rule as it came, until its details are changed
function repeatPanel(rrule, day) {
    var panel = repeatForm(rrule);
    var rule = parseRule(rrule);
    panel.kept = "";
    if (panel.choice === "custom") {
        var onlyDays = rule && rule.freq === "WEEKLY" && rule.interval === 1 && panel.weekdays.length === rule.byDay.length
            && ruleParts(rrule).every(function (p) { return ["FREQ", "INTERVAL", "BYDAY", "WKST", "UNTIL", "COUNT"].indexOf(p[0]) >= 0; });
        if (onlyDays)
            panel.choice = "WEEKLY";
        else
            panel.kept = withRuleEnd(rrule, "", 0);
    }
    if (panel.weekdays.length === 0)
        panel.weekdays = [weekdayOf(parseDay(day))];
    return panel;
}

function panelWith(panel, changes) {
    var next = formWith(panel, changes);
    if (changes.freq !== undefined || changes.interval !== undefined || changes.weekdays !== undefined)
        next.kept = "";
    return next;
}

// A weekday picked or left out; one always stays
function panelWithWeekday(panel, weekday) {
    var others = panel.weekdays.filter(function (wd) { return wd !== weekday; });
    if (others.length === panel.weekdays.length)
        others = others.concat([weekday]).sort(function (a, b) { return a - b; });
    return others.length === 0 ? panel : panelWith(panel, { weekdays: others });
}

// The rule the panel stands for, "" for none
function panelRule(panel, day) {
    var rule = simpleRule(panel.choice);
    if (panel.choice === "never")
        return "";
    if (panel.choice === "custom")
        rule = panel.kept || customRule(panel.freq, panel.interval, panel.weekdays);
    else if (panel.choice === "WEEKLY" && !(panel.weekdays.length === 1 && panel.weekdays[0] === weekdayOf(parseDay(day))))
        rule = customRule("WEEKLY", 1, panel.weekdays);
    return ruleFrom(withRuleEnd(rule, panel.until, panel.count), day);
}

// What travels to the server: the item without the server's own counter
function forServer(item) {
    var copy = {};
    for (var key in item)
        if (key !== "rev")
            copy[key] = item[key];
    return copy;
}

// A change made here: shown at once, sent with the next upload. Returns the new outbox.
// (kind: "items", or "countdowns" with the countdowns' own outbox)
function applyLocal(cache, outbox, item, kind) {
    cache[kind || "items"][item.id] = item;
    return outbox.filter(function (waiting) { return waiting.id !== item.id; }).concat([forServer(item)]);
}

// Grows when the local copy must be downloaded again in full, because older
// versions left something out (before 2, the countdowns were dropped; before 3, the background
// calendars; before 4, the ticked-off items)
var DATA_VERSION = 4;

// A copy as saved by any version, in today's shape
function upgradeCache(cache) {
    cache = cache || {};
    var upgraded = { rev: cache.rev || 0, items: cache.items || {}, countdowns: cache.countdowns || {},
                     calendars: cache.calendars || {}, data: cache.data || 0 };
    if (cache.data_id)
        upgraded.data_id = cache.data_id;
    return upgraded;
}

// Where the next download starts: everything once after an update that needs it
function sinceOf(cache) {
    return cache.data === DATA_VERSION ? cache.rev : 0;
}

// What goes up in one POST /api/v1/sync
function uploadBody(outbox, countdownOutbox) {
    return { items: outbox, countdowns: countdownOutbox || [] };
}

// Drops what the server took, unless it changed here again meanwhile
function afterSent(outbox, sent) {
    return outbox.filter(function (waiting) {
        return !sent.some(function (s) { return s.id === waiting.id && s.updated_at === waiting.updated_at; });
    });
}

// The server holds other data than this copy came from: restored from a backup
// (a new data_id) or started again from an older database (the rev went back).
// Then the copy is dropped and everything comes down again (restart).
function mustRestart(cache, since, changes) {
    // Downloading everything already: nothing to drop
    if (since === 0)
        return false;
    if (changes.data_id && cache.data_id && changes.data_id !== cache.data_id)
        return true;
    return changes.rev < since;
}

// A fresh local copy holding only what waits to be sent, for when the server holds
// other data (mustRestart) and everything must come down again
function restart(outbox, countdownOutbox) {
    var cache = { rev: 0, items: {}, countdowns: {}, calendars: {}, data: DATA_VERSION };
    for (var i = 0; i < outbox.length; i++)
        cache.items[outbox[i].id] = outbox[i];
    countdownOutbox = countdownOutbox || [];
    for (var j = 0; j < countdownOutbox.length; j++)
        cache.countdowns[countdownOutbox[j].id] = countdownOutbox[j];
    return cache;
}

function mergeInto(target, incoming, outbox) {
    (incoming || []).forEach(function (record) {
        // One changed here and not sent yet stays as it is here
        if (!outbox.some(function (waiting) { return waiting.id === record.id; }))
            target[record.id] = record;
    });
}

// Deleted records go once they don't wait to be sent; ticked-off items stay, for the
// history in the calendar
function dropDeleted(target, outbox) {
    for (var id in target) {
        if (target[id].deleted_at && !outbox.some(function (waiting) { return waiting.id === id; }))
            delete target[id];
    }
}

// Changes from GET /api/v1/sync into the local copy
function mergeChanges(cache, changes, outbox, countdownOutbox) {
    cache = upgradeCache(cache);
    countdownOutbox = countdownOutbox || [];
    mergeInto(cache.items, changes.items, outbox);
    mergeInto(cache.countdowns, changes.countdowns, countdownOutbox);
    dropDeleted(cache.items, outbox);
    dropDeleted(cache.countdowns, countdownOutbox);
    // The server's own: nothing waits to be sent
    mergeInto(cache.calendars, changes.calendars, []);
    cache.rev = changes.rev;
    cache.data = DATA_VERSION;
    if (changes.data_id)
        cache.data_id = changes.data_id;
    return cache;
}

// Whether a download brings anything for the local copy; without it nothing needs saving
function brings(cache, changes) {
    return changes.rev !== cache.rev || cache.data !== DATA_VERSION
        || (!!changes.data_id && changes.data_id !== cache.data_id)
        || (changes.items || []).length > 0 || (changes.countdowns || []).length > 0
        || (changes.calendars || []).length > 0;
}

// ── one sync with the server (Plasma, GNOME, Cinnamon) ───────────────────

var MAX_BATCH = 1000; // records of each kind the server takes in one POST

// One sync: the outbox goes up (in batches the server takes), the changes come down,
// then the events of the background calendars that changed. The store `s` holds the
// state in s.cache, s.outbox, s.countdownOutbox, s.events and s.lang, and provides:
//   s.request(method, path, body, ok, fail)  fail({status, text}); status 0: no connection
//   s.persist(parts)    saves those parts of the state ("cache", "outbox", "countdownOutbox", "events")
//   s.notify(text)      a passing notice
//   s.refused           what the server refused, in words; "" at the start
//   s.synced(problem)   the end: problem null once the changes came down, else {status, text}
function syncWith(s) {
    sendBatches(s, s.outbox.slice(), s.countdownOutbox.slice(), 0, [], function (refused) {
        dropRefused(s, refused);
        pullChanges(s);
    });
}

function sendBatches(s, items, countdowns, start, refused, done) {
    var batchItems = items.slice(start, start + MAX_BATCH);
    var batchCountdowns = countdowns.slice(start, start + MAX_BATCH);
    if (batchItems.length === 0 && batchCountdowns.length === 0)
        return done(refused);
    var next = function (stillRefused) {
        afterUpload(s, batchItems, batchCountdowns);
        sendBatches(s, items, countdowns, start + MAX_BATCH, stillRefused, done);
    };
    s.request("POST", "/api/v1/sync", uploadBody(batchItems, batchCountdowns), function () {
        next(refused);
    }, function (problem) {
        if (problem.status !== 422)
            return s.synced(problem);
        // One the server refuses stops the whole batch: send them one by one
        var each = batchItems.map(function (record) { return { kind: "items", record: record }; })
            .concat(batchCountdowns.map(function (record) { return { kind: "countdowns", record: record }; }));
        sendEach(s, each, 0, refused, next);
    });
}

function sendEach(s, list, index, refused, done) {
    if (index >= list.length)
        return done(refused);
    var entry = list[index];
    var body = entry.kind === "items" ? uploadBody([entry.record], []) : uploadBody([], [entry.record]);
    s.request("POST", "/api/v1/sync", body, function () {
        sendEach(s, list, index + 1, refused, done);
    }, function (problem) {
        if (problem.status !== 422)
            return s.synced(problem);
        sendEach(s, list, index + 1, refused.concat([entry]), done);
    });
}

function afterUpload(s, items, countdowns) {
    s.outbox = afterSent(s.outbox, items);
    s.countdownOutbox = afterSent(s.countdownOutbox, countdowns);
    s.persist(["outbox", "countdownOutbox"]);
}

// What the server refused for good: never on the server, so off the list here too
function dropRefused(s, refused) {
    if (refused.length === 0)
        return;
    refused.forEach(function (e) {
        var kept = s.cache[e.kind][e.record.id];
        if (kept && kept.rev === undefined)
            delete s.cache[e.kind][e.record.id];  // never on the server, and never will be
        else if (kept)
            s.cache.data = 0;  // the server has its own version: the pull that follows brings everything back
    });
    s.persist(["cache"]);
    s.refused = t(s.lang, "refused", { title: refused.map(function (e) { return e.record.title || e.record.name; }).join(", ") });
    s.notify(s.refused);
}

function pullChanges(s) {
    // Once after an update that keeps more than before: everything from 0
    var since = sinceOf(s.cache);
    s.request("GET", "/api/v1/sync?since=" + since, undefined, function (changes) {
        if (mustRestart(s.cache, since, changes)) {
            // Restored from a backup or an older copy: download everything again
            s.cache = restart(s.outbox, s.countdownOutbox);
            return pullChanges(s);
        }
        var parts = brings(s.cache, changes) ? ["cache"] : [];
        s.cache = mergeChanges(s.cache, changes, s.outbox, s.countdownOutbox);
        var kept = keptEvents(s.cache.calendars, s.events);
        if (Object.keys(kept).length !== Object.keys(s.events).length) {
            s.events = kept;
            parts.push("events");
        }
        if (parts.length > 0)
            s.persist(parts);
        fetchEvents(s, calendarsToFetch(s.cache.calendars, s.events), 0);
    }, function (problem) { s.synced(problem); });
}

// The events of the calendars that changed, one calendar after another. One that
// fails is tried again with the next sync (its events_rev still differs).
function fetchEvents(s, ids, index) {
    if (index >= ids.length)
        return s.synced(null);
    s.request("GET", "/api/v1/calendars/" + encodeURIComponent(ids[index]) + "/events", undefined, function (answer) {
        var next = {};
        for (var key in s.events)
            next[key] = s.events[key];
        next[ids[index]] = { events_rev: answer.events_rev, events: answer.events || [] };
        s.events = next;
        s.persist(["events"]);
        fetchEvents(s, ids, index + 1);
    }, function (problem) {
        if (problem.status === 0)
            return s.synced(null);
        console.warn("CheckThat: downloading the events of a calendar failed: " + problem.status);
        fetchEvents(s, ids, index + 1);
    });
}

// ── editing and deleting ───────────────────────────────────────

// (with its rev: the server has had it, so a refused change doesn't throw it away; the
// upload leaves the rev out, see forServer)
function copyOf(record) {
    var copy = {};
    for (var key in record)
        copy[key] = record[key];
    return copy;
}

// Gone for good: kept with deleted_at, so the deletion syncs
function deletedVersion(record, now) {
    var gone = copyOf(record);
    gone.deleted_at = gone.updated_at = stampAfter(record.updated_at, now);
    return gone;
}

// Taking a change back: the item exactly as it was `before` it, later than what the change made
// of it (`after`), so it wins on the server too
function undoneVersion(before, after, now) {
    var back = copyOf(before);
    back.updated_at = stampAfter(after.updated_at, now);
    return back;
}

function reminderKeys(record) {
    return (record.reminders || []).map(function (r) {
        return [r.kind, r.minutes || 0, r.days_before || 0, r.at || ""].join("|");
    }).join(",");
}

// It can be taken back while nothing else changed the item since (a deleted one leaves the copy
// once the server has it). Not by updated_at: the server moves one ahead of its own clock.
function canUndo(current, after) {
    if (!current)
        return !!after.deleted_at;
    return ["title", "name", "notes", "start", "end", "rrule", "date"].every(function (key) { return (current[key] || "") === (after[key] || ""); })
        && ["done_at", "deleted_at", "all_day", "year_known"].every(function (key) { return !current[key] === !after[key]; })
        && reminderKeys(current) === reminderKeys(after);
}

// The bar after deleting: 'Smazáno: Nákup'
function undoLabel(before, lang) {
    return t(lang, "undo_deleted", { title: before.title || before.name || t(lang, "untitled") });
}

// ── what was ticked off and can still be taken back ────────────

// Tells the rows apart: an occurrence of a repeating item keeps its key when the item moves on,
// so the ticked one can stand beside the next one. day: of the occurrence, its next one when not given
function rowKey(item, day) {
    var m = item.rrule ? moments(item) : null;
    return m ? item.id + "@" + (day || isoDay(m.start)) : item.id;
}

// Ticked off: [{key, before, after}], the newest last; the item before it and what became of it
function tickOff(ticks, before, after) {
    return ticks.concat([{ key: rowKey(before), before: before, after: after }]);
}

// Taken back: this tick and the later ones of the same item go; before: the item as it was,
// after: as the last of them left it (null when there is no such tick)
function tickBack(ticks, key) {
    var found = null, after = null, gone = [];
    var left = ticks.filter(function (tick) {
        if (!found && tick.key === key)
            found = tick.before;
        if (!found || tick.before.id !== found.id)
            return true;
        after = tick.after;
        gone.push(tick.key);
        return false;
    });
    return { ticks: left, keys: gone, before: found, after: after };
}

// 'Další termín: po 30. 11. 9:00' in the place of the date of a ticked repeating item, else ""
function nextText(after, now, lang) {
    var m = after.done_at ? null : moments(after);
    return m ? t(lang, "undo_next", { when: shortPoint(m.start, now, m.allDay, lang).text }) : "";
}

// The state of the sync: what went wrong or the time of the last one.
// state: {configured, busy, offline, error, waiting, lastSync (a Date or null)}
function syncText(state, now, lang) {
    if (!state.configured)
        return t(lang, "not_configured");
    if (state.busy)
        return t(lang, "syncing");
    if (state.offline)
        return t(lang, "offline") + (state.waiting > 0 ? " · " + t(lang, "waiting", { n: state.waiting }) : "");
    if (state.error || !state.lastSync)
        return state.error;
    return t(lang, "synced") + " " + (dayDiff(state.lastSync, now) === 0 ? "" : shortDate(state.lastSync, lang) + " ") + clockOf(state.lastSync);
}

// What the form shows for an item: {title, day, minutes, endDay, endMinutes, rrule, reminder, notes}.
// day "": no date, minutes -1: all day, endDay "": no end.
// keptMinutes, keptEndMinutes: the times to go back to when 'all day' is switched off again
function itemForm(item) {
    var form = { title: item.title || "", day: "", minutes: -1, endDay: "", endMinutes: -1, keptMinutes: -1, keptEndMinutes: -1,
                 rrule: item.rrule || "", reminder: "none", notes: item.notes || "" };
    var m = moments(item);
    if (m) {
        form.day = isoDay(m.start);
        form.minutes = m.allDay ? -1 : m.start.getHours() * 60 + m.start.getMinutes();
        if (m.end && (m.allDay ? m.end >= m.start : m.end > m.start)) {
            form.endDay = isoDay(m.end);
            form.endMinutes = m.allDay ? -1 : m.end.getHours() * 60 + m.end.getMinutes();
        }
    }
    var first = firstKnownReminder(item.reminders || [], form.minutes >= 0);
    if (first)
        form.reminder = first.key;
    else if ((item.reminders || []).length > 0)
        form.reminder = "other";
    return form;
}

function formWith(form, changes) {
    var next = copyOf(form);
    for (var key in changes)
        next[key] = changes[key];
    return next;
}

function endBeforeStart(day, minutes, endDay, endMinutes) {
    return endDay < day || (endDay === day && minutes >= 0 && endMinutes < minutes);
}

// The end when the start moves to another day and time: as long after it as before.
// {endDay, endMinutes}; between all day and a time only the days are kept, and the end is an hour later
function movedEnd(day, minutes, endDay, endMinutes, newDay, newMinutes) {
    if (!day || !endDay || !newDay)
        return { endDay: "", endMinutes: -1 };
    var days = Math.max(0, dayDiff(parseDay(endDay), parseDay(day)));
    if (newMinutes < 0)
        return { endDay: isoDay(addDays(parseDay(newDay), days)), endMinutes: -1 };
    var length = minutes < 0 ? days * 1440 + 60 : Math.max(0, dayDiff(parseDay(endDay), parseDay(day)) * 1440 + endMinutes - minutes);
    return pointAfter(newDay, newMinutes + length);
}

function pointAfter(day, minutes) {
    return { endDay: isoDay(addDays(parseDay(day), Math.floor(minutes / 1440))), endMinutes: minutes % 1440 };
}

// The form with another start (day "": no date, minutes -1: all day): the end moves along,
// a reminder of the other kind goes and the repeat doesn't end before the start
function formWithStart(form, day, minutes) {
    if (!day)
        minutes = -1;
    var next = formWith(form, movedEnd(form.day, form.minutes, form.endDay, form.endMinutes, day, minutes));
    next.day = day;
    next.minutes = minutes;
    if (!day || ((minutes >= 0) !== (form.minutes >= 0) && !validReminder(form.reminder, minutes >= 0)))
        next.reminder = "none";
    next.rrule = day && form.rrule ? ruleFrom(form.rrule, day) : "";
    return next;
}

// 'All day' switched on or off; off again gives the times it had, else the next full hour
function formWithAllDay(form, allDay, now) {
    if (allDay === form.minutes < 0)
        return form;
    if (allDay)
        return formWith(formWithStart(form, form.day, -1), { keptMinutes: form.minutes, keptEndMinutes: form.endMinutes });
    var minutes = form.keptMinutes >= 0 ? form.keptMinutes : (now.getHours() + 1) % 24 * 60;
    var day = form.day || dayForClock(minutes, now);
    var next = formWithStart(form, day, minutes);
    if (form.endDay && form.keptEndMinutes >= 0 && !endBeforeStart(day, minutes, form.endDay, form.keptEndMinutes)) {
        next.endDay = form.endDay;
        next.endMinutes = form.keptEndMinutes;
    }
    return next;
}

// The end added (an hour after the start, or the same day) or taken away
function formWithEnd(form, on) {
    if (!on || !form.day)
        return formWith(form, { endDay: "", endMinutes: -1 });
    return formWith(form, form.minutes < 0 ? { endDay: form.day, endMinutes: -1 } : pointAfter(form.day, form.minutes + 60));
}

// Why the form can't be saved yet: "title", "end" (before the start) or ""
function formProblem(form) {
    if (String(form.title).trim() === "")
        return "title";
    return form.day && form.endDay && endBeforeStart(form.day, form.minutes, form.endDay, form.endMinutes) ? "end" : "";
}

// ── a new item: the form follows its text until a date is picked by hand (manual) ──

// day: the date when the text names none ("" for none)
function newForm(text, day, now, lang) {
    return formWithText({ title: "", day: day, minutes: -1, endDay: "", endMinutes: -1, keptMinutes: -1, keptEndMinutes: -1,
                          rrule: "", reminder: "none", notes: "", defaultDay: day, manual: false, plain: false }, text, now, lang);
}

// The text typed as the title of a new item: the day and time in it move the form's
function formWithText(form, text, now, lang) {
    if (text === form.title && text !== "")
        return form;
    if (form.manual)
        return formWith(form, { title: text, plain: false });
    var found = recognize(text, now, lang, form.defaultDay);
    var date = found.day ? found : { day: form.defaultDay, minutes: -1, endDay: "", endMinutes: -1 };
    return formWith(form, {
        title: text, day: date.day, minutes: date.minutes, endDay: date.endDay, endMinutes: date.endMinutes, keptMinutes: -1, keptEndMinutes: -1,
        rrule: date.day && form.rrule ? ruleFrom(form.rrule, date.day) : "",
        reminder: date.day && validReminder(form.reminder, date.minutes >= 0) ? form.reminder : "none"
    });
}

// The title without the day and time found in it (the whole text when nothing else is left)
function typedTitle(text, now, lang) {
    var found = recognize(text, now, lang);
    return found.day && found.title ? found.title : String(text).trim();
}

// What was found in the text: 'Zítra 9:00', 'Dnes 14:00–16:00', 'Zítra 22:00 – po 30. 11. 6:00', or ""
function recognizedLabel(text, now, lang, onDay) {
    var found = recognize(text, now, lang, onDay);
    var label = pickedLabel(found.day, found.minutes, now, lang);
    if (!found.endDay)
        return label;
    return label + (found.endDay === found.day ? "–" + clockText(found.endMinutes)
        : " – " + pickedLabel(found.endDay, found.endMinutes, now, lang));
}

// The same in the form of a new item; nothing in a title that wasn't typed (plain, from an event)
function formRecognized(form, now, lang) {
    return form.plain ? "" : recognizedLabel(form.title, now, lang, form.defaultDay);
}

// The new item's fields from its form
function newFields(form, zone, now, lang) {
    return buildFields(form.plain ? form.title : typedTitle(form.title, now, lang), form.day, form.minutes, form.reminder, zone, form);
}

// The reminder the window can show and change: the first one matching a choice in its menu
function firstKnownReminder(reminders, hasTime) {
    for (var i = 0; i < reminders.length; i++) {
        var r = reminders[i];
        var list = hasTime ? TIMED_REMINDERS : DAY_REMINDERS;
        for (var j = 0; j < list.length; j++) {
            if (list[j][1] === null)
                continue;
            if (hasTime && r.kind === "before" && r.minutes === list[j][1])
                return { key: list[j][0], index: i };
            if (!hasTime && r.kind === "day" && r.days_before === list[j][1] && r.at === "09:00")
                return { key: list[j][0], index: i };
        }
    }
    return null;
}

// 'Týdně', 'Každý 2. týden', 'Nikdy'
function repeatLabel(rrule, lang) {
    if (!rrule)
        return t(lang, "repeat_never");
    var rule = parseRule(rrule);
    if (!rule)
        return t(lang, "repeat_custom");
    return rule.interval > 1 ? t(lang, "repeat_every_" + rule.freq, { n: rule.interval }) : t(lang, "repeat_" + rule.freq);
}

// The same with the weekdays and the end: 'Týdně · po, st · do 30. 11. 2026', 'Měsíčně · ještě 5×'
function repeatText(rrule, lang) {
    var rule = parseRule(rrule);
    var parts = [repeatLabel(rrule, lang)];
    if (rule && rule.freq === "WEEKLY" && rule.byDay.length > 0)
        parts.push(repeatForm(rrule).weekdays.map(function (wd) { return t(lang, "weekdays")[wd]; }).join(", "));
    var end = rule ? repeatEndText(isoOrNone(rule.until), rule.count || 0, lang) : "";
    return parts.concat(end ? [end] : []).join(" · ");
}

function isoOrNone(date) {
    return date ? isoDay(date) : "";
}

// 'do 30. 11. 2026', 'ještě 5×', or "" for a repeat without an end
function repeatEndText(until, count, lang) {
    if (count > 0)
        return t(lang, "times_more", { n: count });
    return until ? t(lang, "until", { when: formatDate(t(lang, "fmt_date_year"), parseDay(until), lang) }) : "";
}

// The item saved from the form. Everything the form doesn't show stays as it was (created_at,
// tz, the other reminders from TickTick).
function editedItem(item, form, now) {
    var edited = copyOf(item);
    var before = moments(item);
    var was = itemForm(item);
    var built = buildFields(form.title, form.day, form.minutes, form.reminder === "other" ? "none" : form.reminder, item.tz, form);
    edited.title = built.title;
    edited.notes = built.notes;
    edited.rrule = built.rrule;
    // A moment that didn't change keeps the way it was written (another zone's offset, seconds)
    if (!before || form.day !== was.day || form.minutes !== was.minutes) {
        edited.start = built.start;
        edited.all_day = built.all_day;
        edited.end = built.end;
    } else if (form.endDay !== was.endDay || form.endMinutes !== was.endMinutes) {
        edited.end = built.end;
    }
    // Reminders: only the one the window shows is replaced
    var hadTime = before ? !before.allDay : false;
    var hasTime = built.start !== null && !built.all_day;
    var reminders = (item.reminders || []).slice();
    if (built.start === null) {
        reminders = [];
    } else {
        if (before && hadTime !== hasTime)
            reminders = reminders.filter(function (r) { return r.kind === (hasTime ? "before" : "day"); });
        var old = before && hadTime === hasTime ? firstKnownReminder(reminders, hasTime) : null;
        var oldKey = old ? old.key : (reminders.length ? "other" : "none");
        if (form.reminder !== oldKey && form.reminder !== "other") {
            if (old)
                reminders.splice(old.index, 1);
            reminders = built.reminders.concat(reminders);
        }
    }
    edited.reminders = reminders;
    edited.updated_at = stampAfter(item.updated_at, now);
    return edited;
}

// ── countdowns, the same rules as android/…/logic/Countdowns.kt ──

// Set on new countdowns: 3 days before and on the day, at 9:00
var DEFAULT_COUNTDOWN_REMINDERS = [{ kind: "day", days_before: 3, at: "09:00" }, { kind: "day", days_before: 0, at: "09:00" }];
// The year kept in the date when the year isn't known (a leap year, so 29 February fits)
var UNKNOWN_YEAR = 2000;

function countdownDate(cd) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(String(cd.date || "")))
        return null;
    return parseDay(String(cd.date).substring(0, 10));
}

// The date in another year; 29 February falls on the 28th outside leap years
function inYear(date, year) {
    var length = new Date(year, date.getMonth() + 1, 0).getDate();
    return new Date(year, date.getMonth(), Math.min(date.getDate(), length));
}

// The next time the date comes, today included. A later date with a known year is that date.
function nextCountdownDay(cd, today) {
    var date = countdownDate(cd);
    if (!date)
        return null;
    today = midnight(today);
    if (cd.year_known && date >= today)
        return date;
    var thisYear = inYear(date, today.getFullYear());
    return thisYear >= today ? thisYear : inYear(date, today.getFullYear() + 1);
}

// The age on that birthday (or the years of another date), when the year is known
function ageAt(cd, on) {
    if (!cd.year_known)
        return null;
    var date = countdownDate(cd);
    if (!date)
        return null;
    var age = on.getFullYear() - date.getFullYear();
    return age > 0 ? age : null;
}

// 'dnes', 'den', 'dny', 'dní' under the number
function daysWord(n, lang) {
    return n === 0 ? t(lang, "days_0") : t(lang, "days", null, n);
}

// The countdown list: [{countdownId, name, sub, days, word, birthday}], soonest first
function countdownRows(countdowns, now, lang) {
    var today = midnight(now);
    var rows = [];
    for (var id in countdowns) {
        var cd = countdowns[id];
        if (cd.deleted_at)
            continue;
        var next = nextCountdownDay(cd, today);
        if (!next)
            continue;
        var age = ageAt(cd, next);
        var parts = [shortDate(next, lang)];
        if (age !== null)
            parts.push(t(lang, cd.kind === "other" ? "anniversary" : "will_be", { n: age }));
        else if (cd.kind === "other")
            parts.push(t(lang, "every_year"));
        var days = dayDiff(next, today);
        rows.push({ countdownId: cd.id, name: cd.name, sub: parts.join(" · "), days: days,
                    word: daysWord(days, lang), birthday: cd.kind !== "other" });
    }
    rows.sort(function (a, b) {
        return a.days - b.days || a.name.toLowerCase().localeCompare(b.name.toLowerCase());
    });
    return rows;
}

function countdownsToday(countdowns, now) {
    return countdownRows(countdowns, now, "cs").filter(function (row) { return row.days === 0; }).length;
}

// What the countdown window shows: {name, day, birthday, yearKnown, reminders}
function countdownForm(cd) {
    var date = countdownDate(cd);
    return { name: cd.name || "", day: date ? isoDay(date) : "", birthday: cd.kind !== "other",
             yearKnown: !!cd.year_known, reminders: (cd.reminders || []).length > 0 };
}

// The fields saved from the window; null without a name or a date. Reminders
// switched on keep what the countdown had, or get the usual two.
function countdownFields(form, previous) {
    var name = String(form.name || "").trim();
    if (!name || !form.day)
        return null;
    var date = parseDay(form.day);
    var reminders = [];
    if (form.reminders)
        reminders = previous && (previous.reminders || []).length > 0 ? previous.reminders
            : JSON.parse(JSON.stringify(DEFAULT_COUNTDOWN_REMINDERS));
    return {
        name: name,
        date: isoDay(form.yearKnown ? date : inYear(date, UNKNOWN_YEAR)),
        year_known: !!form.yearKnown,
        kind: form.birthday ? "birthday" : "other",
        reminders: reminders
    };
}

function newCountdown(fields, now) {
    var stamp = nowIso(now);
    var cd = { id: uuid(), name: "", date: "", year_known: false, kind: "birthday", reminders: [],
               created_at: stamp, updated_at: stamp, deleted_at: null };
    for (var key in fields)
        cd[key] = fields[key];
    return cd;
}

function editedCountdown(cd, fields, now) {
    var edited = copyOf(cd);
    for (var key in fields)
        edited[key] = fields[key];
    edited.updated_at = stampAfter(cd.updated_at, now);
    return edited;
}

// The date in the window: '6. 1. 2006', or '6. 1.' without the year
function countdownDayLabel(day, withYear, lang) {
    if (!day)
        return t(lang, "pick_date");
    var date = parseDay(day);
    return withYear ? formatDate(t(lang, "fmt_date_year"), date, lang) : shortDate(date, lang);
}

// ── background calendars (docs/archiv/podklady.md), the same rules as android/…/logic/Background.kt ──
//
// Events of someone else's .ics calendars, kept by the server. The widget shows the
// ones still to come beside the user's items, with a stripe in the calendar's colour;
// they are read-only and never ticked. The local copy of the events:
// {calendarId: {events_rev, events: [...]}}, downloaded again when events_rev changes.

// The calendars whose events must be downloaded: new ones and those whose events changed
function calendarsToFetch(calendars, events) {
    var ids = [];
    for (var id in calendars) {
        var calendar = calendars[id];
        if (calendar.deleted_at)
            continue;
        var kept = events[id];
        if (!kept || kept.events_rev !== calendar.events_rev)
            ids.push(id);
    }
    return ids.sort();
}

// The downloaded events without those of calendars that are gone
function keptEvents(calendars, events) {
    var kept = {};
    for (var id in events)
        if (calendars[id] && !calendars[id].deleted_at)
            kept[id] = events[id];
    return kept;
}

// Unique among the items and the other events; never sent anywhere
function eventKey(calendarId, event) {
    return "bg|" + calendarId + "|" + event.occurrence + "|" + event.uid;
}

// The event as an item, for the date rules shared with the user's own items
function eventItem(calendarId, event, lang) {
    return { id: eventKey(calendarId, event), title: String(event.title || "").trim() || t(lang, "untitled"),
             notes: event.notes || "", start: event.start || null, end: event.end || null, all_day: !!event.all_day };
}

// When something is over: its end; the end of its last day when all-day; its start when it has no end
function endsAt(m) {
    if (m.allDay)
        return addDays(m.end || m.start, 1);
    return m.end && m.end > m.start ? m.end : m.start;
}

function isOver(item, now) {
    var m = moments(item);
    return !m || endsAt(m) <= now;
}

function shownCalendars(calendars) {
    var shown = [];
    for (var id in calendars)
        if (!calendars[id].deleted_at && !calendars[id].hidden)
            shown.push(calendars[id]);
    return shown;
}

// The rows of the events still to come or under way, up to the end of the range; never overdue
function backgroundRows(calendars, events, now, lang, range) {
    var rows = [];
    var last = rangeEnd(range, now);
    shownCalendars(calendars).forEach(function (calendar) {
        var list = events[calendar.id] ? events[calendar.id].events || [] : [];
        for (var i = 0; i < list.length; i++) {
            var item = eventItem(calendar.id, list[i], lang);
            if (isOver(item, now))
                continue;
            var group = groupOf(item, now);
            if (group === "overdue" || group === "nodate" || last && midnight(whenOf(item, now)) > last)
                continue;
            var label = shortLabel(item, now, lang);
            rows.push({ key: item.id, taskId: item.id, title: item.title, date: label.text, tone: label.tone, note: "",
                        group: group, order: whenOf(item, now).getTime(),
                        place: calendar.position || 0, stripe: calendar.color || "#8F889B", done: false });
        }
    });
    return rows;
}

// {calendar, event} for a row's key, or null when it is gone
function findEvent(calendars, events, key) {
    for (var id in events) {
        var calendar = calendars[id];
        if (!calendar || calendar.deleted_at)
            continue;
        var list = events[id].events || [];
        for (var i = 0; i < list.length; i++)
            if (eventKey(id, list[i]) === key)
                return { calendar: calendar, event: list[i] };
    }
    return null;
}

// 'pondělí 30. listopadu' / 'Monday 30 November'
function longDate(date, lang) {
    return formatDate(t(lang, "fmt_long_date"), date, lang);
}

// 'pondělí 30. listopadu · 9:15–10:45', 'čtvrtek 24. prosince – sobota 26. prosince', …
function eventWhen(item, lang) {
    var m = moments(item);
    if (!m)
        return "";
    var start = longDate(m.start, lang);
    var sameDay = m.end && isoDay(m.end) === isoDay(m.start);
    if (m.allDay)
        return m.end && !sameDay ? start + " – " + longDate(m.end, lang) : start + " · " + t(lang, "all_day");
    if (!m.end || m.end - m.start === 0)
        return start + " · " + clockOf(m.start);
    if (sameDay)
        return start + " · " + clockOf(m.start) + "–" + clockOf(m.end);
    return start + " " + clockOf(m.start) + " → " + longDate(m.end, lang) + " " + clockOf(m.end);
}

// What the read-only detail shows: {calendarId, calendarName, color, title, label, when, location, repeat, notes}
function eventDetail(calendars, events, key, lang) {
    var found = findEvent(calendars, events, key);
    if (!found)
        return null;
    var item = eventItem(found.calendar.id, found.event, lang);
    return {
        calendarId: found.calendar.id,
        calendarName: found.calendar.name || "",
        color: found.calendar.color || "#8F889B",
        title: item.title,
        label: t(lang, "read_only", { calendar: found.calendar.name || "" }),
        when: capitalized(eventWhen(item, lang)),
        location: String(found.event.location || "").trim(),
        repeat: found.event.rrule ? repeatLabel(found.event.rrule, lang) : "",
        notes: String(found.event.notes || "").trim()
    };
}

// The form of a new task made from an event: the same title and time, nothing else (as draftForEvent in the app)
function eventForm(calendars, events, key, lang) {
    var found = findEvent(calendars, events, key);
    if (!found)
        return null;
    var form = itemForm(eventItem(found.calendar.id, found.event, lang));
    return formWith(form, { rrule: "", notes: "", reminder: "none", defaultDay: form.day, manual: true, plain: true });
}

// ── the calendar ───────────────────────────────────────────────

// 42 days from the Monday on or before the 1st: [{day, number, inMonth}]
function monthDays(year, month) {
    var first = new Date(year, month - 1, 1);
    var start = addDays(first, -((first.getDay() + 6) % 7));
    var days = [];
    for (var i = 0; i < 42; i++) {
        var date = addDays(start, i);
        days.push({ day: isoDay(date), number: date.getDate(), inMonth: date.getMonth() === month - 1 });
    }
    return days;
}

// The items (open, or ticked off for the history) and the events of the shown calendars that
// touch the days from `from` to `to` (dates), each occurrence of a repeating item on its own:
// [{item, m, stripe, place, repeating}]
// background: how far ahead of `now` the events show, one of ranges(true); what is over stays as history
function occurrencesBetween(items, calendars, events, from, to, now, lang, background) {
    var found = [];
    var ahead = rangeEnd(background, now);
    // A cheap look at the texts first: a day around, as they may be in another time zone
    var early = isoDay(addDays(from, -1)), late = isoDay(addDays(to, 1));
    var within = function (record) {
        var start = record.start.substring(0, 10);
        var end = record.end ? record.end.substring(0, 10) : start;
        return start <= late && (end < start ? start : end) >= early;
    };
    var touches = function (m) {
        return midnight(m.start) <= to && lastDay(m) >= from;
    };
    for (var id in items) {
        var item = items[id];
        if (!item.start || item.deleted_at)
            continue;
        var rule = item.done_at || !item.rrule ? null : parseRule(item.rrule);
        if (!rule && !within(item))
            continue;
        var m = moments(item);
        if (!rule) {
            if (touches(m))
                found.push({ item: item, m: m, stripe: "", place: 0, repeating: false });
            continue;
        }
        repeatDays(rule, midnight(m.start), to).map(function (day) { return shiftedTo(m, day); }).filter(touches)
            .forEach(function (at) { found.push({ item: item, m: at, stripe: "", place: 0, repeating: true }); });
    }
    (background === "none" ? [] : shownCalendars(calendars)).forEach(function (calendar) {
        (events[calendar.id] ? events[calendar.id].events || [] : []).forEach(function (event) {
            if (!event.start || !within(event))
                return;
            var item = eventItem(calendar.id, event, lang);
            var m = moments(item);
            if (touches(m) && (!ahead || midnight(m.start) <= ahead))
                found.push({ item: item, m: m, stripe: calendar.color || "#8F889B", place: calendar.position || 0, repeating: false });
        });
    });
    return found;
}

// The last day of the moments; an end before the start counts as none
function lastDay(m) {
    return midnight(m.end && m.end > m.start ? m.end : m.start);
}

function isDim(o, now) {
    return o.stripe !== "" ? endsAt(o.m) <= now : !!o.item.done_at;
}

function compared(a, b) {
    return a < b ? -1 : a > b ? 1 : 0;
}

// What is on each day from `from` to `to` ("2026-11-24"), as daysWith in android/…/logic/Calendar.kt:
// {"2026-11-24": [{itemId, title, time, until, allDay, part, occurrence, done, dim, stripe}]}
// part: "whole", or "first", "middle", "last" of an item over more days; occurrence: the day of
// a repeating item's occurrence, else ""; dim: ticked off, or an event that is over
function daysWith(items, calendars, events, from, to, now, lang, background) {
    var first = parseDay(from), last = parseDay(to);
    var days = {};
    occurrencesBetween(items, calendars, events, first, last, now, lang, background).forEach(function (o) {
        var m = o.m;
        var starts = midnight(m.start), ends = lastDay(m);
        var single = ends - starts === 0;
        for (var day = starts < first ? first : starts; day <= ends && day <= last; day = addDays(day, 1)) {
            var part = single ? "whole" : day - starts === 0 ? "first" : day - ends === 0 ? "last" : "middle";
            var key = isoDay(day);
            (days[key] = days[key] || []).push({ order: o, entry: {
                itemId: o.item.id,
                title: o.item.title,
                time: m.allDay ? t(lang, "all_day") : part === "whole" ? clockOf(m.start)
                    : part === "first" ? clockOf(m.start) + " →" : part === "last" ? "→ " + clockOf(m.end) : "→",
                until: !m.allDay && single && m.end && m.end > m.start ? clockOf(m.end) : "",
                allDay: m.allDay,
                part: part,
                occurrence: o.repeating ? isoDay(starts) : "",
                done: !!o.item.done_at,
                dim: isDim(o, now),
                stripe: o.stripe
            } });
        }
    });
    var untimed = function (e) { return e.allDay || e.part === "middle" ? 0 : 1; };
    for (var key in days)
        days[key] = days[key].sort(function (a, b) {
            return untimed(a.entry) - untimed(b.entry) || a.order.m.start - b.order.m.start || a.order.place - b.order.place
                || compared(a.entry.title.toLowerCase(), b.entry.title.toLowerCase());
        }).map(function (e) { return e.entry; });
    return days;
}

// The bars of the week from `monday`, each in the lowest free row (lane): the user's own items first,
// then the calendars in the user's order, then longer ones before shorter. from, to: 0 = Monday;
// openLeft, openRight: it goes on before or after this week
function weekBars(items, calendars, events, monday, now, lang, background) {
    var first = parseDay(monday), last = addDays(first, 6);
    var bars = occurrencesBetween(items, calendars, events, first, last, now, lang, background).map(function (o) {
        var starts = midnight(o.m.start), ends = lastDay(o.m);
        return { o: o, from: Math.max(0, dayDiff(starts, first)), to: Math.min(6, dayDiff(ends, first)),
                 openLeft: starts < first, openRight: ends > last };
    });
    bars.sort(function (a, b) {
        return (a.o.stripe !== "" ? 1 : 0) - (b.o.stripe !== "" ? 1 : 0) || a.o.place - b.o.place
            || (b.to - b.from) - (a.to - a.from) || a.from - b.from
            || (a.o.m.allDay ? 0 : 1) - (b.o.m.allDay ? 0 : 1) || a.o.m.start - b.o.m.start
            || compared(a.o.item.title.toLowerCase(), b.o.item.title.toLowerCase());
    });
    var taken = [];
    return bars.map(function (bar) {
        var lane = 0;
        var isFree = function (row) {
            for (var c = bar.from; c <= bar.to; c++)
                if (row[c])
                    return false;
            return true;
        };
        while (taken[lane] && !isFree(taken[lane]))
            lane++;
        taken[lane] = taken[lane] || [];
        for (var c = bar.from; c <= bar.to; c++)
            taken[lane][c] = true;
        return { itemId: bar.o.item.id, title: bar.o.item.title, from: bar.from, to: bar.to, lane: lane,
                 openLeft: bar.openLeft, openRight: bar.openRight, done: !!bar.o.item.done_at, dim: isDim(bar.o, now),
                 stripe: bar.o.stripe };
    });
}

// What of a week's bars fits in `rows` rows: {shown, more: [{count, own}] for each day}. A day with
// more than that has '+N' in the last row, so a bar there that touches such a day is hidden on all
// its days and counted on each of them. own: some of the hidden are the user's own
function fitWeek(bars, rows) {
    var over = [0, 1, 2, 3, 4, 5, 6].map(function (day) {
        return bars.some(function (b) { return b.lane >= rows && b.from <= day && day <= b.to; });
    });
    var hides = function (b) {
        return b.lane >= rows || (b.lane === rows - 1 && over.slice(b.from, b.to + 1).indexOf(true) >= 0);
    };
    return {
        shown: bars.filter(function (b) { return !hides(b); }),
        more: over.map(function (_, day) {
            var here = bars.filter(function (b) { return hides(b) && b.from <= day && day <= b.to; });
            return { count: here.length, own: here.some(function (b) { return b.stripe === ""; }) };
        })
    };
}

// The text on a calendar's colour, dark or white, whichever has the higher contrast (WCAG; as darkTextOn in the app)
function textOn(color) {
    var luminance = function (hex) {
        var parts = [1, 3, 5].map(function (i) {
            var c = parseInt(hex.substr(i, 2), 16) / 255;
            return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * parts[0] + 0.7152 * parts[1] + 0.0722 * parts[2];
    };
    var fill = luminance(color) + 0.05;
    return fill / (luminance("#101014") + 0.05) >= 1.05 / fill ? "#101014" : "#FFFFFF";
}

// Too small for titles: the colours of up to three dots under each day ("" for the user's own items)
function weekDots(bars) {
    return [0, 1, 2, 3, 4, 5, 6].map(function (day) {
        var colors = [];
        bars.forEach(function (b) {
            if (b.from <= day && day <= b.to && colors.length < 3 && colors.indexOf(b.stripe) < 0)
                colors.push(b.stripe);
        });
        return colors;
    });
}

// The calendar is one band of weeks, WEEKS_AROUND of them before the one with today and as many after it, as in the app
var WEEKS_AROUND = 53;

function weekStart(day) {
    var date = parseDay(day);
    return isoDay(addDays(date, -((date.getDay() + 6) % 7)));
}

// The Monday of the week `index` of the band, and the week of a day, the nearest one there is
function weekAt(today, index) {
    return isoDay(addDays(parseDay(weekStart(today)), 7 * (index - WEEKS_AROUND)));
}

function weekIndex(today, day) {
    var weeks = Math.round(dayDiff(parseDay(weekStart(day)), parseDay(weekStart(today))) / 7);
    return Math.max(0, Math.min(2 * WEEKS_AROUND, weeks + WEEKS_AROUND));
}

// The month a week belongs to, by its Thursday: {year, month}
function weekMonth(monday) {
    var thursday = addDays(parseDay(monday), 3);
    return { year: thursday.getFullYear(), month: thursday.getMonth() + 1 };
}

// The first week that belongs to the month `by` months from the one of this week
function monthJump(monday, by) {
    var from = weekMonth(monday);
    return weekStart(isoDay(new Date(from.year, from.month - 1 + by, 4)));
}

// 'T1' (ISO 8601: the week with the year's first Thursday)
function weekLabel(monday, lang) {
    var thursday = addDays(parseDay(monday), 3);
    return t(lang, "fmt_week", { n: Math.floor(dayDiff(thursday, new Date(thursday.getFullYear(), 0, 1)) / 7) + 1 });
}

// 'LED' above the first day of a month (Greek capitals have no accent)
function monthLabel(month, lang) {
    var name = t(lang, "months_short")[month - 1];
    return (lang === "el" ? name.normalize("NFD").replace(/\u0301/g, "").normalize("NFC") : name).toUpperCase();
}

// What fits in a calendar `width` by `height`: {weeks (a whole number of them in view), titles, lanes}. Weeks with titles
// have room for WEEK_LANES rows of bars (`row` tall, under the first `top`); where there aren't even WEEKS_TITLED of
// those, or the days are narrower than `narrow`, dots are enough (`small`)
var WEEK_LANES = 3;
var WEEKS_TITLED = 3;

function weeksIn(width, height, top, row, small, narrow) {
    var tall = top + WEEK_LANES * row, titles = Math.floor(height / tall) >= WEEKS_TITLED && width / 7 >= narrow;
    return { weeks: Math.max(titles ? WEEKS_TITLED : 2, Math.floor(height / (titles ? tall : small))), titles: titles,
             lanes: titles ? WEEK_LANES : 0 };
}

// The week at the top so that the one at `index` is in view, when `room` weeks are: it moves only as far as it must
function weekInView(top, index, room) {
    return index < top ? index : Math.max(top, index - Math.max(1, Math.floor(room)) + 1);
}

// How the band moves: one spring without a swing for the notches, the glides and a push. {at, speed} after `dt` seconds
// (at: in weeks of the band, speed: weeks per second, goal: the week it stops at, pull: SPRING where animations have
// their usual length)
var SPRING = 16;

function inBand(at) {
    return Math.max(0, Math.min(2 * WEEKS_AROUND, at));
}

function springStep(at, speed, goal, dt, pull) {
    var away = at - goal, change = (speed + pull * away) * dt, left = Math.exp(-pull * dt);
    return { at: inBand(goal + (away + change) * left), speed: (speed - pull * change) * left };
}

// The week a push of a touchpad or a finger runs out to
function pushedTo(at, speed) {
    return inBand(Math.round(at + speed * 0.22));
}

// Further away than WEEKS_GLIDED, most of the way is skipped: where the glide begins
var WEEKS_GLIDED = 6;

function glideFrom(at, goal) {
    return Math.max(goal - WEEKS_GLIDED, Math.min(goal + WEEKS_GLIDED, at));
}

// The rows of an open day, by time, the ticked-off ones in their place as well: [{key, taskId, title, note, date, tone, stripe, done, dim, canTick}]
// canTick: of a repeating item only its next occurrence, or a tick to take off
// ticks: see tickOff; an item keeps its history by itself, a ticked occurrence of a repeating one is there by its tick
function dayRows(items, calendars, events, day, now, lang, background, ticks) {
    var all = {}, ticked = {};
    for (var id in items)
        all[id] = items[id];
    (ticks || []).forEach(function (tick) {
        if (tick.after.done_at)
            return;
        var shown = copyOf(tick.before);
        shown.id = tick.key + "\u2713";
        shown.rrule = null;
        shown.done_at = tick.after.updated_at;
        all[shown.id] = shown;
        ticked[shown.id] = tick;
        ticked[tick.key] = tick;
    });
    var rows = (daysWith(all, calendars, events, day, day, now, lang, background)[day] || []).map(function (e) {
        var item = all[e.itemId], found = e.stripe !== "" ? findEvent(calendars, events, e.itemId) : null;
        var event = e.stripe !== "", tick = ticked[e.itemId];
        return {
            key: event ? e.itemId : tick ? tick.key : rowKey(item, e.occurrence),
            taskId: tick ? tick.before.id : e.itemId,
            title: e.title,
            note: event ? [found ? found.calendar.name || "" : "", e.dim ? t(lang, "over") : ""].filter(String).join(" · ")
                : e.done ? "" : String(item.notes || "").split("\n")[0].trim(),
            date: e.done ? t(lang, "done_lower") : e.until ? e.time + "–" + e.until : e.time,
            tone: !event && !e.done && parseDay(day) < midnight(now) ? "overdue" : "",
            stripe: e.stripe,
            done: e.done,
            dim: e.dim,
            canTick: !event && (e.done || e.occurrence === "" || e.occurrence === isoDay(moments(item).start))
        };
    });
    // (reopened elsewhere meanwhile: not there twice)
    return rows.filter(function (r) { return r.done || !ticked[r.key]; });
}

// 'Úterý 5. ledna', 'Pondělí 24. listopadu · dnes'
function dayTitle(day, now, lang) {
    return capitalized(longDate(parseDay(day), lang)) + (day === isoDay(now) ? " · " + t(lang, "days_0") : "");
}

// The add field of an open day: 'Přidat na úterý 5. ledna…'
function addOnText(day, lang) {
    var date = parseDay(day);
    return formatDate(t(lang, "add_on")[(date.getDay() + 6) % 7], date, lang);
}

function monthTitle(year, month, lang) {
    return capitalized(formatDate(t(lang, "fmt_month_title"), new Date(year, month - 1, 1), lang));
}

// ── managing the background calendars ──────────────────────────────
// They live on the server and change only with a connection. A calendar's form:
// {id ("" for a new one), fromFile, url, name, color, palette, fileName}

// The fixed colours (calendarColors in server/calendars.go), named in color_names
var CALENDAR_COLORS = ["#2FA39A", "#E08A3C", "#C26ACF", "#5BB8E8", "#6DAE4F", "#D9605A", "#C9A43A", "#8F889B",
    "#5C7FD6", "#9A7BE0", "#A5B93B", "#A9795A", "#B04A6E", "#E89A86", "#6CCBA0", "#B5A2E6"];
var MAX_CALENDAR_SIZE = 5 * 1024 * 1024;

// In the user's order
function managedCalendars(calendars) {
    return Object.keys(calendars).map(function (id) { return calendars[id]; })
        .filter(function (calendar) { return !calendar.deleted_at; })
        .sort(function (a, b) {
            return (a.position || 0) - (b.position || 0) || compared(a.created_at || "", b.created_at || "") || compared(a.id, b.id);
        });
}

// 'Zobrazeno 3 ze 4'
function calendarsShown(calendars, lang) {
    var list = managedCalendars(calendars);
    var shown = list.filter(function (calendar) { return !calendar.hidden; }).length;
    return list.length === 0 ? t(lang, "no_calendars") : t(lang, "calendars_shown", { n: shown, total: list.length }, shown);
}

// 'právě teď', 'před 5 min', 'před 2 h', 'dnes 6:00', '28. 11.' (as in the app)
function agoText(at, now, lang) {
    var minutes = Math.floor((now.getTime() - at.getTime()) / 60000);
    var diff = dayDiff(now, at);
    if (minutes < 1)
        return t(lang, "just_now");
    if (minutes < 60)
        return t(lang, "minutes_ago", { n: minutes });
    if (minutes < 6 * 60)
        return t(lang, "hours_ago", { n: Math.floor(minutes / 60) });
    if (diff === 0 || diff === 1)
        return t(lang, diff === 0 ? "today_lower" : "yesterday_lower") + " " + clockOf(at);
    return shortDate(at, lang);
}

function calendarError(code, lang) {
    var key = "calendar_error_" + code;
    return t(lang, TEXTS.en[key] ? key : "calendar_error_other");
}

// 'Aktualizováno před 12 min', 'Nahraný soubor · 28. 11.', 'Adresa neodpovídá · další pokus za hodinu'
function calendarState(calendar, now, lang) {
    var isUrl = calendar.source === "url";
    if (calendar.error_code)
        return calendarError(calendar.error_code, lang) + (isUrl ? " · " + t(lang, "retry_in_an_hour") : "");
    var fetched = calendar.last_fetch_at ? new Date(calendar.last_fetch_at) : null;
    if (!isUrl)
        return t(lang, "uploaded_file") + (fetched ? " · " + shortDate(fetched, lang) : "");
    return fetched ? capitalized(t(lang, "updated", { ago: agoText(fetched, now, lang) })) : "";
}

function calendarRows(calendars, now, lang) {
    return managedCalendars(calendars).map(function (calendar) {
        return { calendarId: calendar.id, name: calendar.name || "", color: calendar.color || "#8F889B",
                 state: calendarState(calendar, now, lang), failed: !!calendar.error_code, shown: !calendar.hidden };
    });
}

// The ids after moving one to another place, or null when nothing moves
function movedCalendar(calendars, id, to) {
    var ids = managedCalendars(calendars).map(function (calendar) { return calendar.id; });
    var from = ids.indexOf(id);
    if (from < 0 || to < 0 || to >= ids.length || to === from)
        return null;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    return ids;
}

// The calendars with positions by the ids
function withOrder(calendars, ids) {
    var out = {};
    Object.keys(calendars).forEach(function (id) {
        var at = ids.indexOf(id);
        out[id] = at < 0 ? calendars[id] : formWith(calendars[id], { position: at + 1 });
    });
    return out;
}

// The first fixed colour no calendar has yet (as the server picks one)
function freeColor(calendars) {
    var list = managedCalendars(calendars);
    var used = list.map(function (calendar) { return String(calendar.color).toUpperCase(); });
    var free = CALENDAR_COLORS.filter(function (color) { return used.indexOf(color) < 0; });
    return free.length > 0 ? free[0] : CALENDAR_COLORS[list.length % CALENDAR_COLORS.length];
}

function calendarForm(calendars, id) {
    var calendar = id ? calendars[id] : null;
    if (!calendar)
        return { id: "", fromFile: false, url: "", name: "", color: freeColor(calendars), palette: null, fileName: "" };
    return { id: calendar.id, fromFile: calendar.source !== "url", url: calendar.url || "", name: calendar.name || "",
             color: calendar.color || "#8F889B", palette: calendar.palette || null, fileName: "" };
}

// The colours to pick from: [{color, palette, name}]; a calendar's colour from the phone's wallpaper comes first
function calendarColors(calendar, lang) {
    var fixed = CALENDAR_COLORS.map(function (color, i) { return { color: color, palette: null, name: t(lang, "color_names")[i] }; });
    return calendar && calendar.palette
        ? [{ color: calendar.color, palette: calendar.palette, name: t(lang, "wallpaper_color", { place: calendar.palette, total: 16 }) }].concat(fixed)
        : fixed;
}

function sameColor(choice, form) {
    return (choice.palette || null) === (form.palette || null) && choice.color.toUpperCase() === form.color.toUpperCase();
}

function calendarFormReady(form) {
    return form.id !== "" || (form.fromFile ? form.fileName !== "" : form.url.trim() !== "");
}

// What to send for a new calendar (a file goes in the body, these in the address)
function newCalendarFields(form) {
    var fields = { color: form.color };
    if (form.name.trim() !== "")
        fields.name = form.name.trim();
    if (form.fromFile)
        fields.filename = form.fileName;
    else
        fields.url = form.url.trim();
    return fields;
}

// What an edit changed; {} when nothing did
function calendarChanges(form, calendar) {
    var fields = {};
    if (form.name.trim() !== "" && form.name.trim() !== calendar.name)
        fields.name = form.name.trim();
    if (!sameColor({ color: calendar.color || "#8F889B", palette: calendar.palette }, form)) {
        fields.color = form.color;
        if (form.palette)
            fields.palette = form.palette;
    }
    if (calendar.source === "url" && form.url.trim() !== (calendar.url || ""))
        fields.url = form.url.trim();
    return fields;
}

// A refused change in words, and the field it is about: "source", "name", "color" or ""
function calendarProblem(problem, lang) {
    if (problem.status === 0)
        return { field: "", text: t(lang, "needs_server") };
    if (problem.code === "invalid_color")
        return { field: "color", text: t(lang, "color_unsupported") };
    if (!problem.code)
        return { field: "", text: t(lang, "error", { error: problem.status + (problem.text ? " " + problem.text : "") }) };
    return { field: ["invalid_url", "unreachable", "http_status", "not_ical", "too_large", "too_many_events"].indexOf(problem.code) >= 0 ? "source"
                    : ["invalid_name", "name_taken"].indexOf(problem.code) >= 0 ? "name" : "",
             text: calendarError(problem.code, lang) };
}

// The code of the server's answer to a refused change: {"detail": …, "code": "name_taken"}
function problemCode(text) {
    try {
        return JSON.parse(text).code || "";
    } catch (e) {
        return "";
    }
}

// A text's size in UTF-8
function byteLength(text) {
    var size = 0;
    for (var i = 0; i < text.length; i++) {
        var unit = text.charCodeAt(i);
        size += unit < 0x80 ? 1 : unit < 0x800 || unit >= 0xd800 && unit < 0xe000 ? 2 : 3;
    }
    return size;
}

// The name a calendar gets from a file: its X-WR-CALNAME, else the file's name without .ics
function calendarNameOf(ics, fileName) {
    var line = ics.replace(/\r?\n[ \t]/g, "").split(/\r?\n/).filter(function (l) { return /^X-WR-CALNAME/i.test(l); })[0] || "";
    var name = line.slice(line.indexOf(":") + 1).trim().replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\n/g, " ").replace(/\\\\/g, "\\");
    return line.indexOf(":") >= 0 && name !== "" ? name : fileName.slice(fileName.lastIndexOf("/") + 1).replace(/\.ics$/i, "").trim();
}

// ── the logo as the sync button (docs/design/logo/logo-a-synchronizace.html) ──────────
//
// A disc with two clock hands cut out of it. In a field of 24 × 24, times in ms, angles in
// degrees clockwise from the right. The hands: a is the short one (up at rest), b the long
// one (right at rest, cut out to the edge). A tap winds the hands up until the server
// answers; then a bang and a tick, or the hands brake and the logo is crossed out. A sync
// nobody asked for only turns them calmly, and only when it takes over a second.

var LOGO_CHARGE = 2100;
var LOGO_BOOM = 620;
var LOGO_HOLD = 620;
var LOGO_BACK = 460;
var LOGO_BRAKE = 1600;
var LOGO_CROSS = 340;
var LOGO_PATIENCE = 1000;     // a sync nobody asked for shows after this
var LOGO_TOP = [5.2, 3.7];    // the full speed of the hands, degrees per ms
var LOGO_CALM = [0.3, 0.4];
var LOGO_TAIL = [1.75, 1.2];  // what a display can still show of the full speed
var LOGO_REST = { la: 4.4, lb: 11.4, x: 11.6, y: 12.3, w: 3 };
var LOGO_SPIN = { la: 4.8, lb: 6.2, x: 12, y: 12, w: 2.7 };
var LOGO_TICK = { la: 3.8, lb: 7.4, x: 10.5, y: 15, w: 2.8 };

function part(x) {
    return Math.max(0, Math.min(1, x));
}

function mix(a, b, k) {
    return a + (b - a) * k;
}

function easeInOut(x) {
    x = part(x);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function blendHands(p, q, k) {
    return { la: mix(p.la, q.la, k), lb: mix(p.lb, q.lb, k), x: mix(p.x, q.x, k), y: mix(p.y, q.y, k), w: mix(p.w, q.w, k) };
}

// How far hand i has turned after a tap: faster and faster, then at the full speed
function woundUp(i, t) {
    var c = Math.min(t, LOGO_CHARGE);
    return LOGO_TOP[i] * c * c * c * c / (4 * LOGO_CHARGE * LOGO_CHARGE * LOGO_CHARGE) + LOGO_TOP[i] * (t - c);
}

function turnedCalmly(i, t) {
    return LOGO_CALM[i] * (t - 200 * (1 - Math.exp(-t / 200)));
}

// Braking from `speed`, having turned by `over`: always forward, slower and slower, and it stops
// exactly at rest. {angle, speed (0-1 of the full one)} at the part p of the braking
function braked(speed, over, p, calm) {
    var left = speed * LOGO_BRAKE;
    over = over % 360;
    var way = (calm ? Math.ceil((left / 4 + over) / 360) : Math.floor((left / 3 + over) / 360 + 0.5)) * 360 - over;
    var e = left / way;
    return { angle: over + way * (1 - Math.pow(1 - p, e)), speed: Math.pow(1 - p, e - 1) };
}

// Waiting at the full speed, for as long as it takes: a slow breath in the light and in the
// shaking. Functions of time only, so there is no loop and no seam
function logoStrain(w) {
    var k = easeInOut(w / 500) * (0.5 - 0.5 * Math.cos(w / 1900 * Math.PI * 2));
    return { bright: 0.96 - 0.26 * k, shake: 0.95 - 0.4 * k, scale: 0.87 + 0.04 * k };
}

// run: what goes on. {kind: "tap", "quiet" (a sync nobody asked for), "cross" (only the line comes
// or goes), "still" (a tap with animations switched off) or "rest"; was: crossed out before;
// answer: when the server answered, ms from the start, -1 not yet; problem: ends crossed out}
function logoLength(run) {
    if (run.kind === "rest")
        return 0;
    if (run.kind === "cross")
        return LOGO_CROSS;
    if (run.answer < 0)
        return Infinity;
    if (run.kind === "still")
        return run.answer + (run.problem ? 0 : LOGO_BOOM + LOGO_HOLD);
    if (run.problem)
        return run.answer + LOGO_BRAKE + LOGO_CROSS;
    return run.answer + (run.kind === "tap" ? LOGO_BOOM + LOGO_HOLD + LOGO_BACK : LOGO_BRAKE);
}

// Where everything is at the time t of a run
function logoPose(run, t) {
    var pose = { hands: LOGO_REST, a: -90, b: 0, bright: 0, shake: 0, scale: 1, fan: 0, sweep: [0, 0],
                 blur: 0, tails: [0, 0], ring: 0, slash: 0, grey: 0 };
    // (the crossing line of the last time goes as something new starts)
    var leaving = function () {
        pose.slash = run.was ? 1 - easeInOut(t / 240) : 0;
        pose.grey = run.was ? 1 - easeInOut(t / 320) : 0;
    };
    var arriving = function (s) {
        pose.slash = easeInOut(s / LOGO_CROSS);
        pose.grey = easeInOut(s / LOGO_CROSS * 1.2);
    };
    var tick = function () {
        pose.hands = LOGO_TICK;
        pose.a = -135;
        pose.b = -45;
    };
    var answered = run.answer >= 0 && t >= run.answer;
    var s = t - run.answer;
    if (run.kind === "rest" || (run.kind === "still" && (!answered || run.problem))) {
        pose.slash = pose.grey = run.problem && (run.kind === "rest" || answered) ? 1 : 0;
    } else if (run.kind === "still") {
        tick();
    } else if (run.kind === "cross") {
        if (run.problem)
            arriving(t);
        else
            leaving();
    } else if (run.kind === "quiet") {
        if (!answered) {
            pose.hands = blendHands(LOGO_REST, LOGO_SPIN, easeInOut(t / 260));
            pose.a += turnedCalmly(0, t);
            pose.b += turnedCalmly(1, t);
            leaving();
        } else {
            var q = part(s / LOGO_BRAKE);
            pose.hands = blendHands(LOGO_SPIN, LOGO_REST, easeInOut((q - 0.62) / 0.38));
            pose.a += braked(LOGO_CALM[0], turnedCalmly(0, run.answer), q, true).angle;
            pose.b += braked(LOGO_CALM[1], turnedCalmly(1, run.answer), q, true).angle;
            if (run.problem)
                arriving(s - LOGO_BRAKE);
        }
    } else if (t < LOGO_CHARGE) {
        // Winding up: faster and faster, shaking more and more, turning white. From the middle the
        // hands are smeared by the way they make in a frame, or they would seem to jump
        var k = t / LOGO_CHARGE;
        pose.hands = blendHands(LOGO_REST, LOGO_SPIN, easeInOut(t / 260));
        pose.a += woundUp(0, t);
        pose.b += woundUp(1, t);
        pose.bright = 0.96 * Math.pow(k, 3.2);
        pose.shake = 0.95 * Math.pow(k, 2.6);
        pose.scale = 1 - 0.13 * Math.pow(k, 4);
        pose.fan = part((k - 0.45) / 0.45);
        pose.sweep = [LOGO_TOP[0] * k * k * k * 45, LOGO_TOP[1] * k * k * k * 45];
        leaving();
    } else {
        // At the full speed the hands would seem to stand or go back on a display: a smeared disc
        // with two slower tails takes their place
        var wait = (answered ? run.answer : t) - LOGO_CHARGE;
        var held = logoStrain(wait);
        var tail = function (i) { return woundUp(i, LOGO_CHARGE) - (i ? 0 : 90) + LOGO_TAIL[i] * (t - LOGO_CHARGE); };
        if (!answered) {
            pose.hands = LOGO_SPIN;
            pose.a += woundUp(0, t);
            pose.b += woundUp(1, t);
            pose.bright = held.bright;
            pose.shake = held.shake;
            pose.scale = held.scale;
            pose.fan = 1;
            pose.sweep = [LOGO_TOP[0] * 45, LOGO_TOP[1] * 45];
            pose.blur = part(wait / 180);
            pose.tails = [tail(0), tail(1)];
        } else if (run.problem) {
            var p = part(s / LOGO_BRAKE);
            var a = braked(LOGO_TOP[0], woundUp(0, run.answer), p, false);
            var b = braked(LOGO_TOP[1], woundUp(1, run.answer), p, false);
            pose.hands = blendHands(LOGO_SPIN, LOGO_REST, easeInOut((p - 0.62) / 0.38));
            pose.a += a.angle;
            pose.b += b.angle;
            pose.bright = held.bright * Math.pow(1 - p, 2.2);
            pose.shake = held.shake * Math.pow(1 - p, 4);
            pose.scale = mix(held.scale, 1, easeInOut(p * 1.6));
            pose.fan = part((a.speed - 0.09) / 0.5);
            pose.sweep = [LOGO_TOP[0] * a.speed * 45, LOGO_TOP[1] * b.speed * 45];
            pose.blur = part(wait / 180) * (1 - part(s / 260));
            pose.tails = [tail(0), tail(1)];
            arriving(s - LOGO_BRAKE);
        } else if (s < LOGO_BOOM) {
            // The bang: the tick is there at once, the disc jumps and settles, one ring runs out
            var o = s / LOGO_BOOM;
            tick();
            pose.bright = Math.pow(1 - o, 2.4);
            pose.scale = 1 + 0.36 * Math.exp(-5.2 * o) * Math.cos(o * 15);
            pose.ring = part(o + 0.02);
            pose.shake = 0.7 * Math.exp(-9 * o) * part(s / 90);
        } else {
            var r = easeInOut((s - LOGO_BOOM - LOGO_HOLD) / LOGO_BACK);
            pose.hands = blendHands(LOGO_TICK, LOGO_REST, r);
            pose.a = mix(-135, -90, r);
            pose.b = mix(-45, 0, r);
        }
    }
    return pose;
}

function thousandths(x) {
    return Math.floor(x * 1000 + 0.5) / 1000;
}

// What to draw at the time t of a run, one over another. bright and grey (0-1) mix white and then
// grey into the colour of the shapes in the tone "disc"; a cut takes away what is under it.
// {kind: "circle", at: [x, y], r, width (0: filled)} or {kind: "lines", lines: [[x1, y1, x2, y2]…], width}
// with round ends, all of the lines as one shape; each with alpha and tone "disc", "color" or "cut"
function logoFrame(run, t) {
    var pose = logoPose(run, t);
    var shapes = [];
    var h = pose.hands;
    var rad = Math.PI / 180;
    // The whole logo shakes, turns a little and changes its size
    var dx = pose.shake * (Math.sin(t * 0.151) + 0.6 * Math.sin(t * 0.267 + 1));
    var dy = pose.shake * (Math.sin(t * 0.173 + 2) + 0.6 * Math.sin(t * 0.241));
    var turn = pose.shake * 5 * Math.sin(t * 0.133 + 0.5) * rad;
    var cos = Math.cos(turn) * pose.scale, sin = Math.sin(turn) * pose.scale;
    var moved = function (x, y) {
        x -= 12;
        y -= 12;
        return [thousandths(12 + dx + x * cos - y * sin), thousandths(12 + dy + x * sin + y * cos)];
    };
    var circle = function (tone, at, r, width, alpha) {
        if (alpha > 0.001)
            shapes.push({ kind: "circle", tone: tone, at: at, r: thousandths(r), width: thousandths(width), alpha: thousandths(alpha) });
    };
    var lines = function (tone, list, width, alpha) {
        if (alpha > 0.001 && list.length > 0)
            shapes.push({ kind: "lines", tone: tone, lines: list, width: thousandths(width), alpha: thousandths(alpha) });
    };
    var line = function (x1, y1, x2, y2) {
        return moved(x1, y1).concat(moved(x2, y2));
    };
    var hand = function (deg, length) {
        return line(h.x, h.y, h.x + length * Math.cos(deg * rad), h.y + length * Math.sin(deg * rad));
    };
    // The way of a hand, as lines close to each other
    var fan = function (deg, length, sweep) {
        var list = [];
        if (sweep >= 4)
            for (var k = 0; k <= Math.ceil(sweep / 9); k++)
                list.push(hand(deg - Math.min(sweep, k * 9), length));
        return list;
    };

    circle("disc", [12, 12], 8.6 + 3.4 * pose.bright, 0, 0.3 * pose.bright);
    if (pose.ring > 0) {
        var left = 1 - pose.ring;
        var reach = 1 - left * left * left;
        circle("color", [12, 12], 8.6 + 8.5 * reach, 0.2 + 1.8 * left, 0.7 * left * left);
        var sparks = [];
        for (var i = 0; i < 12; i++) {
            var way = (i * 30 + 15) * rad;
            var from = 10 + (i % 2 ? 10 : 7) * reach;
            var to = from + 6 * left * Math.min(1, pose.ring * 6);
            sparks.push([from * Math.cos(way), from * Math.sin(way), to * Math.cos(way), to * Math.sin(way)]
                .map(function (v) { return thousandths(12 + v); }));
        }
        lines("color", sparks, 0.7, 1 - pose.ring * pose.ring);
    }
    circle("disc", moved(12, 12), 8.6 * pose.scale, 0, 1);
    var sharp = 1 - pose.blur;
    lines("cut", fan(pose.a, h.la, pose.sweep[0]), 2.7 * pose.scale, 0.5 * pose.fan * sharp);
    lines("cut", fan(pose.b, h.lb, pose.sweep[1]), 2.7 * pose.scale, 0.5 * pose.fan * sharp);
    if (pose.blur > 0) {
        circle("cut", moved(12, 12), 7.3 * pose.scale, 0, 0.2 * pose.blur);
        circle("cut", moved(12, 12), 4.6 * pose.scale, 0, 0.16 * pose.blur);
        [150, 105, 62, 24].forEach(function (sweep) {
            lines("cut", fan(pose.tails[0], h.la, sweep).concat(fan(pose.tails[1], h.lb, sweep)), 2.7 * pose.scale, 0.16 * pose.blur);
        });
    }
    lines("cut", [hand(pose.a, h.la), hand(pose.b, h.lb)], h.w * pose.scale, (1 - 0.72 * pose.fan) * sharp);
    if (pose.slash > 0) {
        var end = mix(4.6, 19.4, pose.slash);
        lines("cut", [line(4.6, 4.6, end, end)], 4.4 * pose.scale, 1);
        lines("disc", [line(4.6, 4.6, end, end)], 1.7 * pose.scale, 1);
    }
    return { bright: thousandths(pose.bright), grey: thousandths(pose.grey), shapes: shapes };
}

// The colour of the tone "disc": white and grey (0-1) mixed into [r, g, b] of 0-1
function logoColor(color, frame) {
    return color.map(function (v, i) { return mix(mix(v, 1, frame.bright), [0.608, 0.584, 0.576][i], frame.grey); });
}

// The button: what it shows between the taps and the syncs. problem: crossed out;
// since: when a sync nobody asked for began, -1 none; before: the syncs that had ended by the start
function logoAt(problem) {
    return { run: null, at: 0, before: 0, problem: !!problem, since: -1 };
}

// A tap; ignored (the same button returned) while the logo moves. still: animations are switched off
function logoTap(logo, finished, now, still) {
    if (logo.run)
        return logo;
    return { run: { kind: still ? "still" : "tap", was: logo.problem, answer: -1, problem: false },
             at: now, before: finished, problem: false, since: -1 };
}

// The button at the time `now`. sync: {configured, busy, finished (how many syncs ended), problem (of the last one)}
function logoNext(logo, sync, now, still) {
    if (!sync.configured)
        return logo.run || logo.problem || logo.since >= 0 ? logoAt(false) : logo;
    var run = logo.run;
    var t = now - logo.at;
    if (run && run.answer < 0) {
        // One more that ended is the answer; the winding up always ends
        if (sync.busy || sync.finished <= logo.before || t < (run.kind === "tap" ? LOGO_CHARGE : run.kind === "quiet" ? LOGO_PATIENCE : 0))
            return logo;
        run = { kind: run.kind, was: run.was, answer: t, problem: !!sync.problem };
        logo = { run: run, at: logo.at, before: logo.before, problem: logo.problem, since: -1 };
    }
    if (run) {
        if (t < logoLength(run))
            return logo;
        logo = logoAt(run.problem);
    }
    if (sync.busy) {
        // (with animations switched off there is nothing to wait for)
        if (still)
            return logo.since < 0 ? logo : logoAt(logo.problem);
        var since = logo.since < 0 ? now : logo.since;
        if (now - since < LOGO_PATIENCE)
            return since === logo.since ? logo : { run: null, at: 0, before: 0, problem: logo.problem, since: since };
        return { run: { kind: "quiet", was: logo.problem, answer: -1, problem: false }, at: now, before: sync.finished,
                 problem: logo.problem, since: -1 };
    }
    if (!!sync.problem !== logo.problem)
        return still ? logoAt(sync.problem)
            : { run: { kind: "cross", was: logo.problem, answer: 0, problem: !!sync.problem }, at: now, before: 0, problem: logo.problem, since: -1 };
    return logo.since < 0 ? logo : logoAt(logo.problem);
}

// When to look at the button again although nothing came: 0 with the next frame, -1 not at all
function logoWake(logo) {
    if (!logo.run)
        return logo.since < 0 ? -1 : logo.since + LOGO_PATIENCE;
    if (logo.run.kind !== "still")
        return 0;
    return logo.run.answer < 0 ? -1 : logo.at + logoLength(logo.run);
}

// What to draw now, for logoFrame()
function logoRun(logo) {
    return logo.run || { kind: "rest", was: false, answer: -1, problem: logo.problem };
}

// After a tap, what is wrong is told once the logo stands crossed out
function logoTells(logo) {
    return !logo.run || (logo.run.kind !== "tap" && logo.run.kind !== "still");
}

// ── the motion of ticking off ──────────────────────────────────
// The same as in the app (android/…/logic/Ticking.kt, docs/design/android/pohyb-a-vibrace.html): a pen writes the
// tick, a bang fills the box, and the ring of the bang settles round it as a clock that runs out. Times in ms,
// lengths in the logo's field of 24 × 24, where the box is TICK_BOX wide.

var TICK_BOX = 21.7;
var TICK_BOX_LINE = 1.9;
var TICK_PEN = 2.7;
var TICK_RAY = 1.6;
var TICK_DOWN = 60;          // the pen touches down, turns, and ends with the bang
var TICK_CORNER = 165;
var TICK_HIT = 330;
var TICK_LENGTH = 800;
var UNTICK_LENGTH = 200;
var TICK_QUIET = 180;        // a change nobody made here
var TICK_WAIT = 5000;        // how long a ticked row waits after the bang before it leaves
var RING_SETTLED = 460;      // the ring is settled and starts to run out
var ROW_AWAY = 260;          // a row leaves, the gap closes after it, the next row follows
var ROW_SHUT_FROM = 182;
var ROW_SHUT = 240;
var ROW_NEXT = 45;
var ROW_WAY = 130;           // how far to the side it goes, px

function between(t, from, to) {
    return part((t - from) / (to - from));
}

function soft(x) {
    return x * x * (3 - 2 * x);
}

function easeOut(x) {
    return 1 - Math.pow(1 - x, 3);
}

// One stroke of a pen: down by a, a turn, and up by b (0-1), `past` the end: the points [x, y, x, y…]
function penStroke(a, b, past) {
    if (a <= 0)
        return [];
    var x = 19 + 2.6 * past, y = 7 - 2.9 * past;
    var down = [5, 12, 5 + 5 * a, 12 + 5 * a];
    return b > 0 ? down.concat([10 + (x - 10) * b, 17 + (y - 17) * b]) : down;
}

// What is drawn at one moment. scale: of the box with the tick; edge: the empty box; fill: the full one, grown to
// `size`; pen: the written part of the tick, ink: the same over the full box in the colour read on it; then the ring
// and the eight rays; strike: how much of the title is struck through; grey: how far the row has gone grey
function tickRest() {
    return { scale: 1, edge: 1, fill: 0, size: 1, pen: [], ink: 0, ring: 0, ringRadius: 0, ringWidth: 0,
             rays: 0, rayFrom: 0, rayLength: 0, strike: 0, grey: 0 };
}

function rounded(frame) {
    for (var key in frame)
        frame[key] = key === "pen" ? frame.pen.map(thousandths) : thousandths(frame[key]);
    return frame;
}

function tickAt(t) {
    if (t <= 0)
        return tickRest();
    var after = t - TICK_HIT;
    var hit = between(t, TICK_HIT, TICK_HIT + 70);
    var wave = between(t, TICK_HIT, TICK_HIT + 380);
    return {
        scale: t >= TICK_LENGTH ? 1 : after < 0 ? 1 - 0.14 * easeOut(between(t, 0, 110))
            : 1 + 0.24 * Math.exp(-after / 95) * Math.cos(after / 62 + 0.9) * Math.min(1, after / 40) - 0.14 * Math.max(0, 1 - after / 40),
        edge: 1 - hit,
        fill: after > 0 ? 1 : 0,
        size: 0.3 + 0.7 * easeOut(hit),
        // The flick starts slowly and runs a little past its end
        pen: penStroke(soft(between(t, TICK_DOWN, TICK_CORNER)), Math.pow(between(t, TICK_CORNER + 15, TICK_HIT), 1.9),
                       between(t, 290, TICK_HIT) * (1 - easeOut(between(t, TICK_HIT, TICK_HIT + 130)))),
        ink: after > 0 ? 1 : 0,
        ring: after > 0 ? 1 - 0.25 * wave : 0,
        ringRadius: 11 + 7.5 * easeOut(between(t, TICK_HIT, TICK_HIT + 220)) - 3 * soft(between(t, TICK_HIT + 180, TICK_HIT + RING_SETTLED)),
        ringWidth: 1.7 + 1.5 * (1 - wave),
        rays: after > 0 ? 1 - wave : 0,
        rayFrom: 15 + 6 * easeOut(wave),
        rayLength: 3.5 * (1 - wave),
        strike: easeOut(between(t, TICK_HIT, TICK_HIT + 230)),
        grey: soft(between(t, TICK_HIT + 120, TICK_LENGTH))
    };
}

// The time t after the tap that ticked the box off
function tickFrame(t) {
    return rounded(tickAt(t));
}

// The time t after the tick was taken back, which had got to `from` before: calm, everything goes the way it came
function untickFrame(t, from) {
    if (t >= UNTICK_LENGTH)
        return tickRest();
    var k = 1 - soft(between(t, 0, UNTICK_LENGTH));
    // Not filled yet: the pen goes back
    if (from <= TICK_HIT)
        return tickFrame(from * k);
    var frame = tickAt(from);
    frame.scale = 1 + (frame.scale - 1) * k - 0.08 * Math.sin(Math.PI * between(t, 0, UNTICK_LENGTH));
    frame.edge = 1 - (1 - frame.edge) * k;
    frame.fill = frame.ink = k;
    frame.pen = penStroke(between(k, 0, 0.35), between(k, 0.35, 1), 0);
    frame.ring *= k;
    frame.rays *= k;
    frame.strike *= k;
    frame.grey *= k;
    return rounded(frame);
}

// A short change without the bang, k 0-1: one that came from elsewhere
function quietTickFrame(k) {
    var frame = tickRest();
    if (k <= 0)
        return frame;
    frame.edge = 1 - k;
    frame.fill = frame.strike = frame.grey = k;
    frame.ink = 1;
    frame.pen = penStroke(between(k, 0, 1 / 3), between(k, 1 / 3, 1), 0);
    return rounded(frame);
}

// One box: whether it is ticked and how it got there. kind: "tick", "untick", "quiet", "" at rest; at: since when;
// from: where the tick it takes back had got to. still: animations are switched off
function boxAt(done) {
    return { done: !!done, kind: "", at: 0, from: 0 };
}

function boxLength(box) {
    return { tick: TICK_LENGTH, untick: UNTICK_LENGTH, quiet: TICK_QUIET }[box.kind] || 0;
}

function boxMoves(box, now) {
    return now - box.at < boxLength(box);
}

function boxTap(box, now, still) {
    return { done: !box.done, kind: still ? "" : box.done ? "untick" : "tick", at: now,
             from: box.done && box.kind === "tick" ? Math.min(now - box.at, TICK_LENGTH) : TICK_LENGTH };
}

// What the data say, when it isn't what the box shows already
function boxFollow(box, done, now, still) {
    return box.done === !!done ? box : { done: !!done, kind: still ? "" : "quiet", at: now, from: 0 };
}

function boxFrame(box, now) {
    if (!boxMoves(box, now))
        return box.done ? tickFrame(TICK_LENGTH) : tickRest();
    var t = now - box.at;
    if (box.kind === "tick")
        return tickFrame(t);
    if (box.kind === "untick")
        return untickFrame(t, box.from);
    var k = soft(between(t, 0, TICK_QUIET));
    return quietTickFrame(box.done ? k : 1 - k);
}

// The ticked rows that wait for a moment when they can still be taken back: {rows: {key: {was, reset}}, due}. All of
// them leave together, TICK_WAIT after the last tick, so the list never moves while more are being ticked off.
// was: how much of its ring a row had left at `reset`, when it started to fill up again
function noWaiting() {
    return { rows: {}, due: 0 };
}

function isWaiting(waiting) {
    return Object.keys(waiting.rows).length > 0;
}

function waitTicked(waiting, key, now, still) {
    var rows = {};
    for (var id in waiting.rows)
        rows[id] = { was: waitLeft(waiting, id, now), reset: now };
    rows[key] = { was: 1, reset: now };
    return { rows: rows, due: now + TICK_WAIT + (still ? 0 : TICK_HIT) };
}

function waitBack(waiting, keys) {
    var rows = {};
    for (var id in waiting.rows)
        if (keys.indexOf(id) < 0)
            rows[id] = waiting.rows[id];
    return { rows: rows, due: waiting.due };
}

// How much of the ring of a row is left, 0-1
function waitLeft(waiting, key, now) {
    var row = waiting.rows[key];
    if (!row)
        return 0;
    var real = part((waiting.due - now) / (TICK_WAIT - RING_SETTLED));
    return thousandths(row.was + (real - row.was) * easeOut(between(now - row.reset, 0, 220)));
}

// The same by whole seconds, with animations switched off, and when the next one begins
function waitLeftBySeconds(waiting, key, now) {
    return waiting.rows[key] ? part(Math.ceil((waiting.due - now) / 1000) * 1000 / TICK_WAIT) : 0;
}

function waitNextSecond(waiting, now) {
    var left = waiting.due - now;
    return left <= 0 ? 0 : (left - 1) % 1000 + 1;
}

// The ring swells a little with every second
function waitBeat(waiting, now) {
    var left = waiting.due - now;
    if (!isWaiting(waiting) || left <= 0 || left > TICK_WAIT - 1000)
        return 0;
    return thousandths(Math.exp(-(1000 - ((left - 1) % 1000 + 1)) / 110));
}

// Which rows of the list (listed()) leave, and their place in the order: {key: 0…}. A heading goes with the last row
// of its group, when all of them go; a folded group keeps its heading
function leavingPlaces(rows, keys) {
    var places = {};
    var count = 0, heading = "", stays = true;
    var close = function () {
        if (!stays)
            places[heading] = count - 1;
    };
    rows.forEach(function (one, i) {
        if (one.heading) {
            close();
            heading = one.key;
            stays = !rows[i + 1] || !!rows[i + 1].heading;
        } else if (keys.indexOf(one.key) >= 0) {
            places[one.key] = count++;
        } else {
            stays = true;
        }
    });
    close();
    return places;
}

// How far the row number i of those that leave has gone to the side, and how far its gap has closed, t from the start
function rowAway(t, i) {
    return thousandths(soft(between(t - i * ROW_NEXT, 0, ROW_AWAY)));
}

function gapShut(t, i) {
    return thousandths(soft(between(t - i * ROW_NEXT, ROW_SHUT_FROM, ROW_SHUT_FROM + ROW_SHUT)));
}

function leavingLength(rows) {
    return ROW_SHUT_FROM + ROW_SHUT + Math.max(0, rows - 1) * ROW_NEXT;
}

// The panel that comes from below over the card of a desktop widget: as tall as its content, at most 94 % of
// the card; over the whole card when that is lower than SHEET_SMALL lines of text (about 420 px)
var SHEET_SMALL = 23;
var SHEET_MOST = 0.94;

function sheetHeight(content, card, line) {
    return card < SHEET_SMALL * line ? card : Math.min(Math.ceil(content), Math.round(card * SHEET_MOST));
}

// An open day leaves the calendar above it in view, and is as tall whatever is in it
var DAY_MOST = 0.52;
var DAY_LEAST = 9;

function dayHeight(card, line) {
    return Math.round(Math.min(card, Math.max(card * DAY_MOST, DAY_LEAST * line)));
}

// The names of the pages beside the logo and the gear, `names` wide together in the font size `font`
// with `gap` between the three: first the gaps shrink, then the letters, down to minGap and minFont;
// what doesn't fit even so scrolls sideways. {gap, font}
function fitTabs(width, names, gap, minGap, font, minFont) {
    if (names <= 0 || names + 2 * gap <= width)
        return { gap: gap, font: font };
    var left = Math.floor((width - names) / 2);
    return left >= minGap ? { gap: left, font: font }
        : { gap: minGap, font: Math.max(minFont, Math.min(font, Math.floor((width - 2 * minGap) / names * font * 2) / 2)) };
}
