import type { P1Field } from "./physics-p1-practice";

type Polynomial = number[];
const MAX_POWER = 8;

function add(a: Polynomial, b: Polynomial, sign = 1): Polynomial {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] ?? 0) + sign * (b[i] ?? 0));
}

function multiply(a: Polynomial, b: Polynomial): Polynomial {
  if (a.length + b.length - 2 > MAX_POWER) throw new Error("degree");
  const product = Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((left, i) => b.forEach((right, j) => { product[i + j] += left * right; }));
  return product;
}

function isConstant(value: Polynomial) {
  return value.slice(1).every((coefficient) => coefficient === 0);
}

function parseExpression(input: string): Polynomial {
  const powers: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const source = input.toLowerCase().replace(/[−–]/g, "-").replace(/[×·]/g, "*")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (digits) => `^${[...digits].map((digit) => powers[digit]).join("")}`)
    .replace(/,/g, ".").replace(/√/g, "sqrt").replace(/\s+/g, "");
  const tokens = source.match(/\d+(?:\.\d+)?|\.\d+|sqrt|[t()+*/^\-]/g) ?? [];
  if (tokens.join("") !== source || tokens.length === 0 || tokens.length > 90) throw new Error("syntax");
  let cursor = 0;
  const take = (token: string) => tokens[cursor] === token && Boolean(++cursor);

  function atom(): Polynomial {
    if (take("(")) {
      const value = sum();
      if (!take(")")) throw new Error("parentheses");
      return value;
    }
    if (take("sqrt")) {
      const value = atom();
      if (!isConstant(value) || value[0] < 0) throw new Error("sqrt");
      return [Math.sqrt(value[0])];
    }
    if (take("t")) return [0, 1];
    const token = tokens[cursor++];
    if (!token || !/^\d|^\.\d/.test(token)) throw new Error("number");
    return [Number(token)];
  }

  function factor(): Polynomial {
    if (take("+")) return factor();
    if (take("-")) return factor().map((coefficient) => -coefficient);
    const value = atom();
    if (!take("^")) return value;
    const exponent = factor();
    if (!isConstant(exponent) || !Number.isInteger(exponent[0]) || Math.abs(exponent[0]) > MAX_POWER) throw new Error("power");
    if (isConstant(value)) return [value[0] ** exponent[0]];
    if (exponent[0] < 0) throw new Error("negative power");
    let result = [1];
    for (let i = 0; i < exponent[0]; i++) result = multiply(result, value);
    return result;
  }

  function product(): Polynomial {
    let value = factor();
    while (cursor < tokens.length) {
      if (take("/")) {
        const divisor = factor();
        if (!isConstant(divisor) || divisor[0] === 0) throw new Error("division");
        value = value.map((coefficient) => coefficient / divisor[0]);
      } else if (take("*") || ["(", "t", "sqrt"].includes(tokens[cursor])) {
        value = multiply(value, factor());
      } else {
        break;
      }
    }
    return value;
  }

  function sum(): Polynomial {
    let value = product();
    while (cursor < tokens.length) {
      if (take("+")) value = add(value, product());
      else if (take("-")) value = add(value, product(), -1);
      else break;
    }
    return value;
  }
  const result = sum();
  if (cursor !== tokens.length || !result.every(Number.isFinite)) throw new Error("expression");
  return result;
}

export type P1Feedback = "correct" | "empty" | "syntax" | "unit" | "sign" | "derivative" | "value";

export function gradeP1Field(field: P1Field, submission: string): P1Feedback {
  const input = submission.trim();
  if (!input) return "empty";
  if (input.length > 120) return "syntax";
  const suffix = input.match(/\s*(m\s*\/\s*s(?:²|\^2|2)?|kg|cm|m|s|N|J|°)$/i);
  const canonicalUnit = (unit: string) => unit.replace(/\s/g, "").replace(/(?:\^?2)$/, "²");
  if (suffix && canonicalUnit(suffix[1]) !== canonicalUnit(field.unit)) return "unit";
  try {
    const actual = parseExpression(suffix ? input.slice(0, suffix.index) : input);
    const expected = [typeof field.expected === "number" ? field.expected : 0];
    if (Array.isArray(field.expected)) {
      for (const term of field.expected) expected[term.exp] = (expected[term.exp] ?? 0) + term.coef;
    }
    const tolerance = typeof field.expected === "number" ? 0.0051 : 0.00051;
    const equal = (sign: number) => Array.from({ length: Math.max(actual.length, expected.length) }, (_, i) =>
      Math.abs((actual[i] ?? 0) - sign * (expected[i] ?? 0)) <= tolerance).every(Boolean);
    if (equal(1)) return "correct";
    if (equal(-1)) return "sign";
    return typeof field.expected === "number" ? "value" : "derivative";
  } catch {
    return "syntax";
  }
}
