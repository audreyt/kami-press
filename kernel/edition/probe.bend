import Base
import ./kernel.bend as K

def reader() -> K.Reader:
  K.Reader{4n, 77n, 66n, 4n, 1n}

def rules() -> List<&2, K.Section>:
  [K.Section{13n, True{}, False{}}, K.Section{17n, False{}, True{}}]

def options() -> K.Supplement:
  K.Supplement{True{}, 2n, rules()}

def fixture(r: K.Reader, cap: Nat, s: K.Supplement) -> K.Profile:
  K.Profile{K.Both{}, r, cap, 35n, 2n, 6n, 44n, s, 33n, 38n}

def settings() -> K.Profile:
  fixture(reader(), 34n, options())

def check(x: Nat, y: Nat, confidence: Nat) -> K.Check:
  K.Check{9n, 1n, K.Confirm{}, K.Mark{4n, False{}, x, confidence}, K.Mark{4n, True{}, y, 82n}}

def story(day: Nat, review: K.Check, book: K.Notebook) -> K.Story:
  K.Story{1n, True{}, 6n, 0n, K.Copy{7n, 18n}, K.Source{9n, 5n, 3n, day, True{}, 80n},
    [K.Line{K.Copy{6n, 12n}, review}], book}

def source(day: Nat) -> K.Source:
  K.Source{9n, 5n, 3n, day, True{}, 80n}

def first() -> K.Answer:
  K.Mark{4n, False{}, 1n, 80n}

def yes() -> K.Answer:
  K.Mark{4n, True{}, 0n, 81n}

def line(n: Nat, page: Nat, a: K.Answer, b: K.Answer) -> K.Line:
  K.Line{K.Copy{1n, n}, K.Check{page, 1n, K.Confirm{}, a, b}}

def valid_line() -> K.Line:
  line(1n, 9n, first(), yes())

def block(opinion: Bool, page: Nat, refs: List<&2, K.Source>) -> K.Block:
  K.Block{13n, opinion, line(1n, page, first(), yes()), refs}

def entry() -> K.Block:
  block(False{}, 9n, [source(1n)])

def extra() -> K.Block:
  K.Block{17n, True{}, valid_line(), [source(2n)]}

def book(day: Nat, opinion: Bool) -> K.Notebook:
  K.Book{[block(Bool.not(opinion), 9n, [source(day)]), extra()]}

def seal(page: Nat) -> K.Seal:
  K.Seal{71n, 72n, page, 74n}

def screens(width: Nat, last: Bool) -> K.Screens:
  K.Screens{K.Pane{Nat.mul(32n, 10n), True{}},
    K.Pane{Nat.mul(36n, 10n), True{}}, K.Pane{Nat.mul(75n, 5n), True{}},
    K.Pane{width, True{}}, K.Pane{Nat.mul(128n, 10n), last}}

def qa(page: Nat, width: Nat, last: Bool) -> K.Receipt:
  K.Receipt{seal(page), True{}, True{}, True{}, K.Controls{True{}, True{}, True{}},
    K.Layout{0n, 0n, 0n, 0n}, K.TextOnly{}, screens(width, last)}

def good() -> K.Receipt:
  qa(73n, Nat.mul(39n, 10n), True{})

def attest(k: Nat, stages: Bool, separate: Bool, staticQA: Bool) -> K.Receipt:
  K.Receipt{K.Seal{71n, 72n, 73n, k}, stages, separate, staticQA, K.Controls{True{}, True{}, True{}},
    K.Layout{0n, 0n, 0n, 0n}, K.TextOnly{}, screens(Nat.mul(39n, 10n), True{})}

def illustrated(n: Nat) -> K.Receipt:
  K.Receipt{seal(73n), True{}, True{}, True{}, K.Controls{True{}, True{}, True{}},
    K.Layout{0n, 0n, 0n, 0n}, K.Pictures{n, True{}}, screens(Nat.mul(39n, 10n), True{})}

def render(n: Nat, last: Bool) -> K.Receipt:
  K.Receipt{seal(73n), True{}, True{}, True{}, K.Controls{True{}, True{}, True{}},
    K.Layout{0n, n, 0n, 0n}, K.TextOnly{}, screens(Nat.mul(39n, 10n), last)}

def request() -> K.Request:
  K.Request{40n, settings(), seal(73n)}

def limited() -> K.Request:
  K.Request{40n, fixture(reader(), 1n, options()), seal(73n)}

def item(enabled: Bool, day: Nat, weight: Nat, clocks: Nat) -> K.Story:
  K.Story{1n, enabled, weight, clocks, K.Copy{1n, 1n}, source(day), [valid_line()], K.NoBook{}}

def titled(n: Nat) -> K.Story:
  K.Story{1n, True{}, 6n, 0n, K.Copy{1n, n}, source(40n), [valid_line()], K.NoBook{}}

def valid() -> K.Story:
  item(True{}, 5n, 7n, 0n)

def next(enabled: Bool, weight: Nat) -> K.Story:
  K.Story{2n, enabled, weight, 0n, K.Copy{1n, 1n}, K.Source{7n, 4n, 1n, 40n, True{}, 6n},
    [line(1n, 7n, first(), yes())], K.NoBook{}}

def issue(writer: Nat, topic: Nat) -> K.Edition:
  K.Edition{40n, 40n, writer, K.Copy{topic, 1n}, [valid(), next(True{}, 6n)]}

def sheet() -> K.Edition:
  issue(4n, 1n)

def publish(xs: List<&2, K.Story>) -> K.Verdict:
  K.decide(request(), K.Edition{40n, 40n, 4n, K.Copy{1n, 1n}, xs}, good())

def with_lines(xs: List<&2, K.Line>) -> K.Verdict:
  publish([K.Story{1n, True{}, 6n, 0n, K.Copy{1n, 1n}, source(40n), xs, K.NoBook{}}])

def question(r: K.Reader, q: K.Question, a: Nat, b: Nat) -> K.Verdict:
  K.decide(K.Request{40n, fixture(r, 34n, options()), seal(73n)},
    K.Edition{40n, 40n, 4n, K.Copy{1n, 1n}, [story(40n,
      K.Check{9n, 1n, q, K.Mark{4n, False{}, a, 88n}, K.Mark{4n, True{}, b, 88n}}, K.NoBook{})]}, good())

def scored(+a: Nat) -> K.Verdict:
  question(reader(), K.Score{}, a, a)

def chosen(size: Nat, wanted: Nat, a: Nat, b: Nat) -> K.Verdict:
  question(K.Reader{4n, 77n, 66n, size, wanted}, K.Choice{}, a, b)

def supplement(enabled: Bool, xs: List<&2, K.Block>) -> K.Verdict:
  K.decide(K.Request{40n, fixture(reader(), 34n, K.Supplement{enabled, 2n, rules()}), seal(73n)},
    K.Edition{40n, 40n, 4n, K.Copy{1n, 1n}, [story(40n, check(1n, 0n, 90n), K.Book{xs})]}, good())

def shipped(v: K.Verdict) -> Bool:
  match v:
    case K.Ship{_}: True{}
    case _: False{}

def run(rows: List<&2, K.Story>, receipt: K.Receipt) -> Bool:
  shipped(K.decide(request(),
    K.Edition{40n, 40n, 4n, K.Copy{4n, 9n}, rows}, receipt))

def newspaper(day: Nat, reverse: Nat, confidence: Nat) -> Bool:
  run([story(day, check(1n, reverse, confidence), K.NoBook{})], qa(73n, Nat.mul(39n, 10n), True{}))

def reading(day: Nat, opinion: Bool) -> Bool:
  run([story(39n, check(1n, 0n, 90n), book(day, opinion))], qa(73n, Nat.mul(39n, 10n), True{}))

def page(digest: Nat, width: Nat, last: Bool) -> Bool:
  run([story(39n, check(1n, 0n, 90n), K.NoBook{})], qa(digest, width, last))

def duplicate(x: Nat) -> Bool:
  run([story(x, check(1n, 0n, 87n), K.NoBook{}), story(38n, check(1n, 0n, 90n), K.NoBook{})],
    qa(73n, Nat.mul(39n, 10n), True{}))

def empty(x: Nat) -> Bool:
  run(Nil{}, qa(x, Nat.mul(39n, 10n), True{}))

def proposed(s: K.Step) -> Nat:
  match s:
    case K.Step{K.Sending{_}, K.New{p}}: p
    case K.Step{K.Sending{_}, K.Legacy{p}}: p
    case _: 0n

def previous(replay: Bool) -> K.Journal:
  match replay:
    case True{}: K.Sending{8n}
    case False{}: K.Open{}

def handoff(remaining: Nat, reserve: Nat, replay: Bool) -> Nat:
  proposed(K.reserve(previous(replay), K.Ship{73n}, K.Budget{remaining, reserve, 8n}))

def sent(a: K.Action) -> Bool:
  match a:
    case K.New{_}: True{}
    case _: False{}

def linked(old: Nat, next: Nat) -> Bool:
  sent(K.correct(K.Sent{8n}, old, K.Ship{next}))

def signed(enabled: Bool, weight: Nat, clocks: Nat) -> Bool:
  shipped(publish([item(enabled, 40n, weight, clocks)]))

def second_row(enabled: Bool, weight: Nat) -> Bool:
  shipped(publish([valid(), next(enabled, weight)]))

def second_line(anchor: Nat) -> Bool:
  shipped(with_lines([valid_line(), line(1n, anchor, first(), yes())]))

def title_size(n: Nat) -> Bool:
  shipped(publish([titled(n)]))

def limited_rows(writer: Nat, topic: Nat) -> Bool:
  shipped(K.decide(limited(), issue(writer, topic), good()))

def qa_flags(k: Nat, stages: Bool, independent: Bool, checked: Bool) -> Bool:
  shipped(K.decide(request(), sheet(), attest(k, stages, independent, checked)))

def pictures(n: Nat) -> Bool:
  shipped(K.decide(request(), sheet(), illustrated(n)))

def render_ok(n: Nat, last: Bool) -> Bool:
  shipped(K.decide(request(), sheet(), render(n, last)))

def ordinal(size: Nat, wanted: Nat, a: Nat, b: Nat) -> Bool:
  shipped(chosen(size, wanted, a, b))

def score(n: Nat) -> Bool:
  shipped(scored(n))

def extras(enabled: Bool) -> Bool:
  shipped(supplement(enabled, [extra(), entry()]))
