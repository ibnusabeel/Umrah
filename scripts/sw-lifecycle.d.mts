export type ActivationResult = {
  activatesOnSkipWaiting: boolean;
  activatesOnOther: boolean;
  calls: string[];
};

export type LifecycleResult = {
  failures: string[];
  targets: string[];
  external: string[];
  activation: ActivationResult | null;
};

export function listImportTargets(
  outDir: string,
  swPath?: string,
): { targets: string[]; external: string[] };
export function simulateActivation(source: string): ActivationResult;
export function inspectSwLifecycle(outDir: string): LifecycleResult;
