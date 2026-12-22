# Sora Sanctuary Nairobi — Salon, Spa & Wellness Flagship Template

Premium-tier template by **Origin Technologies** for an upscale holistic spa, hair atelier and botanical wellness sanctuary on Limuru Road, Gigiri, Nairobi.

- Live: https://salon-spa-template.vercel.app
- Admin desk: https://salon-spa-template.vercel.app/admin

## Highlights
- Full-bleed atmospheric hero with Ken Burns motion and a Quick Ritual Booking Bar (Ritual · Therapist · Date · Reserve Spot)
- Interactive Three.js stone-and-water sculpture (`src/components/SanctuarySculpture3D.tsx`) whose lighting, ripple cadence and stone elevation shift with four ritual worlds, synced with the booking desk
- Filterable treatment & salon menu with durations, KSh pricing, enhancements and "Select for booking"
- Ritual & therapist scheduler → `/api/appointments` → Supabase `spa_appointments` + optional n8n webhook, with confirmation code and WhatsApp link
- Memberships & digital gift vouchers → `/api/memberships` → Supabase `spa_memberships`
- AI Wellness Concierge (header + footer) → `/api/concierge` (Gemini when `GEMINI_API_KEY` is set, structured fallback otherwise)
- `/admin` schedule & bookings desk with KPIs, status updates, search/filter, mobile cards and CSV export
- Motion intentionally stays active under `prefers-reduced-motion: reduce`

## Environment
| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `N8N_SPA_WEBHOOK_URL` | Optional n8n webhook for booking/membership alerts |
| `GEMINI_API_KEY` | Optional, enables Gemini responses in the concierge |

Import `n8n/spa-booking-workflow.json` into n8n for the 1-click intake workflow.

## Develop
```bash
npm install
npm run dev
```
