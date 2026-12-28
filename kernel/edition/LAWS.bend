import Base
import ./kernel.bend as K

law never_undated:
  for today: Nat
  for age: Nat
  {K.recent(today, 0n, age) == False{} : Bool}

law fresh_boundary:
  {K.recent(7n, 4n, 3n) == True{} : Bool}

law stale:
  {K.recent(7n, 3n, 3n) == False{} : Bool}

law future:
  {K.recent(7n, 8n, 3n) == False{} : Bool}

law fetch_requires_success:
  for id: Nat
  for url: Nat
  for label: Nat
  for day: Nat
  for body: Nat
  {K.fetched(K.Source{id, url, label, day, False{}, body}) == False{} : Bool}

law cited_body:
  {K.fetched(K.Source{2n, 3n, 1n, 1n, True{}, 1n}) == True{} : Bool}

law both_languages:
  for n: Nat
  {K.filled(K.Both{}, K.Copy{n, 0n}) == False{} : Bool}

law local_language:
  for n: Nat
  {K.filled(K.Local{}, K.Copy{1n+n, 0n}) == True{} : Bool}

law unavailable_is_not_review:
  for q: K.Question
  for a: K.Answer
  for m: K.Reader
  {K.agree(m, q, K.Unavailable{}, a) == False{} : Bool}

law vote_in_both_orders:
  {K.agree(K.Reader{4n,77n,66n,4n,1n}, K.Confirm{}, K.Mark{4n, False{}, 1n, 77n}, K.Mark{4n, True{}, 0n, 81n}) == True{} : Bool}

law disagree:
  {K.agree(K.Reader{4n,77n,66n,4n,1n}, K.Confirm{}, K.Mark{4n, False{}, 1n, 80n}, K.Mark{4n, True{}, 1n, 81n}) == False{} : Bool}

law duplicated_order:
  {K.agree(K.Reader{4n,77n,66n,4n,1n}, K.Confirm{}, K.Mark{4n, False{}, 1n, 80n}, K.Mark{4n, False{}, 0n, 81n}) == False{} : Bool}

law same_reader:
  {K.agree(K.Reader{4n,77n,66n,4n,1n}, K.Confirm{}, K.Mark{4n, False{}, 1n, 80n}, K.Mark{5n, True{}, 0n, 81n}) == False{} : Bool}

law weak_answer:
  {K.agree(K.Reader{4n,77n,66n,4n,1n}, K.Confirm{}, K.Mark{4n, False{}, 1n, 76n}, K.Mark{4n, True{}, 0n, 81n}) == False{} : Bool}

law choice_reversed:
  {K.answers(K.Reader{4n,77n,66n,4n,1n}, K.Choice{}, 1n, 2n) == True{} : Bool}

law score_must_agree:
  {K.answers(K.Reader{4n,77n,66n,4n,1n}, K.Score{}, 98n, 99n) == False{} : Bool}

law one_passage:
  for r: K.Reader
  for +p: Nat
  for q: K.Question
  for a: K.Answer
  for b: K.Answer
  {K.review(r, p, K.Check{p, 2n, q, a, b}) == False{} : Bool}

law no_notebook_is_fine:
  for lang: K.Language
  for r: K.Reader
  for d: Nat
  for s: K.Supplement
  {K.notebook(s, K.Guidance{lang, r, d}, K.NoBook{}) == True{} : Bool}

law no_empty_notebook:
  for g: K.Guidance
  {K.notebook(K.Supplement{True{},1n,Nil{}}, g, K.Book{Nil{}}) == False{} : Bool}

law no_duplicate_required:
  for +l: K.Line
  {K.inventory([K.Section{1n,True{},False{}}], [K.Block{1n,False{},l,Nil{}},K.Block{1n,False{},l,Nil{}}]) == False{} : Bool}

law configured_sections:
  for +l: K.Line
  {K.inventory([K.Section{1n,True{},False{}},K.Section{2n,False{},True{}}], [K.Block{2n,True{},l,Nil{}},K.Block{1n,False{},l,Nil{}}]) == True{} : Bool}

law required_section_absent:
  {K.inventory([K.Section{1n,True{},False{}}], Nil{}) == False{} : Bool}

law slot_without_permission_is_omitted:
  for w: Nat
  for n: Nat
  {K.slot(False{}, w, n) == K.Omit{} : K.Slot}

law lead:
  for n: Nat
  {K.slot(True{}, 1n+n, 0n) == K.Lead{} : K.Slot}

law slot_at_zero_weight_is_omitted:
  for n: Nat
  {K.slot(True{}, 0n, n) == K.Omit{} : K.Slot}

law lower_cannot_lead:
  {K.ordered(2n, 3n) == False{} : Bool}

law stable_tie:
  {K.ordered(3n, 3n) == True{} : Bool}

law repair_costs_one:
  for n: Nat
  {K.repair(1n+n, False{}) == K.Retry{n} : K.Next}

law exhausted:
  for repeat: Bool
  {K.repair(0n, repeat) == K.Stop{} : K.Next}

law repeated_fault_stops:
  for n: Nat
  {K.repair(1n+n, True{}) == K.Stop{} : K.Next}

law empty_binding:
  for actual: Nat
  {K.bound(0n, actual) == False{} : Bool}

law matching_binding:
  {K.bound(3n, 3n) == True{} : Bool}

law modified_binding:
  {K.bound(3n, 4n) == False{} : Bool}

law explicit_text_only:
  for cap: Nat
  {K.art(cap, K.TextOnly{}) == True{} : Bool}

law unreviewed_image:
  for n: Nat
  for cap: Nat
  {K.art(cap, K.Pictures{n, False{}}) == False{} : Bool}

law failed_width:
  for n: Nat
  for w: Nat
  {K.viewport(w, K.Pane{n, False{}}) == False{} : Bool}

law correct_width:
  {K.viewport(32n, K.Pane{32n, True{}}) == True{} : Bool}

law late_falls_back:
  for page: Nat
  {K.select(K.Ship{page}, K.Budget{4n, 4n, 8n}) == K.Legacy{8n} : K.Action}

law before_reserve:
  {K.select(K.Ship{2n}, K.Budget{5n, 4n, 8n}) == K.New{2n} : K.Action}

law refusal_falls_back:
  for reason: K.Reason
  for index: Nat
  {K.select(K.Hold{reason, index}, K.Budget{5n, 4n, 8n}) == K.Legacy{8n} : K.Action}

law no_legacy:
  for reason: K.Reason
  {K.select(K.Hold{reason, 0n}, K.Budget{5n, 4n, 0n}) == K.Pause{} : K.Action}

law uncertain_never_sends:
  for +key: Nat
  for verdict: K.Verdict
  for clock: K.Budget
  {K.reserve(K.Sending{key}, verdict, clock) == K.Step{K.Sending{key}, K.Pause{}} : K.Step}

law sent_never_sends:
  for +key: Nat
  for verdict: K.Verdict
  for clock: K.Budget
  {K.reserve(K.Sent{key}, verdict, clock) == K.Step{K.Sent{key}, K.Pause{}} : K.Step}

law write_first:
  {K.reserve(K.Open{}, K.Ship{2n}, K.Budget{5n, 4n, 8n}) == K.Step{K.Sending{2n}, K.New{2n}} : K.Step}

law withdrawal_is_final:
  for v: K.Verdict
  for w: K.Budget
  {K.reserve(K.Withdrawn{}, v, w) == K.Step{K.Withdrawn{}, K.Pause{}} : K.Step}

law record_service:
  {K.record(K.Sending{2n}, 2n) == K.Sent{2n} : K.Journal}

law unrelated_receipt:
  {K.record(K.Sending{2n}, 3n) == K.Sending{2n} : K.Journal}

law correction_must_change:
  {K.correct(K.Sent{2n}, 2n, K.Ship{2n}) == K.Pause{} : K.Action}

law linked_correction:
  {K.correct(K.Sent{2n}, 2n, K.Ship{3n}) == K.New{3n} : K.Action}

law wrong_day:
  {K.dates(6n, 5n, 6n) == False{} : Bool}

law wrong_evidence:
  {K.dates(6n, 6n, 5n) == False{} : Bool}

law same_day:
  {K.dates(6n, 6n, 6n) == True{} : Bool}

law empty_issue:
  for p: K.Profile
  for day: Nat
  {K.items(p, day, Nil{}) == K.Hold{K.EmptyIssue{}, 0n} : K.Verdict}

law no_blank_story:
  for g: K.Guidance
  for s: Nat
  for n: Nat
  {K.claims(g, s, n, Nil{}) == False{} : Bool}

law no_reused_url:
  {K.distinct(K.Keys{2n, 3n, 4n}, [K.Keys{1n, 3n, 5n}]) == False{} : Bool}

law no_reused_page:
  {K.distinct(K.Keys{2n, 3n, 4n}, [K.Keys{1n, 2n, 4n}]) == False{} : Bool}

law distinct_news:
  {K.distinct(K.Keys{2n, 3n, 4n}, [K.Keys{1n, 2n, 3n}]) == True{} : Bool}

law obscured_content:
  for n: Nat
  {K.layout(K.Layout{0n, 0n, 1n+n, 0n}) == False{} : Bool}

law no_missing_slot:
  for n: Nat
  {K.layout(K.Layout{1n+n, 0n, 0n, 0n}) == False{} : Bool}

law clean_layout:
  {K.layout(K.Layout{0n, 0n, 0n, 0n}) == True{} : Bool}

law hard_hold_survives_qa:
  for +reason: K.Reason
  for +i: Nat
  for seal: K.Seal
  for qa: K.Receipt
  for cap: Nat
  {K.finish(K.Hold{reason, i}, seal, qa, cap) == K.Hold{reason, i} : K.Verdict}

law no_unseen_qa:
  for a: Bool
  for b: Bool
  {K.controls(K.Controls{a, b, False{}}) == False{} : Bool}

law all_controls:
  {K.controls(K.Controls{True{}, True{}, True{}}) == True{} : Bool}

law cancel_before_handoff:
  {K.withdraw(K.Open{}) == K.Withdrawn{} : K.Journal}

law cancellation_keeps_history:
  for +key: Nat
  {K.withdraw(K.Sent{key}) == K.Recalled{key} : K.Journal}

law pending_original_cannot_be_corrected:
  for key: Nat
  for old: Nat
  for verdict: K.Verdict
  {K.correct(K.Sending{key}, old, verdict) == K.Pause{} : K.Action}

law complete_edition_ships:
  {K.decide(K.Request{4n,K.Profile{K.Both{},K.Reader{1n,2n,2n,4n,1n},2n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,1n},[
      K.Story{1n,True{},2n,0n,K.Copy{2n,3n},K.Source{3n,1n,1n,1n,True{},8n},
        [K.Line{K.Copy{2n,3n},K.Check{3n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}},
      K.Story{2n,True{},1n,0n,K.Copy{1n,1n},K.Source{4n,2n,1n,4n,True{},2n},
        [K.Line{K.Copy{1n,1n},K.Check{4n,1n,K.Choice{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},2n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},
      K.Layout{0n,0n,0n,0n},K.TextOnly{},K.Screens{K.Pane{Nat.mul(32n,10n),True{}},K.Pane{Nat.mul(36n,10n),True{}},K.Pane{Nat.mul(75n,5n),True{}},K.Pane{Nat.mul(39n,10n),True{}},K.Pane{Nat.mul(128n,10n),True{}}}})
    == K.Ship{3n} : K.Verdict}

law wrong_day_before_other_defects:
  for seal: K.Seal
  for qa: K.Receipt
  {K.decide(K.Request{4n, K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},2n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n}, seal},
    K.Edition{3n, 4n, 0n, K.Copy{0n, 0n}, Nil{}}, qa) == K.Hold{K.WrongDay{}, 0n} : K.Verdict}

law permit:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,False{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.NotPermitted{},1n} : K.Verdict}
law row_recent:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,1n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.SourceGap{},1n} : K.Verdict}
law row_distinct:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},2n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}},
      K.Story{2n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,2n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.Repeated{},2n} : K.Verdict}
law title:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Both{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,1n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,1n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.MissingPart{},1n} : K.Verdict}
law row_order:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},2n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}},
      K.Story{2n,True{},2n,0n,K.Copy{1n,0n},K.Source{2n,2n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.WrongOrder{},2n} : K.Verdict}
law minimum:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,2n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.Diary{},1n} : K.Verdict}
law clocks:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,1n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.Diary{},1n} : K.Verdict}
law row_claims:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Unavailable{},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law later_lines:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,2n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},
       K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law later_rows:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},2n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}},
      K.Story{2n,False{},1n,0n,K.Copy{1n,0n},K.Source{2n,2n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.NotPermitted{},2n} : K.Verdict}
law upper_caps:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},
       K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law picture_cap:
  for panes: K.Screens
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,1n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.Pictures{2n,True{}},panes}) == K.Hold{K.BadArt{},0n} : K.Verdict}
law story_cap:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},0n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.TooMany{},0n} : K.Verdict}
law writer:
  for qa: K.Receipt
  for xs: List<&2,K.Story>
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,2n,K.Copy{1n,0n},xs},qa) == K.Hold{K.ReviewGap{},0n} : K.Verdict}
law topic:
  for qa: K.Receipt
  for xs: List<&2,K.Story>
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{0n,1n},xs},qa) == K.Hold{K.MissingPart{},0n} : K.Verdict}
law anchor:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{3n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law line_filled:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Both{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,1n},[K.Story{1n,True{},1n,0n,K.Copy{1n,1n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law first_actor:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{2n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law second_conf:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,1n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law conf_cap:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,101n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law score_floor:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Score{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},1n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law score_cap:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Score{},K.Mark{1n,False{},101n,2n},K.Mark{1n,True{},101n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law score_edge:
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Score{},K.Mark{1n,False{},2n,2n},K.Mark{1n,True{},2n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},
      K.Screens{K.Pane{Nat.mul(32n,10n),True{}},K.Pane{Nat.mul(36n,10n),True{}},K.Pane{Nat.mul(75n,5n),True{}},K.Pane{Nat.mul(39n,10n),True{}},K.Pane{Nat.mul(128n,10n),True{}}}}) == K.Ship{3n} : K.Verdict}
law choice_range:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,4n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Choice{},K.Mark{1n,False{},4n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law choice_target:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Choice{},K.Mark{1n,False{},0n,2n},K.Mark{1n,True{},3n,3n}}}],K.NoBook{}}]},qa) == K.Hold{K.ReviewGap{},1n} : K.Verdict}
law book_allowed:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},1n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law book_content:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.Book{Nil{}}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law opinion_flag:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,True{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law block_review:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law ref_fetched:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},2n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n},K.Source{2n,2n,1n,1n,False{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law ref_future:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{2n,2n,1n,5n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law ref_cap:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,True{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n},K.Source{2n,2n,1n,1n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law optional_twice:
  for qa: K.Receipt
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,False{},False{}}]},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n}]},
      K.Block{1n,False{},K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{1n,1n,1n,1n,True{},8n}]}]}}]},qa) == K.Hold{K.NotebookGap{},1n} : K.Verdict}
law old_background:
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,1n,1n,1n,0n,K.Supplement{True{},1n,[K.Section{1n,True{},True{}}]},0n,1n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,4n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],
      K.Book{[K.Block{1n,True{},K.Line{K.Copy{1n,0n},K.Check{2n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}},[K.Source{2n,2n,1n,1n,True{},8n}]}]}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.Pictures{1n,True{}},
      K.Screens{K.Pane{Nat.mul(32n,10n),True{}},K.Pane{Nat.mul(36n,10n),True{}},K.Pane{Nat.mul(75n,5n),True{}},K.Pane{Nat.mul(39n,10n),True{}},K.Pane{Nat.mul(128n,10n),True{}}}}) == K.Ship{3n} : K.Verdict}
law seal_kernel:
  for panes: K.Screens
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,5n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},panes}) == K.Hold{K.StaleBytes{},0n} : K.Verdict}
law stages:
  for panes: K.Screens
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},False{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},panes}) == K.Hold{K.Incomplete{},0n} : K.Verdict}
law independent:
  for panes: K.Screens
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},False{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},panes}) == K.Hold{K.Incomplete{},0n} : K.Verdict}
law static_qa:
  for panes: K.Screens
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},False{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},panes}) == K.Hold{K.Incomplete{},0n} : K.Verdict}
law nested:
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,1n,0n,0n},K.TextOnly{},
      K.Screens{K.Pane{Nat.mul(32n,10n),True{}},K.Pane{Nat.mul(36n,10n),True{}},K.Pane{Nat.mul(75n,5n),True{}},K.Pane{Nat.mul(39n,10n),True{}},K.Pane{Nat.mul(128n,10n),True{}}}}) == K.Hold{K.BadLayout{},0n} : K.Verdict}
law widths:
  {K.decide(K.Request{4n,K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},0n,0n},K.Seal{1n,2n,3n,4n}},
    K.Edition{4n,4n,1n,K.Copy{1n,0n},[K.Story{1n,True{},1n,0n,K.Copy{1n,0n},K.Source{1n,1n,1n,1n,True{},8n},
      [K.Line{K.Copy{1n,0n},K.Check{1n,1n,K.Confirm{},K.Mark{1n,False{},1n,2n},K.Mark{1n,True{},0n,3n}}}],K.NoBook{}}]},
    K.Receipt{K.Seal{1n,2n,3n,4n},True{},True{},True{},K.Controls{True{},True{},True{}},K.Layout{0n,0n,0n,0n},K.TextOnly{},
      K.Screens{K.Pane{Nat.mul(32n,10n),True{}},K.Pane{Nat.mul(36n,10n),True{}},K.Pane{Nat.mul(75n,5n),True{}},K.Pane{Nat.mul(39n,10n),True{}},K.Pane{Nat.mul(128n,10n),False{}}}}) == K.Hold{K.BadLayout{},0n} : K.Verdict}
law budget:
  {K.rework(K.Profile{K.Local{},K.Reader{1n,2n,2n,4n,1n},1n,5n,1n,1n,0n,K.Supplement{False{},0n,Nil{}},33n,0n},33n,False{}) == K.Stop{} : K.Next}
law recalled_resends:
  for +page: Nat
  for v: K.Verdict
  for b: K.Budget
  {K.reserve(K.Recalled{page}, v, b) == K.Step{K.Recalled{page}, K.Pause{}} : K.Step}
law refused_reopens:
  for v: K.Verdict
  for b: K.Budget
  {K.reserve(K.Refused{}, v, b) == K.Step{K.Refused{}, K.Pause{}} : K.Step}
law withdraw_sending:
  for +page: Nat
  {K.withdraw(K.Sending{page}) == K.Recalled{page} : K.Journal}
law record_open:
  for page: Nat
  {K.record(K.Open{}, page) == K.Open{} : K.Journal}
law correct_recalled:
  for page: Nat
  for old: Nat
  for v: K.Verdict
  {K.correct(K.Recalled{page}, old, v) == K.Pause{} : K.Action}
law correction_without_fallback:
  {K.reserve(K.Correction{9n}, K.Hold{K.ReviewGap{}, 1n}, K.Budget{9n, 4n, 73n}) == K.Step{K.Refused{}, K.Pause{}} : K.Step}
law correction_handoff:
  {K.reserve(K.Correction{9n}, K.Ship{73n}, K.Budget{9n, 4n, 9n}) == K.Step{K.Sending{73n}, K.New{73n}} : K.Step}
