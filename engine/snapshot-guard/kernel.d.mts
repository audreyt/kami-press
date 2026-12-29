// not Bend: TypeScript signature for the module emitted by Bend.
export type SourceAction = { $: "SaCopy" | "SaSkipOptional" | "SaRejectMissing" | "SaRejectNonRegular" };
export type CopyStep = { $: "CsAccept" | "CsRetry" | "CsUnstable" };
export type OpenStep = { $: "OsOpen" | "OsRetryUnstable" | "OsFailUnstable" };
export type ErrStep = { $: "EsRetryTorn" | "EsRethrow" };

declare const snapshotGuard: {
  source_file_action(exists: boolean, regular_non_symlink: boolean, is_main: boolean, req_comp: boolean): SourceAction;
  copy_step(valid_budget: boolean, same_sig: boolean, has_next_pass: boolean): CopyStep;
  open_step(valid_budget: boolean, stable: boolean, has_next_attempt: boolean): OpenStep;
  may_open(step: OpenStep): boolean;
  error_step(torn: boolean, has_next_attempt: boolean): ErrStep;
};

export default snapshotGuard;
