import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.appeal_interrupts(uncertain):
  match uncertain:
    case False{}: {==}
    case True{}: {==}

def L.clear_appeal_gets_a_caseworker(): {==}
def L.uncertainty_gets_bilingual_review(appeal): {==}
def L.uncertainty_holds_automation(appeal): {==}
def L.clear_uncontested_claim_can_proceed(): {==}
def L.decision_required(challenge, reply, repair): {==}
def L.challenge_required(reply, repair): {==}
def L.reply_required(repair): {==}
def L.missing_incident(remedy, test): {==}

def L.missing_remedy(incident, test):
  match incident:
    case 0n: {==}
    case 1n+_: {==}

def needs_both(first: Bool) -> {Bool.and(first, False{}) == False{} : Bool}:
  match first:
    case False{}: {==}
    case True{}: {==}

def L.reply_without_regression_is_incomplete(incident, remedy):
  match incident:
    case 0n: {==}
    case 1n+n: needs_both(K.same(1n+n, remedy))

def L.matching_records_complete_the_repair(n):
  match n:
    case 0n: {==}
    case 1n+p: L.matching_records_complete_the_repair(p)

def L.another_incidents_remedy_does_not_count(): {==}
def L.another_incidents_test_does_not_count(): {==}
def L.failed_regression_blocks_revision(history, repair): {==}
def L.passing_still_requires_a_complete_record(history, repair): {==}
def L.closure_cannot_change_credit(improved, accountable, independent): {==}
def L.no_positive_report(closed, accountable, independent): {==}
def L.no_accountable_source(closed, independent): {==}
def L.sentiment_alone_earns_nothing(): {==}
def L.supported_report_counts(closed): {==}

def L.missing_original_version_holds_repair(h, r, passed, a, c, t): {==}
def L.another_rules_appeal_does_not_count(): {==}
def L.another_versions_passing_test_does_not_count(): {==}
def L.tested_repair_of_the_applied_rule_counts(): {==}
