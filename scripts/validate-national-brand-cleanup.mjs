import fs from 'node:fs';
import { directorySeed, isAuditedExcludedDomainPlacement } from '../data/directory.ts';
import { excludedWebsiteDomains, isExcludedWebsite } from '../data/excluded-businesses.ts';
import { isPublicDirectoryBusiness } from '../db/runtime.ts';

const assertions = [];
const check = (name, pass, detail) => {
  assertions.push({ name, pass, detail });
  if (!pass) throw new Error(`${name}: ${detail}`);
};

check(
  'excluded domain rules are unique',
  new Set(excludedWebsiteDomains).size === excludedWebsiteDomains.length,
  `${excludedWebsiteDomains.length} rules`,
);

const leaked = directorySeed.filter((business) => isExcludedWebsite(business.website));
check('generated directory contains no excluded websites', leaked.length === 0, `${leaked.length} leaked placements`);
check('no local-branch exceptions bypass national exclusions', !directorySeed.some(isAuditedExcludedDomainPlacement), 'zero placement exceptions');

for (const domain of ['911restorationmississippigulfcoast.com', 'ogd.com', 'overheadgaragedoorpensacola.com', 'bobtaylorscarpetonecrestview.com', 'bobtaylorscarpetoneopp.com', 'carpetone.com', 'carpetonedothan.com', 'carpetonepanamacity.com', 'ccadent.com', 'hollowaycarpetonedothan.com', 'carmedic.biz', 'destinflooring-america.com', 'destinflooringamericadestin.com', 'flooringamerica.com', 'lightspeedrestoration.com', 'restopros.co', 'rhodes-flooringamerica.com', 'tuffy.com', 'cottman.com', 'stormtightwindows.com', 'theshutterhouse.com', 'poolready.com', 'tuffygulfbreeze.com', 'tuffygunn.com', 'arrowexterminators.com', 'advantaclean.com', 'usainsulation.net', 'murphycompanyusa.com', 'nationalconcretepolishing.net', 'ifoam.com', 'ifoamalabama.com', 'greenhomesolutions.com', 'tiresplus.com', 'retailfixit.com', 'nationwidegutter.com', 'servpro.com', 'progressive.com', 'mobilebayohd.com', 'terminix.com', 'orkin.com', 'searshomeservices.com', 'pestdefense.com', 'servicemasteralabama.com', 'precisiondoormobile.com', 'oxifresh.com', 'merrymaids.com', 'precisiontune.com', 'windowdepotemeraldcoast.com', 'maidright.com', 'maids.com', 'restoration1ofgulfcoast.com']) {
  check(`required national exclusion: ${domain}`, isExcludedWebsite(`https://www.${domain}/example`), domain);
}

check(
  'claimed national row remains excluded from public surfaces',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://retailfixit.com/' }),
  'approved/claimed status does not bypass the website policy',
);
check(
  'approved EcoView dealer remains excluded from public surfaces',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://www.ecoview.com/dealers/birmingham-al/' }),
  'the public domain filter applies to branded dealer locations',
);
check(
  'regional row remains eligible',
  isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://example-regional-pro.test/', region: 'pensacola-fl', trade: 'plumbing' }),
  'non-excluded approved regional website passes',
);

check(
  'approved Waynes Pest Control is excluded across the Anticimex network',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://callwaynes.com/florida/' }),
  'the domain rule applies to local branch URLs',
);
check(
  'approved Peachtree Pest Control is excluded across the Anticimex network',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://www.peachtreepestcontrol.com/' }),
  'the domain rule applies to approved legacy profiles',
);

check(
  'claimed Arrow Exterminators is excluded from public surfaces',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://www.arrowexterminators.com/alabama/' }),
  'the public filter applies to approved legacy profiles',
);
check(
  'independent Panama City Arrow Pest Service remains eligible',
  isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://arrowps.com/', region: 'panama-city-fl', trade: 'pest-control' }),
  'the Glover family business is distinct from Arrow Exterminators',
);

check(
  'approved local franchise profile remains excluded under the national brand',
  !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://usainsulation.net/atlanta' }),
  'public gate applies to the Atlanta franchise URL',
);
check(
  'independent Pensacola garage door company remains eligible',
  isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://odoperator.com/', region: 'pensacola-fl', trade: 'garage-door-repair' }),
  'the local Overhead Door & Operator domain is distinct from national brand domains',
);

for (const website of ['https://www.911restorationmississippigulfcoast.com/', 'https://ogd.com/fl/pensacola/']) {
  check(
    `approved national branch remains excluded: ${website}`,
    !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website }),
    'the domain exclusion also covers approved records',
  );
}

check(
  'independent Reliable Air remains eligible',
  isPublicDirectoryBusiness({ approved: 1, is_test: 0, website: 'https://www.reliableairnow.com/', region: 'grayton-beach-fl', trade: 'hvac' }),
  'the local Reliable Air domain is distinct from the Reliance operating company',
);

for (const website of [
  'https://www.linex.com/us/line-x-custom-trucks-unlimited-f0826/vehicle-accessories/window-tinting',
  'https://www.legendarymarine.com/service-destin-fl',
  'https://www.rambomarine.com/service-center',
  'https://www.onewatermarine.com/location/legendary-marine-panama-city/',
  'https://badgerbobs.com/electrical/generator-installation',
  'https://reliableair.com/',
  'https://www.bobtylertoyota.com/',
  'https://www.panamacitytoyota.com/',
  'https://www.classicmazda.com/',
  'https://www.lexusofwestkendall.com/',
  'https://www.easternshoretoyota.com/',
  'https://www.sandysansingford.com/',
  'https://www.stadiumtoyota.com/',
  'https://www.audihuntsville.com/en/service/service-scheduling/',
  'https://www.bramanmotorsbmw.com/service/',
  'https://www.mazdafwb.com/',
  'https://www.timsmithacura.com/',
  'https://johnleenissan.com/',
  'https://www.crestviewbuickgmc.com/',
  'https://www.billcramergm.com/about-us/',
  'https://www.allenturnerchevrolet.com/',
  'https://www.prestonhood.com/',
  'https://www.cannonnissanmosspoint.com/collision-center.htm',
  'https://www.lokeynissan.com/',
  'https://www.porscheofdestin.com/',
  'https://www.serclean.com/',
  'https://www.generxgenerators.com/service-areas/florida/panama-city/',
  'https://www.lunsfordac.com/',
  'https://www.customairinc.com/',
  'https://www.wrenvironmental.com/locations/florida/',
  'https://www.ridd.com/locations/florida/panama-city-fl',
  'https://apexdki.com/location/birmingham-location/',
  'https://www.expressoil.com/stores/',
  'https://www.goodyear.com/en-us/shops/AL/Foley/000902293',
  'https://www.goodyearautoservice.com/',
  'https://fox-pest.com/locations/louisiana/baton-rouge/',
  'https://www.tandaamericancarcare.com/',
  'https://www.vannoystirespensacola.com/',
  'https://www.coolray.com/',
  'https://www.cooltoday.com/',
  'https://www.donovanac.com/',
  'https://www.getbest.com/',
  'https://redcapnow.com/',
  'https://snyderac.com/about-us/',
  'https://airnowhvac.com/',
  'https://calldunns.com/',
  'https://cunninghamhvac.com/',
  'https://fastofflorida.com/',
  'https://hansensupertechs.com/',
  'https://www.accutempbr.com/',
  'https://accutempbr.generacdealers.com/',
  'https://blakebrothers.com/',
  'https://myreliablepower.com/',
]) {
  check(
    `approved national branch remains excluded: ${website}`,
    !isPublicDirectoryBusiness({ approved: 1, is_test: 0, website }),
    'the domain exclusion also covers approved records',
  );
}

const report = {
  checkedAt: new Date().toISOString(),
  excludedDomainRules: excludedWebsiteDomains.length,
  generatedPlacements: directorySeed.length,
  generatedProfiles: new Set(directorySeed.map((business) => business.mainSlug)).size,
  assertions,
  status: 'pass',
};
if (process.env.VALIDATION_OUTPUT) fs.writeFileSync(process.env.VALIDATION_OUTPUT, `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report));
