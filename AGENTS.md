<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep professional tools in dedicated TanStack content routes sharing the Conecta shell and one session provider; this preserves navigation and prevents competing auth listeners.
- Keep price arithmetic in the browser-safe validated pricing module, separate from authenticated AI server functions; deterministic calculations must not depend on model output.
- Persist prices through the authenticated validation function and enforce recalculation with a database trigger; client-provided totals are never authoritative.
- Load public marketplace data through the public read-only server function and Query loader; private user data uses the generated RLS client and AI requests use authenticated middleware.
- Use database migrations through the Lovable Database tool and private usage reservations before inference; no application-created fake rows or automatic AI replays.
- Create bilateral matches through the transactional connection RPC with a canonical participant pair and opportunity scope; networking is the only scope without an opportunity and legacy interests never silently become matches.
- Write chat messages only through the participant-checked idempotent RPC, and subscribe to filtered inserts with teardown; matches retain history after closure and archives belong to each participant.
- Sign-in is the app's own e-mail/password flow on /entrar (no Lovable or OAuth buttons); service intent (provide/hire/job) lives in user-editable auth metadata, never as a permission role.
- Sign-up data goes in auth metadata and the handle_new_account trigger fills profiles plus the owner-only account_details table; phone and other private data never go in public profiles.
- Store profile photos in the private avatars bucket under the owner's folder and show them through signed URLs via PersonAvatar; the workspace blocks public buckets and only public profiles' photos are readable.
- Mirror the onboarding intent to profiles.service_intent for display only; it never grants permissions.
- Create and answer freelancer proposals only through the submit_proposal and respond_proposal RPCs; proposals are readable by their two parties, and accepting never creates a contract or charge by itself.
- Contracts are created only by the hirer via create_contract from an accepted proposal and answered via respond_contract; amounts and fee are frozen in SQL at creation and the contract turns active only when both parties accept.
- Hirer fee brackets live in public.fee_brackets (changed only via admin_set_fee_brackets, audited); the UI reads them with useFeeBrackets and passes them to hirerFee/proposalBreakdown, and SQL uses hirer_fee_rate, so both compute the same fee. Providers always see the full agreed amount.
- Admin access lives in public.admin_staff (one staff_role per person) checked by require_staff in SECURITY DEFINER RPCs, which require an aal2 session only for staff who opted into two-step verification; client role checks only shape the menu.
- Only the existing super_admin changes staff roles through admin_set_staff_role; super_admin is never assignable from the app, and every admin write inserts into admin_audit_logs.
- Account suspension is enforced by restrict_suspended BEFORE INSERT triggers on user-generated tables; new user-generated tables must get the same trigger.
- Chat messages go through send_protected_message (send_connection_message is not executable by clients); detect_external_contact in SQL is the single contact/payment detector, also enforced by triggers on freelancer/service proposals and projects.
- The admin console is its own /admin layout outside the Conecta Shell, with its own sidebar and dark theme.
- Locations use the fixed DF + Entorno city list in src/lib/conecta/regions.ts (RegionSelect) so region filters match exactly; "Remoto" matches every city.
- Portfolio and Academy items live in portfolio_items (owner writes, public-profile reads) with the suspension trigger and the external-contact detector.
- Publishing jobs/opportunities is shown only to hirers (UI rule by onboarding intent, not a permission); providers and job seekers publish portfolio items instead.
- Terms of use live in terms_documents (one published version per audience provide/hire/job) and terms_acceptances; acceptance only through accept_terms, the gate asks via pending_terms, and admins edit/publish through admin_* terms RPCs so every change is audited.
- Freelancer/service projects are published through the /publicar-projeto wizard; the structured brief goes in opportunities.details plus budget_mode/min/max, validated by src/lib/conecta/project-brief.ts and enforced by the require_project_brief trigger.
- Project attachments go in the private project-files bucket under the owner's folder; signed-in users read only files referenced by a published project.
- AI helpers that return structured data use runStructured in src/lib/conecta/ai.server.ts (reserves the daily quota, logs usage, never retries); AI only suggests, the hirer approves the final project.
- Menu groups per objective and the five phone tabs live in src/lib/conecta/navigation.ts; list only pages that exist so the menu never leads to empty screens.
- The visual identity is the logo palette (emerald + gold on carbon, ivory light mode) defined as tokens in src/styles.css, with Sora headings and Manrope text; new shared styles use the cx- prefix so older page styles can be retired gradually.
- The home screen renders one dashboard per objective (src/components/conecta/dashboards.tsx) from useDashboard's real counts; values the platform cannot yet confirm (payments, scores) are labelled, never estimated.

- Signed-out visitors on / see the standalone landing (src/components/conecta/landing.tsx) without the Shell; the app shell appears only after sign-in, so marketing and app stay visually separate.
- Hirer fees are charged with Mercado Pago Checkout Pro (gateway helper in src/lib/conecta/payments.server.ts); contract_payments are written server-side only, confirmed by webhook and return-page check, never URL params.
