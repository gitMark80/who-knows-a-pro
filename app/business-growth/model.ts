export type Goal = 'leads' | 'visibility' | 'claim' | 'website';
export type Budget = 'free' | 'enhanced' | 'featured' | 'unsure';
export type Result = 'free' | 'enhanced' | 'featured' | 'website';
export type Answer = { id: string; label: string };
export type Question = { id: string; title: string; description: string; options: readonly Answer[] };

export const goalQuestion: Question = {
  id: 'goal', title: 'What would help your business most right now?',
  description: 'Choose your biggest priority.',
  options: [
    { id: 'leads', label: 'Get more calls and quote requests' },
    { id: 'visibility', label: 'Stand out from other local businesses' },
    { id: 'claim', label: 'Make sure my listing is accurate' },
    { id: 'website', label: 'Get a new or better business website' },
  ],
};
export const budgetQuestion: Question = {
  id: 'budget', title: 'What monthly listing budget feels comfortable?',
  description: 'This helps us suggest a plan that fits. You can always start free.',
  options: [
    { id: 'free', label: 'Free for now' },
    { id: 'enhanced', label: 'Up to $29/month' },
    { id: 'featured', label: 'Up to $99/month' },
    { id: 'unsure', label: 'I am not sure yet' },
  ],
};
export const branchQuestions: Record<Goal, Question> = {
  leads: { id: 'leads', title: 'How would you prefer to reach new customers?', description: 'Pick the option that is most useful to you.', options: [
    { id: 'quotes', label: 'Receive quote requests directly' },
    { id: 'placement', label: 'Get noticed higher in the local listings' },
    { id: 'explore', label: 'Start by seeing how the directory works' },
  ] },
  visibility: { id: 'visibility', title: 'What would make your profile stand out?', description: 'Tell us what matters most.', options: [
    { id: 'photos', label: 'Show my logo and photos above free listings' },
    { id: 'top', label: 'An exclusive top spot with quote requests' },
    { id: 'basics', label: 'Accurate hours, phone and description' },
  ] },
  claim: { id: 'claim', title: 'What would you like to do with your listing?', description: 'Claiming your listing is always free.', options: [
    { id: 'edit', label: 'Correct my information' },
    { id: 'measure', label: 'Track profile views and clicks' },
    { id: 'later', label: 'Claim now and consider upgrades later' },
  ] },
  website: { id: 'website', title: 'What is your current website situation?', description: 'Website projects are separate from monthly listing plans.', options: [
    { id: 'none', label: 'I do not have a website' },
    { id: 'outdated', label: 'My website needs an update' },
    { id: 'discuss', label: 'I would like to discuss options' },
    { id: 'not-now', label: 'Not ready for a website project yet' },
  ] },
};

export const questions = [goalQuestion, budgetQuestion, ...Object.values(branchQuestions)];
export const results: readonly Result[] = ['free', 'enhanced', 'featured', 'website'];
export const answerDetails = new Set(questions.flatMap(q => q.options.map(a => q.id + ':' + a.id)));

export function recommend(goal: Goal, budget: Budget, detail: string, featuredUnavailable = false): Result {
  if (goal === 'website' && detail !== 'not-now') return 'website';
  if (goal === 'claim' || budget === 'free' || budget === 'unsure' || goal === 'website') return 'free';
  if (detail === 'explore' || detail === 'basics') return 'free';
  if (budget === 'featured' && !featuredUnavailable &&
      ((goal === 'leads' && detail === 'quotes') || (goal === 'visibility' && detail === 'top'))) return 'featured';
  return 'enhanced';
}

export const offers: Record<Result, { name: string; price: string; headline: string; description: string; benefits: string[]; action: string }> = {
  free: { name: 'Free claimed listing', price: '$0', headline: 'Take control of your business profile.', description: 'Get the basics right without a monthly commitment. You can upgrade whenever it makes sense.', benefits: ['Claimed business badge', 'Edit your contact details, hours and description', 'Track profile views and website and phone clicks'], action: 'Claim your free listing' },
  enhanced: { name: 'Enhanced listing', price: '$29/month', headline: 'Make your business easier to notice.', description: 'Add a stronger visual presence and appear above non-paying listings on your directory pages.', benefits: ['Everything included in Free', 'Logo and up to six photos', 'Placement above non-paying listings'], action: 'Choose Enhanced' },
  featured: { name: 'Featured listing', price: '$99/month', headline: 'Put your business at the top of a local category.', description: 'An exclusive Featured position on one city and category page, subject to availability. Quote requests from that page go to you while your spot is active.', benefits: ['Everything included in Enhanced', 'One exclusive top position on a selected page', 'Quote requests from that page sent to you'], action: 'Choose Featured' },
  website: { name: 'Website consultation', price: 'Custom quote', headline: 'Build a website that represents your business.', description: 'Tell us about your existing site or your plans for a new one. We can discuss scope and pricing separately from your directory membership.', benefits: ['Discuss what your website needs', 'Request a project quote', 'Claim a directory listing for free at any time'], action: 'Request a website consultation' },
};
