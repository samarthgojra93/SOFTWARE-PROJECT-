# MessMacros

MessMacros is a Node.js and MongoDB application for hostel mess nutrition
analysis. The API supports account authentication, meal-chart extraction,
food tracking, daily and weekly nutrition analysis, and optional AI-assisted
chart parsing and explanations.

## Project structure

```text
software project/
├── server/          Express API, MongoDB models, nutrition services, and tests
├── client/         Client source scaffold
└── package-lock.json
```

The server is currently the runnable application. The `client/` directory is
present as a source scaffold and does not currently include a package manifest
or runnable frontend entry point.

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally or a MongoDB Atlas connection
- Optional: Google Gemini API key
- Optional: USDA FoodData Central API key

## Server setup

1. Install server dependencies:

   ```powers
   cd server
   npm install
   ```

2. Create the environment file:

   ```powers
   Copy-Item .env.example .env
   ```

3. Update `.env` for your environment. At minimum, set `MONGODB_URI` and
   `JWT_SECRET`:

   ```dotenv
   MONGODB_URI=mongodb://localhost:27017/messmacros
   PORT=4000
   NODE_ENV=development
   JWT_SECRET=use-a-long-random-secret
   JWT_EXPIRES_IN=7d
   COOKIE_NAME=mm_token
   COOKIE_SECURE=auto
   CLIENT_ORIGIN=http://localhost:5173
   ```

4. Start MongoDB, then run the API:

   ```powers
   npm run dev
   ```

   The API listens at `http://localhost:4000` by default.

## Verification

Check the API health endpoint:

```powers
Invoke-RestMethod http://localhost:4000/api/health
```

Run the server tests:

```powers
npm test
```

## Server scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with Node.js watch mode |
| `npm start` | Start the API |
| `npm test` | Run the Vitest test suite once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run seed` | Attempt to seed the food catalog |

The seed script currently expects `src/data/indianFoods.js`, a generated dataset
file that is not included in this workspace.

## Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `MONGODB_URI` | MongoDB connection string | Required |
| `PORT` | API port | `4000` |
| `NODE_ENV` | Runtime environment | `development` |
| `JWT_SECRET` | JWT signing secret | Required |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `COOKIE_NAME` | Authentication cookie name | `mm_token` |
| `COOKIE_SECURE` | Cookie Secure setting | `auto` |
| `CLIENT_ORIGIN` | Allowed CORS origin | `http://localhost:5173` |
| `GEMINI_API_KEY` | Gemini chart extraction and explanations | Optional |
| `GEMINI_MODEL` | Gemini model name | `gemini-2.5-flash` |
| `USDA_API_KEY` | USDA FoodData Central lookup | Optional |
| `MAX_FILE_MB` | Maximum upload size | `10` |
| `RATE_LIMIT_WINDOW_MS` | Authentication/upload rate-limit window | `900000` |
| `RATE_LIMIT_MAX` | General request limit | `100` |
| `UPLOAD_RATE_LIMIT_MAX` | Upload request limit | `20` |

## API overview

All routes except health and authentication require a valid JWT in the
`mm_token` HTTP-only cookie.

| Area | Endpoints |
| --- | --- |
| Health | `GET /api/health` |
| Authentication | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me` |
| Profile | `/api/profile` |
| Meal charts | `/api/charts` |
| Foods | `/api/foods` |
| Nutrition analysis | `/api/analysis/daily`, `/api/analysis/weekly`, `/api/analysis/history`, `/api/analysis/gaps`, `/api/analysis/explain` |
| Extras | `/api/extras` |
| Training | `/api/training` |

## Optional integrations

### Gemini

Set `GEMINI_API_KEY` to enable image/PDF meal-chart extraction and
consent-based AI explanations. Text and CSV chart extraction can work without
Gemini.

### USDA FoodData Central

Set `USDA_API_KEY` to enable lookup support for foods that are not already in
the local catalog.

## Development notes

- Authentication uses HTTP-only cookies and JWTs.
- CORS is restricted to `CLIENT_ORIGIN` when configured.
- Uploaded files are limited by `MAX_FILE_MB`.
- AI explanations are generated only after the user grants AI explanation
  consent.
