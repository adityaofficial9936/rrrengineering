<img src="client/public/images/rrr-logo.png" width="144" alt="RRR Engineering" />

# RRR Engineering Pvt. Ltd.

Phase one comprises a Next.js 15 App Router site and an Express 5 API, both written in strict TypeScript. The repository uses npm workspaces. Run commands from the repository root with Node 22.16 or newer in the 22.x series.

## Development

Install dependencies and prepare the environment on a fresh checkout.

```sh
npm ci
cp client/.env.example client/.env.local
cp server/.env.example server/.env
```

Start a local MongoDB instance or set MONGODB_URI to a MongoDB Atlas database URI with an explicit database name. Use a dedicated database user with read/write access to that database. Keep secrets in the server environment. The public URL variables are embedded in the client at build time. Match CLIENT_URL to the exact frontend origin, including the port. Multiple origins can be comma-separated with no spaces.

```sh
npm run seed -w server
npm run dev -w server
```

In another terminal run `npm run dev -w client`. The application defaults to [port 3077](http://localhost:3077) for Next and [port 5051](http://localhost:5051/api/v1/health) for Express. The example files may override the API port. Keep PORT and NEXT_PUBLIC_API_URL aligned. Restart after environment changes.

The local verification environment in this workspace uses 127.0.0.1 on ports 3077, 5051 and 27381. Test records live in a temporary database. To restart that database on this Mac while the directory still exists, run the following in its own terminal.

```sh
mongod --dbpath /tmp/ptmongo --port 27381 --bind_ip 127.0.0.1 --nounixsocket
```

Use persistent storage or Atlas for real enquiries. Stop any running preview before building or starting another Next process on the same port.

## Data and configuration

- Edit client/src/config/site.ts for identity, navigation, email, address and opening hours. Keep the phone and WhatsApp overrides in sync across the client and server environments. The client uses this configuration directly. The public settings collection is seeded from it for a future admin integration.
- client/src/data/catalog.json supplies both the initial seed and the offline catalogue. The seed only inserts missing slugs. To change existing records, update the relevant MongoDB collection and the fallback copy. Server-rendered reads use a five-minute revalidation interval. An empty API collection stays empty.
- Product order controls popularity. The catalogue loads the active records in batches of 100 for browser filtering. As the catalogue grows, move search and pagination to the existing filtered endpoint.
- Static SVG illustrations live under client/public/images. The hero embeds the trusted local generator.svg markup. Keep that file developer-controlled. For new photos use licensed local WebP or AVIF assets under 200 KB with UI overlays and borders removed. Update images arrays. The first image is the cover.
- The form requires a name, valid Indian mobile number, city and interest. It shows success only after the API confirms persistence. WhatsApp handoff opens a composed message for the visitor to send. It does not create an enquiry record. The popup stores session and dismissal state in the visitor's browser.
- Set EMAIL_ENABLED=true and configure SMTP_HOST, SMTP_USER, SMTP_PASS and NOTIFY_EMAIL to enable submission notifications over STARTTLS on port 587. Email failures do not invalidate saved leads.
- Analytics events are pushed to dataLayer and forwarded to an existing fbq function. No analytics scripts are installed. NEXT_PUBLIC_GA_ID is reserved for integration after consent requirements are reviewed.

## API

All routes use /api/v1. Responses include success, data, message and optional meta.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | /health | API availability |
| GET | /products | Filter by category, brand, type, phase, q, minKva, maxKva, sort, page and limit |
| GET | /products/:slug | Product with related products |
| GET | /services and /services/:slug | Service list and detail |
| GET | /categories, /projects, /testimonials, /settings | Public content |
| POST | /enquiries | Validated lead, limited to six requests per IP per 15 minutes |

The client and server share the Zod schema in client/src/lib/schema.ts. There is no public lead read endpoint. In phase two mount admin routes separately after JWT verification and role checks. Add a user model with roles, populate createdBy and updatedBy from authenticated users, and protect access to customer contact details. All models already support timestamps, order and isActive. The current rate limiter is process-local. Use a shared store before scaling to multiple API replicas.

## Verification

```sh
npm run lint
npm run build
npm start -w server
# Separate terminal
npm start -w client
```

With the preview running, use `npm run qa` with Chrome installed, or set CHROME_PATH to a compatible Chromium executable. TEST_URL defaults to http://127.0.0.1:3077. The script checks sitemap routes, layout widths, navigation, search, modal access and the popup using an accelerated session timestamp. TEST_LOCAL_FORM=1 also writes a synthetic lead on the loopback preview. Only enable that against an isolated database with email disabled. The script saves home screenshots under /tmp. Run `node api-test.mjs` for local seed and validation checks on port 5051.

## Deployment

1. Create an Atlas database and restrict network access to the API's egress addresses. Set MONGODB_URI in the backend deployment environment. Configure backups and retention for enquiry data.
2. On Render or Railway use the repository root, install with `npm ci --include=dev`, build with `npm run build -w server` and start with `npm start -w server`. Leave HOST unset and use the platform PORT. Set CLIENT_URL to the HTTPS frontend origin. Set PROXY_HOPS only after confirming the trusted proxy topology with your host. Run `npm run seed -w server` once against the intended database after reviewing all sample records. Check /api/v1/health.
3. On Vercel select the client directory and Next.js preset. Include files outside the root directory for the workspace dependencies. Use the root lockfile. Set NEXT_PUBLIC_SITE_URL to the public HTTPS origin without a trailing slash and NEXT_PUBLIC_API_URL to the HTTPS API ending in /api/v1. Configure both contact overrides before building.
4. Check the production sitemap, canonical URLs, phone links, WhatsApp recipient, a test lead in Atlas and optional mail delivery. Repeat mobile Lighthouse on the public origin.

## Owner review before launch

Confirm the legal and display names, logo, director's note, WhatsApp recipient, hours, service area, map pin, brand supply claims, generator rental and exchange. The defaults are RRR Engineering Pvt. Ltd. and 9811940703. No authorized-dealer status is claimed. Replace sample testimonials, project scenarios, illustrations and provisional product specifications with approved material. Update the sample labels at the same time. Verify certifications before publishing any credential claims. The sizing widget is indicative and requires an engineering survey.

## Reference photography

The 15 supplied equipment images are cropped WebP files in client/public/images. The photos.json manifest stores descriptive alt text, blur placeholders and the studio or site presentation choice. The catalogue references them by URL. The work scenarios remain illustrative. These images do not verify exact ratings, dealer status, ownership or project history. Confirm publication rights or replace with approved photography before public launch. Gas generators, transformers and GI chemical earthing retain illustrations.
# rrrengineering

### Deployment environment files

Configure the frontend in Vercel and the API in Render. Match NEXT_PUBLIC_SITE_URL and CLIENT_URL to the assigned frontend origin with no trailing slash. Set NEXT_PUBLIC_API_URL to the assigned backend origin followed by /api/v1. Rebuild the frontend after editing public values.

Set MONGODB_URI privately on Render before starting the service or seeding. Leave JWT_SECRET and PROXY_HOPS empty until needed. Notifications are disabled by default. Set the SMTP fields privately before enabling email. Optional public overrides include NEXT_PUBLIC_OFFICE_PHONE, NEXT_PUBLIC_SECONDARY_PHONE, NEXT_PUBLIC_ADDITIONAL_PHONE and NEXT_PUBLIC_CONTACT_EMAIL. Set the same values on Render when seeding the initial settings record. Keep private credentials out of examples and all NEXT_PUBLIC_ variables.
