# Briefing Analyst

Briefing Analyst is a Next.js application that turns a country briefing into a short, structured set of policy priorities and Markdown recommendations. It uses an OpenAI-compatible workflow and streams progress and generated text to the browser with Server-Sent Events (SSE).

## Features

- Analyze a briefing of at least 10 words and up to 20,000 characters.
- Review, edit, reorder, remove, or add the proposed priorities.
- Generate recommendations for each approved priority.
- Stream analysis progress and recommendation output.
- Regenerate output, stop an active run, copy the result, or ask follow-up questions.
- Use a fictional built-in example or provide a briefing of your own.

## Tech stack

- Next.js 16 App Router with React 19
- TypeScript
- Tailwind CSS 4 and Turbopack
- OpenAI Node SDK
- Zod request and event schemas
- Vitest and Testing Library

## Primitives

- Main UI: `src/components/wizard/Wizard.tsx`
- Analysis API: `POST /api/analyze`
- Generation API: `POST /api/generate`
- Example briefing: `src/data/example-briefing.ts`
- Reference notes: `src/data/reference-notes.md`
- Environment configuration: `src/lib/llm/config.ts`

## Prerequisites

- Node.js 20.9 or newer
- pnpm 12 (declared in `package.json`)
- An OpenAI API key

Enable the package-manager version declared by the project:

```powershell
corepack enable
corepack prepare pnpm@12.18.0 --activate
```

## Installation

Clone the repository, enter the project directory, and install dependencies:

```powershell
git clone <repository-url>
cd briefing-app
pnpm install
```

## Environment configuration

Create a local `.env` file from the committed example:

```powershell
Copy-Item .env.example .env
```

Then replace the placeholder values in `.env`:

```dotenv
OPENAI_API_KEY=your-openai-api-key
OPENAI_MODEL=gpt-4.1-mini
```

| Variable | Required | Description |
| --- | --- | --- |
| `OPENAI_API_KEY` | Yes | API key used by the server-side OpenAI client. It is never read by browser code. |
| `OPENAI_MODEL` | No | Model used for analysis and generation. Defaults to `gpt-4.1-mini`. |

Restart the development server after changing environment variables.

> **Security:** Never commit real API keys. `.env` and other `.env*` files are ignored by Git; keep `.env.example` free of credentials. If an API key has been exposed, revoke and replace it in the provider account.

## Run locally

Start the Next.js development server:

```powershell
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The server restarts automatically when source files change.

To create and run a production build:

```powershell
pnpm build
pnpm start
```

## Using the application

1. Open the app and enter at least 10 words in **Country briefing**.
2. Optionally select **Load example** to populate the built-in fictional Solana briefing.
3. Select **Analyze briefing**.
4. Review the proposed priorities. Edit text, reorder items, remove items, or add a new priority.
5. Select **Generate recommendations**.
6. Copy or stop the streamed result as needed.
7. After generation completes, enter a follow-up question to keep the same briefing and approved priorities as context.

Select **Start over** at any time to clear the briefing and reset the run.

The application sends only the briefing and approved priorities to the AI workflow. Reference notes under `src/data/reference-notes.md` are loaded for analysis context.

## API endpoints

The UI uses these server endpoints with SSE responses:

### `POST /api/analyze`

Analyzes a briefing and proposes priorities.

```json
{
  "runId": "unique-run-id",
  "briefing": "Solana is a fictional coastal region..."
}
```

### `POST /api/generate`

Streams recommendations for an approved priority list and supports follow-up history.

```json
{
  "runId": "unique-run-id",
  "briefing": "Solana is a fictional coastal region...",
  "priorities": [
    {
      "id": "p1",
      "text": "Launch small youth apprenticeship pilots"
    }
  ],
  "messages": [
    {
      "role": "user",
      "content": "Generate recommendations based on the approved priorities."
    }
  ]
}
```

Both endpoints return streamed run events such as `step.started`, `step.completed`, `priorities.proposed`, `response.delta`, `run.completed`, and `run.failed`.

## Available scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm build` | Create a production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | Run ESLint |
| `pnpm test` | Run the Vitest suite once |

## Verification

Run the focused project checks before submitting changes:

```powershell
pnpm lint
pnpm test
pnpm build
```
