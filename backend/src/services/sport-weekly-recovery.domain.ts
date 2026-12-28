export type ReservedWindow = Readonly<{ startsAtSeconds?: number; maxSeconds: number }>;

type Interval = Readonly<{ startsAtSeconds: number; endsAtSeconds: number }>;
type Boundary = Readonly<{ status: "ABSENT" | "UNKNOWN" }>
  | (Readonly<{ status: "CONFIRMED" }> & Interval);
type Anchor = Readonly<{ kind: "occurrence"; id: string }> | Readonly<{ kind: "previous" | "next" }>;

export type SyntheticRecovery = Readonly<{
  version: string;
  sourceRef: string;
  previous: Boundary;
  next: Boundary;
  rules: readonly Readonly<{
    id: string;
    evidenceRef: string;
    first: Anchor;
    second: Anchor;
    minGapSeconds: number;
  }>[];
}>;

export function validSyntheticRecovery(recovery: SyntheticRecovery, occurrenceIds: ReadonlySet<string>): boolean {
  const validAnchor = (anchor: Anchor) => anchor.kind === "occurrence" ? occurrenceIds.has(anchor.id)
    : anchor.kind === "previous" || anchor.kind === "next";
  const sameAnchor = (first: Anchor, second: Anchor) => first.kind === second.kind
    && (first.kind !== "occurrence" || (second.kind === "occurrence" && first.id === second.id));
  const validBoundary = (fact: Boundary) => fact.status === "CONFIRMED"
    ? Number.isSafeInteger(fact.startsAtSeconds) && Number.isSafeInteger(fact.endsAtSeconds)
      && fact.startsAtSeconds < fact.endsAtSeconds
    : fact.status === "ABSENT" || fact.status === "UNKNOWN";
  return Boolean(recovery.version.trim() && recovery.sourceRef.trim())
    && validBoundary(recovery.previous) && validBoundary(recovery.next)
    && new Set(recovery.rules.map(({ id }) => id)).size === recovery.rules.length
    && recovery.rules.every(({ id, evidenceRef, first, second, minGapSeconds }) =>
      id.trim() && evidenceRef.trim() && validAnchor(first) && validAnchor(second) && !sameAnchor(first, second)
      && (first.kind === "occurrence" || second.kind === "occurrence")
      && Number.isSafeInteger(minGapSeconds) && minGapSeconds >= 0);
}

export function checkSyntheticRecovery(
  recovery: SyntheticRecovery, placements: ReadonlyMap<string, ReservedWindow>,
) {
  function interval(anchor: Anchor): Interval | null | undefined {
    if (anchor.kind !== "occurrence") {
      const boundary = recovery[anchor.kind];
      return boundary.status === "CONFIRMED" ? boundary : boundary.status === "ABSENT" ? null : undefined;
    }
    const window = placements.get(anchor.id);
    if (window?.startsAtSeconds === undefined) return undefined;
    return { startsAtSeconds: window.startsAtSeconds, endsAtSeconds: window.startsAtSeconds + window.maxSeconds };
  }

  return [...recovery.rules].sort((a, b) => a.id < b.id ? -1 : Number(a.id > b.id))
    .map(({ id, evidenceRef, first, second, minGapSeconds }) => {
      const left = interval(first);
      const right = interval(second);
      if (left === null || right === null) return { id, evidenceRef, status: "NOT_APPLICABLE" as const };
      if (left === undefined || right === undefined) return { id, evidenceRef, status: "UNKNOWN" as const };
      // Previous/next are directional; a named boundary cannot be on the
      // opposite side of the assigned occurrence even if far enough away.
      const gapSeconds = first.kind === "previous" || second.kind === "next"
        ? right.startsAtSeconds - left.endsAtSeconds
        : second.kind === "previous" || first.kind === "next"
          ? left.startsAtSeconds - right.endsAtSeconds
          : Math.max(left.startsAtSeconds, right.startsAtSeconds) - Math.min(left.endsAtSeconds, right.endsAtSeconds);
      return { id, evidenceRef, gapSeconds, status: gapSeconds < minGapSeconds ? "VETO" as const : "MET" as const };
    });
}
