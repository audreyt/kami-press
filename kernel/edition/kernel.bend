# allow: SIZE_OK — one structural kernel: the mutation runner edits only its root.
import Base

type Language is Data:
  Local{}
  Both{}
type Copy is Data:
  Copy{local: Nat, english: Nat}
type Reader is Data:
  Reader{actor: Nat, confidence: Nat, score: Nat, size: Nat, wanted: Nat}
type Section is Data:
  Section{id: Nat, required: Bool, interpretation: Bool}
type Supplement is Data:
  Supplement{enabled: Bool, references: Nat, sections: List<&2, Section>}
type Profile is Data:
  Profile{language: Language, reader: Reader, stories: Nat, age: Nat, lines: Nat, minimum: Nat, clocks: Nat, supplement: Supplement, repairs: Nat, pictures: Nat}
type Guidance is Data:
  Guidance{language: Language, reader: Reader, day: Nat}
type Source is Data:
  Source{page: Nat, url: Nat, label: Nat, day: Nat, success: Bool, body: Nat}
type Question is Data:
  Confirm{}
  Choice{}
  Score{}
type Answer is Data:
  Unavailable{}
  Mark{actor: Nat, reversed: Bool, value: Nat, confidence: Nat}
type Check is Data:
  Check{page: Nat, passages: Nat, question: Question, first: Answer, second: Answer}
type Line is Data:
  Line{text: Copy, check: Check}
type Block is Data:
  Block{section: Nat, interpretation: Bool, line: Line, references: List<&2, Source>}
type Notebook is Data:
  NoBook{}
  Book{blocks: List<&2, Block>}
type Story is Data:
  Story{id: Nat, permitted: Bool, weight: Nat, clocks: Nat, title: Copy, primary: Source, claims: List<&2, Line>, notebook: Notebook}
type Edition is Data:
  Edition{day: Nat, evidenceDay: Nat, writer: Nat, topic: Copy, stories: List<&2, Story>}
type Slot is Data:
  Lead{}
  Second{}
  Brief{}
  Omit{}
type Keys is Data:
  Keys{id: Nat, url: Nat, page: Nat}
type Reason is Data:
  WrongDay{}
  EmptyIssue{}
  TooMany{}
  NotPermitted{}
  MissingPart{}
  SourceGap{}
  Repeated{}
  WrongOrder{}
  Diary{}
  ReviewGap{}
  NotebookGap{}
  BadLayout{}
  BadArt{}
  Incomplete{}
  StaleBytes{}
  WorkerFailed{}
type Verdict is Data:
  Hold{reason: Reason, index: Nat}
  Ship{page: Nat}
  Checked{}
type Seal is Data:
  Seal{evidence: Nat, profile: Nat, page: Nat, kernel: Nat}
type Layout is Data:
  Layout{missing: Nat, nested: Nat, obscured: Nat, stray: Nat}
type Art is Data:
  TextOnly{}
  Pictures{count: Nat, reviewed: Bool}
type Pane is Data:
  Pane{width: Nat, passed: Bool}
type Screens is Data:
  Screens{a: Pane, b: Pane, c: Pane, d: Pane, e: Pane}
type Controls is Data:
  Controls{offline: Bool, functional: Bool, tested: Bool}
type Receipt is Data:
  Receipt{observed: Seal, stages: Bool, independent: Bool, staticQA: Bool, controls: Controls, layout: Layout, art: Art, screens: Screens}
type Request is Data:
  Request{target: Nat, profile: Profile, expected: Seal}
type Next is Data:
  Retry{left: Nat}
  Stop{}
type Budget is Data:
  Budget{remaining: Nat, reserve: Nat, legacy: Nat}
type Action is Data:
  New{page: Nat}
  Legacy{page: Nat}
  Pause{}
type Journal is Data:
  Open{}
  Correction{original: Nat}
  Sending{page: Nat}
  Sent{page: Nat}
  Withdrawn{}
  Recalled{page: Nat}
  Refused{}
type Step is Data:
  Step{journal: Journal, action: Action}

def positive(n: Nat) -> Bool:
  Nat.is_gt(n, 0n)

def bound(+expected: Nat, actual: Nat) -> Bool:
  positive(expected) && Nat.is_eq(expected, actual)

def dates(+target: Nat, issue: Nat, evidence: Nat) -> Bool:
  bound(target, issue) && bound(target, evidence)

def recent(+day: Nat, +source: Nat, age: Nat) -> Bool:
  positive(source) && Nat.is_le(source, day) && Nat.is_le(Nat.sub(day, source), age)

def fetched(s: Source) -> Bool:
  match s:
    case Source{id, url, label, day, success, body}:
      success && positive(body) && positive(id) && positive(url) && positive(label) && positive(day)

def filled(language: Language, text: Copy) -> Bool:
  match language text:
    case Local{} Copy{a, _}: positive(a)
    case Both{} Copy{a, b}: positive(b) && positive(a)

def answers(r: Reader, q: Question, +a: Nat, +b: Nat) -> Bool:
  match r q:
    case _ Confirm{}: Nat.is_eq(a, 1n) && Nat.is_eq(b, 0n)
    case Reader{_, _, _, +size, wanted} Choice{}:
      Nat.is_gt(size, 1n) && Nat.is_lt(a, size) && Nat.is_eq(a, wanted) && Nat.is_eq(b, Nat.sub(size, 1n+a))
    case Reader{_, _, +floor, _, _} Score{}:
      positive(floor) && Nat.is_eq(a, b) && Nat.is_le(a, 100n) && Nat.is_ge(a, floor)

def credible(+floor: Nat, +confidence: Nat) -> Bool:
  positive(floor) && Nat.is_ge(confidence, floor) && Nat.is_le(confidence, 100n)

def agree(+r: Reader, q: Question, a: Answer, b: Answer) -> Bool:
  match r a b:
    case Reader{actor, floor, _, _, _} Mark{x, False{}, u, c} Mark{y, True{}, v, d}:
      bound(actor, x) && bound(actor, y) && credible(floor, c) && credible(floor, d) && answers(r, q, u, v)
    case _ _ _: False{}

def review(reader: Reader, page: Nat, check: Check) -> Bool:
  match check:
    case Check{anchor, count, q, a, b}:
      Nat.is_eq(count, 1n) && bound(page, anchor) && agree(reader, q, a, b)

def supported(g: Guidance, page: Nat, l: Line) -> Bool:
  match g l:
    case Guidance{lang, reader, _} Line{text, check}:
      filled(lang, text) && review(reader, page, check)

def every_line(xs: List<&2, Line>, +g: Guidance, +page: Nat) -> Bool:
  match xs:
    case Nil{}: True{}
    case Con{x, rest}: supported(g, page, x) && every_line(rest, g, page)

def within(+size: Nat, cap: Nat) -> Bool:
  positive(size) && Nat.is_le(size, cap)

def claims(g: Guidance, page: Nat, cap: Nat, +xs: List<&2, Line>) -> Bool:
  within(List.length(&2, Line, xs), cap) && every_line(xs, g, page)

def tally(same: Bool, count: Nat) -> Nat:
  match same:
    case True{}: 1n+count
    case False{}: count

def occurrences(xs: List<&2, Block>, +id: Nat) -> Nat:
  match xs:
    case Nil{}: 0n
    case Con{Block{s, _, _, _}, rest}:
      tally(Nat.is_eq(s, id), occurrences(rest, id))

def absent(rs: List<&2, Section>, +id: Nat) -> Bool:
  match rs:
    case Nil{}: True{}
    case Con{Section{k, _, _}, rest}: Nat.is_ne(k, id) && absent(rest, id)

def inventory(rs: List<&2, Section>, +xs: List<&2, Block>) -> Bool:
  match rs:
    case Nil{}: True{}
    case Con{Section{+id, required, _}, +rest}:
      +count = occurrences(xs, id)
      positive(id) && absent(rest, id) && Bool.pick(Bool, required, Nat.is_eq(count, 1n),
        Nat.is_le(count, 1n)) && inventory(rest, xs)

def admitted(rs: List<&2, Section>, +id: Nat, +opinion: Bool) -> Bool:
  match rs:
    case Nil{}: False{}
    case Con{Section{k, _, flag}, rest}:
      Bool.pick(Bool, Nat.is_eq(k, id), Bool.not(Bool.xor(opinion, flag)), admitted(rest, id, opinion))

def references(xs: List<&2, Source>, +day: Nat) -> Bool:
  match xs:
    case Nil{}: True{}
    case Con{+x, rest}:
      Source{_, _, _, date, _, _} = x
      fetched(x) && Nat.is_le(date, day) && references(rest, day)

def anchored(+g: Guidance, line: Line, +refs: List<&2, Source>, cap: Nat) -> Bool:
  match g refs:
    case _ Nil{}: False{}
    case Guidance{_, _, day} Con{Source{page, _, _, _, _, _}, rest}:
      Nat.is_le(1n+List.length(&2, Source, rest), cap) && references(refs, day) && supported(g, page, line)

def blocks(xs: List<&2, Block>, +g: Guidance, +rs: List<&2, Section>, +cap: Nat) -> Bool:
  match xs:
    case Nil{}: True{}
    case Con{Block{s, opinion, line, refs}, rest}:
      admitted(rs, s, opinion) && anchored(g, line, refs, cap) && blocks(rest, g, rs, cap)

def contents(s: Supplement, g: Guidance, +xs: List<&2, Block>) -> Bool:
  match s:
    case Supplement{enabled, cap, +rules}:
      enabled && positive(List.length(&2, Block, xs)) && inventory(rules, xs) && blocks(xs, g, rules, cap)

def notebook(s: Supplement, g: Guidance, book: Notebook) -> Bool:
  match book:
    case NoBook{}: True{}
    case Book{xs}: contents(s, g, xs)

def slot(permitted: Bool, weight: Nat, n: Nat) -> Slot:
  match permitted weight n:
    case False{} _ _: Omit{}
    case True{} 0n _: Omit{}
    case True{} 1n+_ 0n: Lead{}
    case True{} 1n+_ 1n+0n: Second{}
    case True{} 1n+_ 1n+1n+_: Brief{}

def ordered(previous: Nat, current: Nat) -> Bool:
  Nat.is_ge(previous, current)

def distinct(+key: Keys, seen: List<&2, Keys>) -> Bool:
  match key seen:
    case Keys{id, url, page} Nil{}: positive(id) && positive(url) && positive(page)
    case Keys{id, url, page} Con{Keys{i, u, p}, rest}:
      Nat.is_ne(url, u) && Nat.is_ne(id, i) && Nat.is_ne(page, p) && distinct(key, rest)

def guard(ok: Bool, reason: Reason, index: Nat, rest: Verdict) -> Verdict:
  Bool.pick(Verdict, ok, rest, Hold{reason, index})

def row(+p: Profile, +day: Nat, x: Story, +n: Nat, last: Nat, seen: List<&2, Keys>) -> Verdict:
  match p x:
    case Profile{lang, r, _, age, limit, minimum, clocks, books, _, _} Story{id, permit, +weight, times, title, +source, lines, book}:
      Source{+page, url, _, date, _, _} = source
      +g = {Guidance{lang, r, day} : Guidance}
      guard(permit, NotPermitted{}, n,
      guard(fetched(source) && recent(day, date, age), SourceGap{}, n,
      guard(distinct(Keys{id, url, page}, seen), Repeated{}, n,
      guard(filled(lang, title), MissingPart{}, n,
      guard(ordered(last, weight), WrongOrder{}, n,
      guard(positive(weight) && Nat.is_ge(weight, minimum) && Nat.is_le(times, clocks), Diary{}, n,
      guard(claims(g, page, limit, lines), ReviewGap{}, n,
      guard(notebook(books, g, book), NotebookGap{}, n, Checked{}))))))))

def first(v: Verdict, rest: Verdict) -> Verdict:
  match v:
    case Checked{}: rest
    case Hold{r, i}: Hold{r, i}
    case Ship{_}: Hold{Incomplete{}, 0n}

def rows(xs: List<&2, Story>, +p: Profile, +day: Nat, +n: Nat, last: Nat, +seen: List<&2, Keys>) -> Verdict:
  match xs:
    case Nil{}: Checked{}
    case Con{+x, rest}:
      Story{id, _, weight, _, _, Source{page, url, _, _, _, _}, _, _} = x
      first(row(p, day, x, n, last, seen), rows(rest, p, day, 1n+n, weight, Keys{id, url, page} <> seen))

def items(+p: Profile, day: Nat, +xs: List<&2, Story>) -> Verdict:
  match p xs:
    case _ Nil{}: Hold{EmptyIssue{}, 0n}
    case Profile{_, _, cap, _, _, _, _, _, _, _} Con{Story{_, _, weight, _, _, _, _, _}, _}:
      guard(Nat.is_le(List.length(&2, Story, xs), cap), TooMany{}, 0n, rows(xs, p, day, 1n, weight, Nil{}))

def inspect(target: Nat, +p: Profile, edition: Edition) -> Verdict:
  match p edition:
    case Profile{lang, Reader{actor, _, _, _, _}, _, _, _, _, _, _, _, _} Edition{+day, evidence, writer, topic, xs}:
      guard(dates(target, day, evidence), WrongDay{}, 0n,
      guard(bound(actor, writer), ReviewGap{}, 0n,
      guard(filled(lang, topic), MissingPart{}, 0n, items(p, day, xs))))

def layout(l: Layout) -> Bool:
  match l:
    case Layout{missing, nested, obscured, stray}:
      Nat.is_eq(missing, 0n) && Nat.is_eq(nested, 0n) && Nat.is_eq(obscured, 0n) && Nat.is_eq(stray, 0n)

def art(cap: Nat, a: Art) -> Bool:
  match a:
    case TextOnly{}: True{}
    case Pictures{n, reviewed}: reviewed && within(n, cap)

def viewport(expected: Nat, pane: Pane) -> Bool:
  match pane:
    case Pane{width, passed}: passed && Nat.is_eq(expected, width)

def widths(s: Screens) -> Bool:
  match s:
    case Screens{a, b, c, d, e}:
      viewport(Nat.mul(32n, 10n), a) && viewport(Nat.mul(36n, 10n), b) &&
        viewport(Nat.mul(75n, 5n), c) && viewport(Nat.mul(39n, 10n), d) && viewport(Nat.mul(128n, 10n), e)

def sealed(a: Seal, b: Seal) -> Bool:
  match a b:
    case Seal{e, p, h, k} Seal{x, y, z, w}:
      bound(e, x) && bound(p, y) && bound(h, z) && bound(k, w)

def controls(c: Controls) -> Bool:
  match c:
    case Controls{offline, functional, tested}: tested && offline && functional

def finish(v: Verdict, +expected: Seal, qa: Receipt, cap: Nat) -> Verdict:
  match v:
    case Hold{r, i}: Hold{r, i}
    case Ship{_}: Hold{Incomplete{}, 0n}
    case Checked{}:
      match expected qa:
        case Seal{_, _, page, _} Receipt{observed, stages, independent, staticQA, ui, facts, pictures, panes}:
          guard(sealed(expected, observed), StaleBytes{}, 0n,
          guard(stages && independent && staticQA && controls(ui), Incomplete{}, 0n,
          guard(art(cap, pictures), BadArt{}, 0n,
          guard(layout(facts) && widths(panes), BadLayout{}, 0n, Ship{page}))))

def decide(request: Request, edition: Edition, qa: Receipt) -> Verdict:
  match request:
    case Request{day, +profile, seal}:
      Profile{_, _, _, _, _, _, _, _, _, cap} = profile
      finish(inspect(day, profile, edition), seal, qa, cap)

def repair(left: Nat, repeat: Bool) -> Next:
  match left:
    case 0n: Stop{}
    case 1n+n: Bool.pick(Next, repeat, Stop{}, Retry{n})

def rework(profile: Profile, used: Nat, repeat: Bool) -> Next:
  match profile:
    case Profile{_, _, _, _, _, _, _, _, cap, _}: repair(Nat.sub(cap, used), repeat)

def fallback(legacy: Nat) -> Action:
  match legacy:
    case 0n: Pause{}
    case 1n+n: Legacy{1n+n}

def select(verdict: Verdict, clock: Budget) -> Action:
  match verdict clock:
    case Ship{+page} Budget{remaining, reserve, legacy}:
      Bool.pick(Action, Nat.is_gt(remaining, reserve) && positive(page), New{page}, fallback(legacy))
    case _ Budget{_, _, legacy}: fallback(legacy)

def register(action: Action) -> Step:
  match action:
    case New{+p}: Step{Sending{p}, New{p}}
    case Legacy{+p}: Step{Sending{p}, Legacy{p}}
    case Pause{}: Step{Refused{}, Pause{}}

def replacement(+original: Nat, v: Verdict, b: Budget) -> Action:
  match v b:
    case Ship{+p} Budget{remaining, reserve, _}:
      Bool.pick(Action, positive(original) && Nat.is_ne(original, p), select(Ship{p}, Budget{remaining, reserve, 0n}), Pause{})
    case _ _: Pause{}

def reserve(j: Journal, verdict: Verdict, clock: Budget) -> Step:
  match j:
    case Open{}: register(select(verdict, clock))
    case Correction{p}: register(replacement(p, verdict, clock))
    case Sending{p}: Step{Sending{p}, Pause{}}
    case Sent{p}: Step{Sent{p}, Pause{}}
    case Withdrawn{}: Step{Withdrawn{}, Pause{}}
    case Recalled{p}: Step{Recalled{p}, Pause{}}
    case Refused{}: Step{Refused{}, Pause{}}

def withdraw(j: Journal) -> Journal:
  match j:
    case Sent{p}: Recalled{p}
    case Sending{p}: Recalled{p}
    case Recalled{p}: Recalled{p}
    case _: Withdrawn{}

def record(+j: Journal, receiptPage: Nat) -> Journal:
  match j:
    case Sending{+p}: Bool.pick(Journal, bound(p, receiptPage), Sent{p}, Sending{p})
    case _: j

def correct(j: Journal, original: Nat, verdict: Verdict) -> Action:
  match j verdict:
    case Sent{+p} Ship{+page}:
      Bool.pick(Action, bound(p, original) && Nat.is_ne(p, page) && positive(page), New{page}, Pause{})
    case _ _: Pause{}
