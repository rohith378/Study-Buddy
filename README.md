# Study Buddy

Study Buddy turns pasted text and text PDFs into study sets with summaries, quizzes and flashcards. Exam Prep creates 2, 5 and 10 mark answers for export. The dashboard uses recorded study activity.

## Start on Windows

Use Node.js 22.22+ or 24 with npm, and a running local MongoDB instance or a MongoDB Atlas database. Open the extracted Study-Buddy folder in VS Code. Run this once from its terminal.

```powershell
node setup.cjs
```

The helper runs npm ci for both folders and creates missing .env files. It generates a random local JWT secret and preserves existing settings. Never commit .env files. If you already have a deployed project, keep the current server secrets, including JWT_SECRET, to preserve existing sessions.

Open backend/.env. Set MONGO_URI and GROQ_API_KEY. The default MongoDB address expects a running local database. For optional reminders, add RESEND_API_KEY and EMAIL_FROM using a verified sender. Leave FRONTEND_URL as http://localhost:3000 for local development.

Start the API in terminal 1 at the project root.

```powershell
npm --prefix backend start
```

Start the site in terminal 2 at the project root.

```powershell
npm --prefix frontend run dev
```

Open http://localhost:3000 and create a test account. Check http://localhost:5000/api/health if the app cannot connect. To run the separate checks, use the following commands.

```powershell
npm --prefix backend test
npm --prefix frontend run build
```

## Configuration

| Where | Name | Value |
| --- | --- | --- |
| Backend | MONGO_URI | Required MongoDB connection URI. Use a test database first. |
| Backend | JWT_SECRET | Required private random secret shared across API instances. |
| Backend | FRONTEND_URL | Exact site origin without a trailing slash. Used for CORS and email links. |
| Backend | GROQ_API_KEY | Required for AI generation, Exam Prep and chat. |
| Backend | GROQ_MODEL | Optional model override. Select a model supporting JSON object responses. |
| Backend | RESEND_API_KEY and EMAIL_FROM | Both required for email, along with FRONTEND_URL. |
| Backend | PORT | Defaults to 5000. |
| Backend | TRUST_PROXY_HOPS | Set only when the actual reverse proxy chain is known. Defaults to no trusted proxies. |
| Frontend | VITE_API_URL | Local default /api. On Vercel use the public API origin followed by /api. |

## Deploy the revised code

1. Keep a backup of your current source, database and environment configuration. Commit the extracted folder contents to the repository with frontend, backend and render.yaml at the root.
2. Render can use the supplied blueprint. For an existing service with the repository root selected, use build command cd backend && npm ci and start command cd backend && node server.js. With backend selected as root, omit cd backend &&. Configure the server variables above. The old Gmail variables EMAIL_USER and EMAIL_PASS are unused.
3. Set the Vercel root to frontend, build with npm run build, and use dist as output. Set VITE_API_URL to a value like https://your-service.onrender.com/api and rebuild. Keep API keys exclusively on the backend.
4. Set FRONTEND_URL on the backend to your exact deployed frontend origin, then restart it. Check /api/health and test registration with a separate account.
5. For delivery on schedule, run the backend continuously. A sleeping or stopped service delays scheduled work. Users with old reminder preferences must enable and save the schedule again. No database reset is required.

## Features and limits

- Upload notes or question banks as selectable-text PDFs up to 20 MB. Scanned images require OCR outside this app. PDF processing and fonts are bundled locally. Generated exports use standard PDF fonts and are best suited to English.
- Text is limited to 96,000 characters per request. Longer inputs are rejected with guidance. Text is split into sections of up to 6,000 characters and sent sequentially to Groq. Multiple requests consume more quota. Questions spanning section boundaries may need manual review. Dense question banks may exceed model output limits or hosting timeouts. Split these by unit. Confirm AI answers against your source material.
- Notes and generated sets are stored in MongoDB. Exam Prep answers and chat are temporary. Export answers before leaving. Chat uses highlights from the five most recent topics and recent messages. Use only material you are comfortable submitting to your configured AI provider.
- A completed quiz records one attempt, including zero scores. The quiz average is the mean of retained attempt percentages. Got it saves mastery and Still learning clears it. Each topic retains 100 attempts and 365 review events. Study streaks use the browser's local dates. Deleting a topic removes its progress.
- Reminders send topic titles and counts to the saved address. Check the address before enabling. Time defaults to 18:00 Asia/Kolkata. The first delivery is at the next selected local time. Subsequent deliveries repeat daily, weekly, monthly or at a custom day interval. The scheduler checks every minute, claims due records, and skips missed repeats after a successful catch-up. Disable reminders and save to stop delivery.
- For public enrollment, add recipient ownership verification, account recovery, and centralized rate limiting across replicas. Current request limits are in memory per API instance. Review your provider quotas before offering access widely.

## Verify before going live

Use a test database and addresses you control. Try a pasted note and a text PDF with a distinctive last paragraph. Check that both can generate sets. Test search with C++, submit a quiz, mark a card and reload. Confirm Progress reflects the activity. Export all three exam formats. Verify the deployed mail link and an actual scheduled delivery. Test a second account for isolation. Check the phone layout.

The included tests run without contacting external providers. The handover checks used local Chromium and test substitutes for MongoDB, Groq and Resend. Real service access, production hosting and actual delivery require your environment settings.
