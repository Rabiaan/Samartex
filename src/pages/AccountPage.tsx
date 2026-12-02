import { FormEvent, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  LogOut,
  Mail,
  MessageCircle,
  Phone,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PageMeta } from '../components/PageMeta';
import {
  EDITORIAL_EASE,
  HairlineDraw,
  RevealBlock,
} from '../components/MotionPrimitives';
import { useAuth } from '../lib/auth';
import { useFavorites } from '../lib/favorites';
import { buildWhatsAppFavoritesUrl, buildWhatsAppGeneralUrl } from '../lib/whatsapp';

type AuthMode = 'login' | 'signup';
type FieldName = 'fullName' | 'email' | 'phone' | 'password' | 'confirmPassword';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s().-]{7,25}$/;

export function AccountPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialMode: AuthMode =
    searchParams.get('mode') === 'signup' ? 'signup' : 'login';

  const { user, loading: authLoading, login, signup, logout } = useAuth();
  const { favorites, removeFavorite } = useFavorites();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const fullNameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'signup' || paramMode === 'login') {
      setMode(paramMode);
    }
  }, [searchParams]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setFieldErrors({});
    setFormError(null);
    setPassword('');
    setConfirmPassword('');
    setSearchParams(nextMode === 'signup' ? { mode: 'signup' } : {}, {
      replace: true,
    });
  };

  const validateSingleField = (name: FieldName, value: string): string | undefined => {
    const trimmed = value.trim();
    if (name === 'fullName' && mode === 'signup') {
      if (!trimmed) return 'Please enter your full name.';
      if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
    }
    if (name === 'email') {
      if (!trimmed) return 'Please enter your email address.';
      if (!EMAIL_REGEX.test(trimmed)) return 'Please enter a valid email address.';
    }
    if (name === 'phone' && mode === 'signup') {
      if (trimmed && !PHONE_REGEX.test(trimmed)) {
        return 'Please enter a valid phone or WhatsApp number.';
      }
    }
    if (name === 'password') {
      if (!value) return 'Please enter your password.';
      if (mode === 'signup' && value.length < 8) {
        return 'Password must be at least 8 characters.';
      }
    }
    if (name === 'confirmPassword' && mode === 'signup') {
      if (!value) return 'Please confirm your password.';
      if (value !== password) return 'Passwords do not match.';
    }
    return undefined;
  };

  const handleFieldBlur = (name: FieldName, value: string) => {
    const msg = validateSingleField(name, value);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (msg) next[name] = msg;
      else delete next[name];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const nextErrors: Partial<Record<FieldName, string>> = {};
    if (mode === 'signup') {
      const nameErr = validateSingleField('fullName', fullName);
      if (nameErr) nextErrors.fullName = nameErr;
      const phoneErr = validateSingleField('phone', phone);
      if (phoneErr) nextErrors.phone = phoneErr;
    }
    const emailErr = validateSingleField('email', email);
    if (emailErr) nextErrors.email = emailErr;

    const passErr = validateSingleField('password', password);
    if (passErr) nextErrors.password = passErr;

    if (mode === 'signup') {
      const confirmErr = validateSingleField('confirmPassword', confirmPassword);
      if (confirmErr) nextErrors.confirmPassword = confirmErr;
    }

    setFieldErrors(nextErrors);

    const orderedFields: { key: FieldName; ref: React.RefObject<HTMLInputElement | null> }[] =
      [
        { key: 'fullName', ref: fullNameRef },
        { key: 'email', ref: emailRef },
        { key: 'phone', ref: phoneRef },
        { key: 'password', ref: passwordRef },
        { key: 'confirmPassword', ref: confirmPasswordRef },
      ];

    for (const item of orderedFields) {
      if (nextErrors[item.key]) {
        item.ref.current?.focus();
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await signup({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
        });
      }
      setPassword('');
      setConfirmPassword('');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to complete authentication.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  const favoritesWhatsAppUrl =
    favorites.length > 0
      ? buildWhatsAppFavoritesUrl(favorites)
      : buildWhatsAppGeneralUrl(
          "Hi Samar Tex, I'd like help selecting furnishing fabrics for my home."
        );

  return (
    <div className="bg-[#FAF8F5] text-[#2B241F] min-h-[75vh]">
      <PageMeta
        title={user ? 'My Account — Samar Tex' : 'Sign In or Create Account — Samar Tex'}
        description="Access your Samar Tex member account, review saved upholstery and curtain swatches, and connect with our showroom team."
      />

      {/* Compact Editorial Hero Header */}
      <section className="w-full bg-[#E4E1DC] relative overflow-hidden pt-10 pb-10 lg:pt-12 lg:pb-12">
        <motion.div
          aria-hidden="true"
          initial={{ scaleY: 0, opacity: 0 }}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={{ duration: 0.68, ease: EDITORIAL_EASE }}
          className="origin-top absolute inset-y-0 left-1/2 -translate-x-1/2 w-[90px] sm:w-[130px] lg:w-[140px] bg-white z-0"
        />

        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-24 relative z-10 flex flex-col items-center text-center">
          <nav
            aria-label="Breadcrumb"
            className="text-[12px] font-medium text-[#6D645C] mb-3 flex items-center gap-2"
          >
            <Link to="/" className="hover:text-[#2B241F] transition-colors">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-[#2B241F]">My Account</span>
          </nav>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.05, ease: EDITORIAL_EASE }}
            className="font-main-heading text-[48px] sm:text-[78px] lg:text-[106px] font-bold tracking-[0.05em] text-[#2B2927] leading-[0.88] select-none"
          >
            {user ? 'ACCOUNT' : mode === 'login' ? 'SIGN IN' : 'JOIN US'}
          </motion.h1>

          <HairlineDraw
            inView={false}
            origin="center"
            delay={0.2}
            className="w-full max-w-[1260px] h-[1px] bg-[#9B968F] mt-7"
          />
        </div>
      </section>

      {/* Main Content */}
      <section className="w-full py-14 lg:py-[72px]">
        <div className="max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-24">
          {authLoading ? (
            <div className="max-w-[540px] mx-auto bg-white border border-[#E6DDD3] rounded-[2px] p-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="w-6 h-6 text-[#A7823B] animate-spin" />
              <p className="text-[14px] text-[#6D645C]">Checking your session…</p>
            </div>
          ) : user ? (
            /* Authenticated Member View */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Member Profile Card */}
              <RevealBlock className="lg:col-span-5 bg-white border border-[#E6DDD3] rounded-[2px] p-7 sm:p-9">
                <div className="flex items-start justify-between gap-4 pb-6 border-b border-[#EFE8E0]">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-full bg-[#E4E1DC] text-[#2B241F] flex items-center justify-center shrink-0">
                      <UserIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C42]">
                        Member Profile
                      </p>
                      <h2 className="font-display-serif text-[26px] font-medium text-[#2B241F] leading-tight mt-0.5">
                        {user.fullName}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={signingOut}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6D645C] hover:text-[#2B241F] border border-[#E0D2C4] hover:border-[#2B241F] rounded-[2px] px-3.5 py-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {signingOut ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogOut className="w-3.5 h-3.5" />
                    )}
                    <span>Sign out</span>
                  </button>
                </div>

                <dl className="mt-6 space-y-4 text-[14px]">
                  <div className="flex items-center gap-3 text-[#4E463F]">
                    <Mail className="w-4 h-4 text-[#A7823B] shrink-0" />
                    <div>
                      <dt className="text-[11px] uppercase tracking-[0.08em] text-[#6D645C] font-semibold">
                        Email
                      </dt>
                      <dd className="text-[#2B241F] font-medium">{user.email}</dd>
                    </div>
                  </div>

                  {user.phone && (
                    <div className="flex items-center gap-3 text-[#4E463F]">
                      <Phone className="w-4 h-4 text-[#A7823B] shrink-0" />
                      <div>
                        <dt className="text-[11px] uppercase tracking-[0.08em] text-[#6D645C] font-semibold">
                          Phone / WhatsApp
                        </dt>
                        <dd className="text-[#2B241F] font-medium">{user.phone}</dd>
                      </div>
                    </div>
                  )}
                </dl>

                <div className="mt-8 pt-6 border-t border-[#EFE8E0] flex flex-wrap gap-3">
                  <Link
                    to="/catalogs"
                    className="inline-flex items-center justify-center gap-2 h-[48px] px-7 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#2B241F] text-[13.5px] font-semibold tracking-[0.03em] rounded-[2px] transition-colors"
                  >
                    <span>Browse Catalogs</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center h-[48px] px-6 border border-[#2B241F] text-[#2B241F] hover:bg-[#2B241F] hover:text-white text-[13.5px] font-semibold rounded-[2px] transition-colors"
                  >
                    Request Swatches
                  </Link>
                </div>
              </RevealBlock>

              {/* Saved Fabric Shortlist */}
              <RevealBlock
                delay={0.08}
                className="lg:col-span-7 bg-white border border-[#E6DDD3] rounded-[2px] p-7 sm:p-9"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#EFE8E0]">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C42]">
                      Your Shortlist
                    </p>
                    <h2 className="font-display-serif text-[26px] font-medium text-[#2B241F] mt-0.5">
                      Saved Fabric Designs ({favorites.length})
                    </h2>
                  </div>

                  <a
                    href={favoritesWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-[44px] px-5 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#2B241F] text-[13px] font-semibold rounded-[2px] transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>
                      {favorites.length > 0
                        ? 'Inquire Shortlist on WhatsApp'
                        : 'Chat on WhatsApp'}
                    </span>
                  </a>
                </div>

                {favorites.length === 0 ? (
                  <div className="py-12 text-center max-w-md mx-auto">
                    <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E6DDD3] flex items-center justify-center mx-auto mb-4 text-[#A7823B]">
                      <Heart className="w-5 h-5" />
                    </div>
                    <h3 className="text-[16px] font-semibold text-[#2B241F]">
                      No saved designs yet
                    </h3>
                    <p className="text-[14px] text-[#6D645C] mt-2 leading-relaxed">
                      Tap the heart icon on any fabric design across our catalogs to build
                      your personal shortlist for curtains, sofas, or seat covers.
                    </p>
                    <Link
                      to="/catalogs"
                      className="inline-flex items-center gap-2 mt-6 h-[46px] px-7 bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#2B241F] text-[13.5px] font-semibold rounded-[2px] transition-colors"
                    >
                      <span>Explore All Catalogs</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {favorites.map((item) => (
                      <div
                        key={item.designId}
                        className="flex items-center gap-3.5 p-3 border border-[#EAE1D8] rounded-[2px] bg-[#FAF8F5]/60"
                      >
                        <Link
                          to={`/catalogs/${encodeURIComponent(item.categorySlug)}/${encodeURIComponent(item.catalogSlug)}`}
                          className="w-16 h-16 rounded-[2px] overflow-hidden bg-[#EAE3DB] shrink-0"
                        >
                          <img
                            src={item.thumbnailUrl}
                            alt={`${item.catalogName} ${item.colorName} ${item.designCode}`}
                            loading="lazy"
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#7A5C42] truncate">
                            {item.catalogName}
                          </p>
                          <Link
                            to={`/catalogs/${encodeURIComponent(item.categorySlug)}/${encodeURIComponent(item.catalogSlug)}`}
                            className="text-[14px] font-semibold text-[#2B241F] hover:text-[#7A5C42] truncate block"
                          >
                            {item.designCode}
                          </Link>
                          <p className="text-[12.5px] text-[#6D645C] truncate">
                            {item.colorName} · Design #{item.designNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFavorite(item.designId)}
                          aria-label={`Remove ${item.designCode} from saved designs`}
                          className="p-2 text-[#6D645C] hover:text-[#B3261E] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </RevealBlock>
            </div>
          ) : (
            /* Sign In / Create Account Layout */
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-center gap-12 lg:gap-[88px]">
              {/* Left Column: Arched Editorial Photo + Concierge Note */}
              <motion.div
                initial={{ opacity: 0, x: -24 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.65, ease: EDITORIAL_EASE }}
                className="hidden lg:block w-[460px] shrink-0 relative"
              >
                <div className="w-full h-[580px] rounded-t-full overflow-hidden bg-[#EAE3DB]">
                    <img
                      src="/assets/images/about-story-arch.webp"
                      alt="Warm modern interior dressed with Samar Tex upholstery and drapery"
                      className="w-full h-full object-cover"
                    />
                </div>
                <div className="absolute bottom-6 left-6 right-6 bg-white border border-[#E6DDD3] p-6 rounded-[2px] shadow-xs">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#7A5C42]">
                    Samar Tex Client Desk
                  </p>
                  <p className="font-display-serif text-[20px] font-medium text-[#2B241F] mt-1.5 leading-snug">
                    Keep your fabric shortlist ready for your home or studio project.
                  </p>
                  <p className="text-[13px] text-[#4E463F] mt-2 leading-relaxed">
                    Sign in to access your profile, pair saved swatches with WhatsApp
                    inquiries, and plan room-by-room selections.
                  </p>
                </div>
              </motion.div>

              {/* Right Column: Auth Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.08, ease: EDITORIAL_EASE }}
                className="w-full max-w-[560px] mx-auto lg:mx-0 bg-white border border-[#E6DDD3] rounded-[2px] p-7 sm:p-10 shadow-xs"
              >
                <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#7A5C42]">
                  Customer Account
                </p>
                <h2 className="font-display-serif text-[34px] sm:text-[40px] font-medium text-[#2B241F] leading-[1.15] mt-2">
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h2>
                <p className="text-[15px] text-[#4E463F] mt-2.5">
                  {mode === 'login'
                    ? 'Sign in with your email and password to continue.'
                    : 'Register once for faster fabric inquiries and swatch consultations.'}
                </p>

                {/* Mode Switcher */}
                <div
                  role="tablist"
                  aria-label="Account authentication mode"
                  className="grid grid-cols-2 gap-2 p-1 bg-[#FAF8F5] border border-[#E6DDD3] rounded-[2px] mt-7"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'login'}
                    onClick={() => switchMode('login')}
                    className={`h-[42px] text-[13.5px] font-semibold rounded-[2px] transition-colors cursor-pointer ${
                      mode === 'login'
                        ? 'bg-[#2B241F] text-white'
                        : 'text-[#4E463F] hover:text-[#2B241F]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    onClick={() => switchMode('signup')}
                    className={`h-[42px] text-[13.5px] font-semibold rounded-[2px] transition-colors cursor-pointer ${
                      mode === 'signup'
                        ? 'bg-[#2B241F] text-white'
                        : 'text-[#4E463F] hover:text-[#2B241F]'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {/* Error Alert Banner */}
                <AnimatePresence>
                  {formError && (
                    <motion.div
                      role="alert"
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className="mt-6 border border-[#B3261E] bg-[#FDF4F3] text-[#B3261E] px-4 py-3 rounded-[2px] text-[13.5px] font-medium"
                    >
                      {formError}
                    </motion.div>
                  )}
                </AnimatePresence>

                <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="account-full-name"
                        className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2"
                      >
                        Full name
                      </label>
                      <input
                        ref={fullNameRef}
                        id="account-full-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          if (fieldErrors.fullName) {
                            handleFieldBlur('fullName', e.target.value);
                          }
                        }}
                        onBlur={(e) => handleFieldBlur('fullName', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        aria-describedby={
                          fieldErrors.fullName ? 'account-full-name-error' : undefined
                        }
                        className={`w-full h-[52px] bg-white border rounded-[2px] px-4 text-[15px] text-[#2B241F] focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-1 ${
                          fieldErrors.fullName ? 'border-[#B3261E]' : 'border-[#E0D2C4]'
                        }`}
                        placeholder="Ayesha Khan"
                      />
                      {fieldErrors.fullName && (
                        <p
                          id="account-full-name-error"
                          className="mt-1.5 text-[12.5px] text-[#B3261E]"
                        >
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="account-email"
                      className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2"
                    >
                      Email address
                    </label>
                    <input
                      ref={emailRef}
                      id="account-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (fieldErrors.email) handleFieldBlur('email', e.target.value);
                      }}
                      onBlur={(e) => handleFieldBlur('email', e.target.value)}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={
                        fieldErrors.email ? 'account-email-error' : undefined
                      }
                      className={`w-full h-[52px] bg-white border rounded-[2px] px-4 text-[15px] text-[#2B241F] focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-1 ${
                        fieldErrors.email ? 'border-[#B3261E]' : 'border-[#E0D2C4]'
                      }`}
                      placeholder="you@example.com"
                    />
                    {fieldErrors.email && (
                      <p
                        id="account-email-error"
                        className="mt-1.5 text-[12.5px] text-[#B3261E]"
                      >
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="account-phone"
                        className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2"
                      >
                        Phone / WhatsApp (optional)
                      </label>
                      <input
                        ref={phoneRef}
                        id="account-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) handleFieldBlur('phone', e.target.value);
                        }}
                        onBlur={(e) => handleFieldBlur('phone', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.phone)}
                        aria-describedby={
                          fieldErrors.phone ? 'account-phone-error' : undefined
                        }
                        className={`w-full h-[52px] bg-white border rounded-[2px] px-4 text-[15px] text-[#2B241F] focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-1 ${
                          fieldErrors.phone ? 'border-[#B3261E]' : 'border-[#E0D2C4]'
                        }`}
                        placeholder="+92 300 1234567"
                      />
                      {fieldErrors.phone && (
                        <p
                          id="account-phone-error"
                          className="mt-1.5 text-[12.5px] text-[#B3261E]"
                        >
                          {fieldErrors.phone}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="account-password"
                      className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        ref={passwordRef}
                        id="account-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={
                          mode === 'login' ? 'current-password' : 'new-password'
                        }
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (fieldErrors.password) {
                            handleFieldBlur('password', e.target.value);
                          }
                        }}
                        onBlur={(e) => handleFieldBlur('password', e.target.value)}
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={
                          fieldErrors.password ? 'account-password-error' : undefined
                        }
                        className={`w-full h-[52px] bg-white border rounded-[2px] pl-4 pr-12 text-[15px] text-[#2B241F] focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-1 ${
                          fieldErrors.password ? 'border-[#B3261E]' : 'border-[#E0D2C4]'
                        }`}
                        placeholder={
                          mode === 'signup' ? 'At least 8 characters' : 'Enter password'
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6D645C] hover:text-[#2B241F] cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p
                        id="account-password-error"
                        className="mt-1.5 text-[12.5px] text-[#B3261E]"
                      >
                        {fieldErrors.password}
                      </p>
                    )}
                  </div>

                  {mode === 'signup' && (
                    <div>
                      <label
                        htmlFor="account-confirm-password"
                        className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-[#6D645C] mb-2"
                      >
                        Confirm password
                      </label>
                      <div className="relative">
                        <input
                          ref={confirmPasswordRef}
                          id="account-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (fieldErrors.confirmPassword) {
                              handleFieldBlur('confirmPassword', e.target.value);
                            }
                          }}
                          onBlur={(e) =>
                            handleFieldBlur('confirmPassword', e.target.value)
                          }
                          aria-invalid={Boolean(fieldErrors.confirmPassword)}
                          aria-describedby={
                            fieldErrors.confirmPassword
                              ? 'account-confirm-password-error'
                              : undefined
                          }
                          className={`w-full h-[52px] bg-white border rounded-[2px] pl-4 pr-12 text-[15px] text-[#2B241F] focus:outline-2 focus:outline-[#2B241F] focus:outline-offset-1 ${
                            fieldErrors.confirmPassword
                              ? 'border-[#B3261E]'
                              : 'border-[#E0D2C4]'
                          }`}
                          placeholder="Re-enter your password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          aria-label={
                            showConfirmPassword
                              ? 'Hide confirm password'
                              : 'Show confirm password'
                          }
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#6D645C] hover:text-[#2B241F] cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {fieldErrors.confirmPassword && (
                        <p
                          id="account-confirm-password-error"
                          className="mt-1.5 text-[12.5px] text-[#B3261E]"
                        >
                          {fieldErrors.confirmPassword}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-[52px] bg-[#2B241F] hover:bg-[#C4A58B] text-white hover:text-[#2B241F] text-[14px] font-semibold tracking-[0.04em] rounded-[2px] transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      <span>
                        {mode === 'login' ? 'Sign In to Account' : 'Create Account'}
                      </span>
                    </button>
                  </div>
                </form>

                <div className="mt-6 pt-5 border-t border-[#EFE8E0] flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-[#4E463F]">
                  <span>
                    {mode === 'login' ? 'New to Samar Tex?' : 'Already have an account?'}
                  </span>
                  <button
                    type="button"
                    onClick={() => switchMode(mode === 'login' ? 'signup' : 'login')}
                    className="font-semibold text-[#2B241F] hover:text-[#7A5C42] underline underline-offset-4 cursor-pointer"
                  >
                    {mode === 'login' ? 'Create an account' : 'Sign in instead'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
