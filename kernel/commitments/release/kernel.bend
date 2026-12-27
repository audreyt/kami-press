import Base

# A ticket belongs to one frozen version. A new stage creates a different ticket.
def retain(live: Bool, consent: Bool, same_scope: Bool, same_version: Bool) -> Bool:
  Bool.and(live, Bool.and(consent, Bool.and(same_scope, same_version)))

def confirm(live: Bool, consent: Bool, same_scope: Bool, same_version: Bool, passed: Bool, keeper: Bool) -> Bool:
  Bool.and(retain(live, consent, same_scope, same_version), Bool.and(passed, keeper))

# Two observations separated by an edit or a change of mind.
def revisit(first: Bool, last: Bool) -> Bool:
  ticket = retain(True{}, first, True{}, True{})
  confirm(ticket, last, True{}, True{}, True{}, True{})
