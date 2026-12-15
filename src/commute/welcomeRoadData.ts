import type { RoadHub, RoadService } from './roadNetworkData'
import type { Evidence } from './types'

// Public landmark area, Geoapify / OSM, checked 10 December 2026.
// No point on the roundabout is certified as a loading bay or pedestrian stop.
export const welcomeHub: RoadHub = {
  id: 'welcome', name: 'Welcome Rotonda', anchors: [[121.00154, 14.6176374], [121.0018799, 14.6177292]], radius: 500,
  access: 'Welcome Rotonda has different loading sides for E. Rodriguez / Cubao, Quezon Avenue / SM North–Fairview and España / Manila. Follow the direction in your ride step and ask for the authorized stop. Sun Residences, UDMC and the monument are separate approaches. Use designated pedestrian crossings; do not wait on the central island or cross roundabout traffic directly.',
}

export const welcomeEvidence: Record<string, Evidence> = {
  welcomeNorth: { title: 'Welcome Rotonda ↔ SM North: Project 6 / Pag-Asa jeep and West Avenue return queue, Nov 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1xsnojz/from_welcome_rotonda_qc_to_sm_north_edsa/' },
  welcomeCubao: { title: 'Welcome Rotonda ↔ Gateway / Cubao jeep report, Oct 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1x9yoew/welcome_rotonda_quezon_city_to_gateway_mall_2/' },
  welcomeCubaoLoading: { title: 'Welcome Rotonda → Cubao E. Rodriguez loading discussion, Mar 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1ro4dqm/welcome_rotonda_to_cubao_baliwag_transit/' },
  welcomeMorayta: { title: 'Welcome Rotonda → Divisoria via Morayta jeep report, Feb 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1r5cb5s/welcome_rotonda_to_divisoria/' },
  welcomeMoraytaBack: { title: 'Morayta → Welcome / UDMC jeep report, Mar 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1rwu1ak/from_avenida_to_united_doctors_medical_center_via/' },
  welcomeFairview: { title: 'Fairview–Buendia UV / bus guide, Welcome Rotonda corridor, updated Jan 2026', url: 'https://ph.commutetour.com/ph/routes/buendia-routes/buendia-to-fairview/' },
  welcomeFairviewListing: { title: 'Published Buendia–SM Fairview UV stop listing includes Welcome Rotonda (secondary)', url: 'https://busmaps.com/en/philippines/public_transit-line-M01-91656776-19281546?cityId=1697491' },
  qcity3: { title: 'Quezon City: official 2026 Welcome Rotonda–Aurora Katipunan paired-endpoint contract', url: 'https://quezoncity.gov.ph/wp-content/uploads/2026/01/CONTRACT-GS-E2601100.pdf' },
}

export const welcomeServices: RoadService[] = [
  { id: 'welcome-north-jeep', name: 'Welcome–SM North jeep', mode: 'jeep', via: 'Quezon Avenue / West Avenue', checkedOn: '2026-12-10', evidence: ['welcomeNorth'], note: 'November rider report supports both directions and a West Avenue / EDSA approach with a separate footbridge walk. No route trace, exact bay, fare or universal Project 6 branch is certified.', directions: [
    { stops: ['welcome', 'north-edsa'], signboard: 'Project 6 / Pag-Asa · confirm SM North via West Avenue', board: 'Use the authorized northbound Quezon Avenue loading side near Welcome Rotonda. Ask for a Project 6 / Pag-Asa jeep reaching West Avenue–EDSA for SM North. Confirm the branch; do not join the Cubao queue on E. Rodriguez.', drop: 'Riders report unloading near West Avenue–EDSA, then using the pedestrian footbridge to SM North. Confirm the permitted stop and open crossing. This is not a jeep directly into Trinoma or the MRT station.' },
    { stops: ['north-edsa', 'welcome'], signboard: 'Quiapo / Kalaw / Vito Cruz · confirm Welcome–España', board: 'The reported return jeep terminal is near Caltex on West Avenue by EDSA, separate from the SM North UV and bus terminals. Use the public footbridge and ask for a southbound trip through Quezon Avenue, Welcome Rotonda and España; confirm the actual sign and current queue.', drop: 'Ask for the permitted Welcome Rotonda stop closest to Sun Residences or your actual destination. Do not assume the Cubao / E. Rodriguez stop is on the same side.' },
  ] },
  { id: 'qcity-route-3', name: 'QCity Bus Route 3', mode: 'bus', via: 'Welcome Rotonda ↔ Aurora–Katipunan', checkedOn: '2026-12-10', evidence: ['qcity', 'qcity3'], note: 'The city guide and 2026 contract support both endpoints. Only endpoint areas are enabled; no intermediate stop, exact bay or road shape is inferred. Confirm current operation, QCitizen ID / eligibility and availability.', directions: [
    { stops: ['welcome', 'katipunan'], signboard: 'QCity Route 3 · Aurora–Katipunan', board: 'Ask the QCity attendant for the active Route 3 Welcome Rotonda stop and Aurora–Katipunan-bound queue. This government service has its own designated stops; do not assume a traditional-jeep curb is its boarding bay. Confirm QCitizen ID / passenger requirements and today’s operation.', drop: 'Use the designated Aurora–Katipunan endpoint confirmed by the attendant. LRT-2 Katipunan entrances and UP-bound jeep queues require separate walks; this bus does not establish a ride inside UP Diliman.' },
    { stops: ['katipunan', 'welcome'], signboard: 'QCity Route 3 · Welcome Rotonda', board: 'Ask for the current Welcome Rotonda-bound QCity Route 3 stop around Aurora–Katipunan. Confirm the exact loading side, passenger requirements and departure with the attendant; the LRT reference is not a bus bay.', drop: 'Use the designated Welcome Rotonda unloading stop. Check the final public crossing and walk to Sun Residences, UDMC or your actual destination.' },
  ] },
]
