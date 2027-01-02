import type { Metadata } from 'next';
import { Footer } from '@/components/site/footer';
import { Header } from '@/components/site/header';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Who Knows a Pro collects, uses, and protects information from consumers and business owners.',
  alternates: { canonical: '/privacy' },
};

const updated = 'January 1, 2027';

export default function PrivacyPage() {
  return <><Header/><main className="bg-[#f5f7fa]">
    <article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-20">
      <p className="eyebrow">Legal</p>
      <h1 className="mt-3 text-4xl font-black tracking-tight text-[#142c4c]">Privacy Policy</h1>
      <p className="mt-2 text-sm text-slate-500">Last updated {updated}</p>
      <div className="mt-8 space-y-6 leading-7 text-slate-700">
        <p>Who Knows a Pro (“we,” “us”) is a local business directory operated by Restless Faith Media LLC. This policy explains what information we collect and how we use it.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Information from people requesting quotes</h2>
        <p>When you submit a quote request, we collect your name, email, phone number, ZIP code, a description of the job, and your preferred contact method. An active Featured business receives the request directly. Otherwise we keep it in our admin queue and may notify multiple businesses on that page at verified public addresses. Notices contain the city and category only. Only notified businesses with a verified claim can view your details in their private dashboard. We record notice sends and visits through claim links. We do not sell your information and we do not send it to third-party lead networks.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Information from business owners</h2>
        <p>When a business claims a profile or subscribes to a plan, we collect the contact details and profile content you provide, such as business name, description, logo, and photos. Payments are handled by Stripe. We never see or store your full card number.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Public business listings</h2>
        <p>Many listings are compiled from publicly available business information, such as a business name, category, service area, and official website. Listings are informational and are not endorsements. See “Correcting or removing a listing” below.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Business email and contact preferences</h2>
        <p>When you verify a listing, you can choose to receive membership news and offers. You can manage a listing without signing up for marketing. We record your choice, the verified address, the date and the notice you accepted. Necessary account, security and billing messages are separate.</p>
        <p>Where permitted, we may review a published business contact for a relevant introduction about its listing. We may keep the public source, business contact details, call notes and a record of the review. A published address or a call alone does not give us permission to send marketing updates. We do not use consumer quote requests for these campaigns.</p>
        <p>We share delivery details with service providers that process email and feedback for us. To stop promotional messages, use the unsubscribe link or contact us below. We retain a record of opt-outs and delivery problems to prevent further marketing.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Analytics and cookies</h2>
        <p>We use privacy-conscious analytics to understand how the site is used, and we count profile views and outbound website clicks so businesses can see results. Business owners who sign in use a session cookie to stay signed in.</p>
        <p>We count estimate guide views, message copies and clicks to each software provider. We do not collect the message text or send quote details to those providers. If you follow a marked affiliate link, the provider or its referral platform may use cookies to credit us for a signup.</p>
        <p>Our optional business growth questionnaire uses your selected business priorities and budget range to recommend a listing or consultation. We record fixed-choice answers, recommendations and link clicks for aggregate improvement. The questionnaire does not request your name, contact information or payment information, and completing it does not subscribe you to marketing.</p>

        <h2 className="text-xl font-black text-[#142c4c]">How we use information</h2>
        <p>We use information to operate the directory, route quote requests, process claims and payments, prevent abuse and spam, send service emails, and improve the site.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Retention and your choices</h2>
        <p>We keep quote requests and account records only as long as needed for the purposes above or as required by law. You can ask us to access, correct, or delete information you submitted by emailing the address below.</p>

        <h2 id="remove" className="text-xl font-black text-[#142c4c]">Correcting or removing a listing</h2>
        <p>If you own a listed business, you can claim it for free to update it. To request a correction or removal of a listing, email <a className="font-semibold text-[#d96c20] underline" href="mailto:hello@whoknowsapro.com">hello@whoknowsapro.com</a> with the business name and page URL.</p>

        <h2 className="text-xl font-black text-[#142c4c]">Contact</h2>
        <p>Questions about this policy: <a className="font-semibold text-[#d96c20] underline" href="mailto:hello@whoknowsapro.com">hello@whoknowsapro.com</a>.</p>
      </div>
    </article>
  </main><Footer/></>;
}
