import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import { buildWhatsAppGeneralUrl } from '../lib/whatsapp';
import {
  EDITORIAL_EASE,
  VIEWPORT_CONFIG,
  HairlineDraw,
} from '../components/MotionPrimitives';

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: { sitekey: string; callback: (token: string) => void }
      ) => string;
      reset: (widgetId?: string) => void;
    };
  }
}

const TURNSTILE_SITE_KEY =
  import.meta.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
  import.meta.env.VITE_TURNSTILE_SITE_KEY ||
  '';

/** Editable showroom card defaults (overridden by site_settings when configured in MySQL) */
const DEFAULT_SHOWROOM_INFO = {
  label: 'Visit the showroom',
  address: 'Plot No 188-B, Sec 6G, Mehran Town, Korangi, Karachi',
  hours: 'Mon – Sat · 10:00 AM – 8:00 PM',
  phone: '+92 321-8748873 · +92 307-2225315',
};

type InterestedInValue = 'curtains' | 'sofa-covers' | 'seat-covers' | 'other';

const INTERESTED_IN_OPTIONS: ReadonlyArray<{
  value: InterestedInValue;
  label: string;
}> = [
  { value: 'curtains', label: 'Curtains' },
  { value: 'sofa-covers', label: 'Sofa covers' },
  { value: 'seat-covers', label: 'Seat covers' },
  { value: 'other', label: 'Something else' },
];

type ValidatedField =
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'contactNumber'
  | 'message';

type FieldErrors = Partial<Record<ValidatedField, string>>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_FORMAT_REGEX = /^[+\d\s().-]{7,25}$/;

function validateContactField(
  field: ValidatedField,
  rawValue: string
): string | undefined {
  const value = rawValue.trim();

  switch (field) {
    case 'firstName':
      if (!value) return 'First name is required.';
      if (value.length > 80) return 'First name cannot exceed 80 characters.';
      return undefined;
    case 'lastName':
      if (value.length > 80) return 'Last name cannot exceed 80 characters.';
      return undefined;
    case 'email':
      if (!value) return 'Email address is required.';
      if (value.length > 160) return 'Email address cannot exceed 160 characters.';
      if (!EMAIL_REGEX.test(value)) return 'Please provide a valid email address.';
      return undefined;
    case 'contactNumber':
      if (!value) return undefined;
      if (value.length > 40 || !PHONE_FORMAT_REGEX.test(value)) {
        return 'Please enter a valid phone or WhatsApp number.';
      }
      return undefined;
    case 'message':
      if (value.length < 3) {
        return 'Please enter at least a few characters in your message.';
      }
      if (value.length > 3000) return 'Message cannot exceed 3,000 characters.';
      return undefined;
  }
}

function buildPrefilledMessage(
  catalog: string | null,
  color: string | null,
  design: string | null
): string {
  const parts: string[] = [];
  if (catalog?.trim()) parts.push(`Catalog: ${catalog.trim().slice(0, 100)}`);
  if (color?.trim()) parts.push(`Color: ${color.trim().slice(0, 80)}`);
  if (design?.trim()) parts.push(`Design code: ${design.trim().slice(0, 40)}`);
  if (parts.length === 0) return '';
  return `I'd like more details regarding ${parts.join(', ')}. `;
}

const LABEL_CLASS =
  'block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2';

const INPUT_BASE_CLASS =
  'w-full h-[52px] bg-white border rounded-[2px] px-4 text-[15px] text-[#2B241F] placeholder:text-[#7A7168] focus:outline focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-[1px] transition-colors';

export function ContactPage() {
  const [searchParams] = useSearchParams();
  const initialPrefillAppliedRef = useRef(false);

  const [showroom, setShowroom] = useState(DEFAULT_SHOWROOM_INFO);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [interestedIn, setInterestedIn] = useState<InterestedInValue | ''>('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot trap
  const [captchaToken, setCaptchaToken] = useState('');

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const submittingRef = useRef(false);
  const formStartedAtRef = useRef<number>(Date.now());
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | undefined>(undefined);

  const firstNameRef = useRef<HTMLInputElement>(null);
  const lastNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const radioRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Prefill message from ?catalog=&color=&design= URL parameters
  useEffect(() => {
    if (initialPrefillAppliedRef.current) return;
    const prefilled = buildPrefilledMessage(
      searchParams.get('catalog'),
      searchParams.get('color'),
      searchParams.get('design')
    );
    if (prefilled) {
      setMessage((prev) => (prev ? prev : prefilled));
    }
    initialPrefillAppliedRef.current = true;
  }, [searchParams]);

  // Hydrate showroom card from site settings when configured
  useEffect(() => {
    let active = true;
    fetch('/api/site-settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.settings) return;
        const s = data.settings as Record<string, string>;
        setShowroom((prev) => ({
          ...prev,
          address: s.brand_address?.trim() || prev.address,
          hours: s.showroom_hours?.trim() || prev.hours,
          phone: s.brand_phone?.trim() || prev.phone,
        }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Load Turnstile when configured
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const renderWidget = () => {
      if (window.turnstile && turnstileRef.current && !widgetIdRef.current) {
        widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token: string) => setCaptchaToken(token),
        });
      }
    };

    if (window.turnstile) {
      renderWidget();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = renderWidget;
    document.head.appendChild(script);
  }, []);

  const handleFieldBlur = (field: ValidatedField, value: string) => {
    const err = validateContactField(field, value);
    setFieldErrors((prev) => {
      if (!err && !prev[field]) return prev;
      const next = { ...prev };
      if (err) next[field] = err;
      else delete next[field];
      return next;
    });
  };

  const handleFieldChange = (
    field: ValidatedField,
    value: string,
    setter: (v: string) => void
  ) => {
    setter(value);
    if (fieldErrors[field]) {
      const err = validateContactField(field, value);
      setFieldErrors((prev) => {
        const next = { ...prev };
        if (err) next[field] = err;
        else delete next[field];
        return next;
      });
    }
  };

  const handleRadioKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    idx: number
  ) => {
    const total = INTERESTED_IN_OPTIONS.length;
    let nextIdx: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      nextIdx = (idx + 1) % total;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      nextIdx = (idx - 1 + total) % total;
    }
    if (nextIdx !== null) {
      e.preventDefault();
      const option = INTERESTED_IN_OPTIONS[nextIdx];
      setInterestedIn(option.value);
      radioRefs.current[nextIdx]?.focus();
    }
  };

  const submitForm = async () => {
    if (submittingRef.current) return;

    const nextErrors: FieldErrors = {};
    const firstErr = validateContactField('firstName', firstName);
    const lastErr = validateContactField('lastName', lastName);
    const emailErr = validateContactField('email', email);
    const phoneErr = validateContactField('contactNumber', contactNumber);
    const msgErr = validateContactField('message', message);

    if (firstErr) nextErrors.firstName = firstErr;
    if (lastErr) nextErrors.lastName = lastErr;
    if (emailErr) nextErrors.email = emailErr;
    if (phoneErr) nextErrors.contactNumber = phoneErr;
    if (msgErr) nextErrors.message = msgErr;

    setFieldErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.firstName) firstNameRef.current?.focus();
      else if (nextErrors.lastName) lastNameRef.current?.focus();
      else if (nextErrors.email) emailRef.current?.focus();
      else if (nextErrors.contactNumber) phoneRef.current?.focus();
      else if (nextErrors.message) messageRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        body: JSON.stringify({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email.trim(),
          contactNumber: contactNumber.trim(),
          ...(interestedIn ? { interestedIn } : {}),
          message: message.trim(),
          website,
          _formStartedAt: formStartedAtRef.current,
          captchaToken,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error || 'We could not send your message right now. Please try again.'
        );
      } else {
        setSubmitted(true);
        setFirstName('');
        setLastName('');
        setEmail('');
        setContactNumber('');
        setInterestedIn('');
        setMessage('');
        setWebsite('');
        setCaptchaToken('');
        setFieldErrors({});
        formStartedAtRef.current = Date.now();
        if (window.turnstile && widgetIdRef.current) {
          window.turnstile.reset(widgetIdRef.current);
        }
      }
    } catch {
      setErrorMsg(
        'Network error while sending your message. Please retry or chat with us on WhatsApp.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitForm();
  };

  const whatsappUrl = buildWhatsAppGeneralUrl(
    interestedIn
      ? `Hi Samar Tex, I'm interested in ${
          INTERESTED_IN_OPTIONS.find((o) => o.value === interestedIn)?.label ?? 'your fabrics'
        }. ${message.trim() || 'Could you share catalog options and pricing?'}`
      : message.trim() ||
          "Hi Samar Tex, I'd like help finding the right fabric for my home."
  );

  return (
    <div className="bg-white text-[#2B241F]">
      <PageMeta
        title="Contact Us — Samar Tex"
        description="Contact Samar Tex for bespoke furniture, furnishing fabrics, home textiles, and showroom inquiries."
      />

      {/* 1. Hero Section: Warm Stone + Centered White Ribbon + CONTACT + Floating Sofa */}
      <section className="w-full bg-[#E4E1DC] relative overflow-hidden pt-10 pb-8 lg:pt-12 lg:pb-10">
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.72, ease: EDITORIAL_EASE }}
          className="origin-top absolute inset-y-0 left-1/2 -translate-x-1/2 w-[90px] sm:w-[130px] lg:w-[140px] bg-white z-0"
        />

        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14 relative z-10 flex flex-col items-center">
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.68, delay: 0.06, ease: EDITORIAL_EASE }}
            className="font-main-heading text-[64px] sm:text-[120px] lg:text-[168px] font-bold tracking-[0.04em] text-[#2B2927] leading-[0.82] select-none text-center"
          >
            CONTACT
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.16, ease: EDITORIAL_EASE }}
            className="w-full max-w-[1260px] -mt-8 sm:-mt-14 lg:-mt-20 relative z-20 flex justify-center"
          >
            <img
              src="/assets/aistudio/chair-banner-img-removebg-preview_0a611e34.webp"
              alt="Curved grey modern sofa with accent pillows and knit throw"
              className="w-full max-w-[1180px] h-auto object-contain"
            />
          </motion.div>

          <HairlineDraw
            inView={false}
            origin="center"
            delay={0.28}
            className="w-full max-w-[1440px] h-[1px] bg-[#6D6862] mt-4"
          />
        </div>
      </section>

      {/* 2. Redesigned Contact Form & Showroom Arch Section */}
      <section className="w-full bg-[#FAF8F5] py-[72px]">
        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-24">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-center gap-12 lg:gap-[96px]">
            {/* Left Column: Arched Sofa Photo + Overlaid / Stacked Showroom Card */}
            <motion.div
              initial={{ opacity: 0, x: -24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ duration: 0.68, ease: EDITORIAL_EASE }}
              className="w-full max-w-[420px] mx-auto lg:mx-0 lg:w-[540px] lg:max-w-[540px] lg:shrink-0 relative"
            >
              <div className="w-full h-[360px] lg:h-[656px] rounded-t-full overflow-hidden bg-[#EAE3DB]">
                <img
                  src="/assets/images/contact-interior.webp"
                  alt="Warm living room with upholstered sofa and fluted gold accent walls"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="mt-4 lg:mt-0 lg:absolute lg:bottom-6 lg:left-6 lg:right-6 bg-white border border-[#E6DDD3] p-6 rounded-[2px] shadow-xs">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C42]">
                  {showroom.label}
                </p>
                <p className="mt-2 text-[15px] font-medium text-[#2B241F] leading-snug">
                  {showroom.address}
                </p>
                <div className="mt-3 pt-3 border-t border-[#EFEAE4] space-y-1 text-[13.5px]">
                  <p className="text-[#4E463F]">{showroom.hours}</p>
                  <p className="font-medium text-[#2B241F] tabular-nums">
                    {showroom.phone}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Right Column: Editorial Intro + Accessible Contact Form */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_CONFIG}
              transition={{ duration: 0.68, delay: 0.08, ease: EDITORIAL_EASE }}
              className="w-full max-w-[600px] mx-auto lg:mx-0 lg:flex-1"
            >
              <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#7A5C42]">
                CONTACT US
              </p>

              <h2 className="font-quote-serif font-medium text-[34px] sm:text-[40px] lg:text-[46px] leading-[1.15] text-[#2B241F] mt-3">
                Let&apos;s find the right fabric for your home
              </h2>

              <p className="mt-4 text-[16px] leading-[1.6] text-[#4E463F] max-w-[480px]">
                Ask about a catalog, a color or a custom size. Share a few details
                and we&apos;ll get back to you.
              </p>

              <div className="mt-8">
                <AnimatePresence mode="wait">
                  {submitted ? (
                    <motion.div
                      key="submitted"
                      initial={{ opacity: 0, scale: 0.98, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                      role="status"
                      className="border border-[#E0D2C4] bg-white p-8 rounded-[2px] space-y-4"
                    >
                      <CheckCircle2
                        className="w-9 h-9 text-[#7A5C42]"
                        aria-hidden="true"
                      />
                      <h3 className="font-quote-serif font-medium text-[26px] leading-snug text-[#2B241F]">
                        Thank you, we&apos;ve received your message
                      </h3>
                      <p className="text-[15px] text-[#4E463F] leading-relaxed max-w-[460px]">
                        Our textile specialists in Karachi will review your inquiry
                        and respond shortly with catalog recommendations and pricing.
                      </p>
                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            formStartedAtRef.current = Date.now();
                            setSubmitted(false);
                          }}
                          className="h-[48px] px-8 bg-[#2B241F] text-white hover:bg-[#C4A58B] hover:text-[#2B241F] text-[14px] font-medium rounded-[2px] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B241F] focus-visible:outline-offset-2"
                        >
                          Send another message
                        </button>
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 text-[14px] font-medium text-[#2B241F] hover:text-[#7A5C42] transition-colors"
                        >
                          <MessageCircle
                            className="w-4 h-4 text-[#1E7E45]"
                            aria-hidden="true"
                          />
                          <span className="underline underline-offset-4">
                            Prefer WhatsApp? Chat with us
                          </span>
                        </a>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.form
                      key="form"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      noValidate
                      onSubmit={handleSubmit}
                      className="space-y-5"
                    >
                      {/* Invisible honeypot trap against automated spam bots */}
                      <div className="hidden" aria-hidden="true">
                        <label htmlFor="contact-website">Website</label>
                        <input
                          id="contact-website"
                          type="text"
                          name="website"
                          tabIndex={-1}
                          autoComplete="off"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                        />
                      </div>

                      {/* 1. First name | Last name */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label htmlFor="contact-first-name" className={LABEL_CLASS}>
                            First name <span aria-hidden="true">*</span>
                          </label>
                          <input
                            ref={firstNameRef}
                            id="contact-first-name"
                            type="text"
                            name="firstName"
                            autoComplete="given-name"
                            required
                            maxLength={80}
                            value={firstName}
                            onChange={(e) =>
                              handleFieldChange(
                                'firstName',
                                e.target.value,
                                setFirstName
                              )
                            }
                            onBlur={() => handleFieldBlur('firstName', firstName)}
                            aria-invalid={Boolean(fieldErrors.firstName)}
                            aria-describedby={
                              fieldErrors.firstName
                                ? 'contact-first-name-error'
                                : undefined
                            }
                            className={`${INPUT_BASE_CLASS} ${
                              fieldErrors.firstName
                                ? 'border-[#B3261E]'
                                : 'border-[#E0D2C4]'
                            }`}
                          />
                          {fieldErrors.firstName && (
                            <p
                              id="contact-first-name-error"
                              className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]"
                            >
                              {fieldErrors.firstName}
                            </p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="contact-last-name" className={LABEL_CLASS}>
                            Last name
                          </label>
                          <input
                            ref={lastNameRef}
                            id="contact-last-name"
                            type="text"
                            name="lastName"
                            autoComplete="family-name"
                            maxLength={80}
                            value={lastName}
                            onChange={(e) =>
                              handleFieldChange('lastName', e.target.value, setLastName)
                            }
                            onBlur={() => handleFieldBlur('lastName', lastName)}
                            aria-invalid={Boolean(fieldErrors.lastName)}
                            aria-describedby={
                              fieldErrors.lastName
                                ? 'contact-last-name-error'
                                : undefined
                            }
                            className={`${INPUT_BASE_CLASS} ${
                              fieldErrors.lastName
                                ? 'border-[#B3261E]'
                                : 'border-[#E0D2C4]'
                            }`}
                          />
                          {fieldErrors.lastName && (
                            <p
                              id="contact-last-name-error"
                              className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]"
                            >
                              {fieldErrors.lastName}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 2. Email | Phone / WhatsApp */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                        <div>
                          <label htmlFor="contact-email" className={LABEL_CLASS}>
                            Email <span aria-hidden="true">*</span>
                          </label>
                          <input
                            ref={emailRef}
                            id="contact-email"
                            type="email"
                            name="email"
                            autoComplete="email"
                            required
                            maxLength={160}
                            value={email}
                            onChange={(e) =>
                              handleFieldChange('email', e.target.value, setEmail)
                            }
                            onBlur={() => handleFieldBlur('email', email)}
                            aria-invalid={Boolean(fieldErrors.email)}
                            aria-describedby={
                              fieldErrors.email ? 'contact-email-error' : undefined
                            }
                            className={`${INPUT_BASE_CLASS} ${
                              fieldErrors.email ? 'border-[#B3261E]' : 'border-[#E0D2C4]'
                            }`}
                          />
                          {fieldErrors.email && (
                            <p
                              id="contact-email-error"
                              className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]"
                            >
                              {fieldErrors.email}
                            </p>
                          )}
                        </div>

                        <div>
                          <label htmlFor="contact-phone" className={LABEL_CLASS}>
                            Phone / WhatsApp
                          </label>
                          <input
                            ref={phoneRef}
                            id="contact-phone"
                            type="tel"
                            name="contactNumber"
                            autoComplete="tel"
                            maxLength={40}
                            value={contactNumber}
                            onChange={(e) =>
                              handleFieldChange(
                                'contactNumber',
                                e.target.value,
                                setContactNumber
                              )
                            }
                            onBlur={() => handleFieldBlur('contactNumber', contactNumber)}
                            aria-invalid={Boolean(fieldErrors.contactNumber)}
                            aria-describedby={
                              fieldErrors.contactNumber
                                ? 'contact-phone-error'
                                : undefined
                            }
                            className={`${INPUT_BASE_CLASS} ${
                              fieldErrors.contactNumber
                                ? 'border-[#B3261E]'
                                : 'border-[#E0D2C4]'
                            }`}
                          />
                          {fieldErrors.contactNumber && (
                            <p
                              id="contact-phone-error"
                              className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]"
                            >
                              {fieldErrors.contactNumber}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* 3. I'm interested in (Accessible Radio Group Chips) */}
                      <div>
                        <span id="interested-in-label" className={LABEL_CLASS}>
                          I&apos;m interested in
                        </span>
                        <div
                          role="radiogroup"
                          aria-labelledby="interested-in-label"
                          className="flex flex-wrap gap-2.5"
                        >
                          {INTERESTED_IN_OPTIONS.map((option, idx) => {
                            const selected = interestedIn === option.value;
                            return (
                              <label
                                key={option.value}
                                className={`inline-flex items-center justify-center h-[44px] px-5 rounded-full border text-[14px] font-medium cursor-pointer select-none transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-[#2B241F] focus-within:outline-offset-[1px] ${
                                  selected
                                    ? 'bg-[#2B241F] text-white border-[#2B241F]'
                                    : 'bg-white text-[#2B241F] border-[#E0D2C4] hover:border-[#2B241F]'
                                }`}
                              >
                                <input
                                  ref={(el) => {
                                    radioRefs.current[idx] = el;
                                  }}
                                  type="radio"
                                  name="interestedIn"
                                  value={option.value}
                                  checked={selected}
                                  onChange={() => setInterestedIn(option.value)}
                                  onKeyDown={(e) => handleRadioKeyDown(e, idx)}
                                  className="sr-only"
                                />
                                <span>{option.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* 4. Message */}
                      <div>
                        <label htmlFor="contact-message" className={LABEL_CLASS}>
                          Message <span aria-hidden="true">*</span>
                        </label>
                        <textarea
                          ref={messageRef}
                          id="contact-message"
                          name="message"
                          required
                          maxLength={3000}
                          value={message}
                          onChange={(e) =>
                            handleFieldChange('message', e.target.value, setMessage)
                          }
                          onBlur={() => handleFieldBlur('message', message)}
                          placeholder="Catalog name, color, design code or room size"
                          aria-invalid={Boolean(fieldErrors.message)}
                          aria-describedby={
                            fieldErrors.message ? 'contact-message-error' : undefined
                          }
                          className={`w-full min-h-[124px] h-[124px] bg-white border rounded-[2px] px-4 py-3 text-[15px] text-[#2B241F] placeholder:text-[#7A7168] resize-y focus:outline focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-[1px] transition-colors ${
                            fieldErrors.message
                              ? 'border-[#B3261E]'
                              : 'border-[#E0D2C4]'
                          }`}
                        />
                        {fieldErrors.message && (
                          <p
                            id="contact-message-error"
                            className="mt-1.5 text-[12.5px] font-medium text-[#B3261E]"
                          >
                            {fieldErrors.message}
                          </p>
                        )}
                      </div>

                      {TURNSTILE_SITE_KEY && <div ref={turnstileRef} />}

                      {/* Error Banner with Retry & WhatsApp Fallback */}
                      {errorMsg && (
                        <div
                          role="alert"
                          className="border border-[#B3261E] bg-[#FDF4F3] p-4 rounded-[2px] space-y-2.5"
                        >
                          <div className="flex items-start gap-2.5 text-[#8C1D18]">
                            <AlertCircle
                              className="w-4 h-4 shrink-0 mt-0.5 text-[#B3261E]"
                              aria-hidden="true"
                            />
                            <p className="text-[13.5px] font-medium leading-snug">
                              {errorMsg}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-4 pl-6 text-[13px]">
                            <button
                              type="button"
                              onClick={() => void submitForm()}
                              disabled={submitting}
                              className="font-semibold text-[#2B241F] underline underline-offset-4 hover:text-[#7A5C42] cursor-pointer disabled:opacity-50"
                            >
                              Try again
                            </button>
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 font-semibold text-[#2B241F] underline underline-offset-4 hover:text-[#7A5C42]"
                            >
                              <MessageCircle
                                className="w-3.5 h-3.5 text-[#1E7E45]"
                                aria-hidden="true"
                              />
                              <span>Message us on WhatsApp instead</span>
                            </a>
                          </div>
                        </div>
                      )}

                      {/* 5. Actions Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 pt-1">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="h-[50px] w-full sm:w-auto px-10 bg-[#2B241F] text-white hover:bg-[#C4A58B] hover:text-[#2B241F] text-[14.5px] font-medium rounded-[2px] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B241F] focus-visible:outline-offset-2"
                        >
                          {submitting && (
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                          )}
                          <span>{submitting ? 'Sending...' : 'Send message'}</span>
                        </button>

                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center sm:justify-start gap-2 text-[14px] font-medium text-[#2B241F] hover:text-[#7A5C42] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#2B241F] focus-visible:outline-offset-2 rounded-[2px]"
                        >
                          <MessageCircle
                            className="w-4 h-4 text-[#1E7E45]"
                            aria-hidden="true"
                          />
                          <span className="underline underline-offset-4">
                            Prefer WhatsApp? Chat with us
                          </span>
                        </a>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
