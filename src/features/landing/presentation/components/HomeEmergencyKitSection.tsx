import { ArrowUpRight, Backpack } from "lucide-react";
import { useLanguage } from "@shared/context/LanguageContext";

export default function HomeEmergencyKitSection() {
  const { t } = useLanguage();

  return (
    <section
      aria-labelledby="emergency-kit-title"
      className="ds-section"
    >
      <div className="ds-container">
        <div className="flex flex-col gap-6 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:flex-row sm:items-start md:p-10">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-accent-subtle)] text-[var(--color-primary)]">
            <Backpack className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <p className="ds-kicker mb-2">{t.homeEmergencyKitKicker}</p>
            <h2 id="emergency-kit-title" className="ds-h2 mb-3">
              {t.homeEmergencyKitTitle}
            </h2>
            <p className="mb-3 max-w-2xl leading-relaxed text-muted">
              {t.homeEmergencyKitDescription}
            </p>
            <p className="mb-5 max-w-2xl leading-relaxed text-muted">
              {t.homeEmergencyKitCollaboration}
            </p>
            <a
              href="https://kitemergenciacanarias.es/"
              className="btn-ghost inline-flex items-center gap-2"
            >
              {t.homeEmergencyKitLink}
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
