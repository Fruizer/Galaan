import type { Place } from './types'

// Public venue references, geocoded 9 Dec 2026; northern additions 10 Dec 2026.
// These are not gate or loading pins. OSM contributors / ODbL via Geoapify;
// Panorama–Bon River is OSM node 33120421, checked separately from city results.
// Selecting one fills To only; it does not claim transit is checked to its door.
export const galaPlaces: (Place & { area: string })[] = [
  { id: 'spot-welcome', area: 'Quezon City', name: 'Welcome Rotonda', address: 'España / Quezon Avenue / E. Rodriguez, QC · confirm your loading side', coordinate: [121.00154, 14.6176374], kind: 'reference' },
  { id: 'spot-sun-residences', area: 'Quezon City', name: 'Sun Residences / Welcome', address: 'Quezon Avenue / Mayon area, QC · separate public approach from the monument', coordinate: [121.0004282, 14.6183318], kind: 'reference' },
  { id: 'spot-odelco', area: 'Quezon City', name: 'Odelco / Holy Cross', address: 'Public Odelco school area, San Bartolome · walk to Quirino Highway for transit', coordinate: [121.0320333, 14.7103221], kind: 'reference' },
  { id: 'spot-holy-cross-quirino', area: 'Quezon City', name: 'Holy Cross / Nova Square approach', address: 'Quirino Highway, QC · public-road reference, not a loading bay', coordinate: [121.0352175, 14.7012217], kind: 'reference' },
  { id: 'spot-quirino-mindanao', area: 'Quezon City', name: 'Quirino–Mindanao interchange', address: 'QC · separate jeep queues; confirm the permitted transfer crossing', coordinate: [121.0277657, 14.6904101], kind: 'reference' },
  { id: 'spot-sm-fairview', area: 'Quezon City', name: 'SM City Fairview', address: 'Quirino Highway, QC · confirm the service-specific terminal', coordinate: [121.057532, 14.733944], kind: 'reference' },
  { id: 'spot-fairview-terraces', area: 'Quezon City', name: 'Fairview Terraces', address: 'QC · separate from the SM Fairview terminal; not Lagro Dulo', coordinate: [121.0593753, 14.7354649], kind: 'reference' },
  { id: 'spot-sm-novaliches', area: 'Quezon City', name: 'SM City Novaliches', address: 'Quirino Highway, QC · a different mall from SM Fairview', coordinate: [121.0373388, 14.7080181], kind: 'reference' },
  { id: 'spot-nova-bayan', area: 'Quezon City', name: 'Novaliches Bayan / Plaza', address: 'Quirino Highway / General Luis, QC · area reference', coordinate: [121.0403242, 14.7218242], kind: 'reference' },
  { id: 'spot-sm-north', area: 'Quezon City', name: 'SM North EDSA', address: 'QC · separate terminal, Trinoma and MRT entrances', coordinate: [121.0313177, 14.6570926], kind: 'reference' },
  { id: 'spot-panorama', area: 'Marikina', name: 'Panorama / Bon River', address: 'Public junction near Rancho II · gate-side e-trike pickup reported, not certified', coordinate: [121.1289288, 14.639253], kind: 'reference' },
  { id: 'spot-sm-masinag', area: 'Masinag', name: 'SM City Masinag', address: 'Antipolo · north side of Marcos Highway, near LRT-2 Antipolo', coordinate: [121.1204208, 14.6257814], kind: 'reference' },
  { id: 'spot-feu-tech', area: 'Near FEU', name: 'FEU Tech', address: 'P. Paredes Street, Sampaloc, Manila', coordinate: [120.9885516, 14.6041377], kind: 'reference' },
  { id: 'spot-feu-manila', area: 'Near FEU', name: 'FEU Manila', address: 'Nicanor Reyes / Recto, Sampaloc, Manila', coordinate: [120.9864179, 14.6037961], kind: 'reference' },
  { id: 'spot-ust', area: 'Near FEU', name: 'University of Santo Tomas', address: 'España Boulevard, Sampaloc, Manila · confirm your gate', coordinate: [120.989438, 14.609887], kind: 'reference' },
  { id: 'spot-fine-arts', area: 'National Museums', name: 'National Museum of Fine Arts', address: 'Padre Burgos Avenue, Ermita, Manila', coordinate: [120.9812565, 14.5868968], kind: 'reference' },
  { id: 'spot-anthropology', area: 'National Museums', name: 'National Museum of Anthropology', address: 'Finance Road, Ermita, Manila', coordinate: [120.9807177, 14.5853314], kind: 'reference' },
  { id: 'spot-natural-history', area: 'National Museums', name: 'National Museum of Natural History', address: 'Kalaw Avenue, Ermita, Manila', coordinate: [120.9822763, 14.583296], kind: 'reference' },
  { id: 'spot-cathedral', area: 'Intramuros', name: 'Manila Cathedral', address: 'Cabildo Street, Intramuros, Manila', coordinate: [120.973638, 14.5915111], kind: 'reference' },
  { id: 'spot-fort-santiago', area: 'Intramuros', name: 'Fort Santiago', address: 'Intramuros, Manila · check the public ticket entrance', coordinate: [120.9706147, 14.5938751], kind: 'reference' },
  { id: 'spot-binondo-church', area: 'Binondo', name: 'Binondo Church / Ongpin', address: 'Ongpin Street, Binondo, Manila', coordinate: [120.9746985, 14.6002054], kind: 'reference' },
  { id: 'spot-lucky-chinatown', area: 'Binondo', name: 'Lucky Chinatown', address: 'Reina Regente Street, Binondo, Manila', coordinate: [120.9735421, 14.6032191], kind: 'reference' },
  { id: 'spot-escolta', area: 'Binondo', name: 'Escolta riverside area', address: 'Escolta / Pasig River, Binondo, Manila · area reference', coordinate: [120.9799834, 14.5979795], kind: 'reference' },
  { id: 'spot-ayala-triangle', area: 'Makati', name: 'Ayala Triangle Gardens', address: 'Ayala Avenue, Makati', coordinate: [121.0239225, 14.5556473], kind: 'reference' },
  { id: 'spot-greenbelt', area: 'Makati', name: 'Greenbelt', address: 'Ayala Center, Makati · choose your mall entrance', coordinate: [121.0214001, 14.5529988], kind: 'reference' },
  { id: 'spot-glorietta', area: 'Makati', name: 'Glorietta', address: 'Palm Drive, Ayala Center, Makati', coordinate: [121.0253209, 14.551233], kind: 'reference' },
  { id: 'spot-high-street', area: 'BGC', name: 'Bonifacio High Street', address: 'BGC, Taguig · final walk from Market! Market!', coordinate: [121.0521413, 14.5500397], kind: 'reference' },
  { id: 'spot-market-market', area: 'BGC', name: 'Market! Market!', address: 'McKinley Parkway, BGC, Taguig', coordinate: [121.0559966, 14.5492886], kind: 'reference' },
  { id: 'spot-cubao-expo', area: 'Cubao', name: 'Cubao Expo', address: 'General Romulo Avenue, Cubao, Quezon City', coordinate: [121.0567009, 14.6222763], kind: 'reference' },
  { id: 'spot-gateway', area: 'Cubao', name: 'Gateway Mall / Araneta City', address: 'Aurora Boulevard, Cubao, Quezon City', coordinate: [121.0527, 14.6215], kind: 'reference' },
  { id: 'spot-riverbanks', area: 'Marikina', name: 'Riverbanks Center', address: 'Riverbanks Access Road, Barangka, Marikina', coordinate: [121.0819002, 14.6311029], kind: 'reference' },
  { id: 'spot-marikina-market', area: 'Marikina', name: 'Marikina Bayan / market', address: 'W. C. Paz Street, Marikina', coordinate: [121.0956766, 14.6329261], kind: 'reference' },
  { id: 'spot-sm-marikina', area: 'Marikina', name: 'SM City Marikina', address: 'Marcos Highway, Marikina · confirm the open exit', coordinate: [121.0840561, 14.6258682], kind: 'reference' },
]
export const destinationAreas = [...new Set(galaPlaces.map((place) => place.area))]
