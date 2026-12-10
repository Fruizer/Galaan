# Northern QC and Panorama coverage

Research reviewed 10 December 2026. Local beta only; no production deployment. Older services retain their 9 December evidence date.

## Holy Cross / Odelco follow-up

The original matcher covered a small SM Novaliches area, not the neighboring Odelco streets. The peer's example therefore returned only walking despite nearby transit. Holy Cross/Odelco now has its own bounded neighborhood area anchored by public Odelco Elementary School, Pablo dela Cruz Street and the public Quirino approach near Nova Square. It does not replace the SM Novaliches area, move the user's pin or imply subdivision-door pickup. No peer/home coordinate is saved in the shipped data or regression fixtures.

Four additional service groups bring the current total to **25 groups / 48 directional patterns**. Three new public place choices bring the chooser to **31 references**:

| Added service | Evidence | User-facing limit |
| --- | --- | --- |
| Holy Cross ↔ North EDSA UV | [Holy Cross → North EDSA bus/UV, Aug 2025](https://www.reddit.com/r/HowToGetTherePH/comments/1mx5116/), [Quirino Highway UV, Jun 2024](https://www.reddit.com/r/HowToGetTherePH/comments/1dr6e3p/), [SM North → Holy Cross UV, Oct 2022](https://www.reddit.com/r/HowToGetTherePH/comments/y9ugwe/) and a peer's present service report | Reports span different years; exact current queue, intermediate-stop acceptance, branch and fare need confirmation. Bayan-only and intermediate-drop queues can differ. |
| Fairview / Nova Stop ↔ SM Novaliches ↔ Holy Cross ↔ North EDSA bus | [September 2026 report](https://www.reddit.com/r/FEU_NRMF/comments/1wrgynw/ndh_duty/), [December 2026 reverse bus report](https://www.reddit.com/r/HowToGetTherePH/comments/1ydb46x/taguigmakatimandaluyong_to_sm_novaliches/) | Specifically via Novaliches; do not substitute a Commonwealth-only Fairview service. No timetable, exact bay or fare imported. |
| Novaliches–Balintawak jeep, selected section only | [Published Quirino corridor listing near Holy Cross](https://moovitapp.com/index/en/public_transit-Holy_Cross_Memorial_Park-Manila-site_9888685-1022), September and December reports above | Matches Nova Bayan, SM Novaliches, Holy Cross and Quirino–Mindanao only. It continues toward Balintawak; it is not a direct SM North jeep. |
| Quirino–Mindanao ↔ North EDSA jeep | [Published outbound endpoint listing](https://moovitapp.com/index/en/public_transit-line-JEEP-Manila-1022-9969-7638436-0), December reverse-transfer report above | A separate jeep / queue from the Balintawak service. Confirm that the reverse trip reaches Quirino; some Tandang Sora variants turn earlier. |

The specifically supported **two-jeep alternative via Quirino–Mindanao** remains available alongside the direct UV/bus for Holy Cross or SM Novaliches ↔ North EDSA, while existing ride / geographic bounds stay in force. The walk between transfer queues remains unverified; no shared curb is invented. North EDSA rail compositions also support onward FEU and Makati trips within the existing three-ride cap.

Public data checked locally on 10 December: Odelco school reference `[121.0320333, 14.7103221]` from Geoapify/OSM; [public Quirino Highway node 502956581](https://www.openstreetmap.org/node/502956581) near Nova Square; [Quirino–Mindanao junction node 1337860943](https://www.openstreetmap.org/node/1337860943). The Holy Cross text geocode incorrectly resolved to a distant Quirino segment and was rejected. No commercial route shapes were copied.

The Holy Cross hub carries a separately sourced public-road walking reference. Missing ride shapes still stay undrawn. Only the adjacent access/egress walk can be requested from Geoapify; unavailable opposite ride endpoints do not become straight-line bridges. This is an estimated approach to a road area, not a certified bay, open gate or step-free sidewalk. Peer-pin reproduction was run locally without sending that coordinate to a provider; committed tests use public landmark references.

Odelco also has an explicit walking-access link to the neighboring SM Novaliches area, limited to pins within 1 km straight-line distance of its [public Quirino approach, OSM node 8631620856](https://www.openstreetmap.org/node/8631620856). This does not enlarge either matching area. If the same service is reachable through both areas, the planner keeps one option using the nearer public reference and names that actual boarding/alighting area. Original A/B pins stay unchanged; pedestrian routing still checks the actual walk separately. This preference minimizes geographic access distance, not total trip time. Short trips under 1.5 km reject candidates whose combined access distance is already as long as the direct trip, preventing walk-out-and-ride-back suggestions. Unknown transfer endpoints remain unmapped.

## Enabled service candidates

| Service | Supported areas / direction | Evidence and limits |
| --- | --- | --- |
| Traditional Fairview–Cubao jeep | SM Fairview / Terraces ↔ Cubao | [Outbound queue report](https://www.reddit.com/r/HowToGetTherePH/comments/1spxokq/cubao_lrt2_station_to_sm_fairview/), [return report](https://www.reddit.com/r/HowToGetTherePH/comments/1touvo0/from_sm_fairview_to_st_lukes_quezon_city/), [Kalayaan / Ali Mall signboard report](https://www.reddit.com/r/HowToGetTherePH/comments/1y4qt4r/cubao_to_commonwealth_nova/). General Romulo traditional queues differ from modern-jeep terminals and Cubao Arayat. |
| Fairview–Morayta UV and bus | SM Fairview ↔ Morayta / FEU | [Both-direction report](https://www.reddit.com/r/HowToGetTherePH/comments/1skbl9g/sm_fairview_to_prc_lucky_chinatown/), [return report](https://www.reddit.com/r/HowToGetTherePH/comments/1uqmoyw/from_morayta_to_robinsons_novaliches/). Ask for España / Morayta; southbound UV signs include Quiapo / Buendia / Vito Cruz, bus PITX. Northbound must reach SM Fairview, not stop at Litex. Endpoint service only; no intermediate loading assumed. |
| Novaliches–Cubao UV | Nova Bayan ↔ Farmers | [Araneta City terminal-owner directory](https://aranetacity.com/transport/UV-Express) lists paired Farmers City Avenue–Novaliches and Farmers General Roxas–EDSA–Bayan services. Current queue, departure and return loading point need confirmation. |
| Novaliches–SM North UV | Nova Bayan ↔ SM North | [Secondary paired route listing](https://appassets.mvtdev.com/map/41/l/1022/9943913.pdf). Lower-confidence candidate: present queue and operation need confirmation. Not Fairview service. |
| QCity Route 4 | Nova Bayan ↔ SM Novaliches ↔ QC Hall | [Official 2026 stop lists, page 1](https://quezoncity.gov.ph/wp-content/uploads/2025/11/2.-CAO-26-SERVICES-0096-TOR-3.pdf) list these selected areas in both directions. [City guide](https://quezoncity.gov.ph/qcitizen-guides/quezon-city-bus-service-program/) gives passenger instructions. Confirm QCitizen ID / eligibility, current stop and operation. No timetable or unconditional free-ride guarantee imported. |
| Panorama–SM Masinag e-trike | Panorama / Bon River ↔ SM Masinag | [Panorama/Lilac discussion, 2024](https://www.reddit.com/r/Marikina/comments/1amhj0e/), [SM-side Panorama report, November 2026](https://www.reddit.com/r/HowToGetTherePH/comments/1y0bqav/from_cubao_to_plmarikina_in_sss_village/). Gate-side pickup is an additional local rider report, not independently certified. Ask if the return reaches Bon River before boarding. |

No new exact road fare, total travel time, timetable or road geometry is supplied. These are service candidates, not field-verified door-to-door navigation. E-trike is separate from modern jeep; modern jeep does not certify electric propulsion.

## Public references and limits

Public mall/street references were geocoded with Geoapify using OSM data on 10 December. Bad matches were rejected: the combined Panorama / Vernon query returned a Marikina city centroid; Mount Vernon Street resolved elsewhere. Neither is used as the gate location. The public [Panorama–Bon River junction, OSM node 33120421](https://www.openstreetmap.org/node/33120421), supplies the narrow 350 m feeder area. OSM confirms the street junction, not a transit stop. The exact Vernon label and permitted curb remain unconfirmed. No home address or resident identity is stored.

SM Fairview and Fairview Terraces are bounded neighboring mall areas, separate from inner Lagro / Lagro Dulo. Nova Bayan, SM Novaliches and SM Fairview are distinct matches. The broader SSS Village area does not automatically qualify for the Bon River e-trike. SM Masinag and LRT-2 Antipolo require a separate signed north-side pedestrian connection.

OSM references and derivatives retain [ODbL / OpenStreetMap attribution](https://www.openstreetmap.org/copyright); map-provider attribution remains visible. No commercial route shapes were copied from the secondary listing.

## Connections

Road combinations permit at most two rides: existing FEU connections and selected Fairview / Nova connections via Cubao, Fairview–Binondo via Morayta, and SM Novaliches–Cubao via QC Hall. Direct service candidates take precedence over road transfers; the two-road detour bound remains 1.6 times direct geographic distance.

Rail compositions use Cubao, SM Masinag, SM North and QC Hall as access areas, at most one road ride at each end, three total rides and three choices (four rides when the specific Ayala–BGC bus is appended). A 1.75 geographic detour bound allows Fairview–Cubao–LRT-2–Masinag–Panorama without unrestricted transfer search. Ranking prefers fewer rides, then geographic distance within rail compositions; it does not estimate live speed or price. QC Hall–MRT can require over 1 km walking and says so.

Available rail sections remain visible when road sections are unknown. Missing geometry stays undrawn. Walking enrichment never bridges unknown rides or invents their loading coordinates. Tests cover directions, mall separation, local-detour rejection, e-trike mode, missing geometry/fares, public pins and bounded connections.
