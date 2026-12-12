// Run: npm run test:validation   — checks the backend safety rules without a server.
import { sanitizeAIOutput, validateEvidence, evidenceExists } from "../src/server/validateEvidence";
import { findMissing } from "../src/server/findMissing";
import { generateBrief } from "../src/server/generateBrief";

const request =
  "We need a 5-page website for our gym with a class booking system. Please deliver by 15 March. We will provide the logo and photos. Make it look modern.";

// Simulated AI output containing mistakes on purpose
const fakeAI = {
  confirmed: [
    { requirement: "5-page website", evidence: "a 5-page website for our gym" },            // valid
    { requirement: "Class booking system", evidence: "with a class booking system" },      // valid
    { requirement: "Deadline 15 March", evidence: "“Please deliver by 15 March.”" },        // valid (curly quotes)
    { requirement: "Payment gateway", evidence: "accept online payments" },                 // INVENTED -> missing
    { requirement: "Modern design", evidence: "Make it look modern" },                      // vague -> unclear
    { requirement: "Mobile app", evidence: "" },                                            // no evidence -> missing
  ],
  unclear: [{ requirement: "Membership tiers", evidence: "three membership tiers", reason: "x" }], // INVENTED -> removed
  missing: ["Budget"],
  questions: ["What is your budget?"],
};

let failures = 0;
const check = (name: string, ok: boolean) => { console.log(`${ok ? "PASS" : "FAIL"}  ${name}`); if (!ok) failures++; };

const { analysis: v, report } = validateEvidence(sanitizeAIOutput(fakeAI), request);
check("keeps 3 genuinely supported confirmed findings", v.confirmed.length === 3);
check("invented confirmed finding is not confirmed", !v.confirmed.some((f) => f.requirement === "Payment gateway"));
check("invented confirmed finding moved to missing", v.missing.some((m) => m.startsWith("Payment gateway")));
check("vague confirmed finding downgraded to unclear", v.unclear.some((u) => u.requirement === "Modern design"));
check("invented unclear finding removed", !v.unclear.some((u) => u.requirement === "Membership tiers"));
check("finding with empty evidence not confirmed", !v.confirmed.some((f) => f.requirement === "Mobile app"));
check("report lists 4 changes", report.changes.length === 4);
check("elided quote accepted", evidenceExists("We need a 5-page website ... booking system", request));
check("reordered elided quote rejected", !evidenceExists("booking system ... We need", request));
check("garbage AI output does not crash", sanitizeAIOutput("nonsense").confirmed.length === 0);

const { analysis, gaps } = findMissing(v, request);
check("deadline not flagged (stated)", !gaps.flagged.includes("deadline"));
check("page count not flagged (stated)", !gaps.flagged.includes("page_count"));
check("assets not flagged (stated)", !gaps.flagged.includes("assets"));
check("acceptance criteria flagged", gaps.flagged.includes("acceptance_criteria"));
check("budget not duplicated", analysis.missing.filter((m) => /budget/i.test(m)).length === 1);

const { brief, checklist } = generateBrief(analysis, request, gaps.prioritizedQuestions);
check("checklist has only explicit deliverables", checklist.length === 2 && !checklist.some((c) => /payment|modern|march/i.test(c.deliverable)));
check("deadline field filled from confirmed", brief.fields.find((f) => f.label === "Delivery deadline")?.confirmed === true);
check("acceptance criteria shown as To be confirmed", brief.fields.find((f) => f.label === "Acceptance criteria")?.value === "To be confirmed");
check("questions sorted by priority", gaps.prioritizedQuestions[0].priority === "high");

// --- Ankitha's Gemini output shape (missing as objects, client_questions with priority) ---
const gem = sanitizeAIOutput({
  confirmed: [{ requirement: "5-page website", evidence: "a 5-page website for our gym" }],
  unclear: [],
  missing: [{ requirement: "Budget", reason: "not stated" }, "Hosting"],
  client_questions: [{ priority: "High", question: "What is your budget?" }, { priority: "weird", question: "Any hosting preference?" }],
});
check("accepts missing as objects", gem.missing[0] === "Budget" && gem.missing[1] === "Hosting");
check("accepts client_questions", gem.questions.length === 2);
check("keeps AI priority (High -> high)", gem.questionDetails?.[0].priority === "high");
check("unknown priority -> medium", gem.questionDetails?.[1].priority === "medium");
const gv = findMissing(validateEvidence(gem, request).analysis, request);
check("AI high-priority question stays high", gv.gaps.prioritizedQuestions.some((q) => q.question === "What is your budget?" && q.priority === "high") || gv.gaps.prioritizedQuestions.some((q) => /budget/i.test(q.question)));

console.log(`\n${failures === 0 ? "All checks passed." : failures + " check(s) failed."}`);
process.exit(failures ? 1 : 0);
