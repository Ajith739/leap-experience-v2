import { PAYMENT_PLANS, RESOURCE_CATEGORIES } from './config.js';
import { sanitiseText, isSafeHttpUrl } from './security.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COUNTRY_CODE_RE = /^\+[1-9]\d{0,3}$/;
const PHONE_DIGITS_RE = /^[\d\s\-()]{5,20}$/;
const CERT_REF_RE = /^[A-Z0-9][A-Z0-9\-_/]{4,48}$/i;
const MPESA_CODE_RE = /^[A-Z0-9]{6,20}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const ALLOWED_METHODS = new Set(['pesapal_card', 'pesapal_mobile_money', 'manual_mpesa']);
const ALLOWED_CURRENCIES = new Set(['USD', 'KES', 'UGX', 'TZS', 'RWF', 'NGN', 'GHS', 'ZAR']);
const ALLOWED_CATEGORY_SLUGS = new Set(RESOURCE_CATEGORIES.map((c) => c.slug));

export function validateEmail(email) {
  return EMAIL_RE.test(sanitiseText(email, 254));
}

export function validateCountryCode(code) {
  return COUNTRY_CODE_RE.test(sanitiseText(code, 8));
}

export function validatePhone(phone) {
  const cleaned = sanitiseText(phone, 24);
  if (!PHONE_DIGITS_RE.test(cleaned)) return false;
  const digits = cleaned.replace(/\D/g, '');
  return digits.length >= 6 && digits.length <= 15;
}

export function validateApplicationPayload(body = {}) {
  const errors = {};
  const personal = {
    firstName: sanitiseText(body.firstName, 100),
    lastName: sanitiseText(body.lastName, 100),
    countryCode: sanitiseText(body.countryCode, 8),
    phoneNumber: sanitiseText(body.phoneNumber, 24),
    email: sanitiseText(body.email, 254).toLowerCase(),
  };

  if (personal.firstName.length < 2) errors.firstName = 'Please enter your first name.';
  if (personal.lastName.length < 2) errors.lastName = 'Please enter your last name.';
  if (!validateCountryCode(personal.countryCode)) errors.countryCode = 'Please select or enter a valid country calling code (e.g. +254).';
  if (!validatePhone(personal.phoneNumber)) errors.phoneNumber = 'Please enter a valid phone number (6–15 digits).';
  if (!validateEmail(personal.email)) errors.email = 'Please enter a valid email address.';

  const consents = {
    privacyAccepted: body.privacyAccepted === true,
    dataProcessingAccepted: body.dataProcessingAccepted === true,
    age18Confirmed: body.age18Confirmed === true,
    privacyNoticeVersion: sanitiseText(body.privacyNoticeVersion || 'v1-draft', 32),
  };
  if (!consents.privacyAccepted) errors.privacyAccepted = 'Please acknowledge the Privacy Notice.';
  if (!consents.dataProcessingAccepted) errors.dataProcessingAccepted = 'Please confirm consent to store and process your application information.';
  if (!consents.age18Confirmed) errors.age18Confirmed = 'Please confirm that you are 18 years old or over.';

  const answers = {
    q1_values: sanitiseText(body.answers?.q1_values ?? body.q1, 3000),
    q2_accomplishments: sanitiseText(body.answers?.q2_accomplishments ?? body.q2, 3000),
    q3_hardest_part: sanitiseText(body.answers?.q3_hardest_part ?? body.q3, 3000),
    q4_growth_areas: sanitiseText(body.answers?.q4_growth_areas ?? body.q4, 3000),
    q5_interest: sanitiseText(body.answers?.q5_interest ?? body.q5, 3000),
    q6_outcomes: sanitiseText(body.answers?.q6_outcomes ?? body.q6, 3000),
  };
  if (answers.q1_values.length < 10) errors.q1_values = 'Please share a short answer (at least 10 characters).';
  if (answers.q2_accomplishments.length < 10) errors.q2_accomplishments = 'Please share a short answer (at least 10 characters).';
  if (answers.q3_hardest_part.length < 10) errors.q3_hardest_part = 'Please share a short answer (at least 10 characters).';
  if (answers.q4_growth_areas.length < 10) errors.q4_growth_areas = 'Please share a short answer (at least 10 characters).';
  if (answers.q5_interest.length < 10) errors.q5_interest = 'Please share a short answer (at least 10 characters).';
  if (answers.q6_outcomes.length < 10) errors.q6_outcomes = 'Please share a short answer (at least 10 characters).';

  const refInput = body.referee || body;
  const referee = {
    fullName: sanitiseText(refInput.fullName ?? body.refereeName, 150),
    relationshipRole: sanitiseText(refInput.relationshipRole ?? body.refereeRole, 120),
    email: sanitiseText(refInput.email ?? body.refereeEmail, 254).toLowerCase(),
    countryCode: sanitiseText(refInput.countryCode ?? body.refereeCountryCode, 8),
    phoneNumber: sanitiseText(refInput.phoneNumber ?? body.refereePhone, 24),
  };
  if (referee.fullName.length < 2) errors.refereeFullName = 'Please enter your referee’s full name.';
  if (referee.relationshipRole.length < 2) errors.refereeRole = 'Please state your referee’s role or relationship to you.';
  if (!validateEmail(referee.email)) errors.refereeEmail = 'Please enter a valid referee email address.';
  if (!validateCountryCode(referee.countryCode)) errors.refereeCountryCode = 'Please select or enter a valid referee country code.';
  if (!validatePhone(referee.phoneNumber)) errors.refereePhone = 'Please enter a valid referee phone number.';

  const paymentPlanCode = sanitiseText(body.paymentPlanCode, 20);
  if (!PAYMENT_PLANS[paymentPlanCode]) {
    errors.paymentPlanCode = 'Please select a valid payment plan (Pay in Full or Pay in Instalments).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      ...personal,
      consents,
      answers,
      referee,
      paymentPlanCode,
      idempotencyKey: sanitiseText(body.idempotencyKey, 80) || null,
    },
  };
}

export function validatePaymentInitiation(body = {}) {
  const errors = {};
  const applicationReference = sanitiseText(body.applicationReference, 64);
  const method = sanitiseText(body.method, 32);
  const planCode = sanitiseText(body.planCode, 20);

  if (!applicationReference) errors.applicationReference = 'Application reference is required.';
  if (!ALLOWED_METHODS.has(method)) errors.method = 'Please select a valid payment method.';
  if (planCode && !PAYMENT_PLANS[planCode]) errors.planCode = 'Invalid payment plan.';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { applicationReference, method, planCode },
  };
}

export function validateMpesaReport(body = {}) {
  const errors = {};
  const applicationReference = sanitiseText(body.applicationReference, 64);
  const paidDate = sanitiseText(body.paidDate, 16);
  const confirmationCode = sanitiseText(body.confirmationCode, 32).toUpperCase().replace(/\s+/g, '');
  const amountNum = Number(body.amount);
  const currency = sanitiseText(body.currency, 8).toUpperCase();

  if (!applicationReference) errors.applicationReference = 'Application reference is required.';
  if (!DATE_RE.test(paidDate) || Number.isNaN(Date.parse(paidDate))) {
    errors.paidDate = 'Please enter a valid payment date (YYYY-MM-DD).';
  } else if (Date.parse(paidDate) > Date.now() + 86_400_000) {
    errors.paidDate = 'Payment date cannot be in the future.';
  }
  if (!MPESA_CODE_RE.test(confirmationCode)) {
    errors.confirmationCode = 'Please enter the actual M-Pesa confirmation code (6–20 letters/numbers).';
  }
  if (!Number.isFinite(amountNum) || amountNum <= 0) {
    errors.amount = 'Please enter a valid positive amount paid.';
  }
  if (!ALLOWED_CURRENCIES.has(currency)) {
    errors.currency = 'Please select a supported currency code.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      applicationReference,
      paidDate,
      confirmationCode,
      amountCents: Math.round(amountNum * 100),
      currency,
    },
  };
}

export function validateCertificateReference(value) {
  const normalized = sanitiseText(value, 64).toUpperCase().replace(/\s+/g, '');
  if (!normalized) {
    return { valid: false, normalized: '', error: 'Please enter a certificate number.' };
  }
  if (!CERT_REF_RE.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid certificate reference format (letters, numbers, hyphens, 5–49 characters).',
    };
  }
  return { valid: true, normalized, error: null };
}

export function validateResourceCreate(body = {}) {
  const errors = {};
  const title = sanitiseText(body.title, 200);
  const description = sanitiseText(body.description, 1000);
  const categorySlug = sanitiseText(body.categorySlug, 40);
  const fileType = sanitiseText(body.fileType, 20).toUpperCase();
  const externalUrl = sanitiseText(body.externalUrl, 1000);
  const accessLevel = sanitiseText(body.accessLevel || 'public', 20);
  const publicationStatus = sanitiseText(body.publicationStatus || 'draft', 20);

  if (title.length < 3) errors.title = 'Title is required.';
  if (description.length < 5) errors.description = 'Description is required.';
  if (!ALLOWED_CATEGORY_SLUGS.has(categorySlug)) errors.categorySlug = 'Invalid category.';
  if (!fileType) errors.fileType = 'File type is required.';
  if (externalUrl && !isSafeHttpUrl(externalUrl)) errors.externalUrl = 'Must be a valid http(s) URL.';
  if (!['public', 'participant', 'alumni'].includes(accessLevel)) errors.accessLevel = 'Invalid access level.';
  if (!['draft', 'published', 'archived'].includes(publicationStatus)) errors.publicationStatus = 'Invalid publication status.';

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: {
      title,
      description,
      categorySlug,
      speakerOrAuthor: sanitiseText(body.speakerOrAuthor, 160) || null,
      publishedDate: DATE_RE.test(sanitiseText(body.publishedDate, 16)) ? sanitiseText(body.publishedDate, 16) : null,
      fileType,
      fileSizeBytes: Number.isFinite(Number(body.fileSizeBytes)) && Number(body.fileSizeBytes) > 0 ? Number(body.fileSizeBytes) : null,
      durationSeconds: Number.isFinite(Number(body.durationSeconds)) && Number(body.durationSeconds) > 0 ? Number(body.durationSeconds) : null,
      externalUrl: externalUrl || null,
      coverImageUrl: isSafeHttpUrl(body.coverImageUrl) ? sanitiseText(body.coverImageUrl, 1000) : null,
      accessLevel,
      publicationStatus,
    },
  };
}
