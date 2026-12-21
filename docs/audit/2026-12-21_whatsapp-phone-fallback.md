# WhatsApp phone fallback — 2026-12-21

**Timestamp:** 2026-12-21T12:50 (Atlantic/Canary)
**Branch:** `fix/whatsapp-phone-fallback`

## Problem

On https://digitalizatenerife.es/ every WhatsApp CTA had `href="/#contacto"`, and the floating "Contactar" button next to the chatbot was missing.

## Root cause

The Supabase project `tysjedvujvsmrzzrmesr` is paused (`status: INACTIVE`, Free plan). The browser `app_settings` request fails with `TypeError: Failed to fetch`, so `useWhatsappPhone()` returned `""`:

- `buildWhatsappLink("")` returns the `/#contacto` fallback.
- `ChatToggleButton` only renders the WhatsApp button when `whatsappPhone` is truthy.

## Action

- Refactored `useWhatsappPhone` (`src/shared/hooks/useWhatsappPhone.ts`) so its initial state is `sanitizeWhatsappPhone(ORGANIZATION.telephone)`. A non-empty `app_settings.whatsapp_phone` still overrides it, and a failed or empty read keeps the default.
- TDD: hook tests updated first (red, 3 failures), then implementation (green). Four CTA component tests that asserted the old `/#contacto` fallback now assert `https://wa.me/34601396419`.

- Contact email card (`Contact.tsx`): falls back to `ORGANIZATION.email` with a `mailto:` link. Removed the dead `settingsError` state (`getAppSettings()` never rejects) and the `contactEmailError` i18n key. Two tests were added first (red), then the fix made them pass.

## Verification

- Vitest: 277/279 passed. The 2 failures are in `ProductGallery.test.tsx` and also fail on `main` (they come from commit `16552be` "Add NFCs").
- Jest: 1804 passed. Two suites fail (`tests/integration/admin/documents-rls.test.ts`, `tests/e2e/chatbotFlow.test.ts`) with `ENOTFOUND tysjedvujvsmrzzrmesr.supabase.co`, and they fail the same way on `main`.
- ESLint (changed files) and `npm run type-check`: clean.

## Still affected while Supabase is paused

- The contact form (`notify-lead` Edge Function) and the RAG chatbot.
