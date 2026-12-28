export const POLICY_REVISION = 11 as const;
export const RECORD_CLASSES = Object.freeze(Array.from({ length: 14 }, (_, i) => `RT${String(i + 1).padStart(2, "0")}`));
const blockers = ["hold", "dispute", "linkedTransaction", "linkedRequest", "financialEvidence", "replayEvidence", "supportEvidence"] as const;
type Decision = "preserve" | "policy_pending" | "removal_candidate" | "archive_candidate" | "minimization_review";
export type RetentionResult = Readonly<{ recordClass: string; policyRevision: 11; decision: Decision; reasonCodes: readonly string[]; candidates: readonly Decision[]; actionAuthorization: "NONE" }>;

// lastActivityAt is the last meaningful draft edit (RT01), guest cart action (RT02),
// or assessed request activity (RT03). Dependency booleans and closure attestations
// are caller assertions; this pure evaluator does not verify them at runtime.
export function evaluateRetention(input: unknown, referenceTime: unknown): RetentionResult {
  const data = input !== null && typeof input === "object" && !Array.isArray(input) ? input as Record<string, unknown> : {};
  const id = typeof data.recordClass === "string" && RECORD_CLASSES.includes(data.recordClass) ? data.recordClass : "UNKNOWN";
  const result = (decision: Decision, reasonCodes: string[], candidates: Decision[] = []): RetentionResult => Object.freeze({ recordClass: id, policyRevision: POLICY_REVISION, decision, reasonCodes: Object.freeze(reasonCodes), candidates: Object.freeze(candidates), actionAuthorization: "NONE" });
  const timestamp = (value: unknown): number | null => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return null;
    const n = Date.parse(value);
    return Number.isFinite(n) && new Date(n).toISOString() === value ? n : null;
  };
  const now = timestamp(referenceTime);
  if (id === "UNKNOWN") return result("preserve", ["UNKNOWN_RECORD_CLASS"]);
  if (data.policyRevision !== POLICY_REVISION) return result("preserve", ["INVALID_POLICY_REVISION"]);
  if (now === null) return result("preserve", ["INVALID_REFERENCE_TIME"]);
  const deps = data.dependencies;
  if (deps === null || typeof deps !== "object" || Array.isArray(deps)) return result("preserve", ["UNKNOWN_DEPENDENCIES"]);
  const d = deps as Record<string, unknown>;
  if (blockers.some(k => typeof d[k] !== "boolean")) return result("preserve", ["UNKNOWN_DEPENDENCIES"]);
  if (blockers.some(k => d[k] === true)) return result("preserve", ["PRESERVATION_DEPENDENCY"]);
  if (!["RT01", "RT02", "RT03", "RT07"].includes(id)) return result("policy_pending", ["NUMERIC_POLICY_PENDING"]);
  if (id === "RT07") {
    if (data.accepted !== false) return result("preserve", [data.accepted === true ? "ACCEPTED_QUOTE_PRESERVED" : "UNKNOWN_QUOTE_ACCEPTANCE"]);
    if (data.closureBasisResolved !== true) return result("preserve", ["CLOSURE_BASIS_UNRESOLVED"]);
  }
  if (id === "RT03" && data.requestState !== "open" && data.requestState !== "closed") return result("preserve", ["UNKNOWN_REQUEST_STATE"]);
  if (id === "RT03") {
    const activity = timestamp(data.lastActivityAt);
    const closure = data.requestState === "closed" ? timestamp(data.closedAt) : null;
    const archive = activity !== null && activity <= now && now - activity >= 30 * 86400000;
    const review = closure !== null && closure <= now && now - closure >= 90 * 86400000;
    const candidates: Decision[] = [];
    if (archive) candidates.push("archive_candidate");
    if (review) candidates.push("minimization_review");
    const reasons: string[] = [];
    if (activity === null || activity > now) reasons.push("INVALID_OR_FUTURE_ACTIVITY");
    if (data.requestState === "closed" && (closure === null || closure > now)) reasons.push("INVALID_OR_FUTURE_CLOSURE");
    if (archive) reasons.push("INACTIVE_30_DAYS_ARCHIVE_ONLY");
    if (review) reasons.push("CLOSED_90_DAYS_REVIEW_ONLY");
    if (reasons.length === 0) reasons.push("PERIOD_NOT_ELAPSED");
    return result(review ? "minimization_review" : archive ? "archive_candidate" : "preserve", reasons, candidates);
  }
  const start = timestamp(data[id === "RT07" ? "closedAt" : "lastActivityAt"]);
  if (start === null || start > now) return result("preserve", ["INVALID_OR_FUTURE_TIMESTAMP"]);
  const days = id === "RT07" ? 90 : 30;
  if (now - start < days * 86400000) return result("preserve", ["PERIOD_NOT_ELAPSED"]);
  return result("removal_candidate", [id === "RT07" ? "UNACCEPTED_CLOSED_90_DAYS" : "INACTIVE_30_DAYS"], ["removal_candidate"]);
}
