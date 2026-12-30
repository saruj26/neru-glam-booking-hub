/**
 * About page content, moved from the old Contact page.
 *
 * Everything that states a fact about the business (founding year, founder,
 * team, milestones, awards, client counts, ratings) is kept here but marked
 * `verified: false`, so it is NOT shown on the website. When the salon owner
 * confirms an item is true, set `verified: true` (and replace any stock photo
 * with a real one) to publish it.
 */

export interface Verifiable { verified: boolean }

/** Values — statements of intent, not factual claims, so they are shown. */
export const values = [
  {
    key: 'mission', title: 'Our Mission',
    text: 'To empower every woman to look and feel her absolute best on her most memorable occasions, using professional artistry and premium products that honour her natural beauty.',
  },
  {
    key: 'vision', title: 'Our Vision',
    text: 'To be the most trusted and celebrated beauty brand in the region — known for consistency, creativity, and an unwavering commitment to client satisfaction.',
  },
  {
    key: 'philosophy', title: 'Our Philosophy',
    text: 'Beauty is not one-size-fits-all. We celebrate diversity — every skin tone, every face shape, every style. Our art begins with listening to you.',
  },
] as const;

export const story: Verifiable & { paragraphs: string[]; stats: { value: string; label: string }[] } = {
  verified: false,
  paragraphs: [
    'Neru Beauty was founded in 2019 with a simple but powerful belief: every woman deserves to feel extraordinary on her most special days. What started as a one-artist studio has grown into a full-service beauty brand trusted by hundreds of clients across the city.',
    'Our founder, Neru Priya, trained under award-winning makeup artists and brought that expertise home — creating a space where artistry meets warmth, and where every client feels like the most beautiful version of herself.',
  ],
  stats: [
    { value: '500+', label: 'Clients' },
    { value: '5★', label: 'Rating' },
    { value: '120+', label: 'Weddings' },
  ],
};

/** Photos must be real portraits of the team before `verified` is set. */
export const team: (Verifiable & { name: string; role: string; exp: string; specialty: string; image: string })[] = [
  { verified: false, name: 'Neru Priya', role: 'Founder & Lead Artist', exp: '10+ years', specialty: 'Bridal & Traditional', image: '' },
  { verified: false, name: 'Aanya Sharma', role: 'Senior Makeup Artist', exp: '7 years', specialty: 'Editorial & Photoshoot', image: '' },
  { verified: false, name: 'Meera Kapoor', role: 'Hair & Makeup Stylist', exp: '5 years', specialty: 'Reception & Party', image: '' },
];

export const timeline: (Verifiable & { year: string; title: string; desc: string })[] = [
  { verified: false, year: '2019', title: 'Founded', desc: 'Neru Beauty was born with a simple mission — to make every woman feel extraordinary on her special day.' },
  { verified: false, year: '2020', title: 'First 100 Clients', desc: 'Within our first year we crossed 100 happy clients and built a reputation for quality and personalised care.' },
  { verified: false, year: '2022', title: 'Certified Team', desc: 'Our full team achieved professional certifications from leading beauty academies across the country.' },
  { verified: false, year: '2023', title: '500+ Weddings', desc: 'We crossed a milestone of 500+ bridal sessions — each one unique, each one unforgettable.' },
  { verified: false, year: '2025', title: 'Premium Studio', desc: 'Moved to our state-of-the-art studio with private consultation rooms and a dedicated bridal suite.' },
];

export const awards: (Verifiable & { label: string; sub: string })[] = [
  { verified: false, label: 'Best Bridal Salon 2024', sub: 'City Beauty Awards' },
  { verified: false, label: '4.9★ Average Rating', sub: 'Across all platforms' },
  { verified: false, label: '500+ Happy Clients', sub: 'And counting' },
  { verified: false, label: '100% Satisfaction', sub: 'Our promise to you' },
];
