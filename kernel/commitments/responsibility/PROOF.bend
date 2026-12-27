import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.no_owner_no_assignment(authority, need, funds):
  {==}

def L.money_does_not_confer_authority(need, funds):
  {==}

def L.resources_must_cover_the_duty(need, funds):
  {==}

def L.adoption_answers_the_recommendation(reason, remedy):
  {==}

def L.deviation_needs_reason_and_remedy(reason, remedy):
  {==}

def L.a_promise_is_not_delivery(age, due, named, authority, need, funds):
  {==}

def L.delivery_counts_through_the_deadline(age, due):
  {==}

def L.upgrades_intersect_existing_permissions(prior, first, next):
  match prior:
    case False{}:
      {==}
    case True{}:
      {==}

def L.new_capability_cannot_open_an_ungranted_action(age, due, capable, named, authority, need, funds):
  {==}

def L.the_brake_holds_every_action(age, due, prior, capable, named, authority, need, funds):
  {==}

def L.outstanding_cases_may_start_only_before_the_deadline(age, due):
  {==}

def L.unfunded_flood_case_waits():
  {==}

def L.reversal_restores_the_prior_rule(prior, interim, remaining):
  {==}

def L.expiry_restores_the_prior_rule(prior, interim):
  {==}

def L.a_live_exception_stays_temporary(prior, interim, remaining):
  {==}

def L.restoring_time_cannot_revive_a_reversed_exception(prior, interim, remaining, reverse, reset):
  {==}

def L.reversal_reinstates_a_previously_enabled_waiver():
  {==}
