# Gyrolite local development

Run these commands from `Gyrolite/3dCommerce`. Node 22.22 and npm 10.9 were used for the Windows checks. Keep the customer origin at http://127.0.0.1:3000 so the original browser can find saved artwork. The guest studio and local gallery work independently of the commerce backend. The gallery's **Download local backup** action exports the stored archive verbatim. Original uploads made with this version also live in IndexedDB in that browser.

## Start the two apps and backend

Start Docker Desktop with Linux containers enabled. Verify the Server section appears in `docker version`. Then run:

```powershell
npm ci
npx supabase start
npm run setup:local
docker compose --env-file infra/.env.local -f infra/compose.yml up -d --wait
npm run db:migrate
npm run db:seed:test
npm run dev
```

Local setup reads the active CLI configuration, creates separate app environment files and generates disposable S3 credentials. It preserves existing configuration files. The runner reuses customer and admin dev servers from this checkout on ports 3000 and 3001 and starts either app if its port is free. It reports a conflict for an unrelated listener. Before local backend setup, the runner serves the two frontends and prints a frontend-only notice. With the backend configured it also starts Edge Functions and the worker. Ctrl+C stops processes started by that invocation. On Windows the worker uses installed Microsoft Edge. On other systems run `npx playwright install chromium` before starting the worker.

| Service | Local address or command |
|---|---|
| Customer | http://127.0.0.1:3000 | `npm run dev:customer` |
| Administrator | http://127.0.0.1:3001 | `npm run dev:admin` |
| Auth, Data API and functions | http://127.0.0.1:54321 | `npm run dev:functions` |
| Studio / local email inbox | http://127.0.0.1:54323 / http://127.0.0.1:54324 |
| Private file store | http://127.0.0.1:9000 |
| Artwork, invoices and local notification sink | `npm run dev:worker` |

For independent editor development run `npm run dev:customer` on its own.

## Accounts and checkout

Register a disposable customer at `/account` and open its verification message in the local inbox. Create a separate verified Auth user for the administrator. Copy that user's UUID from local Studio and run:

```powershell
$env:GYROLITE_ADMIN_ID = '<verified local admin UUID>'
npm run admin:bootstrap
```

Sign in at port 3001 and enroll an authenticator. The customer and admin apps use separate session cookies. A database-maintained singleton and an AAL2 session gate privileged operations.

In the studio choose an approved swatch and a size, add front/back text using **Geist** for the printable fixture, and save. Select **+ Cart**, or choose a saved draft in the account page and copy it into the cart. Legacy images that only have a browser derivative require a fresh original upload. Keep the tab open during file validation. The local print worker accepts PNG, JPEG and WebP originals and uses the same pinned Latin font files as the editor. All previous editor font choices remain available for designing.

Use delivery zone `LOCAL`. Review the quote and place the order. The local payment controls simulate failure or capture. Customer actions cannot write payment state directly. The backend checks the order, fixture flag and environment before finalizing. The worker creates private files. Open **Available files** in the admin order, then supply the courier, tracking number and HTTPS URL. The customer page refreshes while visible. Automatic messages are recorded in the database's local notification sink.

## Verification and recovery

```powershell
npm run lint
npm run typecheck
npm test
npm run test:e2e
npm run build
```

On a fresh disposable stack, run `npm run fixtures:browser` then `npm run test:stack` to create scoped test accounts and execute the purchase scenario. This bootstrap preserves an existing singleton administrator and stops if a different admin is already present.

Run `npm run test:coupon-race` to exercise contention for the last coupon with independent PostgreSQL sessions. The command requires the disposable local DB.

The browser suite creates isolated browser contexts. To enable the purchase scenario, start the complete stack, use a disposable customer with an empty cart and an enrolled test administrator, and inject `TEST_CUSTOMER_EMAIL`, `TEST_CUSTOMER_PASSWORD`, `TEST_ADMIN_EMAIL`, `TEST_ADMIN_PASSWORD` and `TEST_ADMIN_TOTP` through your local secret store. Set `GYROLITE_STACK_TEST=1` and run `npm run test:e2e`. The scenario leaves its purchased order in the disposable database for inspection. With that flag absent, Playwright skips the purchase scenario explicitly.

Run `npm run db:types` against the running stack to update database types. Recover interrupted services by restarting the worker and functions. Expired leases let another worker retry. Inspect `private.jobs` in local Studio for exhausted retries. To requeue a specific failed job after correcting its cause, run the following with the observed job ID in the disposable database:

```sql
update private.jobs set state='queued', attempts=0, lease_until=null
where id = <job_id> and state='failed';
```

Stop the runner with Ctrl+C. Shut down persistent local services using `docker compose --env-file infra/.env.local -f infra/compose.yml stop` and `npx supabase stop`. Restart the services using the startup sequence. Preserve the Postgres data volume and the object storage volume together. For a restore drill, restore the database and objects into a separate local environment and run `node --env-file=workers/artwork/.env.local scripts/verify-backup.mjs` against it. The checker verifies every saved checksum. A checker invocation against an empty database does not demonstrate recovery of a purchase.

## Staging handover

Use independently configured customer and admin deployments rooted at this workspace with build commands `npm run build -w tshirt-designer` and `npm run build -w gyrolite-admin`. The packages share TypeScript source. Include the workspace and lockfile in both deployment contexts. Configure the app URL, publishable key, redirect allowlist and seller contact before publishing.

For an authorized staging project, review migrations before running `npx supabase link --project-ref <staging-ref>` and `npx supabase db push`. Deploy each named function using `npx supabase functions deploy <function-name> --project-ref <staging-ref>`. The functions are `customer-api`, `admin-api`, `asset-access` and `payment-webhook`. Keep the external webhook's JWT configuration in the committed TOML. Configure the exact regional Wasabi endpoint and short-lived signed downloads. Supply the test gateway secrets through the backend secret manager. The adapter accepts a Razorpay test key. The fixture worker is restricted to loopback database and S3 endpoints.

For rollback, redeploy the previously compatible frontend and Edge Function versions. Recover incompatible database or object changes into an isolated environment from a matched backup before cutting over. Production pricing, printer calibration, live communications, monitoring and a tested restore are outstanding release gates.
