import React, { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Mail,
  MapPin,
  Send,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { getAppSettings, AppSettings } from "@shared/services/settingsService";
import { ORGANIZATION, formatAddressLine } from "@shared/config/organization";
import { useWhatsappPhone } from "@shared/hooks";
import { buildTelHref } from "@shared/utils/telLink";
import { buildWhatsappLink } from "@shared/utils/whatsappLink";
import { createLandingContainer } from "../LandingContainer";
import { LeadEntity, LeadSubmissionMeta } from "../../domain/entities";
import { sanitizeInput, isValidEmail } from "@shared/utils/sanitizer";
import { rateLimiter, RateLimitPresets } from "@shared/utils/rateLimiter";
import { contactSchema, ContactFormData } from "../schemas/contactSchema";
import { useLanguage, Translation } from "@shared/context/LanguageContext";
import { SOLUTIONS } from "@shared/config/solutions";
import { trackEvent } from "@shared/utils/analyticsEvents";
import { DotField } from "@shared/presentation/components/DotField";

// Label translation key per solution id — the option `value` itself
// (`serviceValue`) comes straight from SOLUTIONS so it never drifts from
// the catalog. "Consultoría IA" is an evergreen catch-all option with no
// dedicated solution page, so it's appended separately.
const SERVICE_LABEL_KEY: Record<string, keyof Translation> = {
  "carta-digital": "serviceCartaDigital",
  "tarjetas-nfc": "serviceNFC",
  "ia-chatbots": "serviceIaChatbots",
  "tpv-restaurantes": "serviceTpv",
};

const SERVICE_OPTIONS: Array<{ value: string; labelKey: keyof Translation }> = [
  ...SOLUTIONS.map((solution) => ({
    value: solution.serviceValue,
    labelKey: SERVICE_LABEL_KEY[solution.id],
  })),
  { value: "Consultoría IA", labelKey: "serviceConsultoria" as const },
];

// Plain-text copy of a lead the form could not deliver (notify-lead failed:
// Supabase paused, network down...). Reused as the WhatsApp text and the
// mailto body so the visitor sends the same lead in one click.
const buildLeadFallbackText = (data: ContactFormData, t: Translation) =>
  [
    t.contactFallbackIntro,
    "",
    `${t.contactFormName}: ${data.name}`,
    `${t.contactFormCompany}: ${data.company}`,
    `${t.contactFormEmail}: ${data.email}`,
    `${t.contactFormService}: ${data.service}`,
    `${t.contactFormMessage}: ${data.message}`,
  ].join("\n");

const fieldClasses =
  "w-full border rounded-[var(--radius-input)] py-3 sm:py-4 px-4 sm:px-6 outline-none transition-colors text-sm text-default bg-[var(--color-surface)] border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--focus-ring)] min-h-[44px]";

const errorClasses =
  "bg-[var(--color-error-bg)] border-[var(--color-error-border)] focus:border-[var(--color-error-text)]";
const validClasses =
  "bg-[var(--color-accent-subtle)] border-[var(--color-accent-border)] focus:border-[var(--color-primary)]";

const socialLinks = [
  {
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M23.5 6.19A3.02 3.02 0 0 0 21.36 4.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.36.6A3.02 3.02 0 0 0 .5 6.19 32.9 32.9 0 0 0 0 12a32.9 32.9 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.14 2.09c1.86.6 9.36.6 9.36.6s7.5 0 9.36-.6a3.02 3.02 0 0 0 2.14-2.09A32.9 32.9 0 0 0 24 12a32.9 32.9 0 0 0-.5-5.81zM9.55 15.57V8.43L15.82 12l-6.27 3.57z" />
      </svg>
    ),
    href: "#",
    label: "YouTube",
  },
  {
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
    href: "#",
    label: "X (Twitter)",
  },
  {
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
    href: "#",
    label: "LinkedIn",
  },
  {
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
      </svg>
    ),
    href: "#",
    label: "Instagram",
  },
  {
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
    href: "#",
    label: "Facebook",
  },
];

const Contact: React.FC = () => {
  const { t } = useLanguage();
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");
  // Set only when delivery itself failed — drives the WhatsApp/email
  // fallback links. Rate-limit and invalid-email errors leave it null.
  const [undeliveredLead, setUndeliveredLead] =
    useState<ContactFormData | null>(null);
  const successTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // Anti-bot (sdd/notify-lead-antibot, D8/D10): honeypot value is read
  // uncontrolled at submit time (never registered in the zod schema), and
  // startedAt is stamped in an effect — NOT during render, so this stays
  // SSR-safe (no `performance`/`window` access while rendering).
  const honeypotRef = useRef<HTMLInputElement | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const whatsappPhone = useWhatsappPhone();
  // Single source for the address fallback, reused for both the display
  // value and the maps link below — see src/shared/config/organization.ts.
  const fallbackAddress = formatAddressLine("es");
  const contactEmail = settings?.contactEmail || ORGANIZATION.email;

  useEffect(() => {
    return () => {
      if (successTimeoutRef.current) {
        clearTimeout(successTimeoutRef.current);
      }
    };
  }, []);

  // D8: stamped on mount, in an effect — never during render.
  useEffect(() => {
    startedAtRef.current = performance.now();
  }, []);

  useEffect(() => {
    // getAppSettings() never rejects (it resolves to empty defaults); the
    // ORGANIZATION fallbacks below cover a paused or unreachable Supabase.
    const fetchSettings = async () => {
      try {
        const data = await getAppSettings();
        setSettings(data);
      } finally {
        setIsLoadingSettings(false);
      }
    };
    fetchSettings();
  }, []);

  // sdd/notify-lead-antibot (D14): the container no longer depends on
  // settings — notify-lead resolves delivery routing server-side. Built
  // once per mount instead of waiting on getAppSettings().
  const container = useMemo(() => createLandingContainer(), []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    trigger,
    formState: { errors, isSubmitting, touchedFields },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      company: "",
      email: "",
      service: "",
      message: "",
    },
    mode: "onBlur",
  });

  const formValues = watch();
  const hasAllRequiredFields =
    formValues.name &&
    formValues.company &&
    formValues.email &&
    formValues.service &&
    formValues.message;
  // sdd/notify-lead-antibot (D14): no longer gated on isLoadingSettings —
  // the lead container doesn't depend on settings anymore.
  const canSubmit = hasAllRequiredFields && !isSubmitting;

  const getFieldClassName = (field: keyof ContactFormData): string => {
    if (touchedFields[field] && errors[field])
      return `${fieldClasses} ${errorClasses}`;
    if (touchedFields[field] && !errors[field])
      return `${fieldClasses} ${validClasses}`;
    return fieldClasses;
  };
  const renderSubmitButtonContent = () => {
    if (isLoadingSettings)
      return (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          {t.contactFormLoading}
        </>
      );
    if (isSubmitting)
      return (
        <>
          <Loader2 className="w-5 h-5 animate-spin" />
          {t.contactFormSending}
        </>
      );
    return (
      <>
        <span className="text-base">{t.contactFormSubmit}</span>{" "}
        <Send className="w-5 h-5" aria-hidden="true" />
      </>
    );
  };
  const onSubmit = async (data: ContactFormData) => {
    const isValid = await trigger();
    if (!isValid) return;

    const userIdentifier = data.email || "anonymous";
    const isAllowed = await rateLimiter.checkLimit(
      userIdentifier,
      RateLimitPresets.CONTACT_FORM,
    );
    if (!isAllowed) {
      setSubmitStatus("error");
      return;
    }

    setSubmitStatus("idle");
    setUndeliveredLead(null);
    try {
      const sanitizedData = {
        name: sanitizeInput(data.name, "contact_name", 100),
        company: sanitizeInput(data.company, "contact_company", 100),
        email: sanitizeInput(data.email, "contact_email", 255),
        service: sanitizeInput(data.service, "contact_service", 100),
        message: sanitizeInput(data.message, "contact_message", 2000),
      };

      if (!isValidEmail(sanitizedData.email)) {
        setSubmitStatus("error");
        return;
      }

      const lead = new LeadEntity(sanitizedData);
      // D8: elapsed is computed here, never cached/rendered — a startedAt
      // that somehow never got stamped (effect didn't run yet) falls back
      // to 0, which the server-side fill-time check rejects as too_fast,
      // the conservative failure mode for an unreachable edge case.
      const elapsedMs =
        startedAtRef.current === null
          ? 0
          : performance.now() - startedAtRef.current;
      const meta: LeadSubmissionMeta = {
        website: honeypotRef.current?.value ?? "",
        elapsedMs,
      };
      const result = await container.submitLeadUseCase.execute(lead, meta);

      if (result.success) {
        setSubmitStatus("success");
        trackEvent("generate_lead", {
          form_id: "contact",
          service: sanitizedData.service,
        });
        successTimeoutRef.current = globalThis.setTimeout(() => {
          reset();
          setSubmitStatus("idle");
        }, 3000);
      } else {
        failDelivery(data);
      }
    } catch {
      failDelivery(data);
    }
  };

  // No auto-dismiss: the banner carries the only way left to reach us, and
  // the typed data stays in the form (reset() runs on success only).
  const failDelivery = (data: ContactFormData) => {
    setUndeliveredLead(data);
    setSubmitStatus("error");
  };

  const fallbackText = undeliveredLead
    ? buildLeadFallbackText(undeliveredLead, t)
    : "";
  const fallbackWhatsapp = buildWhatsappLink(whatsappPhone, {
    message: fallbackText,
  });
  const fallbackMailto = undeliveredLead
    ? `mailto:${contactEmail}?subject=${encodeURIComponent(
        `${t.contactFallbackSubject}: ${undeliveredLead.service}`,
      )}&body=${encodeURIComponent(fallbackText)}`
    : "";

  useEffect(() => {
    const updateServiceFromHash = () => {
      // Parse hash query params (e.g., #contacto?servicio=X → #contacto)
      const hash = globalThis.location.hash;
      if (!hash.includes("?")) return;

      const params = new URLSearchParams(hash.split("?")[1]);
      const servicio = params.get("servicio");
      if (servicio) {
        setValue("service", decodeURIComponent(servicio), {
          shouldValidate: true,
        });
      }
    };
    updateServiceFromHash();
    globalThis.addEventListener("hashchange", updateServiceFromHash);
    return () =>
      globalThis.removeEventListener("hashchange", updateServiceFromHash);
  }, [setValue]);

  const { ref: nameRegRef, ...nameRegProps } = register("name");

  return (
    <div className="relative ds-section overflow-hidden">
      <DotField
        className="absolute top-1/2 left-0 w-[240px] h-[240px] -translate-y-1/2 -ml-16"
        mask="radial-gradient(circle at 50% 50%, black 45%, transparent 75%)"
      />

      <div className="ds-container relative z-10">
        <div className="ds-section-head ds-section-head--center">
          <h2 className="ds-h2">{t.contactTitle}</h2>
          <p className="ds-lede">{t.contactSubtitle}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-12 items-start">
          <div
            className="lg:col-span-5 space-y-6"
          >
            {[
              {
                id: "email",
                icon: <Mail className="w-6 h-6" />,
                title: t.contactEmailTitle,
                // ORGANIZATION email until settings load (and when they come
                // back empty), so the prerendered HTML is never blank.
                value: contactEmail,
                desc: t.contactEmailDesc,
                color: "text-[var(--color-icon-blue)]",
                href: `mailto:${contactEmail}`,
              },
              {
                id: "whatsapp",
                icon: <MessageSquare className="w-6 h-6" />,
                title: t.contactWhatsappTitle,
                value: whatsappPhone,
                desc: t.contactWhatsappDesc,
                color: "text-[var(--color-icon-emerald)]",
                // Phone number: opens the dialer (tracked as contact_phone)
                href: buildTelHref(whatsappPhone),
              },
              {
                id: "location",
                icon: <MapPin className="w-6 h-6" />,
                title: t.contactLocationTitle,
                value: settings?.physicalAddress || fallbackAddress,
                desc: "Hub Tecnológico de Innovación",
                color: "text-[var(--color-icon-purple)]",
                href: `https://maps.google.com/?q=${encodeURIComponent(settings?.physicalAddress || fallbackAddress)}`,
                external: true,
              },
            ].map((item, idx) => {
              const getCardBackground = () => {
                if (idx === 0)
                  return "bg-[var(--color-surface)] border border-[var(--color-border)]";
                if (idx === 1)
                  return "bg-[var(--color-bg-alt)] border-2 border-dashed border-[var(--color-border)]";
                return "bg-[var(--color-surface)] border border-[var(--color-border)]";
              };
              const cardClasses = `p-6 rounded-[var(--radius-card)] flex gap-4 group hover:border-[var(--color-border)] transition-colors block ${getCardBackground()}`;
              const content = (
                <>
                  <div
                    className={`w-12 h-12 bg-[var(--color-surface)] rounded-xl flex items-center justify-center ${item.color}`}
                  >
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-muted uppercase tracking-widest mb-1">
                      {item.title}
                    </p>
                    {/* A contact value, not a section heading — kept out of
                        the document outline. min-h avoids a shift on load. */}
                    <p className="text-lg font-bold mb-1 min-h-[1.75rem]">
                      {item.value}
                    </p>
                    <p className="text-sm text-muted">{item.desc}</p>
                  </div>
                </>
              );
              return item.href ? (
                <a
                  key={item.id}
                  href={item.href}
                  target={item.external ? "_blank" : undefined}
                  rel={item.external ? "noopener noreferrer" : undefined}
                  className={cardClasses}
                >
                  {content}
                </a>
              ) : (
                <div key={item.id} className={cardClasses}>
                  {content}
                </div>
              );
            })}
          </div>

          <div
            className="lg:col-span-7"
          >
            <div className="bg-[var(--color-bg-alt)] p-6 md:p-10 rounded-[var(--radius-card)] border border-[var(--color-border)]">
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="text-xs font-bold text-muted uppercase tracking-widest ml-1 block mb-2"
                    >
                      {t.contactFormName}{" "}
                      <span
                        className="text-[var(--color-error-text)]"
                        aria-hidden="true"
                      >
                        *
                      </span>
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      placeholder={t.contactPlaceholderName}
                      className={
                        getFieldClassName("name") +
                        " placeholder:text-[var(--color-text-muted)]"
                      }
                      aria-required="true"
                      aria-invalid={touchedFields.name && !!errors.name}
                      aria-describedby={
                        errors.name ? "contact-name-error" : undefined
                      }
                      ref={nameRegRef}
                      {...nameRegProps}
                    />
                    {touchedFields.name && errors.name && (
                      <p
                        id="contact-name-error"
                        role="alert"
                        className="text-xs text-[var(--color-error-text)] mt-1"
                      >
                        {errors.name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="contact-company"
                      className="text-xs font-bold text-muted uppercase tracking-widest ml-1 block mb-2"
                    >
                      {t.contactFormCompany}{" "}
                      <span
                        className="text-[var(--color-error-text)]"
                        aria-hidden="true"
                      >
                        *
                      </span>
                    </label>
                    <input
                      id="contact-company"
                      type="text"
                      placeholder={t.contactPlaceholderCompany}
                      className={
                        getFieldClassName("company") +
                        " placeholder:text-[var(--color-text-muted)]"
                      }
                      aria-required="true"
                      aria-invalid={touchedFields.company && !!errors.company}
                      aria-describedby={
                        errors.company ? "contact-company-error" : undefined
                      }
                      {...register("company")}
                    />
                    {touchedFields.company && errors.company && (
                      <p
                        id="contact-company-error"
                        role="alert"
                        className="text-xs text-[var(--color-error-text)] mt-1"
                      >
                        {errors.company.message}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-email"
                    className="text-xs font-bold text-muted uppercase tracking-widest ml-1 block mb-2"
                  >
                    {t.contactFormEmail}{" "}
                    <span
                      className="text-[var(--color-error-text)]"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    placeholder={t.contactPlaceholderEmail}
                    className={
                      getFieldClassName("email") +
                      " placeholder:text-[var(--color-text-muted)]"
                    }
                    aria-required="true"
                    aria-invalid={touchedFields.email && !!errors.email}
                    aria-describedby={
                      errors.email ? "contact-email-error" : undefined
                    }
                    {...register("email")}
                  />
                  {touchedFields.email && errors.email && (
                    <p
                      id="contact-email-error"
                      role="alert"
                      className="text-xs text-[var(--color-error-text)] mt-1"
                    >
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-service"
                    className="text-xs font-bold text-muted uppercase tracking-widest ml-1 block mb-2"
                  >
                    {t.contactFormService}{" "}
                    <span
                      className="text-[var(--color-error-text)]"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  </label>
                  <div className="relative">
                    <select
                      id="contact-service"
                      className={
                        getFieldClassName("service") + " appearance-none pr-10"
                      }
                      aria-required="true"
                      aria-invalid={touchedFields.service && !!errors.service}
                      aria-describedby={
                        errors.service ? "contact-service-error" : undefined
                      }
                      {...register("service")}
                    >
                      <option value="" className="text-muted">
                        {t.contactSelectOption}
                      </option>
                      {SERVICE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {t[option.labelKey]}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted"
                    />
                  </div>
                  {touchedFields.service && errors.service && (
                    <p
                      id="contact-service-error"
                      role="alert"
                      className="text-xs text-[var(--color-error-text)] mt-1"
                    >
                      {errors.service.message}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="text-xs font-bold text-muted uppercase tracking-widest ml-1 block mb-2"
                  >
                    {t.contactFormMessage}{" "}
                    <span
                      className="text-[var(--color-error-text)]"
                      aria-hidden="true"
                    >
                      *
                    </span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    placeholder={t.contactPlaceholderMessage}
                    className={
                      getFieldClassName("message") +
                      " resize-none placeholder:text-[var(--color-text-muted)]"
                    }
                    aria-required="true"
                    aria-describedby={
                      errors.message ? "contact-message-error" : undefined
                    }
                    {...register("message")}
                  ></textarea>
                  {touchedFields.message && errors.message && (
                    <p
                      id="contact-message-error"
                      role="alert"
                      className="text-xs text-[var(--color-error-text)] mt-1"
                    >
                      {errors.message.message}
                    </p>
                  )}
                </div>

                {submitStatus === "success" && (
                  <output className="flex items-center gap-3 bg-[var(--color-success-bg)] border border-[var(--color-success-border)] rounded-[var(--radius-card)] py-4 px-6">
                    <CheckCircle2 className="w-5 h-5 text-[var(--color-success-text)]" />
                    <p className="text-sm text-[var(--color-success-text)]">
                      {t.contactSuccess}
                    </p>
                  </output>
                )}

                {submitStatus === "error" && (
                  <div
                    id="contact-error-message"
                    role="alert"
                    className="flex items-center gap-3 bg-[var(--color-error-bg)] border border-[var(--color-error-border)] rounded-[var(--radius-card)] py-4 px-6"
                  >
                    <AlertCircle className="w-5 h-5 text-[var(--color-error-text)] shrink-0" />
                    {undeliveredLead ? (
                      <div className="space-y-3">
                        <p className="text-sm text-[var(--color-error-text)]">
                          {t.contactDeliveryError}
                        </p>
                        <div className="flex flex-wrap gap-3">
                          <a
                            href={fallbackWhatsapp.href}
                            target={fallbackWhatsapp.external ? "_blank" : undefined}
                            rel={
                              fallbackWhatsapp.external
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className="btn-secondary"
                          >
                            <MessageSquare className="w-4 h-4" aria-hidden="true" />
                            {t.contactFallbackWhatsapp}
                          </a>
                          <a href={fallbackMailto} className="btn-secondary">
                            <Mail className="w-4 h-4" aria-hidden="true" />
                            {t.contactFallbackEmail}
                          </a>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-[var(--color-error-text)]">
                        {t.contactError}
                      </p>
                    )}
                  </div>
                )}

                {/* Anti-bot honeypot (D10, reworked by two hotfixes on
                    2026-10-09). Chrome autofill ignores autocomplete="off"
                    and DOES fill off-screen (left:-9999px) inputs — a real
                    user's lead was dropped. Chrome never autofills
                    non-focusable fields, so the wrapper is display:none
                    (scripts that fill raw HTML still hit it). It is the last
                    field, away from the personal-data section, and its
                    name/id match no autofill heuristic. aria-hidden keeps it
                    out of the accessibility tree. Not in the zod schema —
                    read uncontrolled at submit and sent as the `website`
                    payload key. Identical markup on server and client. */}
                <div aria-hidden="true" style={{ display: "none" }}>
                  <input
                    ref={honeypotRef}
                    id="contact-sc-hp"
                    name="sc_hp_field"
                    type="text"
                    autoComplete="off"
                    tabIndex={-1}
                    defaultValue=""
                    data-lpignore="true"
                    data-1p-ignore="true"
                    data-bwignore="true"
                    data-form-type="other"
                  />
                </div>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="btn-primary w-full"
                >
                  {renderSubmitButtonContent()}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Social Media Links */}
        <div className="mt-16 pt-12 border-t border-[var(--color-border)] text-center">
          <h3 className="text-sm font-bold text-muted uppercase tracking-widest mb-6">
            {t.footerSocialTitle}
          </h3>
          <div className="flex items-center justify-center gap-4">
            {socialLinks.map(({ icon, href, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="w-12 h-12 flex items-center justify-center rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] text-muted hover:text-[var(--color-primary)] hover:border-[var(--color-accent-border)] hover:bg-[var(--color-accent-subtle)] transition-all duration-300"
              >
                {icon}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
