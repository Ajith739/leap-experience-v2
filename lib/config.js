export const PAYMENT_PLANS = {
  full: {
    code: 'full',
    name: 'Pay in Full',
    currency: 'USD',
    amountDueNowCents: 12000,
    totalAmountCents: 12000,
    instalmentCount: 1,
    scheduleSummary: 'One payment of US$120 at application.',
    conditionsSummary: 'Participants who pay in full and complete the programme keep lifetime access to programme readings.',
    feeConfirmed: false,
  },
  instalments: {
    code: 'instalments',
    name: 'Pay in Instalments',
    currency: 'USD',
    amountDueNowCents: 5000,
    totalAmountCents: 15000,
    instalmentCount: 3,
    scheduleSummary: '3 × US$50 (US$150 total): before Module 1, Module 2, and Module 3.',
    conditionsSummary: 'First instalment due at application; second before Module 2; third before Module 3.',
    feeConfirmed: false,
  },
};

export const RESOURCE_CATEGORIES = [
  { slug: 'recorded-talks', label: 'Recorded Talks', description: 'Leadership talks and spoken teachings shared by Lead Africa Network.' },
  { slug: 'sermon-notes', label: 'Sermon Notes', description: 'Written notes and biblical reflections for leaders.' },
  { slug: 'reading-lists', label: 'Reading Lists', description: 'Recommended books for personal growth and leadership development.' },
  { slug: 'devotional-guides', label: 'Devotional Guides', description: 'Structured devotional guides designed for reflection and spiritual growth.' },
];

export const LEADERSHIP_QUESTIONS = [
  { key: 'q1_values', step: 2, label: '1. What are the most important values you demonstrate as a leader?' },
  { key: 'q2_accomplishments', step: 2, label: '2. What are some accomplishments as a leader that you are proud of?' },
  { key: 'q3_hardest_part', step: 3, label: '3. What is the most difficult part of being a leader?' },
  { key: 'q4_growth_areas', step: 4, label: '4. In which areas would you like to grow and develop?' },
  { key: 'q5_interest', step: 4, label: '5. Why are you interested in this program?' },
  { key: 'q6_outcomes', step: 4, label: '6. What outcomes would you like to achieve as a result of participating in it?' },
];

export function getEnvConfig() {
  const demoMode = process.env.ENABLE_DEMO_MODE === 'true';
  const useMemoryStore = process.env.LEAP_TEST_STORE === 'memory';
  const hasDatabase = Boolean(process.env.DATABASE_URL) || useMemoryStore;
  const pesapalEnv = process.env.PESAPAL_ENV === 'production' ? 'production' : 'sandbox';
  const hasPesapal = Boolean(
    process.env.PESAPAL_CONSUMER_KEY &&
    process.env.PESAPAL_CONSUMER_SECRET &&
    process.env.PESAPAL_IPN_ID
  );
  const mpesaConfirmed = process.env.MPESA_INSTRUCTIONS_CONFIRMED === 'true' &&
    Boolean(process.env.MPESA_TILL_NUMBER && process.env.MPESA_TILL_NAME);
  const hasEmail = Boolean(process.env.EMAIL_HOST && process.env.EMAIL_FROM);

  return {
    demoMode,
    useMemoryStore,
    hasDatabase,
    appBaseUrl: (process.env.APP_BASE_URL || '').replace(/\/$/, ''),
    appSecret: process.env.APP_SECRET || '',
    staffToken: process.env.STAFF_API_TOKEN || '',
    pesapal: {
      env: pesapalEnv,
      baseUrl: pesapalEnv === 'production'
        ? 'https://pay.pesapal.com/v3'
        : 'https://cybqa.pesapal.com/pesapalv3',
      consumerKey: process.env.PESAPAL_CONSUMER_KEY || '',
      consumerSecret: process.env.PESAPAL_CONSUMER_SECRET || '',
      ipnId: process.env.PESAPAL_IPN_ID || '',
      callbackUrl: process.env.PESAPAL_CALLBACK_URL || '',
      ipnUrl: process.env.PESAPAL_IPN_URL || '',
      configured: hasPesapal,
    },
    mpesa: {
      confirmed: mpesaConfirmed,
      tillNumber: mpesaConfirmed ? process.env.MPESA_TILL_NUMBER : '',
      tillName: mpesaConfirmed ? process.env.MPESA_TILL_NAME : '',
    },
    email: {
      configured: hasEmail,
      from: process.env.EMAIL_FROM || 'leap@lead-africa.com',
    },
  };
}
