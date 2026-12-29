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

function $token_write_action(_in_dark_media_0, _already_set_0) {
  if (!_in_dark_media_0) {
    if (!_already_set_0) {
      return {$: "TwWriteBase"};
    } else {
      return {$: "TwWriteBase"};
    }
  } else {
    if (!_already_set_0) {
      return {$: "TwWriteDark"};
    } else {
      return {$: "TwWriteDark"};
    }
  }
}

function $contrast_verdict(_base_tokens_ok_0, _has_dark_0, _dark_tokens_ok_0, _base_pass_0, _dark_pass_0) {
  if (!_base_tokens_ok_0) {
    return {$: "CvMissingTokens"};
  } else {
    if (!_has_dark_0) {
      if (_base_pass_0) {
        return {$: "CvPass"};
      } else {
        return {$: "CvFailBase"};
      }
    } else {
      if (!_dark_tokens_ok_0) {
        return {$: "CvMissingTokens"};
      } else {
        if (_base_pass_0) {
          if (_dark_pass_0) {
            return {$: "CvPass"};
          } else {
            return {$: "CvFailDark"};
          }
        } else {
          if (_dark_pass_0) {
            return {$: "CvFailBase"};
          } else {
            return {$: "CvFailBoth"};
          }
        }
      }
    }
  }
}

function $contrast_passed(_v_0) {
  if (_v_0.$ === "CvPass") {
    return true;
  } else if (_v_0.$ === "CvMissingTokens") {
    return false;
  } else if (_v_0.$ === "CvFailBase") {
    return false;
  } else if (_v_0.$ === "CvFailDark") {
    return false;
  } else {
    return false;
  }
}

function $rotation_verdict(_has_priors_0, _reused_0, _has_residue_0, _delta_e_ok_0) {
  if (!_has_priors_0) {
    return {$: "RvFirstIssue"};
  } else {
    if (_reused_0) {
      return {$: "RvFailReused"};
    } else {
      if (_has_residue_0) {
        return {$: "RvFailResidue"};
      } else {
        if (_delta_e_ok_0) {
          return {$: "RvPass"};
        } else {
          return {$: "RvFailTooClose"};
        }
      }
    }
  }
}

function $rotation_passed(_v_0) {
  if (_v_0.$ === "RvFirstIssue") {
    return true;
  } else if (_v_0.$ === "RvPass") {
    return true;
  } else if (_v_0.$ === "RvFailReused") {
    return false;
  } else if (_v_0.$ === "RvFailResidue") {
    return false;
  } else {
    return false;
  }
}

function $enc_tw(_w_0) {
  if (_w_0.$ === "TwWriteBase") {
    return 0;
  } else if (_w_0.$ === "TwWriteDark") {
    return 1;
  } else {
    return 2;
  }
}

function $probe_token_write(_in_dark_media_0, _already_set_0) {
  return $enc_tw($$token_write_action(_in_dark_media_0, _already_set_0));
}

function $enc_cv(_v_0) {
  if (_v_0.$ === "CvMissingTokens") {
    return 0;
  } else if (_v_0.$ === "CvPass") {
    return 1;
  } else if (_v_0.$ === "CvFailBase") {
    return 2;
  } else if (_v_0.$ === "CvFailDark") {
    return 3;
  } else {
    return 4;
  }
}

function $probe_contrast_verdict(_base_tokens_ok_0, _has_dark_0, _dark_tokens_ok_0, _base_pass_0, _dark_pass_0) {
  return $enc_cv($$contrast_verdict(_base_tokens_ok_0, _has_dark_0, _dark_tokens_ok_0, _base_pass_0, _dark_pass_0));
}

function $probe_contrast_passed(_base_tokens_ok_0, _has_dark_0, _dark_tokens_ok_0, _base_pass_0, _dark_pass_0) {
  return $contrast_passed($$contrast_verdict(_base_tokens_ok_0, _has_dark_0, _dark_tokens_ok_0, _base_pass_0, _dark_pass_0));
}

function $enc_rv(_v_0) {
  if (_v_0.$ === "RvFirstIssue") {
    return 0;
  } else if (_v_0.$ === "RvPass") {
    return 1;
  } else if (_v_0.$ === "RvFailReused") {
    return 2;
  } else if (_v_0.$ === "RvFailResidue") {
    return 3;
  } else {
    return 4;
  }
}

function $probe_rotation_verdict(_has_priors_0, _reused_0, _has_residue_0, _delta_e_ok_0) {
  return $enc_rv($$rotation_verdict(_has_priors_0, _reused_0, _has_residue_0, _delta_e_ok_0));
}

const $$token_write_action = $token_write_action;
const $$contrast_verdict = $contrast_verdict;
const $$rotation_verdict = $rotation_verdict;export default {
  "token_write_action": run_lib((a0,a1) => run_loop($token_write_action(a0,a1)), 2),
  "contrast_verdict": run_lib((a0,a1,a2,a3,a4) => run_loop($contrast_verdict(a0,a1,a2,a3,a4)), 5),
  "contrast_passed": run_lib((a0) => run_loop($contrast_passed(a0)), 1),
  "rotation_verdict": run_lib((a0,a1,a2,a3) => run_loop($rotation_verdict(a0,a1,a2,a3)), 4),
  "rotation_passed": run_lib((a0) => run_loop($rotation_passed(a0)), 1),
  "enc_tw": run_lib((a0) => run_loop($enc_tw(a0)), 1),
  "probe_token_write": run_lib((a0,a1) => run_loop($probe_token_write(a0,a1)), 2),
  "enc_cv": run_lib((a0) => run_loop($enc_cv(a0)), 1),
  "probe_contrast_verdict": run_lib((a0,a1,a2,a3,a4) => run_loop($probe_contrast_verdict(a0,a1,a2,a3,a4)), 5),
  "probe_contrast_passed": run_lib((a0,a1,a2,a3,a4) => run_loop($probe_contrast_passed(a0,a1,a2,a3,a4)), 5),
  "enc_rv": run_lib((a0) => run_loop($enc_rv(a0)), 1),
  "probe_rotation_verdict": run_lib((a0,a1,a2,a3) => run_loop($probe_rotation_verdict(a0,a1,a2,a3)), 4),
};
