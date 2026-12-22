# Contact form delivery fallback — 2026-12-22

**Timestamp:** 2026-12-22 (Europe/Madrid)
**Branch:** `fix/contact-form-delivery-fallback`

## Context

The Supabase project `tysjedvujvsmrzzrmesr` is paused (Free plan), so the `notify-lead` Edge Function is unreachable. The contact form showed a generic error for 3 seconds and offered no other way to send the lead.

## Action

- `Contact.tsx`: when delivery fails (`success: false` or a thrown error), the form stores the lead and shows a banner that stays on screen, with two links:
  - WhatsApp: `buildWhatsappLink(whatsappPhone, { message })`, with the lead as plain text.
  - Email: `mailto:<contactEmail>?subject=…&body=…`, with the same text.
- The 3-second auto-dismiss is removed for delivery failures. Typed data is kept, because `reset()` still runs only on success.
- Rate-limit and invalid-email errors keep the generic `contactError` message.
- `LanguageContext.tsx`: new keys `contactDeliveryError`, `contactFallbackWhatsapp`, `contactFallbackEmail`, `contactFallbackSubject`, `contactFallbackIntro` (es + en).

## Validation

- TDD: 3 new tests in `Contact.test.tsx` were written first and failed first (RED), then passed (GREEN).
- Mutation check: putting the 3-second auto-dismiss back makes the persistence test fail.
- `tsc --noEmit` and eslint on the changed files: clean.
- Vitest: 52 files, 283 tests passed. Jest: only `chatbotFlow` and `documents-rls` fail, as before, because they need a live Supabase.

## Follow-up — email link removed

The owner tested the fallback in production, confirmed the WhatsApp link opens with the lead pre-filled, and asked to remove the email option. The `mailto:` link and the `contactFallbackEmail` / `contactFallbackSubject` keys were removed, and the banner copy now mentions WhatsApp only. The test now checks that the alert contains exactly one link, the `wa.me` one.
