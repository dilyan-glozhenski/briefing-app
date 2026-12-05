"use client";

import { useState } from "react";
import { Stepper } from "@/components/wizard/Stepper";
import { BriefingStep } from "@/components/wizard/BriefingStep";
import { PrioritiesStep } from "@/components/wizard/PrioritiesStep";
import { RecommendationsStep } from "@/components/wizard/RecommendationsStep";
import { SCENARIOS, SAMPLE_BRIEFING, type ScenarioId, type ViewState } from "@/mock/fixtures";
import { useAnalysis } from "@/hooks/useAnalysis";
import { Phase } from "@/lib/contract/types";

export function Wizard() {
    const [scenarioId, setScenarioId] = useState<ScenarioId>("briefing-empty");
    const view: ViewState = SCENARIOS[scenarioId];
    const analysis = useAnalysis();
    const [briefing, setBriefing] = useState("");
    const [phase, setPhase] = useState<Phase>("briefing");

    async function handleAnalyze() {
        const outcome = await analysis.analyze(briefing);
        if (outcome.status === "completed") setPhase("reviewing");
    }

    const selectScenario = (id: ScenarioId) => {
        setScenarioId(id);
        setBriefing(SCENARIOS[id].briefing);
        setPhase(SCENARIOS[id].phase);
    };

    const onStartOver = () => {
        setScenarioId("briefing-empty");
        setBriefing("");
        setPhase("briefing");
        analysis.reset();
    }

    return (
        <main className="app">
            <header className="w row">
                <strong>Briefing Analyst</strong>
                <button type="button" className="btn-secondary" onClick={onStartOver}>
                    Start over
                </button>
            </header>
            <Stepper phase={view.phase} />
            {phase === "briefing" && (
                <BriefingStep
                    value={briefing}
                    onChange={setBriefing}
                    onLoadExample={() => setBriefing(SAMPLE_BRIEFING)}
                    onAnalyze={handleAnalyze}
                    status={analysis.status}
                    steps={analysis.steps}
                    error={analysis.error}
                    onRetry={handleAnalyze}
                />
            )}

            {phase === "reviewing" && (
                <PrioritiesStep
                    priorities={analysis.priorities}
                    onChange={analysis.setPriorities}
                    onBack={() => setPhase("briefing")}
                    onGenerate={(approved) => { /* next step: start generation with `approved` */ }}
                />
            )}
            {view.phase === "generating" && (
                <RecommendationsStep
                    text={view.text}
                    status={view.runStatus}
                    error={view.error}
                    messages={view.messages}
                    onStop={() => selectScenario("generation-stopped")}
                    onRegenerate={() => selectScenario("generating-streaming")}
                    onRetry={() => selectScenario("generating-streaming")}
                    onSendFollowUp={() => selectScenario("followup-streaming")}
                />
            )}
        </main>
    )
}