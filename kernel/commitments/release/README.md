# A new yes needs a new ticket

The Elm Street editor has a checked page. Its contributor withdraws a poem.
At a later review they say yes again. The first ticket remains invalid:
the keeper must stage a new version and check the current scope and text.

`retain` is one step for a fixed ticket. Once false, it stays false on the
next observation, regardless of the inputs. `confirm` also requires passing
gates and a keeper. `revisit` exercises two observations, including the
positive path. The mutant forgets the first decision and would allow the old
copy to pass. This model never sends anything.

The caller must notice the withdrawal, bind the ticket to the actual version
and remember its invalidation. A file restored between two observations can
hide a change. A later external sender needs its own last-moment check. No
predicate here recalls an already delivered copy or proves what a person said.
