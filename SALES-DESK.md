# RRR Engineering sales desk

## Batch 1 — sales pilot

Run npm run build -w server and npm start -w server from the repository root. The Express service serves /admin/ and /admin/api on the same origin. Include server/portal alongside dist. Use a dedicated HTTPS API origin with no untrusted scripts or user uploads. Admin responses carry noindex and no-store headers. No admin URL belongs in the public sitemap.

The server reads PORTAL_USERS as a private JSON array. Supply a unique name, role (owner or sales) and independently generated password of at least 16 characters per entry. Keep this value only in server secrets. An empty list disables login. Example shape with deliberately invalid short placeholders:

    [{"name":"manager","role":"owner","password":"REPLACE"},{"name":"rep1","role":"sales","password":"REPLACE"}]

Use stable usernames. Reassign leads before retiring an account. Sessions last eight hours and reset on restart. This pilot uses a single server instance. Before wider rollout, add managed user provisioning, MFA, shared session storage and pagination. Rotate any previously shared credentials before using customer data.

## Daily use

1. Owner opens All leads and assigns incoming website enquiries to a salesperson. Save the follow-up. Manual leads default to the signed-in user.
2. Sales opens Due today and Overdue. Refresh to pull changes. Times use the device time zone. Clear the next date when done. Record the conversation and choose the new stage.
3. Check the email and save edits. Choose New quote, enter items, tax percentage, terms and optional order reference. Enter freight and installation as separate lines. One tax rate applies to the entire quote. Use English text for the PDF.
4. Save and preview. Revise creates another numbered document. Review the recipient before confirming Email PDF. A successful send means SMTP acceptance. Check delivery logs before retrying uncertain sends. Change the lead stage separately.
5. WhatsApp opens a message draft. Use Share PDF on supported devices and confirm the intended recipient, or attach the downloaded PDF manually. Use the feedback action after service.

## Delivery and testing

EMAIL_ENABLED=true enables SMTP on port 587 with STARTTLS. Configure SMTP_HOST, SMTP_USER, SMTP_PASS and NOTIFY_EMAIL privately. Website enquiries with an email trigger an acknowledgement after saving. Staff notifications go to NOTIFY_EMAIL. Mail failures do not discard the enquiry. There is no background retry queue yet.

Run node test/portal.cjs from server after building, with disposable MongoDB at 127.0.0.1 port 27189. This uses a new test database and intercepts Nodemailer. Use a fresh client build with the intended NEXT_PUBLIC_API_URL for each environment.

## Batch 2 — product catalogue

Sign in as owner and select Products. Choose Add product or Edit. Select the correct category, enter the exact brand, and add product details. For generators choose Kirloskar, Cummins, Ashok Leyland or Crompton Greaves and a capacity between 15 and 1500 kVA. Use one Label: Value per specification line. Include any ratings to show in the specifications table. Choose a cover from up to six images. Image uploads accept JPEG, PNG or WebP up to 5 MB and 24 megapixels. Upload only trusted PDF brochures up to 5 MB.

Save draft keeps published details available while you edit. Choose Preview before publishing and check all fields, then Publish product. Archive removes a listing from the public API. Republish by editing the archived item. Existing slugs stay fixed even if names change, so no redirect is needed. No URL renaming tool is included. Website caches and sitemap refresh on requests after the five-minute revalidation period. Already cached image copies may persist.

Import CSV creates drafts only. Download the template and replace the example row. Use exact category names and built-in image paths from the catalogue. Upload custom photos through Edit after import. Keep files under 256 KB and 100 data rows. Review skipped rows in the results. Existing slugs are skipped.

Run the backend from server/ with ../client/public/images available for built-in previews. Uploaded assets live in MongoDB. Unused uploads are retained, so monitor storage. Include productfiles in backups. Keep the frontend API origin set to the intended environment at build time. The original catalogue fallback can display bundled data during an API outage.

## Batch 3 — approvals, orders and reminders

Use Pending review to inspect a PDF. Only an owner can approve or request changes. Each revision receives a new number and starts pending. The original stays in history. Previously saved quotes with no review status will also need approval. The server checks approval for integrated email and WhatsApp sends. Staff with preview access can still save a PDF using browser controls.

After the customer agrees, open the approved quote and record the purchase order number or other evidence of acceptance. This creates one order per quote, marks the lead Won and clears its follow-up. Order history records the user, date and note at each step. Progress from Confirmed to Dispatched, Delivered, then Completed. Only owners can cancel before dispatch. Check for an existing order before converting another revision.

The sales desk checks due reminders every minute while visible. For optional staff email reminders set STAFF_REMINDERS=true, supply email fields on PORTAL_USERS entries and enable SMTP. The running API checks once a minute. An owner with an email receives reminders for leads without a configured salesperson address. Closed leads are excluded. Set a different follow-up time to schedule another notification. This worker needs a continuously running API service.

### Optional WhatsApp document delivery

Keep WA_ENABLED off until business onboarding, recipient consent and a test send are complete. Configure the following only on the server:

- WA_ACCESS_TOKEN and WA_PHONE_ID for the business sender.
- WA_VERSION for a supported Graph API version including its v prefix.
- WA_QUOTE_TEMPLATE and WA_LANGUAGE matching the approved document-header template with fixed body text and no other variable fields.

Set WA_ENABLED=true to show the direct send action. Confirm the customer agreed to receive the PDF at that number. The portal uploads the document to Meta, then requests template delivery. It stores the provider message ID, user and attempt time. Accepted indicates API acceptance only. No webhook currently tracks delivery or read receipts. Check delivery means verify the attempt with the provider before taking further action. Retries are blocked to prevent duplicate messages. The WhatsApp draft link remains available without credentials.

## Batch 4 — Field service and reporting

1. Open Staff as owner to add salespeople and engineers. Disable accounts here when staff leave. Manage preconfigured accounts through server settings.
2. Once an order is delivered, open Service & AMC and schedule installation for each serial number. Enter the site and assign an engineer.
3. Engineers see their assigned equipment. Open a record to start or complete a visit and record notes. Schedule further service visits on the same record.
4. Owners can change assignments and record warranty and AMC dates under Engineer & contract. Review expired contracts and those ending within 30 days. Update the dates on renewal. These alerts stay in the portal. Customers receive no automatic renewal messages.
5. Open Reports to review lead stages, sales by current assignee and field service. Export CSV downloads all-time summaries. Order value includes tax and excludes cancellations. See Batch 6 for recorded receipts and balances.

## Batch 5 — Follow-ups and feedback

- The Next hour filter lists open leads due within 60 minutes. Refresh to recalculate the list. With staff reminders and SMTP configured, set STAFF_ADVANCE_REMINDERS=true and restart the API to also email staff once during that window. The due email remains separate.
- Open a lead and use Ask for feedback to draft a WhatsApp request. After the customer replies, use Record feedback to log the channel, comments and optional customer score. Replies are entered manually and remain internal. Low rating shows leads whose latest entry scores 1 or 2.
- Reports and CSV use current lead assignment. Win rate is won leads divided by won plus lost leads. Each lead contributes at most one rating, from its latest feedback entry. Blank metrics indicate no applicable data.

## Batch 6 — Inventory, templates and payments

Use Inventory to create an SKU with a low-stock threshold. Receive opening stock and record each issue or receipt with an order number or reason. Sales staff can read stock. Only owners can change it. Free-text quotation lines do not deduct stock automatically.

From a quotation preview, owners can save a named template. Check the items and terms for customer-specific text first. The portal excludes the customer fields and clears the order reference. Salespeople can choose a template or start blank when creating a new quote. Review prices before saving.

In Payments, owners set the balance due date and enter each receipt in rupees with a unique reference per order. Verify entries before confirming. Receipts are permanent and orders with receipts cannot be cancelled. The dashboard counts unpaid balances due today or earlier in India when refreshed. No customer reminders are sent. Sales staff see only assigned orders. Reports and CSV separate receipts and outstanding balances from booked value. Enter historical receipts before relying on balances for existing orders.

## Batch 7 — Billing documents and customer history

Open Payments and select Pro forma invoice on an active order or View receipt beside a recorded payment. Preview and download the PDF before sharing. The invoice shows the full order value and order confirmation date. Use Payments for the remaining balance. Issue any required tax invoice separately. Receipts use the recording date and cover one entry each.

New quotations retain the customer name, city and phone for document generation. Older orders use current lead details. Verify those details before sharing. PDFs are generated on demand using the current company branding.

Open Customer history from a lead to review accessible enquiries with that exact phone number, including notes, quotes, order stages, feedback and payments. Check names when numbers are shared.

Reports compares uncancelled bookings by confirmation month and payments by recording month for six calendar months in India, including the partial current month.

## Batch 8 — Owner finance tools

Open Payments → GST draft on a non-cancelled order. Confirm buyer details, addresses, place of supply (two-digit state code and name), HSN/SAC and unit codes. Enter GSTIN for registered customers. Review the downloaded draft with accounts. It assumes ordinary domestic forward-charge sales from Uttar Pradesh at one rate. It uses the place of supply code for the tax split. It does not verify registrations, issue numbered invoices, register an IRN or sign documents.

Open Reports → Expenses & profit to record permanent expenses with unique references. Enter costs excluding recoverable GST. Estimated profit is all non-cancelled orders before tax less all recorded expenses. This includes open orders and does not adjust costs on cancellation. It is a management estimate.

With SMTP and owner email addresses configured, enable OWNER_DAILY_REPORT=true on the server and restart. Every five minutes from 6 PM to midnight India time, the running API checks for an unclaimed daily report per owner. Each report contains cumulative totals. There is no missed-day backfill. Check the OwnerDigest record and mail provider if delivery is uncertain. A claimed report is never retried automatically.

## Batch 9 — Owner dashboard and operations

Open Dashboard from Team enquiries. Refresh to recalculate notifications. These are live conditions rather than an inbox. Review assigned work, renewals, stock, payments, quotations and low ratings. Activity log shows the latest 100 authenticated write requests and successful sign-ins from this release onward. It records response status, staff name, area, operation and available record ID. Entries are written asynchronously and can be missing after a database failure. This is an operational log, not a tamper-proof audit trail. Set a retention policy before launch.

### Backup and recovery drill

Use a trusted maintenance machine with MongoDB Database Tools installed and encrypted temporary storage. Set MONGODB_URI with an explicit database name and supply BACKUP_KEY_HEX via a secret manager as 32 random bytes encoded in 64 hex characters. Store the key separately. Losing it makes the archive unrecoverable. Never send the key to the browser.

Run from the repository root with a fresh output filename outside the project.

```sh
npm run backup -w server -- /secure/backups/rrr-YYYY-MM-DD.rrrbackup
RESTORE_LOCAL_PORT=27017 npm run verify-backup -w server -- /secure/backups/rrr-YYYY-MM-DD.rrrbackup
```

Backup uses mongodump and AES-256-GCM. It temporarily writes the URI and a compressed plaintext archive inside a private temporary directory. Protect the host and check for leftovers after interruptions. Pause writes during the dump for consistency. Verification authenticates the archive and restores to a random rrr_verify_ database on an isolated, loopback-only MongoDB instance. Compare record counts, indexes and sampled orders and PDFs before approving recovery. Securely retire the test database after the drill. Never point the live service at the verification database by default.

### Launch checklist

- Set up a scheduled backup job with protected offsite storage, failure alerts and retention. The commands above run only on demand. Back up deployment settings and secrets separately.
- Configure the health probe at /readyz. It returns 503 if the MongoDB connection is down after startup.
- Replace demo credentials and rotate exposed database credentials. Set production HTTPS, trusted proxy count, allowed origins and private mail settings.
- Use a single API instance until in-memory login sessions and rate limits are shared. Restarting currently signs users out.
- Test real provider delivery with approved test recipients before enabling reminders or customer messaging.

## Batch 10 — Navigation and release checks

Owners can switch sections in the sticky workspace header. At 1100 pixels and below, open Menu and choose a section. Escape closes the menu. The dialog heading and Close control remain visible on long forms.

1. From the repository root, run npm run build and npm run lint. Inspect build output for failed API requests even when the command succeeds. Verify that NEXT_PUBLIC_API_URL points to the intended API before building on Vercel. Confirm the generated catalogue and sitemap match published products.
2. Set production variables using deploy/render.env.example as a template. Keep PORTAL_USERS and all credentials in server secrets. In the built Render environment run npm run preflight -w server before npm start -w server. Preflight reads exported environment variables only. It checks local files and settings without testing live credentials, networking or provider delivery.
3. Test /readyz and /admin/ on the API origin. For local regression tests, export PORTAL_TEST_PORT, PORTAL_TEST_OWNER and PORTAL_TEST_PASSWORD for a dedicated test owner and run npm run test:screens -w server with Chrome installed. This opens the local portal, checks navigation, forms and overflow at four widths, and signs out. It does not submit product or customer changes.
4. Run the mock workflow with node test/portal.cjs from server after building, using an isolated test MongoDB on loopback port 27189. Keep customer delivery disabled until approved test sends have been verified.

## Batch 11 — Release verification

Run the workspace build with NEXT_PUBLIC_API_URL set to the intended API base including /api/v1. After a successful build, run `node server/test/release.cjs` from the root with the same exported variable and NEXT_PUBLIC_SITE_URL. It checks API readiness and compares the locally generated sitemap with published product and service URLs. It expects a populated catalogue. This checks the local build only. Never publish artifacts built against loopback.

Run the sales desk at the API origin under /admin/. Requests marked cross-site or same-site by browsers are refused by the admin API. Keep a dedicated HTTPS origin. Production rejects passwords starting with the local demo prefix and duplicate configured names irrespective of case. Run preflight before launch, rotate any credentials previously shared and use separate databases for tests and production.

Release rollback preparation includes recording both currently deployed revisions and verifying a current database backup. After release, check the public sitemap, login, enquiry capture and an approved test quotation before enabling outbound reminders. If checks fail, disable outbound jobs and revert the affected service to the recorded revision. Preserve new enquiries and payments when planning any data recovery.

## Quotation formats

Open a lead, check the phone and email, save any edits and choose New quote. Select a bill of materials, ATS panel, AVM pads, genset installation, Cummins or Kirloskar proposal, or a saved template. Replace starter descriptions as needed, remove unwanted lines and enter current prices. Check the default GST rate. Freight notes are informational. Enter chargeable freight as a line item when it should be included in the GST calculation. Use English text.

The optional bank section uses the server secret QUOTE_BANK_DETAILS (multiline text) or the ignored local server/.env.quotation-bank file. Confirm the payment instructions before including them. Bank details are embedded in saved PDFs. The preview does not send the file. Saved templates reset recipient fields, date, reference and bank selection. Check all free text before sharing a template.

Run node test/offers.cjs from server after the backend build to verify layout types and totals.
