import type { Priority } from "@/lib/contract/types";

export type MockAnalysisResult = {
  country: string | null;
  themes: string[];
  analyzeSummary: string;
  referencesSummary: string;
  priorities: Priority[];
};

type Theme = { name: string; keywords: string[]; priority: string };

const THEMES: Theme[] = [
  {
    name: "economy",
    keywords: ["debt", "fiscal", "cost of living", "inflation", "budget", "currency", "economy", "growth"],
    priority: "Stabilise the economic and fiscal outlook",
  },
  {
    name: "security",
    keywords: ["security", "border", "militant", "conflict", "terror", "insurgen"],
    priority: "Strengthen security and border coordination",
  },
  {
    name: "governance",
    keywords: ["election", "electoral", "parliament", "reform", "corruption", "governance"],
    priority: "Support dialogue on governance and electoral reform",
  },
  {
    name: "trade",
    keywords: ["trade", "port", "corridor", "export", "import", "shipping"],
    priority: "Protect trade and logistics continuity",
  },
  {
    name: "energy",
    keywords: ["energy", "power", "fuel", "grid", "oil", "gas"],
    priority: "Secure energy supply and resilience",
  },
  {
    name: "humanitarian",
    keywords: ["humanitarian", "drought", "flood", "displac", "refugee", "famine"],
    priority: "Prepare for humanitarian and displacement pressures",
  },
];

const GENERIC_PRIORITIES = [
  "Clarify the key risks and opportunities for decision-makers",
  "Identify where more information is needed",
  "Agree near-term follow-up actions",
];

const KNOWN_COUNTRIES = [
  "Kenya", "Nigeria", "Ethiopia", "Egypt", "South Africa", "Ghana", "Tanzania", "Uganda",
  "Morocco", "Algeria", "Senegal", "Somalia", "Sudan", "Bulgaria", "Ukraine", "Poland",
];

const MAX_THEMES = 4;
const MIN_PRIORITIES = 3;

export function detectCountry(briefing: string): string | null {
  const labelled = briefing.match(/country briefing:\s*([A-Z][A-Za-z' -]{1,40}?)(?=[.,;:\n]|$)/);
  if (labelled) return labelled[1].trim();

  const lower = briefing.toLowerCase();
  return KNOWN_COUNTRIES.find((c) => new RegExp(`\\b${c.toLowerCase()}\\b`).test(lower)) ?? null;
}

function matchThemes(briefing: string): Theme[] {
  const lower = briefing.toLowerCase();
  return THEMES.map((theme) => ({
    theme,
    score: theme.keywords.filter((k) => lower.includes(k)).length,
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_THEMES)
    .map((x) => x.theme);
}

export function analyzeBriefing(briefing: string): MockAnalysisResult {
  const country = detectCountry(briefing);
  const themes = matchThemes(briefing);

  const texts = themes.map((t) => t.priority);
  for (const generic of GENERIC_PRIORITIES) {
    if (texts.length >= MIN_PRIORITIES) break;
    texts.push(generic);
  }

  const themeNames = themes.map((t) => t.name);
  const countryPart = country ? `Country: ${country}.` : "Country not identified.";
  const themePart =
    themeNames.length > 0 ? `Main themes: ${themeNames.join(", ")}.` : "No clear themes found, using general priorities.";

  const noteCount = Math.max(1, themes.length);

  return {
    country,
    themes: themeNames,
    analyzeSummary: `${countryPart} ${themePart}`,
    referencesSummary: `Matched ${noteCount} reference ${noteCount === 1 ? "note" : "notes"}.`,
    priorities: texts.map((text, i) => ({ id: `p${i + 1}`, text })),
  };
}