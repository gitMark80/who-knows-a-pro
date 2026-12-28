const cities = new Set(['pensacola-fl','gulf-breeze-fl','pace-fl','milton-fl','navarre-fl','perdido-key-fl']);
const categories = new Set(['hvac','roofing','plumbing','electrical','pool-service','pool-installation','marine-services']);

export function inProfilePilot(b: { region: string; trade: string }) {
  return cities.has(b.region) && categories.has(b.trade);
}
