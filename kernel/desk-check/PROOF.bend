import Base
import ./kernel.bend as K
import ./papers.bend as P
import ./LAWS.bend as L

# Facts about numbers that the laws below need.

law lt_past:
  for a: Nat
  for +extra: Nat
  {Nat.is_lt(a, 1n+Nat.add(a, extra)) == True{} : Bool}

def lt_past(a, extra):
  match a:
    case 0n:
      {==}
    case 1n+p:
      lt_past(p, extra)

law lt_self:
  for a: Nat
  {Nat.is_lt(a, a) == False{} : Bool}

def lt_self(a):
  match a:
    case 0n:
      {==}
    case 1n+p:
      lt_self(p)

law either_way:
  for b: Bool
  for +a: Nat
  {K.choose(b, a, a) == a : Nat}

def either_way(b, a):
  match b:
    case True{}:
      {==}
    case False{}:
      {==}

law same_self:
  for a: Nat
  {K.same(a, a) == True{} : Bool}

def same_self(a):
  match a:
    case 0n:
      {==}
    case 1n+p:
      same_self(p)

law same_past:
  for a: Nat
  for +extra: Nat
  {K.same(a, 1n+Nat.add(a, extra)) == False{} : Bool}

def same_past(a, extra):
  match a:
    case 0n:
      {==}
    case 1n+p:
      same_past(p, extra)

# The laws, in the order of LAWS.bend.

def L.a_program_never_leads_over_family_news(news):
  {==}

def L.on_a_quiet_day_a_program_may_lead():
  {==}

def L.family_life_may_always_lead(news):
  {==}

def L.a_family_members_work_may_always_lead(news):
  {==}

def L.the_season_may_always_lead(news):
  {==}

def L.a_program_item_counts_once(who, clock, chars, sourced, xs):
  {==}

def L.a_household_item_is_not_counted(who, clock, chars, sourced, xs):
  {==}

def L.a_program_item_adds_its_length(who, clock, chars, sourced, xs):
  {==}

def L.a_household_item_adds_no_length(who, clock, chars, sourced, xs):
  {==}

def L.an_item_without_a_source_is_counted(who, kind, clock, chars, xs):
  {==}

def L.an_item_with_a_source_is_not(who, kind, clock, chars, xs):
  {==}

def L.a_clock_item_lengthens_the_chain(who, kind, chars, sourced, xs, now, best):
  {==}

def L.one_item_without_a_clock_breaks_the_chain(who, kind, chars, sourced, xs, now, best):
  {==}

def L.the_longer_run_is_kept(a, extra):
  %Equal.sym(Bool, Nat.is_lt(a, 1n+Nat.add(a, extra)), True{}, lt_past(a, extra)) : {K.choose(_, 1n+Nat.add(a, extra), a) == 1n+Nat.add(a, extra) : Nat}
  {==}

def L.an_equal_run_changes_nothing(a):
  either_way(Nat.is_lt(a, a), a)

def L.with_no_items_left_the_longer_run_stands(now, best):
  {==}

def L.three_then_a_break_then_one_is_three():
  {==}

def L.required_text_is_never_overquoted(limit, quoted, plain):
  {==}

def L.required_text_needs_a_plain_sentence(quoted):
  {==}

def L.a_plain_sentence_is_enough(quoted):
  {==}

def L.a_short_quotation_needs_no_sentence(quoted, plain):
  {==}

def L.an_unexplained_notice_is_found_wherever_it_stands(quoted, later, rest):
  {==}

def L.an_overquoted_notice_is_found_wherever_it_stands():
  {==}

def L.other_official_text_over_the_limit_is_refused(limit, extra, plain):
  lt_past(limit, extra)

def L.other_official_text_at_the_limit_passes(limit, plain):
  lt_self(limit)

def L.a_story_without_household_sources_is_not_measured(stretch, small, again, told):
  lt_self(again)

def L.a_day_named_too_often_is_padding(stretch, small, again, extra, told):
  lt_past(again, extra)

def L.writing_is_borne_out_by_writing():
  {==}

def L.writing_is_not_borne_out_by_proposing():
  {==}

def L.writing_is_not_borne_out_by_merging():
  {==}

def L.writing_is_not_borne_out_by_talk():
  {==}

def L.writing_is_not_borne_out_by_a_branch_update():
  {==}

def L.proposing_is_borne_out_by_writing():
  {==}

def L.proposing_is_borne_out_by_proposing():
  {==}

def L.proposing_is_not_borne_out_by_merging():
  {==}

def L.proposing_is_not_borne_out_by_talk():
  {==}

def L.proposing_is_not_borne_out_by_a_branch_update():
  {==}

def L.a_story_full_of_clock_times_is_found_wherever_it_stands():
  {==}

def L.with_no_story_no_clock_time_is_told(limit):
  {==}

def L.merging_is_not_borne_out_by_writing():
  {==}

def L.merging_is_not_borne_out_by_proposing():
  {==}

def L.merging_is_borne_out_by_merging():
  {==}

def L.merging_is_not_borne_out_by_talk():
  {==}

def L.merging_is_not_borne_out_by_a_branch_update():
  {==}

def L.talk_is_borne_out_by_any_record_of_the_person(shown):
  {==}

def L.a_push_is_borne_out_by_any_record_of_the_person(shown):
  {==}

def L.a_record_bears_out_its_author(who):
  same_self(who)

def L.another_persons_record_bears_out_nothing(who, extra):
  same_past(who, extra)

def L.a_record_without_an_author_bears_out_nothing(who, told, shown):
  {==}

def L.nobody_is_not_somebody(who):
  {==}

def L.with_no_record_nothing_is_borne_out(who, told):
  {==}

def L.with_no_record_nothing_is_spoiled(who, told):
  {==}

def L.ones_own_branch_update_spoils_a_telling_of_writing(who):
  same_self(who)

def L.another_persons_branch_update_spoils_nothing(who, extra):
  same_past(who, extra)

def L.a_branch_update_spoils_no_telling_of_proposing(who, by):
  {==}

def L.a_branch_update_spoils_no_telling_of_merging(who, by):
  {==}

def L.a_branch_update_spoils_no_telling_of_talk(who, by):
  {==}

def L.a_branch_update_spoils_no_telling_of_a_branch_update(who, by):
  {==}

def L.writing_beside_a_telling_of_writing_spoils_nothing(who, by):
  {==}

def L.proposing_beside_a_telling_of_writing_spoils_nothing(who, by):
  {==}

def L.merging_beside_a_telling_of_writing_spoils_nothing(who, by):
  {==}

def L.talk_beside_a_telling_of_writing_spoils_nothing(who, by):
  {==}

def L.nothing_wrong_means_release():
  {==}

def L.every_reason_reaches_the_editor(r, rs):
  {==}

def L.a_quiet_day_is_released(l):
  match l:
    case K.Limits{a, b, c, d, e, f, g, h, i}:
      match a b c e:
        case 0n 0n 0n 0n:
          {==}
        case 0n 0n 0n 1n+_:
          {==}
        case 0n 0n 1n+_ 0n:
          {==}
        case 0n 0n 1n+_ 1n+_:
          {==}
        case 0n 1n+_ 0n 0n:
          {==}
        case 0n 1n+_ 0n 1n+_:
          {==}
        case 0n 1n+_ 1n+_ 0n:
          {==}
        case 0n 1n+_ 1n+_ 1n+_:
          {==}
        case 1n+_ 0n 0n 0n:
          {==}
        case 1n+_ 0n 0n 1n+_:
          {==}
        case 1n+_ 0n 1n+_ 0n:
          {==}
        case 1n+_ 0n 1n+_ 1n+_:
          {==}
        case 1n+_ 1n+_ 0n 0n:
          {==}
        case 1n+_ 1n+_ 0n 1n+_:
          {==}
        case 1n+_ 1n+_ 1n+_ 0n:
          {==}
        case 1n+_ 1n+_ 1n+_ 1n+_:
          {==}

def L.a_paper_at_the_limits_is_released():
  {==}

def L.one_program_too_many_is_refused():
  {==}

def L.one_character_too_many_is_refused():
  {==}

def L.one_clock_too_many_is_refused():
  {==}

def L.one_clock_time_too_many_in_a_story_is_refused():
  {==}

def L.one_quoted_character_too_many_is_refused():
  {==}

def L.required_text_without_a_sentence_is_refused():
  {==}

def L.a_wrong_credit_is_refused():
  {==}

def L.a_program_that_leads_over_news_is_refused():
  {==}

def L.one_repeat_too_many_is_refused():
  {==}

def L.a_stray_photograph_is_refused():
  {==}

def L.an_item_without_a_source_is_refused():
  {==}

def L.one_character_past_its_sources_is_refused():
  {==}

def L.one_character_past_a_small_story_is_refused():
  {==}

def L.one_day_named_once_more_is_refused():
  {==}

def L.a_merge_told_as_writing_is_refused():
  {==}

def L.a_branch_update_told_as_writing_is_refused():
  {==}

def L.a_proposal_told_as_writing_is_refused():
  {==}

def L.a_deed_from_a_record_without_an_author_is_refused():
  {==}

def L.an_unsupported_relation_is_refused():
  {==}

def L.a_release_goes_out_unmarked(rest, left, held, at, kept, nth):
  {==}

def L.an_unsafe_version_is_passed_over_and_uses_no_try(v, rest, left, held, at, kept, nth):
  {==}

def L.after_an_unsafe_version_a_released_one_is_still_read(v, rest, left, held, at, kept, nth):
  {==}

def L.an_unsafe_last_version_changes_nothing(v, left, held, at, kept, nth):
  {==}

def L.drafts_that_could_not_be_sent_leave_the_tries_whole():
  {==}

def L.after_drafts_that_could_not_be_sent_the_first_sendable_one_goes_out_marked():
  {==}

def L.when_no_draft_could_be_sent_style_sends_nothing():
  {==}

def L.style_never_sends_an_unsafe_paper(v, tries):
  match tries:
    case 0n:
      {==}
    case 1n+less:
      {==}

def L.after_the_last_try_the_paper_goes_out_marked(rs, rest, nth):
  {==}

def L.a_safe_version_always_brings_one_paper(ts, left, at, kept, nth):
  match ts:
    case Nil{}:
      {==}
    case Con{K.Try{safe, v}, +rest}:
      match safe:
        case False{}:
          L.a_safe_version_always_brings_one_paper(rest, left, at, kept, 1n+nth)
        case True{}:
          match v:
            case K.Release{}:
              {==}
            case K.Refuse{+rs}:
              match left:
                case 0n:
                  {==}
                case 1n+less:
                  L.a_safe_version_always_brings_one_paper(rest, less, K.choose(K.keeps(True{}, kept, K.burden(rs)), at, nth), K.choose(K.keeps(True{}, kept, K.burden(rs)), kept, K.burden(rs)), 1n+nth)

def L.style_never_costs_the_family_its_paper(v, rest, tries):
  match v:
    case K.Release{}:
      {==}
    case K.Refuse{+rs}:
      match tries:
        case 0n:
          {==}
        case 1n+less:
          L.a_safe_version_always_brings_one_paper(rest, less, 0n, K.burden(rs), 1n)

def L.settling_starts_with_nothing_kept(ts, tries):
  {==}

def L.no_reasons_weigh_nothing():
  {==}

def L.a_fault_of_style_weighs_one():
  {==}

def L.a_fault_of_fact_weighs_ten():
  {==}

def L.padding_is_a_fault_of_style():
  {==}

def L.anothers_work_weighs_as_a_missing_source():
  {==}

def L.a_wrong_relation_weighs_as_a_missing_source():
  {==}

def L.one_paper_is_one(nth, marked):
  {==}

def L.a_held_paper_is_none():
  {==}

def L.the_tries_are_fixed():
  {==}

def L.the_lighter_version_goes_out():
  {==}

def L.a_heavier_later_version_does_not_replace_it():
  {==}

def L.on_a_tie_the_later_version_goes_out():
  {==}

def L.a_fault_of_fact_outweighs_all_style():
  {==}

def L.a_missing_source_is_a_fault_of_fact():
  {==}

def L.a_wrong_relation_is_a_fault_of_fact():
  {==}

def L.giving_a_person_anothers_work_is_a_fault_of_fact():
  {==}

def L.a_log_is_refused():
  {==}

def L.an_edited_paper_is_released():
  {==}

def L.a_padded_page_with_a_wrong_relation_is_refused():
  {==}

def L.a_page_that_gives_a_person_anothers_work_is_refused():
  {==}

def L.a_story_told_as_a_timetable_is_refused():
  {==}

# Calendar labels

def L.january_after_december_is_next_year(year):
  {==}

def L.other_months_do_not_roll_forward(year, issue, later):
  {==}

def L.january_in_november_is_not_inferred_as_next_year(year):
  {==}

def L.keep_the_short_label_when_it_is_exact(year):
  match year:
    case 0n:
      {==}
    case 1n+p:
      L.keep_the_short_label_when_it_is_exact(p)

def L.next_february_needs_its_year():
  {==}

law choose_successors:
  for +b: Bool
  for +x: Nat
  for +y: Nat
  {K.choose(b, 1n+x, 1n+y) == 1n+K.choose(b, x, y) : Nat}

def choose_successors(b, x, y):
  match b:
    case False{}: {==}
    case True{}: {==}

def L.the_printed_date_keeps_its_year(inferred, event):
  match inferred event:
    case 0n 0n: {==}
    case 0n 1n+_: {==}
    case 1n+_ 0n: {==}
    case 1n+p 1n+q:
      %L.the_printed_date_keeps_its_year(p, q) : {K.choose(K.print_year(p, q), 1n+q, 1n+p) == 1n+_ : Nat}
      choose_successors(K.print_year(p, q), q, p)
