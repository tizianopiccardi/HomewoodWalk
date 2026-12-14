# Homewood on Foot

[Explore the campus](https://homewoodwalk.com/) · [Start at Gilman Hall](https://homewoodwalk.com/?walk=gilman-hall&light=morning) · [Sources and credits](SOURCES.md)

Homewood on Foot is a multiplayer 3D walk through the Johns Hopkins University Homewood campus in Baltimore. Open it in a browser, pick a display name and join the walk. You can cross the quads, follow the paths through the Breezeway, meet other visitors and find the dancing Blue Jays.

This guide covers the **December 14, 2026 campus update**. It includes 74 building footprints, terrain, outdoor stairs and ramps, four lighting presets, spatial audio and a shared multiplayer room. The model combines surveys and photographs from different dates. Some entrances, slopes, railings and collisions are approximate. Use the [university accessibility map](https://www.jhu.edu/assets/uploads/2022/08/JHU-Accessibility-Map.pdf) for route planning.

**Public checkout.** Birdsong and sound effects are included. The copyrighted music, its mobile segments, original reference imagery and Blender project files stay outside Git. The walk runs without the song. Some asset rebuilds and photo comparisons require those separate inputs. Never put keys, analytics or visitor feedback in the repository or web root.

## Run locally

Use Node.js 24.24 or newer, npm and a browser with WebGL 2. From the project root, run the following commands.

```sh
npm ci
npm run dev -- --port 5187
```

Open [localhost on port 5187](http://127.0.0.1:5187/), enter a name and select **Join walk**. Open a second tab with another name to try multiplayer. The Vite plugin starts a local room on port 4198 or connects to the one already running there. The processed models, textures, audio and map data are included, so you can run the walk without Blender, Python or a mapping API key.

To try the production build, stop the development server and run the following commands.

```sh
npm run build
npm start
```

Visit [localhost on port 4198](http://127.0.0.1:4198/). The Node server serves `dist/` and the WebSocket endpoint at `/live`. Set `HOST` and `PORT` to change its listening address. For hosting, forward WebSocket upgrades and keep one Node process per shared room. The live room resets when the process restarts. Passport data lives in memory by default. For a persistent local room with passkeys, set up a private directory outside the project and start the built server as follows.

```sh
mkdir -p -m 700 "$HOME/.homewood"
HOMEWOOD_STATS_DIR="$HOME/.homewood" HOMEWOOD_ORIGIN=http://localhost:4198 npm start
```

Open [localhost](http://localhost:4198/) using the exact host and port configured. The 127.0.0.1 URL supports guests. Use localhost or HTTPS for passkeys. Avoid mixing origins or sharing one production process with a development server.

[The deployment directory](deploy/) contains the packaging script, service unit and web server configuration.

### Hosting safely

Use the built site in production. Keep the Node listener on loopback and serve only `dist/` as static content. The [Nginx example](deploy/homewood-locations.conf) expects Cloudflare in front of homewoodwalk.com. Adapt the hostname, WebSocket origin, TLS settings and trusted proxy ranges for your own host. Configure HTTPS all the way to the origin and keep the development server private.

The dashboard and feedback endpoint stay disabled without an admin credential. The [systemd service](deploy/homewood.service) expects the credential outside the checkout at `/etc/homewood/admin.json`. The [credential generator](deploy/admin-key.mjs) reads a password from standard input. Protect its output like a password. Keep the service state directory private, including its inbox key, feedback and activity data.

The [HTTP configuration](deploy/homewood-http.conf) includes both [the Cloudflare access checks](deploy/homewood-edge.conf) and [application routes](deploy/homewood-locations.conf). Install both snippets under /etc/nginx/snippets. Update the trusted networks against [Cloudflare’s published ranges](https://www.cloudflare.com/ips/). Provision a certificate for both proxied names before enabling the HTTPS listener. Keep the ACME webroot at /var/www/homewood-acme, enable automatic renewal and reload Nginx after certificate changes. The example redirects www and HTTP to the canonical HTTPS origin. Use Full (strict) in Cloudflare.

Email sign-in is optional. Set `HOMEWOOD_MAIL=1` only with a loopback SMTP service on port 25 configured to send and DKIM-sign mail for mail.homewoodwalk.com. Set the sender in [passport-mail.mjs](server/passport-mail.mjs) for other installations. Configure matching forward and reverse DNS, SPF, DKIM and DMARC. Keep private keys on the mail host. Inbound mail routing at the root domain is independent. The game database stores a keyed digest of a normalized email address. The mail system necessarily processes recipients and may log them. Codes last ten minutes, work in the requesting browser only, and allow five attempts.

Build releases from a clean public checkout using `npm ci`, `npm run build` and `sh deploy/package.sh release`. The packaging script rejects local music. Keep runtime data outside release directories. Back up the private SQLite database using SQLite’s backup API, or stop the service before copying the database and its WAL. Set `HOMEWOOD_VERSION` to identify the release in event data.

## Explore and play

On a phone, use the left stick to walk, drag to look around and tap the action icons. Tap the minimap to choose a destination. The speaker button controls all sound, including music near a Jay.

| Desktop control | Action |
| --- | --- |
| WASD, Shift, Space | Walk, hold Shift to run, jump |
| Click or drag, Esc | Look around, release the pointer |
| M | Open the map and search for a building or Jay |
| L, F, H | Cycle lighting, toggle cinematic effects where supported, hide or show controls |
| R, E | Open the passport, interact with a nearby find or deliver a postcard |
| T, Y | Chat nearby or globally. Enter sends and Esc closes |
| B, V, J | Start or stop dancing, cheer, join or leave a flash mob |
| P | Open the group selfie camera. Drag to frame, then press Enter for a three-second timer |
| C, G | Throw confetti at a visitor within 12 m, launch fireworks |

Nearby chat reaches people within 18 m. Your message appears at the top of your screen and above your avatar for eight seconds. Global messages appear on the left and fade after nine seconds, disappearing at twelve. The map has separate controls for each channel. Flash mobs run for one minute every ten minutes. The first confetti hit starts a one-minute scoring round.

### The campus passport

Join with a random name or choose your own. Guest progress follows a browser cookie for up to 90 days. Choose **Create account** on entry or in **Passport → Profile** at any point to keep your progress under a passkey or an email sign-in. Sign in with the same method on another device. You can merge guest stamps, notes and postcards during sign-in. A display name alone does not recover an account.

* **Today** gives you a clue for the Golden Jay, which moves at midnight in Baltimore. Follow the nearby direction and distance cue to a gold bird on a blue pedestal. Press **E** or tap the prompt to collect the daily stamp. Visit buildings and join social activities to fill **Stamps**.
* **Today → Campus boards** takes you to wall-mounted boards at the Keyser side of the Breezeway, the Beach side of Eisenhower Library, Barton Hall on Wyman Quad and AMR II on Freshman Quad. Press **E** or tap **Read campus board**. Each board keeps the latest 12 sticky notes, with two per person. A new note on a full board archives the oldest. Pinned notes have no timer. They support the same replies, saves, reports and blocks as loose notes.
* **Notes** stay for two days. Hearts can extend them to seven days. Each guest can have three active notes. Save, reply, remove your own posts, or report and block an author. The **Journal** shows updates and keeps archived posts for another 90 days.
* **Postcards** move with players. Add a line and deliver yours at least 15 metres away. A card returns after 15 minutes or when the last connected carrier leaves. Cards retire after 40 stops or 14 inactive days. The room allows up to 16 active cards.
* Edit daily clues and rotation in [exploration.mjs](server/exploration.mjs). Set board locations, outward angles and capacity in [places.js](src/places.js). Keep board IDs stable so pins stay attached. [journal.mjs](server/journal.mjs) handles posting and archiving. [finds.js](src/finds.js) merges nearby notes, postcards, boards and the Jay into one mesh. Use [passport.js](src/passport.js) and [passport.css](src/passport.css) to change the journal interface.

### Private activity and moderation

The live dashboard counts sessions, actions and aggregate dwell time. The separate 90-day event history uses random participant and session IDs and requires prior opt-in. The player interface no longer offers enrollment. New accounts and guests default to sharing off. It covers visits, movement sampled on a 3 m grid, nearby encounters between participants, feature use, registration and discoveries. Chat and post text, names, email addresses, passkeys and photographs stay out of this event stream. The authenticated passport API retains support for withdrawal, export and deletion. Withdrawing removes linked event records from the server. Private exports need separate access controls and deletion procedures. Browser signals and positions are client-reported, and events may be lost if the queue fills or the service is interrupted.

Sign in at `/admin` and choose **Load report** for opt-in participation, return counts, event totals and moderation. The interactive report samples the latest 20,000 retained events. Returns use complete UTC days after first observed activity in the sample. Moderators can hide reported content or dismiss reports regardless of research consent. **Export events** downloads retained events in JSON Lines format. Each row contains a sequence number, Unix time in milliseconds, actor, session, event type, optional object and peer IDs, game coordinates, visitor counts, variant, registration status, release and optional details. Use `python3 scripts/passport-export.py /private/path/events.jsonl` for CSV or add `--parquet` with PyArrow installed. The optional early hint comparison is off by default. Set `HOMEWOOD_HINT_TRIAL=1` for a random assignment on new guest creation.

**World maintenance → Reset world** previews the active loose notes, board pins and postcards, including carried cards. Type `RESET` and confirm within one minute. If the posts change, review a fresh preview. The server archives these items, marks their updates read, empties the boards and places two fresh starter postcards. Accounts, stamps, journal history, activity and moderation records remain subject to their usual retention periods. The dashboard cannot undo a reset.

## Where the files come from

The browser builds the campus in Three.js from local geometry, survey data and reusable models. Most buildings are generated from map outlines with custom details added in JavaScript. There is no single Blender scene for the whole campus.

| Files in this snapshot | Origin and use |
| --- | --- |
| `public/data/campus.json`, `border.json`, `walkways.json`, `walls.json` | [OpenStreetMap contributors](https://www.openstreetmap.org/relation/8043868) supplied the geographic base. The [JHU campus map](https://jhfre.jhu.edu/wp-content/uploads/2025/09/25-06-09-Digital-Campus-Map-Updates-v2.pdf) informed names and destinations. Project scripts clip the map and generate paving and walls. |
| `public/data/terrain.json`, `src/roof-datums.js`, `src/stair-plan.json` | [USGS 3DEP](https://apps.nationalmap.gov/downloader/) elevation and lidar data informed ground levels and roof heights. Mapped stairs, survey measurements and photo comparisons guide the modeled flights. |
| `public/data/planting.json` | JHU Facilities and Real Estate [plant locations](https://www.arcgis.com/home/item.html?id=cb0bbb90fe544a3097bbf60617160121) and [vegetation outlines](https://www.arcgis.com/home/item.html?id=76fc8d11070244d990fdb3bf53dd5f55), supplemented with lidar and generated hedge rows. |
| `references/exterior/`, `references/views/` | [Maryland iMAP](https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/ImageServer) aerial imagery and [JHU-ULTRA-360](https://huggingface.co/datasets/pc4653/JHU-ULTRA-360) ground views support visual comparisons. Dated Street View images and supplied photos also guided corrections. |
| `public/assets/*.webp` | [Poly Haven](https://polyhaven.com/) supplied surface maps and skies. [ambientCG Grass 005](https://ambientcg.com/view?id=Grass005) supplied the lawn base. Project tools generate additional maps for ground shading and shrubs. |
| `public/assets/jay.glb`, `player-dances.bin`, `formal-bench.bin` | Blender sources in `art/` produce the mascot, player poses and bench. Four dances were authored for Jay and three adapted from Kevin Iglesias animation clips. |
| `public/assets/birdsong.mp3`, `jay-blue.mp3`, `jay-blue-v1/` | Bird calls come from G. McGrane’s recordings on Wikimedia Commons. The desktop stream and iOS audio segments use a supplied recording of Eiffel 65’s “Blue (Da Ba Dee)” (Gabry Ponte Ice Pop Mix). |

See [SOURCES.md](SOURCES.md) for individual credits, dataset identifiers, usage terms and asset rebuild steps. Check those terms before redistributing the files, especially the JHU datasets, music and animation clips. [Library licenses](public/third-party-licenses.txt) are bundled separately.

## Modify the walk

Start with [src/main.js](src/main.js) for input, camera movement and the render loop. [src/world.js](src/world.js) assembles the terrain, buildings and vegetation. Edit the source files and reload the development page. A production build regenerates `dist/`.

### Add a map destination

Each row in the `places` array in [src/places.js](src/places.js) contains a name, X, Z, yaw and optional pitch. For example, the existing Gilman Hall entry is

```js
['Gilman Hall', 22.4, 72.61, 1.52, 0.419]
```

Coordinates are local metres, with X increasing east and Z increasing south. Angles are radians. Choose a point on open ground, add a row before the final Jay entry and try it from the map. The URL uses a lowercase name with spaces replaced by hyphens, as in [the local Gilman view](http://127.0.0.1:5187/?walk=gilman-hall&light=morning). Run `node --test scripts/walk.test.mjs` to check that destinations remain reachable.

### Change a building, stair or ramp

Find the building’s map ID in `public/data/campus.json`. Follow it into [src/buildings.js](src/buildings.js) for the walls, roof and any custom model. For example, the low section of [Jenkins–Mergenthaler](http://127.0.0.1:5187/?walk=jenkins) uses the full footprint of `w965755599` except for the separately modeled dock. Only the upper wing is U-shaped.

For the [Bloomberg Student Center](http://127.0.0.1:5187/?walk=bloomberg-student-center), edit the [roof rectangles, approach paths and grades](src/bloomberg-site.js) in the building’s local coordinate system. The same roof edges define the exterior walls, map outline and collision boundary. The [model](src/bloomberg.js) and [glass shader](src/bloomberg-glass.js) use the supplied photographs and diagrams as visual references. The interiors are simulated. [Boundary fading](src/boundary.js) is baked into ground vertices outside the walking area so turning back toward campus leaves the view clear.

For a walkable feature, update the visible mesh, walking height and collision boundary together. For example, the [Latrobe ramp mesh](src/latrobe.js) uses the same [site coordinates and height calculations](src/entrance-sites.js) as the walking surface. See the [Breezeway](src/breezeway.js) for a split staircase. Check the ground joins from both directions and compare against dated photographs. Preserve newer features when older imagery predates them, as with the Bloomberg Student Center.

### Change other features

| Task | Start here |
| --- | --- |
| Change the interface or chat layout | `index.html`, `src/style.css`, `src/social.css` |
| Change chat range, timers or scoring | `src/protocol.js` for shared constants, `server/social.mjs` for room rules, `src/social.js` for display and expiry. Keep the help text and tests in sync. |
| Add a multiplayer event | `src/online.js` and `server/room.mjs`. Validate the event on the server before broadcasting it. Restart the room after server changes. |
| Adjust Jay, music or ambient sound | `src/jay.js`, `src/jay-music.js`, `src/buffered-music.js`, `src/soundscape.js` |
| Tune lighting or performance | `src/lighting.js`, `src/budget.js`, `src/instances.js`, `src/terrain-tiles.js`. Compare the same route and resolution before and after a change. |

## Check your changes

Run `npm test` for the automated checks. Some tests also read reference material outside the deployed game. [The exterior tests](scripts/exteriors.test.mjs) use `references/exterior/review.json`, the photographs it names and the Maryland aerial frames. [The landmark tests](scripts/landmarks.test.mjs) use `references/exterior/routes.json`. Checks for photo and music files skip when their respective collections are absent. All other unit tests run from a fresh checkout.

The browser checks use a local installation of Google Chrome. With the development server on port 5187, run these commands in another terminal.

```sh
npm run test:browser
node scripts/seams-check.mjs /tmp/homewood scan,deep
FRAMES=65 SHOTS=none node scripts/frame-check.mjs
```

The last two commands check for gaps in the ground and measure draw calls across six walks. See the [snapshot measurements](references/exterior/draw-calls.json) for comparison. After `npm run build`, run `node scripts/chat-check.mjs` and `node scripts/social-check.mjs` to exercise multiplayer in isolated local rooms.


For the passport checks, use an isolated test database and the localhost origin above. Run `node scripts/passport-check.mjs` in a second terminal while that server is running. Run `node scripts/passport-mail-check.mjs` to exercise a simulated inbox, and `node scripts/admin-check.mjs` to test the private dashboard. The browser checks require Chrome. With the Vite server on port 5187, run `FINDS=1 SHOTS=none node scripts/frame-check.mjs` to measure a full set of nearby finds.
