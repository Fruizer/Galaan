import { railAccess } from './railAccess.ts'
import railPath from './data/cubao-katipunan-rail.json' with { type: 'json' }
import { distanceMetres } from './geography.ts'
import { lrt2Journey } from './railNetwork.ts'
import { roadJourneys } from './roadNetwork.ts'
import { galaJourneys } from './galaJourneys.ts'
import type { Journey, Place, RouteGeometry } from './types'

export { distanceMetres } from './geography.ts'

export const exampleFrom: Place = { id: 'gateway-reference', name: 'Gateway Mall area, Cubao', address: 'Aurora Boulevard, Quezon City · area reference; adjust your entrance pin', coordinate: [121.0527, 14.6215], kind: 'reference' }
export const exampleTo: Place = { id: 'katipunan-reference', name: 'Katipunan / Aurora area', address: 'Quezon City · mapped area reference; not a boarding pin', coordinate: [121.0728209, 14.6309477], kind: 'reference' }

export const smMarikina: Place = { id: 'sm-marikina-reference', name: 'SM City Marikina', address: 'Marcos Highway, Marikina · venue reference; confirm the open exit', coordinate: [121.0840561, 14.6258682], kind: 'reference' }
export const cubaoExpo: Place = { id: 'cubao-expo-reference', name: 'Cubao Expo', address: 'General Romulo Avenue, Cubao · venue reference; confirm the entrance', coordinate: [121.0567009, 14.6222763], kind: 'reference' }
export const feuTech: Place = { id: 'feu-tech-reference', name: 'FEU Tech', address: 'P. Paredes Street, Sampaloc, Manila · campus reference; confirm your entrance', coordinate: [120.9885516, 14.6041377], kind: 'reference' }
export const feuManila: Place = { id: 'feu-manila-reference', name: 'FEU Manila', address: 'Nicanor Reyes / Recto, Manila · campus reference; confirm your gate', coordinate: [120.9864179, 14.6037961], kind: 'reference' }

export function pilotJourneys(from: Place, to: Place): Journey[] {
  const rail = lrt2Journey(from, to)
  const road = roadJourneys(from, to)
  const gala = galaJourneys(from, to).filter((journey) => !rail || !journey.id.startsWith('metro:lrt2-') || journey.id.includes('+'))
  const legacyResearch = cubaoResearchJourneys(from, to).filter((journey) => (!rail || journey.id !== 'lrt2-pilot') && (!road.length || journey.id !== 'jeep-pilot'))
  // Prefer fewer actual rides, retaining the incumbent order for equal counts.
  // This is not a fastest / cheapest claim; time and full fare are unknown.
  const rides = (journey: Journey) => journey.steps.filter((step) => !['walk', 'arrival'].includes(step.kind)).length
  return [...(rail ? [rail] : []), ...gala, ...road, ...legacyResearch].sort((a, b) => rides(a) - rides(b))
}

function cubaoResearchJourneys(from: Place, to: Place): Journey[] {
  const fromCubao = distanceMetres(from.coordinate, exampleFrom.coordinate) < 900
  const toKatipunan = distanceMetres(to.coordinate, exampleTo.coordinate) < 900
  const [lon, lat] = to.coordinate
  const toUP = lon >= 121.055 && lon <= 121.079 && lat >= 14.646 && lat <= 14.668
  if (!fromCubao || (!toKatipunan && !toUP)) return []
  const upStep: Journey['steps'] = toUP ? [{
    kind: 'jeep', title: 'Check the Katipunan → UP connection',
    description: 'A queue was reported under the Katipunan flyover, opposite SM Blue. Look for “UP Campus” or “UP Gate” and ask the dispatcher where that trip actually ends.',
    caution: 'The exact queue, safe walking connection and unloading pin are unconfirmed. “UP Campus” does not guarantee entry. Recent riders report GT-Toyota / Magsaysay Gate only. Your destination inside UP may need another ride or walk.',
  }] : []
  const commonSources = [
    { title: 'LRTA official station list', url: 'https://www.lrta.gov.ph/railway-operations/' },
    { title: 'Published LRT-2 fare matrix (PDF, page 10)', url: 'https://www.lrta.gov.ph/wp-content/uploads/2026/03/Citizens-Charter-Handbook-2026-2nd-Edition.pdf#page=10' },
    { title: 'Rail geometry: OpenStreetMap relation 8000264', url: 'https://www.openstreetmap.org/relation/8000264' },
  ]
  const upSources = toUP ? [
    { title: 'Katipunan queue photo / report, Oct 2026', url: 'https://d0ctrine.com/2026/10/24/update-on-the-katipunan-jeepney-terminal/' },
    { title: 'Community report: UP gate drop-off, Nov 2026', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1y14703/boni_to_up_solair_bldg/' },
  ] : []
  return [{
    id: 'lrt2-pilot', kind: 'transit', vehicle: 'rail', complete: false, title: toUP ? 'LRT-2 + UP jeep connection' : 'Via LRT-2',
    subtitle: 'Cubao → Anonas → Katipunan · 2 stops', status: 'Connections need checking',
    fare: toUP ? 'LRT-2: ₱8 beep / ₱10 single · jeep fare unconfirmed' : 'LRT-2: ₱8 beep / ₱10 single',
    geometry: railPath as RouteGeometry, geometryLabel: 'Mapped LRT-2 section only · walking connections not drawn',
    steps: [
      { kind: 'walk', title: 'Find the LRT-2 Cubao entrance', description: 'The station is near Gateway Mall along Aurora Boulevard.', caution: 'We haven’t verified an entrance pin or safe walk from your starting point. The rail markers indicate train positions, not entrances.' },
      { kind: 'rail', boarding: railAccess('lrt2-08', from.coordinate), alighting: railAccess('lrt2-10', to.coordinate), title: 'Antipolo-bound to Katipunan', description: 'From Araneta Center-Cubao, pass Anonas and get off at Katipunan. Published discounted fare: ₱8 stored value or ₱10 single journey; card purchase excluded.', caution: 'No live departures, waiting time or opening-hours check. Confirm the service and fare before travelling.' },
      ...upStep,
      { kind: 'arrival', title: `Check the final approach to ${to.name}`, description: 'Confirm your actual entrance, unloading point and pedestrian access.', caution: 'This is a partial transit plan. A complete door-to-door journey and total fare are not yet verified.' },
    ], sources: [...commonSources, ...upSources],
  }, {
    id: 'jeep-pilot', kind: 'transit', vehicle: 'jeep', complete: false, title: toUP ? 'Aurora jeep + UP connection' : 'Via an Aurora Boulevard jeep',
    subtitle: 'Gateway frontage → Katipunan area', status: 'Reported route · boarding unconfirmed', fare: 'Fare not yet confirmed',
    geometryLabel: 'No checked jeep path available · only your place pins are shown',
    steps: [
      { kind: 'walk', title: 'Check the eastbound Gateway frontage', description: 'Guides and rider reports place Marikina / Cogeo / Padilla services along Aurora Boulevard.', caution: 'The exact authorized loading curb and safe walking approach are unconfirmed. Do not substitute the Farmers or modern-jeep terminal.' },
      { kind: 'jeep', title: 'Ask for a trip passing Katipunan', description: 'Reported signboards include “SSS Village”, “Cogeo” and “Padilla”. Ask “Dadaan po sa LRT Katipunan?” before boarding.', caution: 'These signs are rider-reported, not verified by a current readable photo. Confirm the specific service and where it can unload.' },
      ...upStep,
      { kind: 'arrival', title: `Confirm where to get off for ${to.name}`, description: 'Ask the driver or dispatcher about the permitted drop-off and the right side of the road.', caution: 'No exact unloading pin, full journey time or current stop-pair fare is verified.' },
    ], sources: [
      { title: 'Cubao terminal guide', url: 'https://www.philippinebeaches.org/cubao-transport-terminal-guide/' },
      { title: 'Community report: Cubao → Katipunan signboards', url: 'https://www.reddit.com/r/HowToGetTherePH/comments/1vo3a4u/from_mrt_shaw_to_up_diliman/' },
      ...upSources,
    ],
  }]
}
