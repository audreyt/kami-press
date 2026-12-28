import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.never_undated(today, age): {==}
def L.fresh_boundary(): {==}
def L.stale(): {==}
def L.future(): {==}
def L.fetch_requires_success(id, url, label, day, body): {==}
def L.cited_body(): {==}
def L.both_languages(n): {==}
def L.local_language(n): {==}
def L.unavailable_is_not_review(q, a, m):
  match m:
    case K.Reader{_, _, _, _, _}: {==}
def L.vote_in_both_orders(): {==}
def L.disagree(): {==}
def L.duplicated_order(): {==}
def L.same_reader(): {==}
def L.weak_answer(): {==}
def L.choice_reversed(): {==}
def L.score_must_agree(): {==}
def L.one_passage(r, p, q, a, b): {==}
def L.no_notebook_is_fine(lang, r, d, s): {==}
def L.no_empty_notebook(g): {==}
def L.no_duplicate_required(l): {==}
def L.configured_sections(l): {==}
def L.required_section_absent(): {==}
def L.slot_without_permission_is_omitted(w, n): {==}
def L.lead(n): {==}
def L.slot_at_zero_weight_is_omitted(n): {==}
def L.lower_cannot_lead(): {==}
def L.stable_tie(): {==}
def L.repair_costs_one(n): {==}
def L.exhausted(repeat): {==}
def L.repeated_fault_stops(n): {==}
def L.empty_binding(actual): {==}
def L.matching_binding(): {==}
def L.modified_binding(): {==}
def L.explicit_text_only(cap): {==}
def L.unreviewed_image(n, cap): {==}
def L.failed_width(n, w): {==}
def L.correct_width(): {==}
def L.late_falls_back(page): {==}
def L.before_reserve(): {==}
def L.refusal_falls_back(reason, index): {==}
def L.no_legacy(reason): {==}
def L.uncertain_never_sends(key, verdict, clock): {==}
def L.sent_never_sends(key, verdict, clock): {==}
def L.write_first(): {==}
def L.withdrawal_is_final(v, w): {==}
def L.record_service(): {==}
def L.unrelated_receipt(): {==}
def L.correction_must_change(): {==}
def L.linked_correction(): {==}
def L.wrong_day(): {==}
def L.wrong_evidence(): {==}
def L.same_day(): {==}
def L.empty_issue(p, day):
  match p:
    case K.Profile{_, _, _, _, _, _, _, _, _, _}: {==}
def L.no_blank_story(g, s, n): {==}
def L.no_reused_url(): {==}
def L.no_reused_page(): {==}
def L.distinct_news(): {==}
def L.obscured_content(n): {==}
def L.no_missing_slot(n): {==}
def L.clean_layout(): {==}
def L.hard_hold_survives_qa(reason, i, seal, qa, cap): {==}
def L.no_unseen_qa(a, b): {==}
def L.all_controls(): {==}
def L.cancel_before_handoff(): {==}
def L.cancellation_keeps_history(key): {==}
def L.pending_original_cannot_be_corrected(key, old, verdict): {==}
def L.complete_edition_ships(): {==}
def L.wrong_day_before_other_defects(seal, qa): {==}
def L.permit(qa): {==}
def L.row_recent(qa): {==}
def L.row_distinct(qa): {==}
def L.title(qa): {==}
def L.row_order(qa): {==}
def L.minimum(qa): {==}
def L.clocks(qa): {==}
def L.row_claims(qa): {==}
def L.later_lines(qa): {==}
def L.later_rows(qa): {==}
def L.upper_caps(qa): {==}
def L.picture_cap(panes): {==}
def L.story_cap(qa): {==}
def L.writer(qa, xs): {==}
def L.topic(qa, xs): {==}
def L.anchor(qa): {==}
def L.line_filled(qa): {==}
def L.first_actor(qa): {==}
def L.second_conf(qa): {==}
def L.conf_cap(qa): {==}
def L.score_floor(qa): {==}
def L.score_cap(qa): {==}
def L.score_edge(): {==}
def L.choice_range(qa): {==}
def L.choice_target(qa): {==}
def L.book_allowed(qa): {==}
def L.book_content(qa): {==}
def L.opinion_flag(qa): {==}
def L.block_review(qa): {==}
def L.ref_fetched(qa): {==}
def L.ref_future(qa): {==}
def L.ref_cap(qa): {==}
def L.optional_twice(qa): {==}
def L.old_background(): {==}
def L.seal_kernel(panes): {==}
def L.stages(panes): {==}
def L.independent(panes): {==}
def L.static_qa(panes): {==}
def L.nested(): {==}
def L.widths(): {==}
def L.budget(): {==}
def L.recalled_resends(page, v, b): {==}
def L.refused_reopens(v, b): {==}
def L.withdraw_sending(page): {==}
def L.record_open(page): {==}
def L.correct_recalled(page, old, v): {==}
def L.correction_without_fallback(): {==}
def L.correction_handoff(): {==}
