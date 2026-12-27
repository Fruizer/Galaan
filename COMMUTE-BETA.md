# Galaan commute private beta

Commute is integrated into the **local Galaan app** as a separate Calendar / Commute section. A standalone beta entry also remains available. No Supabase schema, GitHub setting, commit, push or deployment is part of this work.

**10 December expansion, including Holy Cross/Odelco and Welcome Rotonda:** [Coverage notes](COMMUTE-NORTH-QC.md) record 27 road service groups / 52 explicit directional patterns and 33 public place references across ten areas. Fairview, Nova Bayan, SM Novaliches, Holy Cross/Odelco, Quirino–Mindanao, Welcome Rotonda, SM North and the reported Panorama–SM Masinag e-trike have distinct bounded areas. Holy Cross–North EDSA includes UV, bus and an explicit two-jeep alternative. A separately sourced public Quirino road reference supports Odelco walking access even while ride geometry is missing. Welcome adds selected SM North, Cubao, FEU/Morayta and Fairview services and QCity Route 3 to Aurora–Katipunan. Direct options precede options with more rides. Earlier sections below record the preceding rollout and its limits.

## Use inside Galaan

- Run the normal `npm run dev` server, or use the existing local server. Open **http://127.0.0.1:5174/#commute** when using the beta server on this computer.
- The main app navigation has **Calendar** and **Commute · Beta** links. Inside mobile Commute, a compact header and back button replace the calendar/circle controls. Desktop uses a full map canvas with floating trip search, a bottom route-comparison dock and a right-hand directions inspector. Commute loads its map code only when opened.
- A gala's venue section now has **How to get there**. This opens the planner with the venue/address entered in the destination search field. Choose the matching place and confirm its entrance before requesting a route. No first search result or train-reference coordinate is silently chosen.
- **Back to this gala** returns to that gala. The existing calendar month/filter state stays in the App while exploring Commute.
- Commute follows the app's profile appearance preference. The standalone beta retains its independent theme toggle. Commute CSS is scoped to its own container so navigating back cannot restyle the calendar or sign-in screen.
- Users can open Commute from the sign-in screen without creating a circle; the calendar and circle data still require the existing authentication flow.
- Destination context stays in memory and is bound to the signed-in user. It is not written to Supabase, storage, the URL or a shared circle. Refreshing `#commute` opens a fresh planner. Selected places and route results reset when the planner unmounts or the account changes; memory-only gala prefill context may resume through browser-forward navigation. Explicitly opening the Commute tab from Calendar starts a fresh search.

## Run locally

1. Install dependencies with `npm install` if needed.
2. Set `VITE_GEOAPIFY_API_KEY` in `.env.local`. This ignored file already contains the supplied latest beta key on this computer. Never copy the value into source or commit it.
3. Run `npm run dev:commute`.
4. Open **http://127.0.0.1:5174/commute-beta.html**.

The server binds to this computer only. “Private beta” is the development stage, not an authentication claim. Do not expose it publicly without adding tester access controls. No deployment or Git operation is part of these commands.

`npm run build:commute` writes a separate `dist-commute-beta/`. `npm run build` now includes the integrated Commute feature as a **lazy-loaded bundle** behind the main app entry; it does not emit a separate `commute-beta.html`. The map library stays out of the initial calendar JavaScript. The Geoapify browser key is necessarily visible in the commute bundle: restrict it to the intended origins/referrers before any future deployment. The real key stays in ignored `.env.local`; the normal app now needs that variable in any future hosting build where Commute should work. Restart Vite after changing environment variables. No Cloudflare settings were changed.

## Working now

- MapLibre map with OpenFreeMap street tiles, pan/zoom, fit-journey, draggable A/B markers and click-to-place pins.
- Philippine address/landmark autocomplete, country filter and Cubao proximity bias, keyboard selection, 500 ms debounce, canceled stale requests, and a bounded in-memory search cache.
- From/to swapping, device-location opt-in, clear/edit locations, and explicit place selection.
- Real Geoapify walking-route geometry, estimated distance/time and provider-generated instructions. Pins may be snapped to mapped paths. Entrances, pedestrian safety, gates and closures are not certified.
- Nearby-station matching across **51 LRT-1 / LRT-2 / MRT-3 station references**, with 96 direction-specific adjacent track sections. Supported interchanges connect Recto–Doroteo Jose, LRT-2–MRT-3 Cubao and LRT-1 EDSA–MRT-3 Taft. First/last and transfer walks remain unverified, not automatically routed to train-stop nodes.
- A small directed road-service network around Cubao, Marikina and Morayta / FEU, with traditional jeep, modern jeep, listed UV and selected bus options. Supported FEU connections use at most two road rides and an explicitly unverified walk between Cubao loading areas. The initial Cubao → UP research remains. There is no citywide route engine or timetable.
- **Choose a gala spot**: an optional, collapsed destination chooser with 21 public venue references in Near FEU, National Museums, Intramuros, Binondo, Makati, BGC, Cubao and Marikina. It fills To only and remains available beside results. The “Start with two places” tutorial, three Try buttons and “Transit coverage so far” block are removed. Limits remain under About this beta.
- Mapped road sections for Cubao–FEU via Recto, Cubao–Parang modern jeep, Morayta–Divisoria and the BGC East Express loop; clearly dashed, approximate shared-street España–Cubao corridor references. No unavailable ride path is silently presented as a mapped route.
- Existing desktop side panel and a mobile flow for **places → options → route map → directions**. Real autocomplete, GPS opt-in, map pins, swapping, filters, gala destinations and feedback remain available. The standalone beta has its independent theme toggle under About Commute on mobile.
- Feedback saved on this device, with manual JSON export. No feedback is sent automatically.

## Coverage and evidence

LRT-2 research matches endpoints within 1 km straight-line distance of different mapped LRT-2 station references. Adjacent station segments compose the selected journey in the correct station order and travel direction. A proximity match does not prove a usable entrance, crossing, or first/last walking connection. Same-station trips and endpoints outside the radius do not create a train journey. That original LRT-2 matcher keeps its 1 km threshold. The newer multi-line matcher in metroNetwork.ts uses at most 1.4 km straight-line proximity for each line; these are coverage rules, not claimed walking distances. It rejects very short local trips, bounds geographic detours and prunes much worse alternatives relative to its best internal distance/access score. That score is not a journey time or “fastest” claim. A duplicate single-line LRT-2 result is suppressed when the original matcher already supplies it.

Road matching uses the closest supported area within its own bounded radius: Cubao (1 km), Morayta / FEU (550 m), Katipunan (400 m), Riverbanks (400 m), Bayan (450 m), Concepcion Uno (450 m around two references), SSS Village (450 m around two references), Parang / NGI (600 m), Fortune Terminal (500 m), SM Marikina (600 m), QC Hall (500 m), Binondo / Divisoria approach (850 m within north-of-river bounds), Ayala (1.4 km), and BGC near Market! Market! (1 km). These are straight-line area thresholds, not walking distances or certified stops. Your A/B pins are never silently replaced by a hub. Same-area endpoints do not create a road ride. No matching based only on the words “FEU” or “Marikina” occurs.

The service register is in **src/commute/roadNetworkData.ts**; matching and bounded connections are in **src/commute/roadNetwork.ts**. Each direction and its evidence are explicit. Owner-listed V.V endpoint pairs support conditional UV candidates, with return bays and branch availability still unconfirmed. Grouped Parang / Fortune is retained as a branch-check requirement, not proof that one UV goes through both. No intermediate UV stops are invented.

Supported road services reviewed 9 Dec 2026:

| Service | Enabled directions / limits |
| --- | --- |
| Morayta–Divisoria jeep | Both directions via Recto; Binondo / Ongpin venues need a walk from the Recto / Reina Regente approach |
| BGC Bus East Express | Ayala ↔ Market! Market!; exact current variant and payment must be confirmed, particularly weekends / holidays / nights |
| Cubao–Morayta jeep via España | Both directions; Cubao West Point versus Morayta España loading areas |
| Cubao–FEU jeep via Sta. Mesa / Recto | Cubao → FEU only; kept separate from España |
| Cubao–SSS Village traditional jeep | Both directions; selected Katipunan, Barangka / Riverbanks and Bayan areas |
| Cubao–Parang traditional jeep | Both directions; selected Katipunan, Riverbanks, Bayan, Concepcion and Parang areas; variant confirmation required |
| Cubao–SSS Village modern jeep | Both directions; endpoints and Katipunan only |
| Cubao–Parang modern jeep | Both directions; Katipunan / Concepcion / Parang; Lamuan variant must be confirmed |
| Fortune–Cubao modern jeep | Fortune → Cubao only; intermediate stops not inferred |
| Cubao–SSS Village UV | Owner-listed V.V endpoints only; availability and queues need confirmation |
| Cubao–Parang / Fortune UV | Owner-listed grouped V.V endpoints; confirm destination branch; no Parang–Fortune through-trip |
| SM Marikina–Cubao jeep | Westbound only; route-cutting and alternate Cubao approaches reported |
| SM Marikina–Cubao bus | Westbound reported Antipolo–Cubao service; 15th Avenue approach, not Gateway |
| QCity Bus Route 1 | Cubao ↔ QC Hall; official free-ride listing, confirm QCitizen ID / passenger eligibility and current stops |

The road-only engine composes connections **through Cubao when one endpoint is Morayta / FEU**, with no direct road option and a bounded geographic detour. At most two road rides and six road options are returned, with different vehicle combinations first. This is candidate composition from independently supported legs, not a verified continuous door-to-door itinerary. Aurora / West Point, Times Square modern-jeep and 15th Avenue bus locations are separate. Transfer walks are not drawn, timed or claimed checked. The gala-destination engine additionally composes one road access/egress leg via Cubao with a supported rail journey when direct station matching is unavailable, and appends/prepends the specific Ayala–Market! Market! BGC bus. BGC compositions are capped at four rides and three choices; ordinary rail access compositions at three rides / three choices. Each exchange has a separate walking step. These are partial candidates, not a live citywide multimodal optimizer. Independently available original LRT-2 options remain visible.

Modern jeep is a vehicle category, **not proof of electric propulsion**. Data does not adopt disputed modern-jeep fare reports, stale minimum-fare tables, permit numbers inferred from directories or unverified service hours. Calumpang direct service is withheld because reports conflict. Reverse SM Marikina bus/jeep, reverse Fortune modern jeep, and reverse Cubao–FEU Recto service are not inferred. Unmatched transit explicitly says showing walking does **not** mean there is no local commute.

Public landmark references were geocoded through Geoapify on 9 Dec 2026. FEU Tech [120.9885516, 14.6041377] (P. Paredes) and FEU Manila [120.9864179, 14.6037961] (Nicanor Reyes / Recto) are separate campus references in one Morayta coverage area, not verified gate pins. SSS uses a district reference plus a Panorama Street reference; Parang uses an F. Balagtas landmark, not an assumed terminal entrance. False first geocoder results (including a general Marikina city centroid for an SSS terminal query) were rejected. The reference coordinates and bounded radii are inspectable in the service register.

The optional public place chooser includes the venue references returned by Geoapify on 9 Dec 2026, including SM City Marikina [121.0840561, 14.6258682], Cubao Expo [121.0567009, 14.6222763]. These are not verified entrance or loading pins. The first Manila Cathedral query returned a generic Manila centroid and was rejected; the correctly named cathedral result is used instead. All 21 references are inspectable in src/commute/destinations.ts. Walking requests are limited to endpoints within 12 km straight-line distance; actual walking distance can be longer.

`src/commute/data/lrt2-network.json` contains 13 station references and 24 directional adjacent-station sections derived from OSM relations **8000264** (Antipolo-bound) and **110410** (Recto-bound), downloaded in the earlier research on **9 December 2026**. Each section follows connected original rail-member edges between its direction-specific source stop references. The older Cubao–Katipunan file remains used for the partial UP itinerary. These are **rail reference sections**, not station entrances or passenger-walking paths. They do not show missing walking connections or guessed jeep routes. Source research remains in the original local visualization folder.

**Multi-line rail geometry:** src/commute/data/metro-rail-network.json extends the original LRT-2 data with OSM relations 110418 / 8000260 (LRT-1) and 109159 / 8000253 (MRT-3). Connected original track edges are followed between direction-specific source stop positions in official station order. All 51 station references and 96 adjacent directional sections are present. Opposite-direction positions can be offset along the station: the Boni northbound source position is 202 m from the canonical reference. They are not passenger entrance pins. Fares for the added line combinations remain unknown.

**Path display levels:** solid lines show selected original OSM transit-relation sections (or the separately selected Geoapify walking route). Dashed lines show the approximate shared-street España–Mabuhay Rotonda–E. Rodriguez–Aurora corridor. There is no OSM Cubao–Remedios relation available in this research, so it is never claimed to be a checked jeep trace. The corridor is derived from original named OSM streets and the original roundabout connector, without adding a straight bridge at the 20 m data omission. The northbound model respects mapped one-way tags; the southbound display reverses the shared corridor **only as an approximate street reference**, not as a direction-validated legal driving path. Its curbs, one-way approaches and local turns remain unchecked. The map caption, route card and ride caution explicitly state approximate / not turn-by-turn. No drive time, fare or exact stop is inferred. Raw street research stays in ignored .impeccable/commute-destinations; the frozen corridor references live in src/commute/data/estimated-road-corridors.json.

**Road source shapes:** src/commute/data/road-paths.json retains original ordered way components from relations 14885770 / 14885771 (Cubao–Divisoria), 11291809 / 11613216 (Divisoria–Gastambide via Morayta), 11192398 (BGC East Express loop) and 11382146 / 15021424 (Cubao–Parang). Runtime clipping uses source vertices near the matched areas, never straight-line joins between separate components. A closed bus loop may be unrolled once in its original direction so a source relation starting mid-loop can still show Ayala → Market! Market! and the distinct return section. The known Parang return gap remains visible and is labelled a partial path. Shapes do not certify operation, legal loading points or weekend route variants. UV services without a known path remain directions-only; cards explicitly identify that state. Mixed compositions retain only available segments and disclose omitted rides / walks.

Station order for the reproduced bug: Santolan → Katipunan → Anonas → Araneta Center-Cubao, **Recto-bound, 3 stops**, then a separately unverified walk to Cubao Expo on General Romulo Avenue. SM Prime documents the historical mall-to-Santolan pedestrian connection; the beta asks users to check the open connection with mall security.

Explicitly inspected cells in the LRTA Annex A discounted matrix, effective 23 March 2026: Cubao–Katipunan ₱8 stored value / ₱10 single journey; **Santolan–Cubao ₱9.50 stored value / ₱10 single journey**. Both directions' rows/columns were inspected. Card purchase and other rides are excluded. Other station-pair fares remain unknown. Current operation, station entrances, safe walks, jeep loading/unloading, jeep fare and the UP connection remain unconfirmed. No full transit journey time, real-time departure or total trip fare is manufactured.

Road signboards and boarding areas are reported or owner-listed evidence with clear caveats. Complete door-to-door transit routing, service schedules, safe street crossings, full transfer routing and multimodal optimization remain future work. There is no fallback to legacy/expired GTFS, generic driving routes or Geoapify approximated transit. The explicitly dashed shared-street corridor described above is a visual reference, not a replacement transit feed or navigation trace.

The requested **Sources & what’s checked** UI panel has been removed. Evidence URLs and review notes remain in journey metadata, the local service register and this file. Route uncertainty and unknown fares remain visible in journey steps. Core references:

- https://www.openstreetmap.org/relation/8000264
- https://www.openstreetmap.org/relation/110410
- https://www.lrta.gov.ph/railway-operations/
- https://www.lrta.gov.ph/wp-content/uploads/2026/03/Citizens-Charter-Handbook-2026-2nd-Edition.pdf#page=10
- https://www.philippinebeaches.org/cubao-transport-terminal-guide/
- https://d0ctrine.com/2026/10/24/update-on-the-katipunan-jeepney-terminal/
- https://www.smprime.com/latest_news/marikina-gets-its-own-sm-outlet/
- https://www.globe.com.ph/blog/cubao-expo-guide
- https://www.reddit.com/r/Marikina/comments/1svzn1o/paano_ako_makakapunta_ng_pitx_from_sm_marikina_if/ (Apr 2026 report: SM Marikina → Cubao jeep; no exact bay)
- https://www.reddit.com/r/Antipolo/comments/1xc2xwj/why_do_cutting_trip_sa_mga_jeepney_still_exists/ (Oct 2026 report: Cogeo/Padilla–Cubao traditional jeeps near Santolan; trip cutting)

Map data: © OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright). OpenFreeMap styles include OpenMapTiles/OSM attribution. Keep the map attribution control visible. Address and walking results display the required Geoapify attribution.

New road-service references (the register maps each source to its service):

- [Araneta City UV directory](https://aranetacity.com/transport/UV-Express): paired endpoints, with availability caveat.
- [QCity official routes](https://quezoncity.gov.ph/qcitizen-guides/quezon-city-bus-service-program/): Route 1 and QCitizen ID requirement; updated 4 Aug 2026.
- [Cubao West Point–Morayta jeep report](https://www.reddit.com/r/HowToGetTherePH/comments/1q5m0m4/what_jeep_po_sasakyan_from_bright_city_center/), [FEU–Cubao return report](https://www.reddit.com/r/HowToGetTherePH/comments/1veac1v/feu_manila_to_sm_aura/), and [Recto versus España variants](https://www.reddit.com/r/PUPians/comments/1uw6r69/relans_photography_espanya_branch/).
- [SSS modern versus traditional](https://www.reddit.com/r/HowToGetTherePH/comments/1y8ewn7/how_to_get_to_sss_village_marikina_from/), [Parang modern directions](https://www.reddit.com/r/HowToGetTherePH/comments/1svaown/parangmodesta_to_greenhills_mall/), [Concepcion loading report](https://www.reddit.com/r/Marikina/comments/1y7gnsf/easiest_way_from_concepcion_uno_mcdonald_to_cubao/), and [Cubao–Bayan signboards](https://www.reddit.com/r/HowToGetTherePH/comments/1we4f87/cubao_to_marikina_public_market/).
- [SM Marikina–Cubao bus guide](https://ph.commutetour.com/ph/terminal/sm-masinag-antipolo-terminal/): updated 18 Jan 2026; old quoted fare not used.
- [OSM Cubao–Parang outbound](https://www.openstreetmap.org/relation/11382146) / [return](https://www.openstreetmap.org/relation/15021424): original mapped sections are now displayed; the unresolved return gap is preserved, never bridged. Stop access remains unverified.
- [FEU Tech address](https://www.feutech.edu.ph/contact), [FEU Manila address](https://www.feu.edu.ph/admissions/).

Rider reports are not operator confirmations. Search and open-page relative dates can disagree; the register’s review date is the date this evidence was checked, not a claim that every observation happened then. No route was physically ridden as part of this work.

## Data handling

Typed search queries and requested route coordinates go directly to Geoapify. Map views request tiles from OpenFreeMap. The Commute feature itself makes no Supabase calls and does not save or share origin/destination addresses; the integrated App continues its existing authentication and circle refresh. The small search cache is memory-only and clears on refresh. Theme preference and manually submitted feedback are the only beta values saved to local storage. Feedback export includes route ID, category, date and the entered note, not automatically attached coordinates or addresses. Do not enter private addresses in feedback.

## Checks

- `npm run test:commute`: road direction, area matching, intermediate drop-off, FEU transfer and no-detour regressions, plus hash routing, destination handoff, Maps-link handling, no guessed coordinates and no copied origin data; rail tests cover all 156 distinct ordered LRT-2 station pairs, all 96 adjacent metro track sections, destination round trips, BGC loop direction/wrapping, source-gap preservation, and approximate versus mapped path labels.
- `npm run lint`: existing repository lint plus beta source.
- `npm run build:commute`: type check and isolated beta build.
- `npm run build`: confirm the main app builds with a separate lazy Commute chunk.

Real-phone testing is still needed for GPS accuracy, permission prompts, the software keyboard and touch feel. Exact boarding verification remains a separate data task before public navigation.

## Mobile commute flow — 15 December 2026

Mobile place entry now starts with a small map preview and an explicit **More map / Less map** control. A compact app bar, inline From/To labels, shorter mobile placeholders and a smaller action footer leave more room for the planner. Place inputs keep a 16px minimum font and 44px minimum height. Short viewports shrink the preview further and scroll the form independently above the footer. Full-screen search still tracks the visible viewport, with a fixed input and scrollable results. Desktop layout and routing data are unchanged by this mobile pass. Isolated browser checks cover 320–412px widths, short/landscape viewports, map expansion, and touch-opened search in a reduced viewport; actual phone keyboard, browser toolbar and safe-area behavior still need hardware verification.

The mobile design pass uses Apple HIG principles while retaining Galaan's theme: scalable type, labelled transport modes, and explicit map-preview and route-list controls replace decorative drag handles. Long directions scroll beneath their heading with the main action kept outside the scrolling content. Signboards are displayed from the existing route title; full route notes remain available, and eligibility/document/access restrictions are initially expanded. Place search has an explicit Cancel action: a mobile search draft does not replace the selected endpoint or invalidate its results until a new match is chosen or the selected place is explicitly cleared. Desktop has its own canvas layout and retains its existing input behavior.

- At the existing 720px layout breakpoint, mobile uses separate place entry, route comparison, map-focused summary and scrollable direction views. The map remains mounted across these views; desktop retains its current layout. No route data, fare assumptions or coverage boundaries were changed for this interface work.
- Place search uses the visible viewport above the software keyboard, with a fixed input and independently scrollable matches. Closing or selecting a place dismisses search without reopening the keyboard. Find routes and the directions footer remain outside the scrolling content.
- Selecting an option updates the real map. Step links highlight only a tagged walking connection, an identifiable rail line or the geometry of a single ride. Missing geometry uses available reference points with an explicit area label; it never gains a straight-line connector. Walking-only turn text without segment coordinates has no individual map link.
- Directions retain route instructions, cautions, fare availability, map coverage and walking status. About and feedback occupy their own views. No origin or destination is persisted or sent to a circle.
- Five additional regression cases cover ride counts, missing geometry, walk-to-step matching, rail-line isolation, approximate geometry and unmapped walking turns. Real-phone keyboard, safe-area and touch verification is still required.

Additional destination references: [LRMC train route](https://lrmc.ph/our-business-featured/train-route/), [DOTr MRT-3](https://www.dotrmrt3.gov.ph/about-us), [LRTA interchange description](https://www.lrta.gov.ph/wp-content/uploads/2025/07/2025.IM_.CDQ_.001-iss.0Rev.0-Section-2-LRTA-Profile-Mandate-Power-and-Functions.pdf), [BGC connection / variants guide](https://ph.commutetour.com/ph/local/metro-manila/how-to-commute-to-bgc/), [published BGC East Express directional map](https://appassets.mvtdev.com/map/41/l/1022/10045076.pdf), [Morayta–Divisoria report](https://www.reddit.com/r/HowToGetTherePH/comments/1iscx3k/). No times, quoted fare amounts or imagery were copied from commercial route apps.

## Desktop commute canvas

The desktop trip form collapses to an **Edit trip** bar after searching. Route cards use shorter summaries, while the directions inspector presents a compact timeline with walking distances beside each turn. Detailed access notes and coverage information remain available through labelled disclosures; passenger eligibility restrictions and partial-route warnings stay visible. Walking turns without their own geometry do not repeat an unmapped warning on every row or receive invented map highlights.

Above the existing 720px mobile breakpoint, the planner floats over the live MapLibre map. Search, swapping places, location/pin entry, destination shortcuts and Geoapify walking requests use the existing controller. A bottom dock compares real route options; **Hide options** exposes more map, and **View directions** replaces the dock with a scrollable inspector. Each instruction can show its mapped segment or an explicitly labelled reference area. **Fit journey on map** clears the step highlight and frames the whole selected route.

Map fitting measures the search, dock and inspector so route bounds avoid them, with minimum visible-map space for smaller windows. Approximate rides retain long green dashes; estimated walks retain terracotta dashes. Missing geometry, unverified fares and passenger restrictions remain explicit. About, destination shortcuts and device-only feedback use separate keyboard-accessible dialogs. No new route data, API keys, schema changes or deployment steps are required. Mobile components, search behavior and styles are unchanged.

## Walking connections and FEU verification — 9 December 2026

The selected transit option now requests separate estimated pedestrian access, transfer and final paths. Short terracotta dashes mean walking; solid green means mapped ride geometry; longer green dashes remain an approximate ride corridor. Provider-routed walks are not straight-line connectors. Requests use OSM entrance references where mapped, otherwise explicitly area-only nearby public pedestrian approaches, not train-stop points. Road approaches use available directional route endpoints as area references, not certified curbs. Unknown UV/unmapped ride endpoints remain undrawn rather than routing a fictional walk across the ride. Source track and road gaps remain intact.

Only the selected option is enriched (two connection requests concurrently, maximum 3 km straight-line per walk), cancelled on place/option changes. Up to 40 successful walking results stay in component memory, never persistent storage; failed/cancelled results are not cached. Provider snaps over 90 m and highly circuitous access are rejected. Walk times remain per walk, never a whole-transit time. Counts and missing-path text disclose incomplete walking coverage. No extra API key is needed, but each uncached walking segment consumes a routing request on the existing Geoapify allowance.

`src/commute/data/rail-access.json` preserves public OSM node/way provenance for access references at 51 stations: 21 with entrance nodes; 30 with a nearby mapped pedestrian-way reference within 180 m, explicitly not a gate. All references need local checks for opening, correct platform, safe crossings and accessibility.

See [the FEU route verification register](COMMUTE-FEU-VERIFICATION.md) for supported signboards, reported loading landmarks, destination-specific approaches, actual gaps and links. Only visually inspected D. Jose–Carriedo/Central/UN fare-matrix cells were added for direct LRT-1 trips. Morayta–Divisoria keeps its exact stop-pair fare unverified and separately describes the published general traditional-jeep minimum. No new jeep route, exact boarding curb or whole-trip fare is certified by this research.

Station access correction: entrance nodes are assigned to only one nearest station-reference group, not copied across an interchange. Every access reference is explicitly area-only because station/platform membership and current public access are not operator-certified. Mobile map fitting reserves caption and attribution space.
