"use client";

import { useState } from "react";
import { Stepper } from "@/components/wizard/Stepper";
import { BriefingStep } from "@/components/wizard/BriefingStep";
import { PrioritiesStep } from "@/components/wizard/PrioritiesStep";
import { RecommendationsStep } from "@/components/wizard/RecommendationsStep";
import { SCENARIOS, SAMPLE_BRIEFING, type ScenarioId, type ViewState } from "@/mock/fixtures";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useGeneration } from "@/hooks/useGeneration";
import { Phase } from "@/lib/contract/types";

export function Wizard() {
    const analysis = useAnalysis();
    const generation = useGeneration();
    const [briefing, setBriefing] = useState("");
    const [phase, setPhase] = useState<Phase>("briefing");

    async function handleAnalyze() {
        const outcome = await analysis.analyze(briefing);
        if (outcome.status === "completed") setPhase("reviewing");
    }

    const onStartOver = () => {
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
            <Stepper phase={phase} />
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
                    onGenerate={(approved) => {
                        analysis.setPriorities(approved);
                        setPhase("generating");
                        void generation.generate(briefing, approved);
                    }} />
            )}

            {phase === "generating" && (
                <RecommendationsStep
                    text={generation.text}
                    status={generation.status}
                    error={generation.error}
                    messages={generation.messages}
                    onStop={generation.stop}
                    onRegenerate={generation.regenerate}
                    onRetry={generation.regenerate}
                    onSendFollowUp={generation.sendFollowUp}
                />
            )}
        </main>
    )
}