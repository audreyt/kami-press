import Base
import ./kernel.bend as K
import ./LAWS.bend as L

def L.payload_empty_incomplete(): {==}
def L.payload_sent_first(): {==}
def L.payload_sent_again(): {==}
def L.payload_failure_absorbs(sent): {==}

def L.payload_non_sent(batch):
  match batch:
    case K.EmptyBatch{}: {==}
    case K.SentBatch{}: {==}
    case K.BrokenBatch{}: {==}

def L.payload_bad_incomplete(): {==}
def L.platform_gateway(batch): {==}
def L.platform_claim_with_suffix(tail): {==}
def L.platform_embedded_claim_rejected(tail, batch): {==}
def L.platform_missing_notice(batch): {==}
def L.platform_no_payload(tail): {==}
def L.platform_bad_payload(tail): {==}
def L.platform_not_failed(sent, identified, reporter, batch): {==}

def L.platform_not_sent(failed, identified, reporter, batch):
  match failed:
    case True{}: {==}
    case False{}: {==}

def L.platform_no_id(failed, sent, reporter, batch):
  match failed:
    case False{}: {==}
    case True{}:
      match sent:
        case True{}: {==}
        case False{}: {==}

def L.platform_unknown_not_sent(reporter, batch): {==}
def L.platform_other_status(reporter, batch): {==}
def L.delivery_missing_time(trace, endpoint): {==}
def L.delivery_missing_id(trace, endpoint):
  match endpoint:
    case K.NoConfirmation{}: {==}
    case K.EndpointAck{_, _}: {==}

def L.delivery_mirror_model(): {==}
def L.delivery_mirror_lineage(bound): {==}
def L.delivery_mirror_binding(current):
  match current:
    case True{}: {==}
    case False{}: {==}

def absentPlatform(ack: Bool) -> {Bool.pick(K.Decision, Bool.and(ack, False{}), K.Advance{}, K.Hold{}) == K.Hold{} : K.Decision}:
  match ack:
    case True{}: {==}
    case False{}: {==}

def L.delivery_needs_mirror(key, rows, endpoint):
  absentPlatform(K.confirmed(key, endpoint))

def L.delivery_fanout_identified(owner, positive):
  match positive:
    case True{}: {==}
    case False{}: {==}

def L.delivery_fanout_join(content, owner): {==}
def L.delivery_no_recipients(content, owner): {==}
def L.positive_keys_compare_by_value(x, y): {==}

def stampRequired(grouped: Bool, +same: Bool, linked: Bool) ->
    {Bool.or(Bool.not(Bool.and(grouped, Bool.and(same, linked))), same) == True{} : Bool}:
  match grouped:
    case False{}: {==}
    case True{}:
      match same:
        case False{}: {==}
        case True{}:
          match linked:
            case False{}: {==}
            case True{}: {==}

def scopedFanoutRequired(+grouped: Bool, same: Bool, +linked: Bool) ->
    {Bool.or(Bool.not(Bool.and(grouped, Bool.and(same, linked))), Bool.and(grouped, linked)) == True{} : Bool}:
  match grouped:
    case False{}: {==}
    case True{}:
      match same:
        case False{}: {==}
        case True{}:
          match linked:
            case False{}: {==}
            case True{}: {==}

def L.delivery_matching_timestamp(key, stamp, grouped, content, owner, positive):
  stampRequired(grouped, K.sameKey(key, stamp), K.linkedFanout(content, owner, positive))

def L.delivery_group_and_fanout(key, stamp, grouped, content, owner, positive):
  scopedFanoutRequired(grouped, K.sameKey(key, stamp), K.linkedFanout(content, owner, positive))

def L.delivery_needs_transport(key, event, rows): {==}
def L.endpoint_binds_attempt_and_scope(key, ack, bound): {==}

def L.delivery_needs_endpoint(receipt, trace):
  match receipt:
    case K.Untimed{}: {==}
    case K.Timed{_}: {==}

def L.delivery_complete(): {==}
def L.fanout_is_not_endpoint(): {==}
def L.other_contents_fanout_held(): {==}
def L.another_attempts_endpoint_held(): {==}
def L.timed_accounting_rule(key, trace, endpoint): {==}
