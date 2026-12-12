# Next Shop Architecture

This document describes the architecture that exists in the repository today. It is intentionally implementation-oriented: new features should follow these boundaries unless a deliberate architectural change is agreed first.

## Technology and Runtime

- Next.js 16 App Router with React 19 and TypeScript.
- MongoDB accessed through Mongoose models.
- NextAuth with JWT sessions.
- Zod for server-side validation.
- Tailwind CSS with a mobile-first RTL interface.
- Zarinpal for sandbox payments, Cloudinary for product images, Resend and React Email for email delivery.
- Upstash Redis REST API for distributed rate limiting and cross-instance notification delivery.
- `@/` is the source alias used by internal imports.
- Cache Components is enabled through `cacheComponents: true` in `next.config.ts`. Routes should produce a prerenderable static shell and stream request-time content through React Suspense boundaries.

## Application Surfaces

```text
src/app/
├── (auth)/       Authentication pages
├── (home)/       Public storefront
├── dashboard/    Authenticated customer area
├── panel/        Admin area
└── api/          Required callbacks and client-only endpoints
```

### Storefront: `src/app/(home)`

Contains the home page, product details, filtering, cart, checkout, order details, payment failure, and public order tracking. The group layout owns storefront-level layout and shared header/footer behavior.

### Customer dashboard: `src/app/dashboard`

Contains profile, addresses, orders, wallet, favorites, and dashboard home. `dashboard/layout.tsx` protects the whole surface with the server session and redirects unauthenticated users to `/signin`.

### Admin panel: `src/app/panel`

Contains products, categories, users, orders, coupons, shipping methods, and dashboard statistics. The panel is protected by `src/proxy.ts` and server actions additionally enforce admin authorization with `requireAdmin()`.

### Authentication: `src/app/(auth)`

Contains sign-in, sign-up, forgot-password, and reset-password pages. NextAuth is configured in `api/auth/[...nextauth]/route.ts`; the sign-up page uses the existing signup API flow.

## App Router and Rendering Boundaries

The default page flow is:

```text
Server page/layout
  → authenticate when required
  → connectDB()
  → query Mongoose directly
  → serialize database results
  → render a template/client component
```

Server pages should query the database directly. They should not call the application's own API routes. Async server pages normally catch failures and render `ErrorPage` with a Persian user-facing message.

Many page files are server entry points that load data, while files under `components/templates` are client-facing page implementations. A Mongoose document, populated document, or aggregate result passed to a Client Component must be serialized with:

```ts
JSON.parse(JSON.stringify(data))
```

This converts ObjectIds and Dates to values that can safely cross the server/client boundary.

### Cache Components, Suspense, and loading UI

With Cache Components enabled, request-time reads can block prerendering. Keep route entry points thin and render the data-dependent portion inside a nested async Server Component wrapped with `<Suspense>`:

```tsx
export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <PageContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PageContent({ searchParams }: PageProps) {
  await connection();
  const params = await searchParams;
  // request-time reads and database queries stay here
}
```

Apply the same pattern to `params`, `searchParams`, `cookies()`, `headers()`, and other request-time work. Do not await these values at the page or layout root when doing so would make the entire route block. For dynamic layouts, use `LayoutSkeleton`; for page content, use the closest existing `PageSkeleton` variant. Skeletons live under `src/components/skeletons`, are RTL-aware, responsive, and should approximate the final content shape to reduce layout shift.

Prefer a real Suspense boundary and a matching skeleton over adding `export const instant = false`. An `instant = false` opt-out is an explicit exception for a route whose blocking behavior is intentional and must be documented; it is not the normal migration pattern.

Use `Promise.all` for independent database reads. `connectDB()` is idempotent and should be called by the server page or action that performs the query.

## Server Actions

All application mutations and most reads used by pages live in `src/actions/*.ts` and start with `"use server"`.

Action responsibilities include:

- authenticating the current user;
- authorizing admin operations with `requireAdmin()`;
- validating untrusted input with Zod;
- performing direct Mongoose reads and writes;
- returning a typed result with `success`, `message`, and optional field errors;
- revalidating affected paths after a successful mutation.

Form actions commonly use the React `useActionState` signature:

```text
(previousState, formData) → Promise<typedState>
```

Actions called directly by Client Components use ordinary typed parameters. Server actions that perform related money, stock, order, or coupon writes use `runTransaction()`.

## API Routes

API routes are limited to integration boundaries or client-side fetch requirements:

| Route | Purpose |
|---|---|
| `api/auth/[...nextauth]` | NextAuth handler |
| `api/auth/signup` | Existing signup endpoint used by the legacy API client |
| `api/cron/cleanup` | Scheduled cleanup of expired pending payments; protected by `CRON_SECRET` |
| `api/notifications/stream` | Authenticated per-user Server-Sent Events notification stream |
| `api/search` | Fetch endpoint used by the client header search |
| `api/categories` | Fetch endpoint used by the client category menu |
| `api/payment/verify` | Zarinpal order-payment callback |
| `api/wallet/verify` | Zarinpal wallet-charge callback |

Do not add an API route for an ordinary form mutation, page query, or internal server-to-server request. Prefer a Server Component plus Server Action. External payment callbacks must remain API routes because Zarinpal calls them directly with query parameters.

The signup route enforces a 16 KiB request-body limit, validates the request with Zod, and applies a distributed IP rate limit before database work. The search route escapes regex input, rejects overly long queries, limits results, and returns lean records. Password-reset requests use both IP and normalized-email limits. These rate limits fail closed when Upstash is missing or unavailable.

## Component Organization

```text
src/components/
├── templates/   Complete page-level UI
├── modules/     Domain-specific composite sections
├── elements/    Small reusable UI primitives
├── layout/      Shared application layouts
└── charts/      Recharts-based dashboard visualizations
```

- `templates/*Page.tsx` usually receives serialized props from a server page and owns page composition.
- `modules/*` contains reusable sections such as order timelines, filter panels, tables, and modals.
- `elements/*` contains small primitives such as buttons, errors, icons, and price controls.
- `layout/*` contains shared headers, footers, dashboard layouts, and panel layouts.
- Client Components are used for forms, interactive controls, optimistic UI, browser APIs, and contexts. Keep database access and authorization on the server.

Before adding a component, check whether an existing element or module already covers the interaction.

## State and Contexts

- `CartContext` maintains the cart count and supports optimistic count adjustments.
- `ThemeContext` integrates `next-themes` for dark mode.
- `Providers` supplies the NextAuth `SessionProvider` and is mounted by the root layout.
- Local component state handles form fields, modals, pending states, and page-level interaction.
- Server state is refreshed through `revalidatePath` after mutations.

## Data and Domain Layers

```text
UI/page
  → action or server query
  → validation/authentication
  → connectDB()
  → Mongoose model
  → MongoDB
```

Models are in `src/models` and include users, products, categories, carts, orders, coupons, reviews, shipping methods, wallets, wallet transactions, and wishlists.

Important domain boundaries:

- `orderActions.ts` owns checkout, order status, payment retry, cancellation, and tracking; `src/services/orderFulfillmentService.ts` owns internal stock/coupon fulfillment and is not a public Server Action.
- `walletActions.ts` exposes authorized wallet operations; `src/services/walletService.ts` owns internal balance mutations and transaction creation.
- `profileActions.ts` owns profile, password, and embedded-address mutations.
- `productActions.ts`, `categoryActions.ts`, `couponActions.ts`, and `ShippingMethodActions.ts` own admin catalog configuration.
- `reviewActions.ts` owns independent comment creation and rating upserts, administrator review management/replies, notifications, comment deletion, and product rating aggregation. `ProductRating` stores one current rating per user/product; `Review` stores unlimited comments.
- `emailActions.ts` contains authorized Server Action entry points; `src/services/emailService.ts` and `src/emails` own internal email delivery.
- `src/services/*` contains server-only implementation modules that must not be exposed as public Server Actions.

## Payments and Transaction Flow

```text
CheckoutPage
  → createOrder Server Action
      ├── wallet: transactionally deduct wallet + pay order + fulfill + clear cart
      └── card: create pending order → request Zarinpal payment
              → api/payment/verify callback
              → claim as verifying → transactionally finalize and fulfill
```

Wallet charging follows a separate flow through `WalletTransaction` and `api/wallet/verify`.

`runTransaction()` attempts a MongoDB transaction and has a fallback for standalone MongoDB environments. Payment callbacks use conditional updates so repeated callbacks do not repeat financial or stock operations. Payment and fulfillment rules are documented in [`BUSINESS-RULES.md`](./BUSINESS-RULES.md).

## Authentication and Authorization

- NextAuth session data is extended in `src/types/next-auth.d.ts` with the user id and role.
- `/panel` is guarded by `src/proxy.ts`; server actions still perform their own authorization checks.
- `/dashboard` is guarded by its layout rather than the proxy.
- Regular user actions use `getServerSession(authOptions)` and validate `session.user.id`.
- Never trust a user ID supplied by a Client Component when the same identity can be read from the session.
- Treat every exported function in a `"use server"` module as an externally invokable endpoint; callers must not be trusted to enforce its authentication, authorization, or input validation.
- Signup is rate-limited by client IP. Password-reset requests are limited by IP and normalized email, using Upstash Redis. Production client IP comes from `x-real-ip`; do not trust a client-supplied `x-forwarded-for` value.
- Public order tracking returns only status and status history; customer and payment details remain private.

## Error Handling and Revalidation

- Return typed action results for expected validation, authorization, and business failures.
- Preserve known authentication and domain errors when callers need to distinguish them.
- Use the type guards in `src/utils/errorHelpers.ts` for known error categories.
- Log server-side details with `console.error`, but return Persian, user-safe messages to the UI.
- Revalidate the storefront, dashboard, panel, or detail path affected by a successful mutation.

## Adding a Feature

1. Identify the surface and domain action that owns the behavior.
2. Reuse an existing template, module, element, model, validation schema, or helper where appropriate.
3. Keep reads in Server Components or Server Actions and keep API routes limited to the documented integration cases.
4. Validate all form data on the server.
5. Serialize all Mongoose data passed to Client Components.
6. Use a transaction for related writes involving money, stock, orders, or coupons.
7. Add typed action results and Persian user-facing messages.
8. Revalidate affected paths and verify with `tsc --noEmit` when the change affects TypeScript.
9. Add or update Vitest coverage in `tests/` for changed behavior. `npm test` runs the suite; `npm run build` checks the production Next.js build.

