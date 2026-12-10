import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@shared/context/LanguageContext";

export default function HomeEmergencyKitSection() {
  const { t } = useLanguage();
  const benefits = [
    {
      title: t.homeEmergencyKitExpiryTitle,
      description: t.homeEmergencyKitExpiryDescription,
    },
    {
      title: t.homeEmergencyKitFamilyTitle,
      description: t.homeEmergencyKitFamilyDescription,
    },
    {
      title: t.homeEmergencyKitPowerTitle,
      description: t.homeEmergencyKitPowerDescription,
    },
  ];

  return (
    <section
      id="mochila-inteligente-72-horas"
      aria-labelledby="emergency-kit-title"
      className="ds-section"
    >
      <div className="ds-container">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 md:p-10">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <p className="ds-kicker mb-2">{t.homeEmergencyKitKicker}</p>
              <h2 id="emergency-kit-title" className="ds-h2 mb-3">
                {t.homeEmergencyKitTitle}
              </h2>
              <p className="leading-relaxed text-muted">
                {t.homeEmergencyKitDescription}
              </p>
            </div>
            <div className="flex w-fit max-w-full items-center gap-3 rounded-lg bg-[#1c1713] px-4 py-2 text-[#f5ecdc] lg:shrink-0">
              <img
                src="/assets/kit-emergencia-canarias-symbol.png"
                alt={t.homeEmergencyKitLogoAlt}
                width={192}
                height={192}
                loading="lazy"
                decoding="async"
                className="size-14 shrink-0"
              />
              <div>
                <span
                  aria-hidden="true"
                  className="block font-display text-3xl font-bold leading-none"
                >
                  KEC
                </span>
                <span className="text-sm font-semibold">
                  Kit Emergencia Canarias
                </span>
              </div>
            </div>
          </div>
          <dl className="my-6 grid gap-3 md:grid-cols-3">
            {benefits.map(({ title, description }) => (
              <div
                key={title}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-alt)] p-4"
              >
                <dt className="mb-1 font-bold">{title}</dt>
                <dd className="m-0 text-sm leading-relaxed text-muted">{description}</dd>
              </div>
            ))}
          </dl>
          <p className="mb-5 max-w-2xl leading-relaxed text-muted">
            {t.homeEmergencyKitCollaboration}
          </p>
          <a
            href="https://kitemergenciacanarias.es/"
            className="btn-ghost inline-flex max-w-full items-center gap-2 whitespace-normal"
          >
            {t.homeEmergencyKitLink}
            <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
