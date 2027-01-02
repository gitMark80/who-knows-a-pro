/**
 * National brands, franchises, dispatch/facility networks, membership programs,
 * and big-box chains that are not shown in the public directory. The directory
 * is intentionally limited to local and regional brands.
 * Matching is by website host (the domain or any subdomain of it).
 * These are public-display filters only: source records, approval state, claims,
 * and billing are preserved. Do not add local-branch exceptions for nationals.
 */
export const excludedWebsiteDomains = [
  // Forensic Home Inspections identifies itself as a national inspection company.
  'forensichomeinspections.com',

  // Bass Pro Shops and Cabela’s operate these boating centers nationally.
  'bassproboatingcenters.com',
  'bugdoctor911.com',
  'graystree.com',
  'optimizeegs.com',
  'optimizegp.com',

  // Southeastern Overhead Door is part of PassCo’s national perimeter security platform.
  'seohd.com',

  // Duke’s Garage Doors and On Track Doors operate within national On Track Partners.
  'dgdoors.com',
  'ontrackdoorsswfl.com',

  // EC Ruff Marine operates under one nationwide marine service brand.
  'ecruffmarine.com',

  // NewSouth Window Solutions operates as part of Window Nation.
  'newsouthwindow.com',

  // The Northern Alabama American Overhead Door operator is a DH Pace company.
  'americanoverheaddoorinc.com',

  // Tree Guardians acquired Orlando's A Budget Tree Service.
  'abudgettreeservice.com',

  // Caliber acquired Collision Works' Louisiana shops in December 2026.
  'collisionworksla.com',

  // Gulf Coast Insulation operates as an Installed Building Products branch.
  'gulfcoastinsulation.com',

  // Home Performance Alliance operates as a Great Day Improvements brand.
  'myhpa.com',

  // Insulation Commandos sells franchises under one national brand.
  'insulationcommandos.com',

  // 76 Fence operates nationally under a shared franchise brand.
  '76fence.com',

  // SI Yachts and its Germain alias operate within the multi-region Germain dealer group.
  'siyachts.com',
  'germainyachts.com',

  // One Source operates within Legacy Service Partners. Northwest is a Rollins brand.
  'onesourceair.com',
  'callnorthwest.com',

  // Tadlock Roofing and Ridge operate within national home-services groups.
  'tadlockroofing.com',
  'ridgeac.com',
  'gensuperstore.com',
  'hopkinsair.com',
  'lumelect.com',
  'classicroofreplacement.com',
  'johnhoganroofing.com',
  'sansone-ac.com',

  // These pest control businesses are part of the national CERTUS portfolio.
  'certifiedpest.com',
  'statpestcontrol.com',
  'jarrods.net',
  'certuspest.com',

  // Coleman operates a nationwide moving network, including the Dothan branch.
  'colemanallied.com',
  'colemanlocal.com',
  'colemanwg.com',

  // These dealerships operate as brands of the national OneWater Marine network.
  'legendarymarine.com',
  'rambomarine.com',
  'onewatermarine.com',

  // Poseidon Marine National LLC markets the same boat repair brand across the US.
  'poseidonmarine.com',
  'poseidonmobilemarinemechanic.com',

  // These U.S. operating companies are part of the multinational Reliance Home Comfort group.
  'badgerbobs.com',
  'reliableair.com',

  // Carter’s local installer publicly rebranded under the national Sunspace dealer network.
  'sunspacesouthatlanta.com',
  'sunspacesunrooms.com',

  // Call Allen presents one nationwide appliance repair brand across multiple US regions.
  'callallenapplianceservices.com',

  // Lakes Region Septic markets the same septic brand in all 50 states.
  'lakesregionseptic.com',

  // The franchise directory identifies this Bay and Walton County location.
  'madeintheshadeblinds.com',
  'madeintheshadeblindsfranchising.com',
  'mitsbaywalton.com',
  // Large multi-state pest chain and verified national brand aliases.
  'masseyservices.com',
  // ClearDefense's consumer brand operates across the Southeast, Midwest, and Texas.
  'cleardefensepest.com',
  'precisiondoorneworleans.com',
  'windowworldhuntsville.com',
  'windowsourceatlanta.com',
  'foyengroup.com',
  'wow1day.com',

  // Coastal Mississippi operates under the international Leisure Pools brand.
  'leisurepoolscoastalmississippi.com',
  'leisurepoolsusa.com',

  // Dealership locations operating under national manufacturer brands.
  'turanfoleycadillac.com',
  'turanfoley.com',
  'mazdafwb.com',
  'timsmithacura.com',
  'johnleenissan.com',
  'crestviewbuickgmc.com',
  'billcramergm.com',
  'allenturnerchevrolet.com',
  'prestonhood.com',
  'cannonnissanmosspoint.com',
  'lokeynissan.com',
  'porscheofdestin.com',

  // Serclean operates as part of the national HighGround restoration network.
  'serclean.com',

  // Local operating names of Legacy Service Partners and NearU.
  'lunsfordac.com',
  'customairinc.com',
  // Wind River operates a national network and displays acquired septic brands at this host.
  'wrenvironmental.com',
  // GenerX is a national Canter Power Systems operating brand.
  'generxgenerators.com',

  // Southern Home Services operates across multiple US regions under NAEHS.
  'airnowhvac.com',
  'calldunns.com',
  'cunninghamhvac.com',
  'fastofflorida.com',

  // Public operating brands of the national TurnPoint Services group.
  'accutempbr.com',
  'accutempbr.generacdealers.com',
  'blakebrothers.com',
  'myreliablepower.com',

  // Wrench Group and Apex operate national home-service networks.
  'hansensupertechs.com',
  'coolray.com',
  'cooltoday.com',
  'donovanac.com',
  'getbest.com',
  'redcapnow.com',
  // Florida corporate filings identify Snyder as an Apex operating company.
  'snyderac.com',

  // Sun Auto acquired both Gulf Coast operations. Retain records under their original domains.
  'tandaamericancarcare.com',
  'vannoystirespensacola.com',

  // Patio Enclosures operates nationally under Great Day Improvements.
  'patioenclosures.com',
  // Grease Monkey operates a nationwide automotive service franchise.
  'greasemonkey.com',
  // The Tampa office trades under the VetCor franchise brand.
  'vetcorservices.com',
  // These US offices operate under Anticimex, which also operates internationally.
  'turnerpest.com',
  'callwaynes.com',
  'peachtreepestcontrol.com',
  // Arrow Environmental is owned by Rentokil North America.
  'arrowservices.com',
  // National pest-control, painting, and garage-door operator and franchise brands.
  '360painting.com',
  'flapest.com',
  'paintez.com',
  'precisiondoorhuntsville.com',
  'precisiondoormiami.com',
  'that1painter.com',
  // Public aliases for nationally branded branches, franchises, and retail chains.
  'americaninsulationalabama.com',
  'clearpestpros.com',
  'floorstogo.com',
  // The Gulfport store is listed on the national Floor Trader brand locator.
  'floortrader.com',
  'floortradergulfport.com',
  'overheaddoorstallahassee.com',
  // Independently owned locations trading under national franchise or retail cooperative brands.
  'maloufcarpetone.com',
  'precisiondooratlanta.com',
  'stpetegaragedoors.com',
  'taylorcarpetone.com',
  'tuffydaphne.com',
  // TruTeam owns a nationwide network of local installation branches.
  'truteam.com',
  // Puddle Pool Services operates a North American franchise network.
  'puddlepools.com',
  // Arrow Exterminators reports 200 service centers across 16 states.
  'arrowexterminators.com',
  // Arrow's Stark brand and the former Davis site now forwarding to its Panama City branch.
  'starkexterminators.com',
  'davisextinc.com',
  // National insulation, flooring, and remediation operators confirmed in the November 21 audit.
  'advantaclean.com',
  'usainsulation.net',
  'murphycompanyusa.com',
  'nationalconcretepolishing.net',
  'ifoam.com',
  'ifoamalabama.com',
  'greenhomesolutions.com',
  'tiresplus.com',

  // National garage door network and Huntsville branch of the Carpet One cooperative.
  'brockgaragedoors.com',
  'carpetonehuntsville.com',

  // National service networks and locally operated locations that use national brands.
  'carpetlandusaal.com',
  'garagedoorsrepairs.us',
  'precisiondoortallahassee.com',
  'springhillgaragedoorsfl.com',

  // Challenger Pools was acquired and rebranded by Cody Pools.
  'codypools.com',
  'challengerpools.com',

  // Large pool-service brands operating in separate US regions.
  'bluescience.com',
  'pooltroopers.com',

  // National automotive service chains and the Rollins Fox Pest Control brand.
  'expressoil.com',
  'goodyear.com',
  'goodyearautoservice.com',
  'fox-pest.com',

  // 911 Restoration and OGD use national brands on these local sites.
  '911restorationmississippigulfcoast.com',
  '911restorationsouthalabama.com',
  'ogd.com',
  // Alternate domain redirects to the national OGD brand.
  'overheadgaragedoormobile.com',
  // Birmingham operates publicly under the national Overhead Door ribbon brand.
  'ohdbirmingham.com',
  // This South Florida alias identifies itself as Precision Door Service.
  'flgaragedoor.com',
  // Red Mountain was acquired by the nationwide Guild Garage Group.
  'redmountaingaragedoors.com',
  // All Four Seasons is owned by the same nationwide garage-door group.
  'all4seasonsgarages.com',
  // Rocket Group acquired TLS Air Conditioning & Insulation, including its legacy site.
  'tlsenergysavers.com',
  'tlsinsulation.com',
  'overheadgaragedoorpensacola.com',

  // Confirmed national service brands and their local consumer-facing sites.
  'carmedic.biz',
  // Nationwide dent repair and national flooring retail cooperative.
  'bobtaylorscarpetonecrestview.com',
  'bobtaylorscarpetoneopp.com',
  'carpetone.com',
  'carpetonedothan.com',
  'carpetonepanamacity.com',
  'ccadent.com',
  'hollowaycarpetonedothan.com',
  'destinflooring-america.com',
  'destinflooringamericadestin.com',
  'flooringamerica.com',
  'lightspeedrestoration.com',
  'restopros.co',
  'rhodes-flooringamerica.com',
  'tuffy.com',
  'cottman.com',
  'tuffygulfbreeze.com',
  'tuffygunn.com',

  // National/franchise brands and local aliases confirmed November 15, 2026.
  // Official-source evidence: reports/local-regional-only-2026-11-15.md.
  'pestdefense.com',
  // HomeTeam Pest Defense acquired Anchor and operates its Pensacola location.
  'anchorpestcontrol.com',
  'servicemasteralabama.com',
  'precisiondoormobile.com',
  'oxifresh.com',
  'merrymaids.com',
  'precisiontune.com',

  // National facility, fleet, project-service, and dispatch networks.
  'abm.com',
  'agero.com',
  'allinonesvc.com',
  'ameritfleetsolutions.com',
  'apiconst.com',
  'aquapoolsconstruction.com',
  'aquaticsurface.com',
  'arcticindustrialinsulation.com',
  'armorscreen.com',
  'asapsiteservices.com',
  'atirestoration.com',
  'axishc.net',
  'barronfacilityservices.com',
  'briggsserviceinc.com',
  'bmscat.com',
  'broadwaynational.com',
  'caldwellinsulation.com',
  'californiapools.com',
  'carefms.com',
  'cbfllcusa.com',
  'clsfacilityservices.com',
  'command7.com',
  'conteras.com',
  'cook-bros.com',
  'coxfleet.com',
  'cqinsulation.com',
  'ctcdisaster.com',
  'dhpace.com',
  'dmg360.com',
  'doorsystems.com',
  'dwminc.com',
  'egallant.com',
  'elementfleet.com',
  'emcorfacilities.com',
  'enternest.com',
  'eolapower.com',
  'epfloors.com',
  'exposedsurfaces.com',
  'ferrandinoandson.com',
  'fergusonaquatics.com',
  'fencelabor.com',
  'fiber-chem.com',
  'firstfinish.net',
  'fleetresponse.com',
  'frontstreetfs.com',
  'fsg.com',
  'genstonefieldservices.com',
  'gilliana.com',
  'headwatercg.com',
  'herofacilityservices.com',
  'heritage-fence.com',
  'hobartcorp.com',
  'holman.com',
  'honkforhelp.com',
  'iecis.com',
  'ironwolffacilityservices.com',
  'isspservices-llc.com',
  'jmswimmingpools.com',
  'jrcinco.com',
  'kustom.us',
  'landmarkaquatic.com',
  'lessen.com',
  'localbuckets.com',
  'localonefm.com',
  'maintenx.com',
  'mcsgo.com',
  'megasvs.com',
  'mdmarineservices.com',
  'membraneconcepts.com',
  'mscfloors.com',
  'mwitx.com',
  'mytech24.com',
  'nationalfacilitycontractors.com',
  'nationalservicecoop.com',
  'nextechna.com',
  'npstree.com',
  'odins.com',
  'oilkleen.com',
  'performancecontracting.com',
  'phfmservices.com',
  'pioneercriticalpower.com',
  'pocketsolutionsgroup.com',
  'poolrenovation.com',
  'powerplus.com',
  'powersecure.com',
  'progressive-sc.com',
  'prsretailsolutions.com',
  'preferredllc.net',
  'pristinenational.com',
  'pwiconstruction.com',
  'renosys.com',
  'retailfixit.com',
  'standstrongfencing.com',
  'gotruenorth.com',
  'uplandservices.com',
  'slmfacilities.com',
  'smartbuildne.com',
  'smartcaresolutions.com',
  'sovereignfacilities.com',
  'sosroadside.com',
  'springwisefm.com',
  'superiorfsg.com',
  'total-cg.com',
  'tpcipools.com',
  'tritonliners.com',
  'truesource.com',
  'unlimitedservice.com',
  'usmaritimesolutions.com',
  'usamanagement.com',
  'venergygroup.com',
  'vixxo.com',
  'vortexdoors.com',
  'vortexdoorstallahassee.com',
  'vxoservices.com',
  'wheels.com',
  'williamsdiversified.com',

  // National consumer brands, franchises, insurers, and membership networks.
  'a1-concrete.com',
  'a1garage.com',
  'aamco.com',
  '888511hail.com',
  'aaa.com',
  'ajsdent.com',
  'allmysons.com',
  'allstate.com',
  'amerispec.com',
  'anthonysylvan.com',
  'apexdki.com',
  'aprobirmingham.com',
  'archadeck.com',
  'auburnmoldremoval.com',
  'aptivepestcontrol.com',
  'autonationcollisioncenters.com',
  'autonationmobileservice.com',
  'bartlett.com',
  'bathfitter.com',
  'bestoptionrestoration.com',
  'betterworldclub.net',
  'benjaminfranklinplumbing.com',
  'birminghamgaragedoors.com',
  'bodewell.com',
  'boatus.com',
  'brothersgutters.com',
  'carstar.com',
  'caliber.com',
  'cbac.com',
  'classiccollision.com',
  'clearwatergaragedoorsfl.com',
  'collegehunkshaulingjunk.com',
  'coastquickdry.com',
  'colorsonparade.com',
  'suncoastcolors.com',
  'conservairrigation.com',
  'crashchampions.com',
  'crittercontrol.com',
  'davey.com',
  'dentwizard.com',
  'detailmasters.com',
  'destinoverheaddoor.com',
  'drymedic.com',
  'duraservcorp.com',
  'fencebuilderatlanta.com',
  'fibrenew.com',
  'firestonecompleteautocare.com',
  'fivestarbathsolutions.com',
  'fixautousa.com',
  'freedompoolsgulfcoast.com',
  'generatorsupercenter.com',
  'generatorsupercenterofjacksonville.com',
  'generatorsupercenteroforlando.com',
  'generatorsupercenterofpensacola.com',
  'generatorsupercenteroftallahassee.com',
  'generatorsupercenteroftampa.com',
  'generatorsupercenterofthepalmbeaches.com',
  'generatorsupercenterofsarasota.com',
  'goodsam.com',
  'garagedoorswfl.com',
  'groundsguys.com',
  'gutterhelmet.com',
  'hagerty.com',
  'hawxpestcontrol.com',
  'homeinspectionbatonrouge.org',
  'homeinspectionhuntsvillealabama.com',
  'homeinspectionmsgulfcoast.com',
  'hometeam.com',
  'honeydoservice.com',
  'housemaster.com',
  'housedoctors.com',
  'jacksonvillemistersparky.com',
  'jiffylube.com',
  'kitchentuneup.com',
  'leafguard.com',
  'leaffilter.com',
  'maaco.com',
  'mavis.com',
  'meineke.com',
  'midas.com',
  'mightydogroofing.com',
  'mistersparky.com',
  'monstertreeservice.com',
  'mosquito-authority.com',
  'mosquitojoe.com',
  'mobilebayohd.com',
  'mrapplianceofauburn.com',
  'mrelectric.com',
  'mrrooter.com',
  'myalldry.com',
  'nationalgeneral.com',
  'nationalhailanddent.com',
  'npiweb.com',
  'odcpensacola.com',
  'overheaddoor.com',
  'dothanoverheaddoor.com',
  'overheaddoorbatonrouge.com',
  'overheaddoorclearwater.com',
  'overheaddoorcompanyofhuntsville.com',
  // Local domains of DuraServ garage-door divisions.
  'ohdfireplace.com',
  'ohdno.com',
  'ohdsarasota.com',
  'pdr-br.com',
  'pepboys.com',
  'pestauthority.com',
  'pillartopost.com',
  'pinchapenny.com',
  'popalock.com',
  'popalockorlando.com',
  'popalockpalmbeachfl.com',
  'popalocktampafl.com',
  'poolscouts.com',
  'poolwerx.com',
  'precisiondoor.net',
  'precisiondoor-swfl.com',
  'precisiondoorgulfport.com',
  'precisiondoorpensacola.com',
  'premierpoolsandspas.com',
  'progressive.com',
  'proliftdoors.com',
  'rainbowrestores.com',
  'rebath.com',
  'renuityhome.com',
  'ridd.com',
  'rooterman.com',
  'rootermanhuntsville.com',
  'savatree.com',
  'seatow.com',
  'serviceexperts.com',
  'servicemasterrestore.com',
  'sewerman.com',
  'southwestcd.com',
  'superiorfenceandrail.com',
  'take5.com',
  'terminix.com',
  'thepdrcompany.com',
  'travelers.com',
  'trutechinc.com',
  'twomaidscleaning.com',
  'unitedwaterrestoration.com',
  'uwrgmobile.com',
  // National franchise brand with locally branded service-area pages.
  'pacificlawnsprinklers.com',
  'unitedvanlines.com',
  'uslawns.com',
  'usaa.com',
  'vanguardhailsolutions.com',
  'vioc.com',
  'westshorehome.com',
  'windowgenie.com',
  'wini.com',
  'wrench.com',
  'zerorez.com',
  '1800gotjunk.com',
  '911restoration.com',
  'acehandymanservices.com',
  'asppoolco.com',
  'belfor.com',
  'bluehaven.com',
  // Gulf Coast website of the national Blue Haven Pools brand.
  'bluehavenpotg.com',
  'certapro.com',
  'chemdryacadiana.com',
  'chemdrynona.com',
  'christopherschemdry.com',
  'huntsvillechemdry.com',
  'fivestarpainting.com',
  'floorcoveringsinternational.com',
  'gerbercollision.com',
  // Legacy Tallahassee brand now operated by Gerber Collision & Glass.
  'universalcollision.com',
  'ibpmiami.com',
  'ibppanhandle.com',
  // Installed Building Products acquired this brand in 2020.
  'nationwidegutter.com',
  'ibptampa.com',
  'ibpwestpalm.com',
  'koalainsulation.com',
  'lowes.com',
  'maidpro.com',
  'marinemax.com',
  'mollymaid.com',
  'mrappliance.com',
  'mrhandyman.com',
  'orkin.com',
  'pauldavis.com',
  'pensacolabenjaminfranklin.com',
  'puroclean.com',
  // Atlanta franchise operates under the national PuroClean brand.
  'waterfirerestorationatlanta.com',
  'restoration1.com',
  'restoration1jacksonville.com',
  'rotorooter.com',
  // Mobile trades under the Roto-Rooter franchise brand on its own domain.
  'rotorootermobile.com',
  'screenmobile.com',
  'searshomeservices.com',
  'servpro.com',
  'stanleysteemer.com',
  'tintworld.com',
  // LINE-X markets its Auburn shop under its North American franchise brand.
  'linex.com',
  'twomenandatruck.com',
  'walmart.com',
  'emco-restore.com',
  'mrfenceflorida.com',
  'mrfencepensacola.com',
  'pella.com',
  'trulynolen.com',
  // EcoView trades under one nationwide dealer brand.
  'ecoview.com',
  'stormtightwindows.com',
  'theshutterhouse.com',
  'poolready.com',
  // Florida corporate records identify We Care as an Apex operating company.
  'wecareheatandair.com',
  // The New Orleans territory of House Call's national inspection franchise.
  'housecallnola.com',
  'windowworld.com',
  'windowworlddothan.com',
  'accessdoorcompany.com',
  'windowworldpensacola.com',
  'windowworldriverregion.com',
  'windowworldsouthernms.com',
  'windowworldtampa.com',
  // Nationally licensed/franchised brands using local-domain aliases.
  'windowdepotemeraldcoast.com',
  'maidright.com',
  'maids.com',
  'restoration1ofgulfcoast.com',
  // National manufacturer dealership service departments using local domains.
  'bobtylertoyota.com',
  'panamacitytoyota.com',
  'classicmazda.com',
  'lexusofwestkendall.com',
  'easternshoretoyota.com',
  'sandysansingford.com',
  'stadiumtoyota.com',
  'audihuntsville.com',
  'bramanmotorsbmw.com',
  // Official domain currently resolves to a Wix disconnected-domain error page.
  'solveall.biz',
  // Official domains failed production-time working-site verification; source records are retained.
  'dothanpools.com',
  'tristateappliancerepair.com',
] as const;

function hostOf(website: string) {
  try {
    return new URL(website).hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return website.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  }
}

export function isExcludedWebsite(website: string | null | undefined, trade?: string): boolean {
  if (!website) return false;
  const host = hostOf(website);
  const matches = (domain: string) => host === domain || host.endsWith(`.${domain}`);
  // Gulf Coast Shutter takes residential garage-door bookings through Overhead Door of NW Florida.
  return excludedWebsiteDomains.some(matches)
    || (trade === 'garage-door-repair' && matches('gulfcoastshutter.com'));
}
