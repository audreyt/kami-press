function word_to_u32(w) {
  let x = 0;
  for (let i = 0; w.$ === "WCon"; i++) {
    x |= Number(w.head) << i;
    w = w.tail;
  }
  return x >>> 0;
}

function u32_to_word(x) {
  let w = {$: "WNil"};
  for (let i = 31; i >= 0; i--) {
    w = {$: "WCon", head: ((x >>> i) & 1) === 1, tail: w};
  }
  return w;
}

function cmp_new(a, b) {
  return {$: a < b ? "LT" : a === b ? "EQ" : "GT"};
}

function tup_new(a, b) {
  return {$: "Tuple", fst: a, snd: b};
}

function nat_divmod(a, b) {
  return tup_new(b && Math.trunc(a / b), b ? a % b : a);
}

function nat_chk(n) {
  if (n > 281474976710655) {
    throw "bend: a Nat past the largest immediate 2^48-1";
  }
  return n;
}

function nat_in(n) {
  if (!Number.isInteger(n) || n < 0 || n > 2 ** 53) {
    throw "bend: expected a Nat host number: an integer from 0 to 2^53";
  }
  return n;
}

function f32_show(x) {
  let s = "nan";
  for (let p = 1; x === x && p <= 9 && f32_round(s) !== x; p += 1) {
    s = String(Number(x.toExponential(p - 1)));
  }
  return (Object.is(x, -0) ? "-0" : s).replace("Infinity", "inf");
}

function f32_bits(x) {
  return new Uint32Array(new Float32Array([x]).buffer)[0];
}

function f32_from_bits(u) {
  return new Float32Array(new Uint32Array([u]).buffer)[0];
}

function f32_read(s) {
  const re = /^[\t\n\v\f\r ]*[+-]?((\d+(?:\.\d*)?|\.\d+)(e[+-]?\d+)?|inf(inity)?|nan)$/i;
  return re.test(s) ? {$: "Some", value: f32_round(
    s.replace(/inf\w*/i, "Infinity"))} : {$: "None"};
}

const f32_round = function f32_round(s) {
  const d = Number(s);
  const a = Math.abs(d);
  const f = Math.fround(a);
  const g = 2 * a - Math.min(f, 2 ** 128);
  if (g === f || Math.fround(g) !== g || g === Infinity) {
    return Math.sign(d) * f;
  }
  let k = 0;
  while (a * 2 ** k % 1 !== 0) {
    k += 1;
  }
  const [, i, r, e] = /(\d*)\.?(\d*)(?:e([+-]?\d+))?$/i.exec(s);
  const n = Number(e ?? 0) - r.length;
  const x = BigInt(i + r) * 2n ** BigInt(k) * 10n ** BigInt(Math.max(n, 0));
  const y = BigInt(a * 2 ** k) * 10n ** BigInt(Math.max(-n, 0));
  return Math.sign(d) * (x === y || x > y !== g > f ? f : g);
};

const char_new = function char_new(c) {
  return c < 55296 ? String.fromCharCode(c) : c >= 57344 && c <= 1114111 ? String.fromCodePoint(c) : String.fromCharCode(56320, c >>> 22, c >>> 11 & 2047, c & 2047);
};

function char_len(s, at = 0) {
  const c = s.codePointAt(at);
  return c === 0xDC00 ? 4 : c > 0xFFFF ? 2 : 1;
}

function char_code(s) {
  return s.length < 4 ? s.codePointAt(0)
    : (s.charCodeAt(1) << 22 | s.charCodeAt(2) << 11 | s.charCodeAt(3)) >>> 0;
}

function string_contains(s, p) {
  // A match starts at a Char, not inside a packed U32 code.
  for (let at = 0; at <= s.length; at += char_len(s, at)) {
    if (s.startsWith(p, at)) {
      return true;
    }
  }
  return false;
}

function str_out(s) {
  return s.replace(/\uDC00[^]{3}/gu, "\uFFFD");
}

function str_in(s) {
  return s.replace(/\p{Cs}/gu, "\uFFFD");
}

// Array
// =====

function array_new(d, v, lgs) {
  if (d > 31 - lgs) {
    throw "bend: an array past the deepest block class 31 (depth + log2 words per cell)";
  }
  return Array(2 ** d).fill(v);
}

function array_node(a, b) {
  if (a.length !== b.length) {
    throw "bend: runtime fail-stop";
  }
  return a.concat(b);
}

function array_swap(a, i, v) {
  const old = a[i &= a.length - 1];
  a[i] = v;
  return tup_new(a, old);
}

// Run
// ===

function run_tail(f, x) {
  return {$: "$JMP", f: f.j?.f === f ? f.j : f, x};
}

function run_clo(j) {
  const f = (x) => run_loop(j(x));
  f.j = j;
  j.f = f;
  return f;
}

function run_loop(r) {
  while (r !== null && typeof r === "object" && r.$ === "$JMP") {
    r = r.f(r.x);
  }
  return r;
}

function run_lib(f, n) {
  return (...a) => a.length < n ? run_lib((...b) => f(...a, ...b), n - a.length)
    : run_loop(f(...a));
}

// Effect
// ======

const $0eff = Object.create(null);
const io_file_append = new Set();

function io_eff(k, run) {
  if (arguments.length > 2) {
    throw new Error("bend: " + k + " takes no need: an effect that waits parks itself");
  }
  if (k in $0eff) {
    throw new Error("bend: two effects register " + k);
  }
  $0eff[k] = run;
}
// Program
// =======

function $register_source_step(_seen_before_0, _had_duplicate_0) {
  if (_seen_before_0) {
    return {$: "RsDuplicate"};
  } else {
    if (_had_duplicate_0) {
      return {$: "RsDuplicate"};
    } else {
      return {$: "RsUnique"};
    }
  }
}

function $build_structure_action(_has_duplicate_0, _has_items_0) {
  if (_has_duplicate_0) {
    return {$: "BaRejectDuplicate"};
  } else {
    if (!_has_items_0) {
      return {$: "BaProceedEmpty"};
    } else {
      return {$: "BaProceedAssign"};
    }
  }
}

function $may_assign_seats(_action_0) {
  if (_action_0.$ === "BaRejectDuplicate") {
    return false;
  } else if (_action_0.$ === "BaProceedEmpty") {
    return true;
  } else {
    return true;
  }
}

function $lead_seat_preserved(_has_duplicate_0, _is_first_copy_0) {
  if (_has_duplicate_0) {
    return {$: "LoRejectDuplicate"};
  } else {
    if (_is_first_copy_0) {
      return {$: "LoAssignLead"};
    } else {
      return {$: "LoAssignOther"};
    }
  }
}

function $enc_reg(_r_0) {
  if (_r_0.$ === "RsUnique") {
    return 0;
  } else {
    return 1;
  }
}

function $probe_register(_seen_before_0, _had_duplicate_0) {
  return $enc_reg($$register_source_step(_seen_before_0, _had_duplicate_0));
}

function $enc_build(_b_0) {
  if (_b_0.$ === "BaRejectDuplicate") {
    return 0;
  } else if (_b_0.$ === "BaProceedEmpty") {
    return 1;
  } else {
    return 2;
  }
}

function $probe_build(_has_duplicate_0, _has_items_0) {
  return $enc_build($$build_structure_action(_has_duplicate_0, _has_items_0));
}

function $probe_may_assign(_has_duplicate_0, _has_items_0) {
  return $may_assign_seats($$build_structure_action(_has_duplicate_0, _has_items_0));
}

function $enc_lead(_l_0) {
  if (_l_0.$ === "LoRejectDuplicate") {
    return 0;
  } else if (_l_0.$ === "LoAssignLead") {
    return 1;
  } else {
    return 2;
  }
}

function $probe_lead(_has_duplicate_0, _is_first_copy_0) {
  return $enc_lead($$lead_seat_preserved(_has_duplicate_0, _is_first_copy_0));
}

const $$register_source_step = $register_source_step;
const $$build_structure_action = $build_structure_action;
const $$lead_seat_preserved = $lead_seat_preserved;export default {
  "register_source_step": run_lib((a0,a1) => run_loop($register_source_step(a0,a1)), 2),
  "build_structure_action": run_lib((a0,a1) => run_loop($build_structure_action(a0,a1)), 2),
  "may_assign_seats": run_lib((a0) => run_loop($may_assign_seats(a0)), 1),
  "lead_seat_preserved": run_lib((a0,a1) => run_loop($lead_seat_preserved(a0,a1)), 2),
  "enc_reg": run_lib((a0) => run_loop($enc_reg(a0)), 1),
  "probe_register": run_lib((a0,a1) => run_loop($probe_register(a0,a1)), 2),
  "enc_build": run_lib((a0) => run_loop($enc_build(a0)), 1),
  "probe_build": run_lib((a0,a1) => run_loop($probe_build(a0,a1)), 2),
  "probe_may_assign": run_lib((a0,a1) => run_loop($probe_may_assign(a0,a1)), 2),
  "enc_lead": run_lib((a0) => run_loop($enc_lead(a0)), 1),
  "probe_lead": run_lib((a0,a1) => run_loop($probe_lead(a0,a1)), 2),
};
