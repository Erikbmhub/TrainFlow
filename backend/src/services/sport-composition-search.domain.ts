type SearchProblem<Step, Witness> = Readonly<{
  length: number;
  optionsAt(depth: number): Iterator<Step>;
  apply(step: Step): () => void;
  accept(): Witness | undefined;
  limitReached(): boolean;
}>;

// Compartido por los escenarios históricos y el inventario fijo. Las reglas
// de colocación y el presupuesto pertenecen al problema, no al recorrido.
export function searchComposition<Step, Witness>(problem: SearchProblem<Step, Witness>) {
  const stack: { options: Iterator<Step>; undo?: () => void }[] = [];
  let depth = 0;
  for (;;) {
    if (depth === problem.length) {
      const witness = problem.accept();
      if (witness !== undefined) return { status: "FOUND" as const, witness };
      if (!depth) return { status: "EXHAUSTED" as const, depth };
      depth--;
      continue;
    }

    const frame = stack[depth] ??= { options: problem.optionsAt(depth) };
    frame.undo?.();
    frame.undo = undefined;
    const next = frame.options.next();
    if (problem.limitReached()) return { status: "LIMIT" as const, depth };
    if (next.done) {
      stack.pop();
      if (!depth) return { status: "EXHAUSTED" as const, depth };
      depth--;
    } else {
      frame.undo = problem.apply(next.value);
      depth++;
    }
  }
}
