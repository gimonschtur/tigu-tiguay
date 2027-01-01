# Architecture

The score tracker is a static single-page app served by Netlify. The scoring
phone keeps the session in its own browser and uploads a copy to a free-tier
cloud database, where viewers and displays read it.

## System context

```mermaid
flowchart TB
    tracker["Score tracker<br/>(game master's phone)"]
    viewer["Viewer<br/>(phone, view-only)"]
    display["Display<br/>(projector / TV tab)"]

    subgraph device["Scoring device browser"]
        app["Tigu-Tiguay PWA<br/>React app"]
        ls[("localStorage<br/>session + history")]
        sw["Service worker<br/>offline cache"]
    end

    netlify["Netlify CDN<br/>static files"]
    cloud[("Free-tier cloud DB<br/>live sessions")]

    tracker -->|"enters scores"| app
    app <-->|"read / write JSON"| ls
    sw -.->|"serves cached files offline"| app
    netlify -->|"HTML, JS, CSS, icons"| app
    display -->|"same device, second tab"| app
    app -->|"uploads after each save"| cloud
    viewer -->|"polls every 2.5 s"| cloud
    otherdisplay["Display<br/>(another device)"] -->|"polls every 2.5 s"| cloud
```

A display in a second tab on the scoring device reads `localStorage`, so it
works with no internet. Displays and viewers on other devices need it.

## Layers

The code has three layers. Pages never touch `localStorage` directly; they
go through the repository module, which is the single place that reads and
writes data.

```mermaid
flowchart TB
    subgraph ui["UI layer — src/pages, src/components"]
        pages["Pages (one per route)<br/>Home, LiveScoring, Leaderboard, …"]
        shared["Shared components<br/>TopBar, PersistentPane, NavigateSheet"]
    end
    subgraph domain["Data layer — src/lib"]
        repo["repository.js<br/>sessions, scores, totals, audit"]
        sync["cloudSync.js<br/>background upload"]
        view["viewer.js<br/>polling, read-only"]
        cloudjs["cloud.js<br/>database calls"]
        ids["id.js<br/>IDs, join codes, question prefixes"]
    end
    subgraph storage["Storage — browser"]
        ls[("localStorage<br/>5 keys")]
    end

    pages --> shared
    pages --> repo
    pages -->|"SessionCreate only"| ids
    sync --> repo
    sync --> cloudjs
    view --> cloudjs
    pages -->|"Watch only"| view
    repo --> ids
    repo --> ls
```

| Layer | Responsibility | Rules |
|---|---|---|
| UI | Render screens, hold **staged** (unsaved) input in component state, navigate | No direct storage access; derive totals through the repository |
| Data | Create and end sessions, commit scores, compute totals, filter the audit trail | Pure functions over a session object, plus `load`/`save` helpers |
| Storage | Persist JSON | Five keys; see [Data model](data-model.md#storage-keys) |

Scoring screens never wait for the cloud. They save through the repository,
which then tells `cloudSync.js` that there is something to upload.

## Runtime view

```mermaid
flowchart TB
    open(["Open app"]) --> entry{"Returning editor<br/>with active session?"}
    entry -->|yes| home["Home"]
    entry -->|no| landing["Landing"]
    landing -->|"Start a session"| create["Session creation"] --> home
    landing -->|"Join a session"| join["Join"] --> board["Leaderboard or Display"]
    home --> score["Live scoring"] -->|"Save and next"| score
    home --> other["Leaderboard · Deduct · Audit ·<br/>Manage teams · Display"]
    home -->|"End session"| final["Final results"] --> landing
```

Every in-session screen re-reads the session from `localStorage` when it
mounts, so screens never hold stale shared state. Display mode also polls
every 2 seconds.

## Deployment

```mermaid
flowchart LR
    dev["Developer"] -->|"git push"| gh["GitHub<br/>gimonschtur/tigu-tiguay"]
    gh -->|"webhook"| nb1["Netlify build: app<br/>base trivia-tracker/<br/>npm run build"]
    gh -->|"webhook"| nb2["Netlify build: docs<br/>base docs-site/<br/>mkdocs build"]
    nb1 --> cdn1["App site<br/>dist/"]
    nb2 --> cdn2["Docs site<br/>site/"]
    cdn1 --> phone["Phone: install PWA<br/>(Add to Home Screen)"]
```

Both sites build from the same repository with separate base directories,
so code and docs ship from one commit. See
[Build, test, and deploy](build-test-deploy.md).

## Cloud sync (FR-M23)

```mermaid
sequenceDiagram
    participant E as Scoring phone
    participant C as Cloud DB
    participant V as Viewer / Display
    E->>E: save to localStorage, revision + 1
    E->>C: push_session(code, token, revision, session)
    Note over E: No internet: retry every 5 s and when back online
    loop every 2.5 seconds
        V->>C: fetch_session(code, known revision)
        C-->>V: unchanged, or the new session
    end
```

- **Whole session per upload.** One upload catches up after a lost
  connection, and repeating an upload is harmless.
- **One writer.** The phone creates a secret token per session. The database
  stores only its hash and refuses uploads without it (FR-M10).
- **No stale overwrites.** An upload with an older revision is ignored
  (NFR-M04).
- **No direct table access.** The public key can call only the two functions
  in `supabase/migrations/`. Anyone with the join code can read the scores.
- **Limits.** 1 MB per session and 100 new sessions a day, to contain abuse.
- **Pausing.** The free tier pauses a database after about a week of low
  use. Open it a few days before an event and resume it if needed.

## Quality attributes

| Need | How the design meets it |
|---|---|
| No data loss on refresh or restart (NFR-M03) | Every commit writes the whole session to `localStorage` immediately |
| Fast entry under time pressure (UX-M27) | Large tap targets, one screen per question, all-teams button |
| Works with poor venue Wi-Fi (NFR-S02) | Service worker caches the app; scores save on the phone and upload later |
| Correct totals after edits (FR-M11) | Totals derive from the audit trail; the latest entry per question wins |
| Low cost and effort (NFR-M07) | Static hosting, no server, free tiers only |
