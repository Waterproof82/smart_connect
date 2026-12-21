import { useEffect, useState } from "react";
import { ORGANIZATION } from "@shared/config/organization";
import {
  getAppSettings,
  resetAppSettingsCache,
} from "@shared/services/settingsService";

/**
 * Strips a raw phone string down to digits (and a leading `+`), the format
 * expected by `wa.me/<number>` deep links.
 */
export function sanitizeWhatsappPhone(raw: string): string {
  return raw.replaceAll(/[^\d+]/g, "");
}

/**
 * Test-only: clears the shared request cache. Delegates to
 * `settingsService.resetAppSettingsCache()` — this hook no longer keeps
 * its own `phonePromise` cache (S5, SDD `landing-main-thread-tbt`); the
 * single in-flight/resolved request per page load is now shared by every
 * `getAppSettings()` consumer (this hook, `Contact.tsx`) inside
 * settingsService itself.
 */
export function resetWhatsappPhoneCache(): void {
  resetAppSettingsCache();
}

const DEFAULT_WHATSAPP_PHONE = sanitizeWhatsappPhone(ORGANIZATION.telephone);

/**
 * Returns the WhatsApp contact phone, pre-sanitized for `wa.me` links.
 *
 * Starts from the NAP phone in `ORGANIZATION` so every WhatsApp CTA (and
 * the SSR markup) works even when Supabase is unreachable or paused; the
 * `app_settings` value from `getAppSettings()` (which dedupes concurrent
 * calls on its own) only overrides it when it is non-empty.
 *
 * Safe to call from every section that needs it (PageShell, WhatsAppCta,
 * Contact, ExpertAssistantWithRAG) — the whole page performs at most one
 * settings read no matter how many consumers mount.
 */
export function useWhatsappPhone(): string {
  const [whatsappPhone, setWhatsappPhone] = useState<string>(
    DEFAULT_WHATSAPP_PHONE,
  );

  useEffect(() => {
    let cancelled = false;

    // Failures or an empty phone keep the ORGANIZATION default.
    getAppSettings()
      .then((settings) => sanitizeWhatsappPhone(settings.whatsappPhone ?? ""))
      .catch(() => "")
      .then((phone) => {
        if (!cancelled && phone) setWhatsappPhone(phone);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return whatsappPhone;
}
