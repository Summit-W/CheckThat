# Sync protocol

What every CheckThat client (Android, Plasma, GNOME, Cinnamon, Windows) and the server agree on.
The rules here are implemented once per language: `desktop/plasmoid/contents/code/logic.js`
(Plasma, GNOME and Cinnamon), `windows/CheckThat.Core/Rules.cs` and `android/…/logic/*.kt`. The answers
`logic.js` gives are saved in [`logic-cases.json`](logic-cases.json); the Windows and Android
tests check their rules against them (see [README](README.md)).

## Endpoints

Every request except `health` carries `Authorization: Bearer <device token>` (one token per
device, read and write; `checkthat token create <name>`). Errors are JSON `{"detail": "…"}`.

| Request | Answer |
| --- | --- |
| `GET /api/v1/health` | `{status, version, mirrors}`, no token |
| `GET /api/v1/sync?since=<rev>` | `{rev, data_id, items, countdowns, calendars}`: every record with a rev above `since` |
| `POST /api/v1/sync` `{items, countdowns}` | `{rev, applied: [id…], stale: [id…]}` |
| `GET /api/v1/calendars/{id}/events` | `{calendar_id, events_rev, events}` of one background calendar |
| `PUT /api/v1/calendars/order` `{ids: [id…]}` | `{calendars}` in the new order; unknown ids are skipped, calendars not named stay behind the others |
| `GET/POST/PATCH/DELETE /api/v1/calendars…` | managing background calendars (`docs/archiv/podklady.md`) |

Limits on POST: 5 MB (413) and 1000 items + 1000 countdowns (422); clients send a longer outbox in
batches of 1000. One invalid record refuses the whole request with 422; clients then send that
batch's records one by one and drop the refused ones (a notice names them).
401 means the token is unknown or revoked.

## Records

- **Item:** `id` (made by the client), `title`, `notes`, `start` and `end` (a date `2026-11-24`
  for whole days, or RFC 3339 with an offset), `all_day`, `tz`, `rrule`, `reminders`,
  `done_at`, `created_at`, `updated_at`, `deleted_at`, `rev`.
- **Countdown:** `id`, `name`, `date`, `year_known`, `kind`, `reminders`, `created_at`,
  `updated_at`, `deleted_at`, `rev`.
- **Calendar** (background, owned by the server; never sent up): metadata with `events_rev`.
  `color` is always the real colour every client shows. `palette` (1–16) is set when the phone took it from
  the wallpaper: then `color` can be any `#RRGGBB`, and sending `color` alone makes it a fixed one again
  (one of eight; `palette` without `color` is refused as `invalid_color`). `position` is the user's order
  of the calendars, from 1: at the same time it decides before the title, own items first.
  Its occurrences come from the events endpoint, already expanded.
- Nothing is ever removed: deleting sets `deleted_at`, so the deletion syncs.

## Rules

1. **Revisions.** The server keeps one counter `rev` for all records. Every stored change gets
   the next value. A client keeps the highest `rev` it has seen and asks for `since=<that>`.
2. **Last write wins.** The server stores an incoming record unless its own copy has a later
   `updated_at` (then the id is `stale`). The same `updated_at` with the same content is a
   repeated send: `applied`, no new rev. With other content the incoming one is stored.
   **The server's clock decides:** an `updated_at` (or `created_at`) later than the server's
   now is stored as now, and a stored stamp ahead of now counts as now when compared. A device
   whose clock runs ahead can't win every later conflict.
3. **Stamps.** `updated_at` has whole seconds (`2026-11-24T11:00:00Z`). A record's next version
   is always stamped later than its last change: one second later when that was within this
   second (`stampAfter`). Two versions with the same stamp would be taken for one.
4. **Outbox.** A change is applied to the local copy at once and waits in the outbox; a newer
   change of the same record replaces the waiting one. After a POST the records the server took
   leave the outbox unless they changed again meanwhile (`afterSent`: same id and `updated_at`).
   Downloaded records never overwrite one that waits in the outbox.
5. **Order of a sync.** POST the outbox, then GET `since`, then fetch the events of every
   calendar whose `events_rev` differs from the one kept.
6. **Starting over.** The local copy is dropped and everything downloaded from `since=0`, keeping
   the outbox (`mustRestart` + `restart`), when:
   - the server sends another `data_id` than the copy came from (a restore from a backup gives
     the data a new one), or
   - the server's `rev` is lower than the client's (its database was replaced by an older copy).
7. **What a client keeps.** A client saves its copy only when a download brought something
   (`brings`). The desktop widgets show only open records, so their copy drops ticked-off and
   deleted ones once they don't wait in the outbox (`mergeChanges`); one opened again elsewhere
   comes back with the sync. Android keeps ticked-off items for the history in its calendar and
   drops deleted ones. After a sync that brought nothing, clients don't redraw or replan anything.
8. **Local format.** Each client keeps a `DATA_VERSION` with its copy (3 on the desktops, 4 on Android). An update that
   needs more than the copy holds raises it, and the client downloads from 0 once.

## Changing the protocol

Old clients must keep working with a new server and the other way round, because the server and
the apps are updated separately: add fields, never rename or remove them; servers ignore
unknown fields (0.15.2 and older refuse them with 422), clients ignore unknown fields. After changing a rule in
`logic.js`, regenerate `logic-cases.json` and make `Rules.cs` and the Kotlin rules match.
