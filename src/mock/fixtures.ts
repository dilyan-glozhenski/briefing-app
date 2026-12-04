import type {
  AnalysisStep,
  ChatMessage,
  Phase,
  Priority,
  RunError,
  RunStatus,
} from "@/lib/contract/types";

export const SAMPLE_BRIEFING = "Solana is a fictional coastal region with high youth unemployment, unreliable transport between rural communities and urban markets, and increasing seasonal flooding. Local authorities have limited funding and need three practical priorities for the next two years."
export const SAMPLE_PRIORITIES: Priority[] = [
  { id: "p1", text: "Stabilise the debt servicing outlook" },
  { id: "p2", text: "Strengthen border security coordination" },
  { id: "p3", text: "Support dialogue on electoral reform" },
  { id: "p4", text: "Protect trade corridor continuity" },
];

export const SAMPLE_MARKDOWN = `## Recommendations

Priority focus is on fiscal stability and border security, with electoral reform as a supporting track.

### 1. Stabilise the debt servicing outlook

- **Action:** brief decision-makers on repayment pressure and options.
- **Assumption:** the briefing's cost-of-living concerns persist.

### 2. Strengthen border security coordination

- **Action:** propose a joint review of northern border reporting.
- **Risk:** reporting gaps may delay response.

### 3. Support dialogue on electoral reform

| Step | Owner | Timing |
| --- | --- | --- |
| Convene stakeholders | Political team | Next month |
| Draft options paper | Analysts | Two months |

### Next steps

1. Confirm priorities with the desk lead.
2. Share a one-page summary.
3. Revisit after the parliamentary session.

\`\`\`
Open question: which reference notes need updating?
\`\`\`
`;

export const SAMPLE_FOLLOWUP_ANSWER =
  "Main risks: debt costs rising faster than revenue, reporting gaps at the border, and delays in the electoral timetable.";

// History shown above the active answer: the first answer, then the user's follow-up question.
export const SAMPLE_MESSAGES: ChatMessage[] = [
  { role: "assistant", content: SAMPLE_MARKDOWN },
  { role: "user", content: "Add risks for each priority." },
];

const ANALYSIS_RUNNING: AnalysisStep[] = [
  { id: "analyze", label: "Analyzing briefing", status: "done", summary: "Country and three main themes identified." },
  { id: "references", label: "Checking reference notes", status: "running" },
];

const ANALYSIS_DONE: AnalysisStep[] = [
  { id: "analyze", label: "Analyzing briefing", status: "done", summary: "Country and three main themes identified." },
  { id: "references", label: "Checking reference notes", status: "done", summary: "Matched 3 reference notes." },
];

// Scenarios -------------------------------------------------------------------

export type ViewState = {
  phase: Phase;
  briefing: string;
  analysisSteps: AnalysisStep[];
  analysisStatus: RunStatus;
  priorities: Priority[];
  text: string;
  runStatus: RunStatus;
  messages: ChatMessage[];
  error: RunError | null;
};

const base: ViewState = {
  phase: "briefing",
  briefing: "",
  analysisSteps: [],
  analysisStatus: "idle",
  priorities: [],
  text: "",
  runStatus: "idle",
  messages: [],
  error: null,
};

const retryable = (message: string): RunError => ({ code: "overloaded", message, retryable: true });

export const SCENARIOS = {
  "briefing-empty": { ...base },
  "briefing-filled": { ...base, briefing: SAMPLE_BRIEFING },
  analyzing: {
    ...base, phase: "analyzing", briefing: SAMPLE_BRIEFING,
    analysisSteps: ANALYSIS_RUNNING, analysisStatus: "running",
  },
  "analysis-failed": {
    ...base, phase: "briefing", briefing: SAMPLE_BRIEFING,
    analysisSteps: ANALYSIS_RUNNING, analysisStatus: "failed",
    error: retryable("The analysis service is busy. Please try again."),
  },
  reviewing: {
    ...base, phase: "reviewing", briefing: SAMPLE_BRIEFING,
    analysisSteps: ANALYSIS_DONE, analysisStatus: "completed",
    priorities: SAMPLE_PRIORITIES,
  },
  "generating-waiting": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "running", text: "",
  },
  "generating-streaming": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "running",
    text: SAMPLE_MARKDOWN.slice(0, 520),
  },
  completed: {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "completed", text: SAMPLE_MARKDOWN,
  },
  "completed-with-followups": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "completed", text: SAMPLE_FOLLOWUP_ANSWER,
    messages: SAMPLE_MESSAGES,
  },
  "followup-streaming": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "running",
    text: SAMPLE_FOLLOWUP_ANSWER.slice(0, 60),
    messages: SAMPLE_MESSAGES,
  },
  "generation-failed": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "failed",
    text: SAMPLE_MARKDOWN.slice(0, 520),
    error: retryable("The model is overloaded. Your partial answer is kept below."),
  },
  "generation-interrupted": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "interrupted",
    text: SAMPLE_MARKDOWN.slice(0, 520),
    error: { code: "interrupted", message: "The connection was interrupted.", retryable: true },
  },
  "generation-stopped": {
    ...base, phase: "generating", briefing: SAMPLE_BRIEFING,
    priorities: SAMPLE_PRIORITIES, runStatus: "stopped",
    text: SAMPLE_MARKDOWN.slice(0, 520),
  },
} satisfies Record<string, ViewState>;

export type ScenarioId = keyof typeof SCENARIOS;

export const SCENARIO_LABELS: Record<ScenarioId, string> = {
  "briefing-empty": "Briefing: empty",
  "briefing-filled": "Briefing: filled",
  analyzing: "Analyzing",
  "analysis-failed": "Analysis failed",
  reviewing: "Review priorities",
  "generating-waiting": "Generating: waiting",
  "generating-streaming": "Generating: streaming",
  completed: "Completed",
  "completed-with-followups": "Completed + follow-ups",
  "followup-streaming": "Follow-up: streaming",
  "generation-failed": "Generation failed",
  "generation-interrupted": "Interrupted",
  "generation-stopped": "Stopped",
};