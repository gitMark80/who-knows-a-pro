import type { Region, RegionSlug, TradeSlug } from './catalog';

const sources = {
  lookup: ['Verify a Florida license', 'https://www.myfloridalicense.com/portalsearches/VerifyLicensee?mode=0'],
  law: ['Florida Statutes § 489.105', 'https://www.flsenate.gov/laws/statutes/2026/489.105'],
  marine: ['DBPR construction licenses', 'https://www2.myfloridalicense.com/construction-industry/'],
  electrical: ['Florida Electrical Contractors’ Licensing Board', 'https://www2.myfloridalicense.com/electrical-contractors/electrical-contractors-business-information/'],
  storm: ['National Hurricane Center', 'https://www.nhc.noaa.gov/refresh.shtml'],
  salt: ['FEMA coastal corrosion guidance', 'https://www.fema.gov/sites/default/files/2020-07/tb8-corrosion_protection_metal_connectors_coastal_areas.pdf#page=19'],
  escambia: ['Escambia County permits', 'https://myescambia.com/our-services/building-services/permitting'],
  pensacola: ['Pensacola Building Inspections', 'https://www.cityofpensacola.com/departments/inspections'],
  habitat: ['Perdido Key habitat permits', 'https://myescambia.com/our-services/natural-resources-management/coastal-programs/habitat-conservation-plan/beach-mouse-permit'],
  santaRosa: ['Santa Rosa County Development Services', 'https://santarosa.fl.gov/149/Development-Services'],
  checklist: ['Santa Rosa residential permit checklist', 'https://santarosa.fl.gov/DocumentCenter/View/183/Residential-Building-Permit-Application-PDF#page=1'],
  gulf: ['Gulf Breeze Community Services', 'https://cityofgulfbreeze.us/departments/community-services/'],
  milton: ['Milton inspections and permits', 'https://www.miltonfl.org/178/Inspections-Forms-Permits'],
  navarre: ['Santa Rosa County planning documents', 'https://www.santarosa.fl.gov/DocumentCenter/View/8534/SRC-2040-Comprehensive-Plan-Supporting-Documents-UPDATED-352025#page=229'],
} as const;

type Locality = { start: string; permit: string; sources: (keyof typeof sources)[] };
const cities: Partial<Record<RegionSlug, Locality>> = {
  'pensacola-fl': {
    start: 'Give each bidder the street address and confirm whether the project is inside Pensacola city limits or in unincorporated Escambia County.',
    permit: 'Inside city limits, Pensacola requires electronic filing for permits that need plan review. For a county project, check Escambia’s list of work requiring permits.',
    sources: ['pensacola', 'escambia'],
  },
  'perdido-key-fl': {
    start: 'Tell the contractor whether the job stays within an existing structure or involves digging, new equipment pads or access across dunes.',
    permit: 'Check the scope with Escambia County. For work that could disturb habitat, ask whether the project qualifies for the county’s Perdido Key beach mouse permit.',
    sources: ['escambia', 'habitat'],
  },
  'gulf-breeze-fl': {
    start: 'Confirm whether the property is in the City of Gulf Breeze before asking for a start date. Ask bidders to list city and county paperwork separately.',
    permit: 'For a residential building permit inside Gulf Breeze city limits, Santa Rosa County asks for city approval first. Start with Gulf Breeze Community Services and keep the approval for the county application.',
    sources: ['gulf', 'checklist'],
  },
  'milton-fl': {
    start: 'Check whether the Milton address falls inside the city. Ask who will obtain the city signoff and arrange county inspections if the project needs them.',
    permit: 'Santa Rosa County’s residential building permit checklist calls for prior city approval inside Milton. Ask the city which documents to submit with your county application.',
    sources: ['milton', 'checklist'],
  },
  'pace-fl': {
    start: 'Have the street address and parcel number ready when comparing bids in Pace. Ask each company to separate labor, materials and permit fees.',
    permit: 'Santa Rosa County lists the parcel number and street address on its residential checklist. Give Development Services the proposed scope and ask which permits and inspections apply to that parcel.',
    sources: ['santaRosa', 'checklist'],
  },
  'navarre-fl': {
    start: 'Specify mainland Navarre or Navarre Beach and describe site access. For a beach property, ask the contractor to check the lease before quoting exterior changes.',
    permit: 'Ask Santa Rosa County Development Services about your address. On Navarre Beach, the county identifies both its beach master plan and individual property leases as development controls.',
    sources: ['santaRosa', 'navarre'],
  },
};

type Scope = { estimate: string; license: string; authority: 'law' | 'marine' | 'electrical'; work: string; weather: string };
const scopes: Partial<Record<TradeSlug, Scope>> = {
  hvac: {
    estimate: 'For an HVAC estimate, send the model number and ask for separate prices for repair and replacement. Check whether each price includes ductwork and a new outdoor stand.',
    license: 'Florida defines separate air-conditioning and mechanical contractor scopes. Check that the license covers the equipment and installation you are buying.',
    authority: 'law', work: 'changing the air-conditioning system',
    weather: 'Ask how the outdoor unit will be anchored and how often a technician should check the stand and fasteners for corrosion.',
  },
  roofing: {
    estimate: 'Ask roofers to price damaged decking by the sheet and identify the underlayment, flashing and cleanup included in each bid.',
    license: 'Florida’s roofing contractor scope includes roof installation, maintenance and repair. Verify the contractor named in the agreement and ask who handles any deck repairs.',
    authority: 'law', work: 'a roof repair versus a full reroof',
    weather: 'Ask about a temporary dry-in if a storm interrupts the job and which fasteners and flashing the contractor recommends for the exposure.',
  },
  plumbing: {
    estimate: 'Tell the plumber where the leak or blockage appears. Ask whether the estimate covers diagnosis, access through walls and restoring the opening.',
    license: 'Florida distinguishes plumbing installation and repair from drain cleaning and clearing, which by themselves do not carry a mandatory plumbing license requirement under this section. Check the license before authorizing pipe replacement.',
    authority: 'law', work: 'moving a fixture or replacing a water heater',
    weather: 'Ask which exposed pipe supports and shutoffs should be checked for corrosion and how to plan for service interruptions before a storm.',
  },
  electrical: {
    estimate: 'Give the electrician a list of the equipment you want to run. Ask for separate prices for new circuits, panel changes and any utility coordination.',
    license: 'Florida’s Electrical Contractors’ Licensing Board licenses electrical and alarm contractors. Check the category against the work in the estimate, especially if the bid includes both power and alarm wiring.',
    authority: 'electrical', work: 'adding a circuit or upgrading a panel',
    weather: 'Ask how the contractor selects outdoor enclosures and mounting hardware for salt exposure and what inspection to arrange after storm damage.',
  },
  'pool-service': {
    estimate: 'Compare the visit schedule, included chemicals and filter care. Ask for the cost of an extra debris visit and who approves equipment repairs.',
    license: 'Florida exempts cleaning that leaves the pool structure and equipment intact. Get the scope in writing and verify the appropriate pool contractor license before agreeing to equipment replacement.',
    authority: 'law', work: 'a change to fixed pool equipment rather than routine cleaning',
    weather: 'Ask about storm cleanup scheduling, debris fees and inspection of exposed pump mounts and fasteners near salt water.',
  },
  'pool-installation': {
    estimate: 'Ask pool builders to show excavation access and the proposed equipment location on a plan. Compare bids for decking, barriers, electrical work and final inspections.',
    license: 'Florida’s residential pool/spa contractor scope includes building residential pools. Verify the pool contractor and ask who holds the license for the electrical work.',
    authority: 'law', work: 'installing an in-ground pool and its electrical connections',
    weather: 'Ask who secures an unfinished excavation before a storm and how the builder selects exposed fasteners for the enclosure and equipment pad.',
  },
  'marine-services': {
    estimate: 'Specify whether you need boat service at a slip, work on a trailer or construction on the waterfront. Include the access point and ask about travel and haul-out charges.',
    license: 'Florida DBPR lists marine, dock and seawall specialty contractor credentials. For a structure, check the license for that work. For engine service, ask about experience with your specific make and model.',
    authority: 'marine', work: 'changing a dock or seawall, separately from work on a boat',
    weather: 'Ask about haul-out deadlines ahead of a storm and how the provider checks deck hardware, lift brackets or trailer fasteners for salt damage.',
  },
};

export function localGuide(trade: TradeSlug, region: Region) {
  const place = cities[region.slug];
  const scope = scopes[trade];
  if (!place || !scope) return null;
  const city = region.name.split(',')[0];
  const poolNote = region.slug === 'pensacola-fl' && trade === 'pool-installation'
    ? ' The city requires zoning and site approval before the residential pool building permit application.' : '';
  return {
    intro: `${scope.estimate} ${place.start}`,
    faqs: [
      { question: `Which Florida credentials should I check in ${city}?`, answer: scope.license,
        sources: [sources[scope.authority], sources.lookup] },
      { question: `Who can confirm permit requirements for ${scope.work} in ${city}?`,
        answer: place.permit + poolNote, sources: place.sources.map(k => sources[k]) },
      { question: `What should I ask about hurricane season and salt air in ${city}?`,
        answer: 'Atlantic hurricane season runs from June 1 through November 30. Where salt spray reaches the site, it can speed up corrosion of metal connections. ' + scope.weather,
        sources: [sources.storm, sources.salt] },
    ],
  };
}
