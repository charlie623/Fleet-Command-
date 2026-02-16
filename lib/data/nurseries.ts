/**
 * Nursery presets for quick-fill in Dispatch app
 * Source: nurseries.json from Charlie's Python code
 */

export interface NurseryPreset {
  name: string;
  address: string;
  phone: string;
}

export const NURSERIES: NurseryPreset[] = [
  { name: 'LOSELY NURSERY', address: '3410 SHEPARD RD, PERRY OH 44081', phone: '440-259-2725' },
  { name: 'PHELPS', address: '6190 MIDDLE RIDGE RD, MADISON OH 44057', phone: '440-428-3309' },
  { name: 'FAIRVIEW EVERGREEN', address: '7463 W. RIDGE RD, FAIRVIEW PA 16414', phone: '814-474-5712' },
  { name: 'RIDGE MANOR', address: '7925 N. RIDGE RD, MADISON OH 44057', phone: '440-361-7925' },
  { name: "A & J'S INC", address: '5625 WATTSBURG RD, ERIE PA 16509', phone: '814-825-7001' },
  { name: 'STROPKEY', address: '485 BOHALL RD, PAINESVILLE OH 44077', phone: '440-352-2813' },
  { name: 'LAKE COUNTY NURSERY', address: '5052 S. RIDGE RD, MADISON OH 44057', phone: '440-578-5290' },
  { name: 'ATWATER', address: '1992 STROUP RD, ATWATER OH 44201', phone: '330-947-8733' },
  { name: 'ACORN SPARTA', address: '8029 SPARTA RD, FREDRICKSTOWN OH 43019', phone: '' },
  { name: 'KLYN NURSERY', address: '3322 S. RIDGE RD, PERRY OH 44081', phone: '440-259-3811' },
  { name: 'RJ FARMS', address: '9800 PLEASANT HOME RD, WEST SALEM OH 44287', phone: '419-846-3179' },
  { name: 'ACORN FARMS', address: '7679 WORTHINGTON RD, GALENA OH 43021', phone: '614-891-9348' },
  { name: 'CM BROWN', address: '4906 MIDDLE RIDGE RD, PERRY OH 44081', phone: '440-259-5403' },
  { name: 'MUSSER', address: '1880 ROUTE 119 N, INDIANA PA 15701', phone: '724-465-5685' },
  { name: 'PAMS PERENNIALS', address: '3804 HEMPHILL RD, NORTON OH 44203', phone: '330-706-9660' },
  { name: 'WILLOWBEND', address: '4645 DAVIS RD, PERRY OH 44081', phone: '440-361-7924' },
  { name: 'BAY LANDSCAPING', address: '1630 NSE SE BOUTELL RD, ESSEXVILLE MI 48732', phone: '989-402-9812' },
  { name: 'JENKINS', address: '7636 RUFF RD, WEST SALEM OH 44287', phone: '330-350-0350' },
  { name: 'NORTH BRANCH', address: '3359 KESSON RD, PEMBERVILLE OH 43450', phone: '419-287-4679' },
  { name: 'BROTZMAN', address: '6899 CHAPEL RD, MADISON OH', phone: '440-428-3361' },
  { name: 'PENN OHIO', address: '483 PARK RD, PAINESVILLE OH 44077', phone: '440-357-6025' },
  { name: 'PREMIER (AVON)', address: '4825 CENTER RD, AVON OH 44011', phone: '440-934-3813' },
  { name: 'TREE TYME', address: '1919 ST RT 307, AUSTINBURG OH 44010', phone: '440-275-3332' },
  { name: 'PREMIER (BROADVIEW)', address: '10001 BROADVIEW RD, BROADVIEW HGTS OH 44147', phone: '440-526-8711' },
  { name: 'DECKER', address: '6239 RAGER RD, GROVEPORT OH 43125', phone: '614-836-2130' },
  { name: 'ARCOLA CREEK', address: '2452 DOCK RD, MADISON OH 44057', phone: '440-428-7497' },
  { name: 'WINCHESTER', address: '6575 RICHARDSON RD, GROVEPORT OH 43125', phone: '614-374-7679' },
  { name: 'BEARDSLEE', address: '3451 BLACKMORE RD, PERRY OH 44081', phone: '440-259-3477' },
  { name: 'BELL ROCK', address: '10104 BARROWS RD, HURON OH 44839', phone: '419-656-9232' },
  { name: 'RW BYRNES', address: '4150 COUNTY LINE RD, GENEVA OH 44041', phone: '440-466-7056' },
  { name: 'NORTH COAST', address: '3754 DAYTON RD, MADISON OH 44057', phone: '440-428-1277' },
  { name: 'WILLOWAY (LONG)', address: '3540 LONG RD, AVON OH 44011', phone: '' },
  { name: 'ART FORM', address: '15656 CHILLICOTHE RD, CHAGRIN FALLS OH 44022', phone: '440-338-8100' },
  { name: 'WILLOWAY (MAIN)', address: '4534 CENTER RD, AVON OH 44011', phone: '440-934-4435' },
  { name: 'WILLOWAY (HURON)', address: '4812 CLEVELAND RD E, HURON OH 44839', phone: '866-934-4435' },
  { name: 'KRAYNAKS', address: '6964 E STATE ST, HERMITAGE PA 16148', phone: '724-347-4511' },
];

/**
 * Get nurseries sorted alphabetically by name
 */
export function getSortedNurseries(): NurseryPreset[] {
  return [...NURSERIES].sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Find nursery by name (case-insensitive)
 */
export function findNursery(name: string): NurseryPreset | undefined {
  const lower = name.toLowerCase();
  return NURSERIES.find(n => n.name.toLowerCase() === lower);
}
