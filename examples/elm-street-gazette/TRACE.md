# Override & Verification Trace (Fictional Example)

- **Keepers:** Mele Tupou and Dev Anand, jointly. Successor: Ruth Okafor.
- **Example overrides:**
  - `volunteer coordinator` — asked to hold direct replies and link the posted winter pantry notice (`https://example.org/elm-street/pantry-winter-hours`) instead of a social link.
  - `shift lead` — reminded the morning schedule to keep space for school pick-up times.
- **Verification:**
  ```sh
  bun cli/kami-press.ts verify examples/elm-street-gazette examples/elm-street-gazette/issue-001.html \
    --evidence examples/elm-street-gazette/evidence/index.json
  ```
- **Endoskeletal path (optional):** `collect` → `desk` → edit a copy of `desk/copy.template.json` as `copy.json` (plain text only) → `compose` → `verify`. The checked-in `copy.json` is bound to the structure edition of `evidence/index.json`; the controller supplies links, verbatim submission text, dates and markup.
