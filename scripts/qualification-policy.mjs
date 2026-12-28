import assert from 'node:assert/strict';

const commercialOnly = /\b(commercial[- ]only|commercial (?:facility|facilities|properties|systems|equipment)|no residential|residential service is not asserted|household[- ]appliance service is not asserted)\b/i;
const intermediary = /\b(referral (?:site|website|service)|lead seller|lead[- ]generation (?:company|website|site|service|platform|network)|contractor[- ]matching|vendor network|managed (?:vendor|contractor|technician) network|sources? unrelated vendors)\b/i;
const serviceRequestIntermediary = /\b(?:independent service[- ]request (?:site|website)|(?:calls and forms|this request) (?:may|will) be shared with (?:a )?third[- ]party provider)\b/i;
const thirdPartyMatching = /\b(?:independent matching service|not (?:a |an )?(?:restoration|installation|repair|service) contractor|connects? [^.!?\n]{0,60}(?:homeowners|homes and businesses) (?:with|to) (?:an? |one )?(?:pre-vetted|vetted|independent|third-party|licensed local)[, ]+(?:[^.!?\n]{0,32} )?(?:installers?|contractors?|professionals?|pros|technicians?|specialists?))\b/i;
const contractorReferral = /\b(?:refers? (?:you|homeowners|customers|your request) to (?:an? )?independent (?:licensed(?: and insured)? )?(?:electricians?|contractors?|technicians?)|connect(?:s|ing)? (?:you|customers|homeowners) (?:to|with) (?:local|independent|participating) (?:service )?contractors|connect(?:s|ing)? you (?:with|to) an appropriate restoration service provider|our partners will (?:be in contact with|contact|reach out to) you|join (?:the|our) waitlist[^.!?\n]{0,140}(?:find|match)[^.!?\n]{0,48}(?:electricians?|contractors?|technicians?))\b/i;
const outsourcedService = /\b(?:(?:we (?:match|connect) (?:you|homeowners|property owners) (?:with|to) (?:an? )?(?:independent|third-party)[, ]+(?:licensed )?(?:electricians?|contractors?|installers?|technicians?))|we (?:do not|don.t) perform (?:the |any )?(?:electrical |installation |repair |restoration |plumbing )?work ourselves)\b/i;
const contractorContractDisclosure = /\byour contract for (?:that|the) work is with the (?:licensed )?contractor who performs it, not with us\b/i;
const homeownerMatchingDisclaimer = /\b(?:assist(?:s|ing)? homeowners in connecting with (?:local|independent) service providers|(?:we|this site) (?:are|is) not (?:a contractor|a service provider)(?=[.!,:;]|$)|(?:an? (?:informational )?resource), not (?:a contractor|a service provider)(?=[.!,:;]|$)|all contractors(?:\/providers)? are independent and [^.!?\n]{0,100}does not warrant or guarantee any work performed)\b/i;
const thirdPartyConnectionDisclosure = /\bfacilitat(?:e[sd]?|ing) connections? between (?:users|customers|homeowners) and third[- ]party service providers\b/i;
const directContactReferralDisclosure = /\bpass your request to (?:up to \d+ )?local companies,? who may contact you directly\b/i;
const referralDirectoryDisclosure = /\b(?:this(?: (?:site|website))? is|we are|operates? (?:solely as )?)\s*(?:an? )?(?:free )?(?:referral directory|referral and lead[- ]matching service|referral platform designed to help homeowners connect with local service providers)\b/i;
const homeownerConnectionService = /\b(?:a )?free service for homeowners to get connected with local service providers\b/i;
const localProviderReferral = /\b(?:assist(?:s|ing)? homeowners in connecting with local service contractors|get connected with an? independent(?:,? licensed and insured)? (?:residential )?(?:painter|contractor|installer|technician)|connect to local gutter pros)\b/i;
const vagueGeography = /\b(nationwide|all 50 states|throughout florida|the southeast)\b/i;
const fictionalContact = /\b(?:call|text|phone)\s*[:·]?\s*(?:\+?1[ .-]?)?(?:\(\d{3}\)|\d{3})[ .-]?555[ .-]?01\d{2}\b/i;

export function validateQualifyingCandidate(candidate, { catalog, finalUrl } = {}) {
  const label = candidate.name ?? candidate.website ?? 'candidate';
  assert.equal(candidate.providerRole, 'direct-provider', `Direct-provider evidence missing for ${label}`);
  assert(typeof candidate.providerEvidence === 'string' && candidate.providerEvidence.length >= 80, `Provider evidence missing for ${label}`);
  assert(['residential', 'consumer'].includes(candidate.customerScope), `Residential/consumer scope missing for ${label}`);
  assert(typeof candidate.customerEvidence === 'string' && candidate.customerEvidence.length >= 80, `Residential/consumer evidence missing for ${label}`);
  assert(candidate.customerSourceUrl?.startsWith('https://'), `Customer evidence URL missing for ${label}`);
  assert(typeof candidate.geographicEvidence === 'string' && candidate.geographicEvidence.length >= 80, `Specific geographic evidence missing for ${label}`);
  assert(candidate.geographicSourceUrl?.startsWith('https://'), `Geographic evidence URL missing for ${label}`);
  assert(typeof candidate.identityEvidence === 'string' && candidate.identityEvidence.length >= 80, `Official-website identity evidence missing for ${label}`);
  assert(candidate.officialWebsiteFinalUrl?.startsWith('https://'), `Official final URL missing for ${label}`);
  assert(typeof candidate.evidenceNote === 'string' && candidate.evidenceNote.length >= 100, `Joint placement evidence missing for ${label}`);

  const combined = [
    candidate.evidenceNote,
    candidate.customerEvidence,
    candidate.providerEvidence,
    candidate.officialServiceExcerpt,
    candidate.officialPolicyExcerpt,
  ].join(' ');
  const disclaimsContractorRole = /\b(?:we do not hold a contractor licen[cs]e|(?:we|this site|this website) (?:are|is) not (?:a|an) (?:licensed )?(?:[a-z]+ ){0,3}contractor)\b/i.test(combined);
  const assignsAllProjectsToUnaffiliatedContractors = /\ball (?:projects|jobs|work) (?:are|is) (?:performed|carried out) by independent,? third[- ]party contractors\b/i.test(combined);
  assert(!(disclaimsContractorRole && assignsAllProjectsToUnaffiliatedContractors), `Site disclaims contractor role and sends all projects to independent third parties for ${label}`);
  const forwardsRequestsToIndependentProviders = /\brequests? (?:submitted through (?:this |the )?(?:site|website) )?(?:may|will|can) be forwarded to independent(?: local)? (?:[a-z]+ ){0,3}(?:service providers?|contractors?|companies)\b/i.test(combined);
  const disclaimsPerformingTrade = /\b(?:does not|do not|don't) perform (?:[a-z]+ ){0,4}(?:repair or installation services|installation or repair services|the requested work)\b/i.test(combined);
  assert(!(forwardsRequestsToIndependentProviders && disclaimsPerformingTrade), `Site forwards requests to independent providers and disclaims performing the trade for ${label}`);
  const refersQuotationsToPartners = /\bpartner companies to fulfill some or all of the services\b/i.test(combined);
  const forwardsCallsToIndependentContractor = /\bcalls? (?:may|can|will) be forwarded to an independent (?:electrical |plumbing |service )?contractor\b/i.test(combined);
  const contractorQuotesAndPerformsOwnWork = /\bquotes and performs (?:its|their) own work\b/i.test(combined);
  const disclaimsResponsibilityForProviders = /\bno guarantees? of the quality of the service professionals who may contact you\b/i.test(combined);
  assert(!commercialOnly.test(combined), `Commercial-only evidence rejected for ${label}`);
  assert(!intermediary.test(combined) && !serviceRequestIntermediary.test(combined) && !thirdPartyMatching.test(combined) && !contractorReferral.test(combined) && !outsourcedService.test(combined) && !homeownerMatchingDisclaimer.test(combined) && !thirdPartyConnectionDisclosure.test(combined) && !referralDirectoryDisclosure.test(combined) && !contractorContractDisclosure.test(combined), `Intermediary/network evidence rejected for ${label}`);
  assert(!(refersQuotationsToPartners && disclaimsResponsibilityForProviders), `Third-party service quote disclosure rejected for ${label}`);
  assert(!(forwardsCallsToIndependentContractor && contractorQuotesAndPerformsOwnWork), `Independent contractor dispatch disclosure rejected for ${label}`);
  assert(!homeownerConnectionService.test(combined) && !localProviderReferral.test(combined), `Homeowner referral disclosure rejected for ${label}`);
  assert(!directContactReferralDisclosure.test(combined), `Request forwarded to local companies for direct contact needs review for ${label}`);
  const sharesInquiryWithProviders = /\bshare (?:it|your (?:request|information)) with one or more local service providers who can provide the service you requested\b/i.test(combined);
  const permitsProviderContact = /\bconsent to be contacted by us and the service provider(?:s|\(s\))?\s+at the (?:phone number|email)\b/i.test(combined);
  assert(!(sharesInquiryWithProviders && permitsProviderContact), `Request shared with local providers for direct contact needs review for ${label}`);
  assert(!fictionalContact.test(combined), `Advertised contact uses a reserved fictional number and needs review for ${label}`);
  const sendsRequestToProfessional = /\bshare your request with the local (?:[a-z]+ ){0,4}professional who will perform the (?:estimate or )?work\b/i.test(combined);
  const professionalHoldsAgreement = /\bwork is governed by the written estimate or agreement you accept with the professional performing the work\b/i.test(combined);
  assert(!(sendsRequestToProfessional && professionalHoldsAgreement), `Direct-provider responsibility needs verification for ${label}`);
  const collectsForLocalProfessionals = /\bconnect(?:s|ing)? (?:visitors|customers|homeowners) with local home[- ]service professionals who can (?:actually )?respond[^.!?\n]{0,100}perform the work\b/i.test(combined);
  const professionalsOperateIndependently = /\b(?:those|these) businesses operate on their own and make their own decisions about how and when to (?:reach out|contact)\b/i.test(combined);
  assert(!(collectsForLocalProfessionals && professionalsOperateIndependently), `Independent provider matching needs review for ${label}`);
  if (vagueGeography.test(candidate.geographicEvidence)) {
    assert(/\b(city|county|metro|branch|street address|location|service area)\b/i.test(candidate.geographicEvidence), `Broad geography without a specific local connection rejected for ${label}`);
  }
  if (finalUrl) {
    const expected = new URL(candidate.officialWebsiteFinalUrl).hostname.replace(/^www\./, '').toLowerCase();
    const actual = new URL(finalUrl).hostname.replace(/^www\./, '').toLowerCase();
    assert(actual === expected || actual.endsWith(`.${expected}`) || expected.endsWith(`.${actual}`), `Official website redirects to a different identity for ${label}`);
  }
  if (catalog) {
    const regions = new Set(catalog.activeRegions.map((row) => row.slug));
    const trades = new Set(catalog.visibleTrades.map((row) => row.slug));
    for (const region of candidate.regions) assert(regions.has(region), `Inactive region ${region} for ${label}`);
    for (const trade of candidate.trades) assert(trades.has(trade), `Hidden or unknown category ${trade} for ${label}`);
  }
  return candidate;
}

export function normalizeDomain(value) {
  return new URL(value).hostname.toLowerCase().replace(/^www\./, '');
}
