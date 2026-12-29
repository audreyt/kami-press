// not Bend: TypeScript signature for the module emitted by Bend.
export type RegStep = { $: "RsUnique" | "RsDuplicate" };
export type BuildAction = { $: "BaRejectDuplicate" | "BaProceedEmpty" | "BaProceedAssign" };
export type LeadOutcome = { $: "LoRejectDuplicate" | "LoAssignLead" | "LoAssignOther" };

declare const sourceUniqueness: {
  register_source_step(seen_before: boolean, had_duplicate: boolean): RegStep;
  build_structure_action(has_duplicate: boolean, has_items: boolean): BuildAction;
  may_assign_seats(action: BuildAction): boolean;
  lead_seat_preserved(has_duplicate: boolean, is_first_copy: boolean): LeadOutcome;
};

export default sourceUniqueness;
