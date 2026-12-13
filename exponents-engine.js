/**
 * ============================================================================
 * MOTOR PARAMÉTRICO DE LEY DE LOS EXPONENTES Y RADICALES (MATEMÁTICA BÁSICA)
 * ============================================================================
 * 20 plantillas paramétricas que cubren:
 * - Producto y potencia de potencia, potencia de monomio, cambio de base
 * - Cociente algebraico, exponente cero/uno, cociente con exponentes negativos y signos
 * - Exponentes negativos con fracciones, decimales, números mixtos y potencias anidadas
 * - Notación científica, suma de potencias iguales, trampas de signo con paréntesis
 * - Exponentes fraccionarios positivos/negativos y exponentes decimales negativos
 * - Reducción de radicales algebraicos y numéricos (incluyendo raíces cúbicas negativas)
 */
(function (root) {
  'use strict';

  // ---------------- Utilidades aleatorias ----------------
  function secureRandomFloat() {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return buf[0] / 4294967296;
    }
    return Math.random();
  }

  function randInt(min, max) {
    return Math.floor(secureRandomFloat() * (max - min + 1)) + min;
  }

  function pick(arr) {
    return arr[randInt(0, arr.length - 1)];
  }

  function pickDistinct(arr, count) {
    const copy = arr.slice();
    const out = [];
    while (out.length < count && copy.length > 0) {
      const idx = randInt(0, copy.length - 1);
      out.push(copy.splice(idx, 1)[0]);
    }
    return out;
  }

  function secureShuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function generarSessionId() {
    return '#' + String(randInt(100000, 999999));
  }

  // ---------------- Aritmética racional exacta ----------------
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }

  function makeRat(n, d) {
    if (d === 0) throw new Error('Denominador cero');
    if (n === 0) return { n: 0, d: 1 };
    const sign = (n < 0) !== (d < 0) ? -1 : 1;
    const g = gcd(n, d);
    return { n: sign * (Math.abs(n) / g), d: Math.abs(d) / g };
  }

  function ratAdd(a, b) {
    return makeRat(a.n * b.d + b.n * a.d, a.d * b.d);
  }

  function ratSub(a, b) {
    return makeRat(a.n * b.d - b.n * a.d, a.d * b.d);
  }

  function ratMul(a, b) {
    return makeRat(a.n * b.n, a.d * b.d);
  }

  function ratNeg(a) {
    return makeRat(-a.n, a.d);
  }

  function ratInv(a) {
    if (a.n === 0) return makeRat(1, 1);
    return makeRat(a.d, a.n);
  }

  function ratEq(a, b) {
    return a.n === b.n && a.d === b.d;
  }

  function ratToLatex(r) {
    const x = makeRat(r.n, r.d);
    if (x.d === 1) return String(x.n);
    if (x.n < 0) return `-\\dfrac{${Math.abs(x.n)}}{${x.d}}`;
    return `\\dfrac{${x.n}}{${x.d}}`;
  }

  function ratOption(r) {
    return `$${ratToLatex(r)}$`;
  }

  function signedTerm(val, isFirst) {
    if (isFirst) return String(val);
    return val < 0 ? `- ${Math.abs(val)}` : `+ ${val}`;
  }

  function ensureDistinctOptions(correct, candidates, backups) {
    const seen = new Set([correct]);
    const opts = [correct];
    const all = candidates.concat(backups || []);
    for (let i = 0; i < all.length && opts.length < 4; i++) {
      const c = all[i];
      if (c && !seen.has(c)) {
        seen.add(c);
        opts.push(c);
      }
    }
    return opts;
  }

  function ensureDistinctRatOptions(correctRat, candidateRats) {
    const correct = makeRat(correctRat.n, correctRat.d);
    const rats = [correct];
    for (let i = 0; i < candidateRats.length && rats.length < 4; i++) {
      const cr = candidateRats[i];
      if (!cr || cr.d === 0) continue;
      const norm = makeRat(cr.n, cr.d);
      if (!rats.some((existing) => ratEq(existing, norm))) {
        rats.push(norm);
      }
    }
    // Respaldos seguros si faltaran opciones distintas
    const offsets = [
      makeRat(1, 1), makeRat(-1, 1), makeRat(2, 1), makeRat(-2, 1),
      makeRat(1, Math.max(2, correct.d)), makeRat(-1, Math.max(2, correct.d)),
      makeRat(3, 1), makeRat(-3, 1)
    ];
    for (let i = 0; i < offsets.length && rats.length < 4; i++) {
      const alt = ratAdd(correct, offsets[i]);
      if (!rats.some((existing) => ratEq(existing, alt))) {
        rats.push(alt);
      }
    }
    return rats.map(ratOption);
  }

  function fmtLinExpr(coeff, v, constant) {
    let s = '';
    if (coeff === 1) s = v;
    else if (coeff === -1) s = '-' + v;
    else if (coeff !== 0) s = `${coeff}${v}`;

    if (constant > 0) s += s ? ` + ${constant}` : `${constant}`;
    else if (constant < 0) s += s ? ` - ${Math.abs(constant)}` : `${constant}`;
    return s || '0';
  }

  // ---------------- 20 Plantillas Paramétricas ----------------
  const TEMPLATES = [
    // 1. Producto y potencia de potencia (PDF #1)
    {
      id: 'prod_potencia_potencia',
      cat: 'Producto y Potencia',
      tag: 'tag-producto',
      generate() {
        const v = pick(['k', 'x', 'm', 'a', 'y', 'p']);
        const a = randInt(2, 6);
        const b = randInt(2, 5);
        const c = randInt(2, 4);
        const ansExp = a + b * c;

        const d1 = a + b + c;
        const d2 = a * b * c;
        const d3 = (a + b) * c;
        const d4 = a * b + c;
        const d5 = ansExp + 2;

        const correct = `$${v}^{${ansExp}}$`;
        const opts = ensureDistinctOptions(
          correct,
          [`$${v}^{${d1}}$`, `$${v}^{${d2}}$`, `$${v}^{${d3}}$`],
          [`$${v}^{${d4}}$`, `$${v}^{${d5}}$`, `$${v}^{${ansExp - 1}}$`, `$${v}^{${ansExp + 1}}$`, `$${v}^{${ansExp + 3}}$`]
        );

        return {
          q: `Reduce la expresión $${v}^{${a}} \\cdot (${v}^{${b}})^{${c}}$:`,
          opts,
          exp: `Primero aplicamos potencia de una potencia: $(${v}^{${b}})^{${c}} = ${v}^{${b} \\cdot ${c}} = ${v}^{${b * c}}$. Luego multiplicamos potencias de igual base sumando exponentes: $${v}^{${a}} \\cdot ${v}^{${b * c}} = ${v}^{${a} + ${b * c}} = \\boxed{${v}^{${ansExp}}}$.`
        };
      }
    },

    // 2. Potencia de un monomio con signo negativo (PDF #9)
    {
      id: 'potencia_monomio_neg',
      cat: 'Producto y Potencia',
      tag: 'tag-producto',
      generate() {
        const v = pick(['m', 'x', 'a', 'y', 'n']);
        const p = pick([2, 2, 3]); // Cuadrado (más frecuente) o cubo
        const word = p === 2 ? 'El cuadrado' : 'El cubo';
        const coef = p === 2 ? randInt(2, 6) : randInt(2, 4);
        const exp = randInt(2, 5);

        const ansCoef = Math.pow(-coef, p);
        const ansExp = exp * p;
        const correct = `$${ansCoef}${v}^{${ansExp}}$`;

        const wrongSign = `$${-ansCoef}${v}^{${ansExp}}$`;
        const wrongAddExp = `$${ansCoef}${v}^{${exp + p}}$`;
        const wrongNoPowCoef = `$${p === 2 ? -coef : coef}${v}^{${ansExp}}$`;
        const wrongMulCoef = `$${(p === 2 ? 1 : -1) * coef * p}${v}^{${ansExp}}$`;

        const opts = ensureDistinctOptions(
          correct,
          [wrongSign, wrongAddExp, wrongNoPowCoef],
          [wrongMulCoef, `$${-ansCoef}${v}^{${exp + p}}$`, `$${ansCoef}${v}^{${exp}}$`, `$${-coef}${v}^{${exp + p}}$`, `$${ansCoef}${v}^{${ansExp + 1}}$`]
        );

        const signNote = p === 2
          ? `Base negativa elevada a exponente par resulta positiva: $(- ${coef})^2 = ${ansCoef}$.`
          : `Base negativa elevada a exponente impar conserva el signo negativo: $(- ${coef})^3 = ${ansCoef}$.`;

        return {
          q: `${word} de $-${coef}${v}^{${exp}}$ es:`,
          opts,
          exp: `Elevamos tanto el coeficiente con su signo como la parte literal: $(- ${coef}${v}^{${exp}})^{${p}} = (-${coef})^{${p}} \\cdot (${v}^{${exp}})^{${p}}$. ${signNote} Además $(${v}^{${exp}})^{${p}} = ${v}^{${exp} \\cdot ${p}} = ${v}^{${ansExp}}$, obteniendo $\\boxed{${ansCoef}${v}^{${ansExp}}}$.`
        };
      }
    },

    // 3. Fracción de una potencia con cambio de base (PDF #11)
    {
      id: 'fraccion_cambio_base',
      cat: 'Producto y Potencia',
      tag: 'tag-producto',
      generate() {
        const variant = pick([
          {
            fracText: 'La cuarta parte',
            divBase: 2, divExp: 2, divVal: 4,
            origBase: 8, origExpInBase: 3,
            n: pick([40, 60, 80, 100, 120]),
            altBase: 4, altDiv: 2 // 2^{3n-2} = 4^{(3n-2)/2}
          },
          {
            fracText: 'La octava parte',
            divBase: 2, divExp: 3, divVal: 8,
            origBase: 16, origExpInBase: 4,
            n: pick([30, 50, 70, 90]),
            altBase: null, altDiv: 1
          },
          {
            fracText: 'La novena parte',
            divBase: 3, divExp: 2, divVal: 9,
            origBase: 27, origExpInBase: 3,
            n: pick([20, 30, 40, 50]),
            altBase: null, altDiv: 1
          },
          {
            fracText: 'La mitad',
            divBase: 2, divExp: 1, divVal: 2,
            origBase: 4, origExpInBase: 2,
            n: pick([30, 50, 70, 90, 100]),
            altBase: null, altDiv: 1
          }
        ]);

        const finalPowBase = variant.origExpInBase * variant.n - variant.divExp;
        let correct, opts, expExtra = '';

        if (variant.altBase && finalPowBase % variant.altDiv === 0) {
          const halfExp = finalPowBase / variant.altDiv;
          correct = `$${variant.altBase}^{${halfExp}}$`;
          opts = ensureDistinctOptions(
            correct,
            [
              `$${variant.divBase}^{${halfExp}}$`,
              `$${variant.origBase}^{${variant.n / variant.divVal}}$`,
              `$${variant.altBase}^{${variant.n}}$`
            ],
            [`$${variant.divBase}^{${variant.n}}$`, `$${variant.altBase}^{${halfExp - 1}}$`]
          );
          expExtra = ` Finalmente reescribimos en base $${variant.altBase}$: $${variant.divBase}^{${finalPowBase}} = (${variant.divBase}^2)^{${halfExp}} = \\boxed{${variant.altBase}^{${halfExp}}}$.`;
        } else {
          correct = `$${variant.divBase}^{${finalPowBase}}$`;
          opts = ensureDistinctOptions(
            correct,
            [
              `$${variant.divBase}^{${finalPowBase + variant.divExp}}$`,
              `$${variant.origBase}^{${variant.n - 1}}$`,
              `$${variant.divBase}^{${variant.n}}$`
            ],
            [`$${variant.divBase}^{${finalPowBase - 1}}$`, `$${variant.divBase}^{${variant.origExpInBase * variant.n - 1}}$`]
          );
          expExtra = ` Por lo tanto, el resultado es $\\boxed{${variant.divBase}^{${finalPowBase}}}$.`;
        }

        return {
          q: `${variant.fracText} de $${variant.origBase}^{${variant.n}}$ equivale a:`,
          opts,
          exp: `Expresamos numerador y denominador en la misma base $${variant.divBase}$: $\\dfrac{${variant.origBase}^{${variant.n}}}{${variant.divVal}} = \\dfrac{(${variant.divBase}^{${variant.origExpInBase}})^{${variant.n}}}{${variant.divBase}^{${variant.divExp}}} = \\dfrac{${variant.divBase}^{${variant.origExpInBase * variant.n}}}{${variant.divBase}^{${variant.divExp}}} = ${variant.divBase}^{${variant.origExpInBase * variant.n} - ${variant.divExp}} = ${variant.divBase}^{${finalPowBase}}$.${expExtra}`
        };
      }
    },

    // 4. Razón (cociente) con exponentes algebraicos (PDF #2)
    {
      id: 'razon_exponentes_alg',
      cat: 'Cociente y Exponente Cero',
      tag: 'tag-cociente',
      generate() {
        const base = pick(['p', 'a', 'm', 'b', 'y']);
        const a = randInt(2, 5);
        const b = randInt(2, 7);
        const c = pick([1, 2, 3, 4].filter((v) => v !== a));

        const numExp = `${a}x`;
        const denExp = c === 1 ? `${b} - x` : `${b} - ${c}x`;

        const corrExp = fmtLinExpr(a + c, 'x', -b);
        const d1Exp = fmtLinExpr(a - c, 'x', -b); // Olvidó distribuir el signo menos al -cx
        const d2Exp = fmtLinExpr(a + c, 'x', b);  // Cambió signo a b
        const d3Exp = fmtLinExpr(a - c, 'x', b);  // Sumó exponentes en vez de restar

        const correct = `$${base}^{${corrExp}}$`;
        const opts = ensureDistinctOptions(
          correct,
          [`$${base}^{${d1Exp}}$`, `$${base}^{${d2Exp}}$`, `$${base}^{${d3Exp}}$`],
          [`$${base}^{${fmtLinExpr(a, 'x', -b)}}$`, `$${base}^{${fmtLinExpr(a + c + 1, 'x', -b)}}$`]
        );

        return {
          q: `La razón (cociente) entre $${base}^{${numExp}}$ y $${base}^{${denExp}}$ (con $${base} \\neq 0$) es:`,
          opts,
          exp: `Al dividir potencias de igual base restamos los exponentes (cuidando los paréntesis): $\\dfrac{${base}^{${numExp}}}{${base}^{${denExp}}} = ${base}^{${numExp} - (${denExp})} = ${base}^{${numExp} - ${b} + ${c === 1 ? 'x' : c + 'x'}} = \\boxed{${base}^{${corrExp}}}$.`
        };
      }
    },

    // 5. Exponente cero y exponente uno (PDF #3)
    {
      id: 'exp_cero_y_uno',
      cat: 'Cociente y Exponente Cero',
      tag: 'tag-cociente',
      generate() {
        const a = randInt(2, 7);
        const n = randInt(2, 4);
        const frac = pick([
          { p: 3, q: 4 }, { p: 5, q: 6 }, { p: 7, q: 8 },
          { p: 5, q: 8 }, { p: 3, q: 8 }, { p: 5, q: 4 }
        ]);
        const p = frac.p;
        const q = frac.q;
        const c = randInt(1, 5);
        const m = pick([2, 3]);
        const sumConst = 1 + c;

        const correct = `$${sumConst} - x^{${m}}$`;
        const d1 = `$${c} - x^{${m}}$`;          // Asumió ()^0 = 0
        const d2 = `$${sumConst} + x^{${m}}$`;   // Error de signo
        const d3 = c > 1 ? `$${c - 1} - x^{${m}}$` : `$x^{${m}} - ${sumConst}$`;
        const d4 = `$${sumConst + 1} - x^{${m}}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4, `$-x^{${m}}$`]);

        return {
          q: `Reduce la expresión $\\left(${a}x^{-${n}} + \\dfrac{${p}}{${q}}\\right)^{0} + (${c} - x^{${m}})^{1}$ (asumiendo base no nula):`,
          opts,
          exp: `Toda base distinta de cero elevada a $0$ es igual a $1$, y toda expresión elevada a $1$ queda igual: $1 + (${c} - x^{${m}}) = \\boxed{${sumConst} - x^{${m}}}$.`
        };
      }
    },

    // 6. Operaciones combinadas con exponente cero (PDF #5)
    {
      id: 'combinada_exp_cero',
      cat: 'Cociente y Exponente Cero',
      tag: 'tag-cociente',
      generate() {
        const A = randInt(2, 7);
        const bases = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 15], 7);
        const s = pick([-1, -1, 1]); // -1 como en el PDF o +1
        const signStr = s === -1 ? '-' : '+';
        const lastBracketVal = s === -1 ? 0 : 2;
        const ansVal = A * 2 - 1 + lastBracketVal;

        const ans = makeRat(ansVal, 1);
        const opts = ensureDistinctRatOptions(ans, [
          makeRat(ansVal + 1, 1),
          makeRat(ansVal - 2, 1),
          makeRat(A * 2 + (s === -1 ? 1 : -1), 1),
          makeRat(0, 1),
          makeRat(A - 1, 1)
        ]);

        return {
          q: `Calcula el valor numérico de $${A}(${bases[0]}^0 + ${bases[1]}^0) - ${bases[2]}^0 + \\dfrac{${bases[3]}^0}{${bases[4]}^0}(${bases[5]}^0 ${signStr} ${bases[6]}^0)$:`,
          opts,
          exp: `Sustituimos cada potencia de exponente cero por $1$: $${A}(1 + 1) - 1 + \\dfrac{1}{1}(1 ${signStr} 1) = ${A}(2) - 1 + 1(${lastBracketVal}) = ${2 * A} - 1 ${lastBracketVal ? '+ ' + lastBracketVal : '+ 0'} = \\boxed{${ansVal}}$.`
        };
      }
    },

    // 7. Cociente con exponente negativo y positivo de la misma base (PDF #10)
    {
      id: 'cociente_exp_neg_pos',
      cat: 'Cociente y Exponente Cero',
      tag: 'tag-cociente',
      generate() {
        const b = pick([2, 3, 4, 5]);
        const isMinus = pick([true, true, false]);
        const b2 = b * b;
        const b4 = b2 * b2;

        const ans = isMinus ? makeRat(1 - b4, b4) : makeRat(1 + b4, b4);
        const signStr = isMinus ? '-' : '+';

        const opts = ensureDistinctRatOptions(ans, [
          ratNeg(ans),
          makeRat(isMinus ? 1 - b2 : 1 + b2, b2),
          makeRat(isMinus ? -1 : 1, b2),
          makeRat(isMinus ? -1 : 1, 1),
          makeRat(isMinus ? -(b4 - 1) : b4 + 1, b2)
        ]);

        return {
          q: `El resultado exacto de $\\dfrac{${b}^{-2} ${signStr} ${b}^2}{${b}^2}$ es:`,
          opts,
          exp: `Reescribimos $${b}^{-2} = \\dfrac{1}{${b2}}$ y $${b}^2 = ${b2}$. Entonces $\\dfrac{\\dfrac{1}{${b2}} ${signStr} ${b2}}{${b2}} = \\dfrac{\\dfrac{1 ${signStr} ${b4}}{${b2}}}{${b2}} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 8. Cociente de potencias con bases positivas y negativas (PDF #2b)
    {
      id: 'cociente_bases_signos',
      cat: 'Cociente y Exponente Cero',
      tag: 'tag-cociente',
      generate() {
        const b = pick([2, 3, 4, 5, 6, 7, 8, 9]);
        // Generamos exponentes hasta obtener un exponente neto limpio en [-2, 2] (o 3 si b <= 5)
        const maxExp = b <= 5 ? 3 : 2;
        let e1, e2, e3, e4, e5, netExp;
        for (let tries = 0; tries < 50; tries++) {
          e1 = randInt(1, 3);
          e2 = randInt(2, 4);
          e3 = randInt(1, 3);
          e4 = randInt(2, 4);
          e5 = randInt(1, 3);
          netExp = -e1 + e2 + e3 - e4 + e5;
          if (netExp >= -2 && netExp <= maxExp && netExp !== 0) break;
        }
        if (netExp < -2 || netExp > maxExp || netExp === 0) {
          e1 = 1; e2 = 3; e3 = 2; e4 = 2; e5 = 1; netExp = 3;
          if (b > 5) { e5 = 0; e1 = 2; e2 = 3; e3 = 2; e4 = 2; e5 = 1; netExp = 2; }
        }

        const numSign = (e2 % 2 === 0) ? 1 : -1;
        const denSign = ((e4 + e5) % 2 === 0) ? 1 : -1;
        const totalSign = numSign * denSign;

        const absVal = netExp > 0
          ? makeRat(Math.pow(b, netExp), 1)
          : makeRat(1, Math.pow(b, -netExp));
        const ans = totalSign < 0 ? ratNeg(absVal) : absVal;

        const altExpUp = netExp + 1 <= 3 ? (netExp + 1 >= 0 ? makeRat(totalSign * Math.pow(b, netExp + 1), 1) : makeRat(totalSign, Math.pow(b, -(netExp + 1)))) : makeRat(totalSign * b, 1);
        const altExpDown = netExp - 1 >= -2 ? (netExp - 1 >= 0 ? makeRat(totalSign * Math.pow(b, netExp - 1), 1) : makeRat(totalSign, Math.pow(b, -(netExp - 1)))) : makeRat(totalSign, b);

        const opts = ensureDistinctRatOptions(ans, [
          ratNeg(ans),
          ratInv(ans),
          altExpUp,
          altExpDown
        ]);

        const signWord = totalSign < 0 ? 'negativo $(-)$' : 'positivo $(+)$';
        const numExp = -e1 + e2;
        const denExp = -e3 + e4 - e5;

        return {
          q: `Simplifica y calcula el valor exacto de $\\dfrac{${b}^0 \\cdot ${b}^{-${e1}} \\cdot (-${b})^{${e2}}}{${b}^{-${e3}} \\cdot (-${b})^{${e4}} \\cdot (-${b})^{-${e5}}}$:`,
          opts,
          exp: `Primero determinamos el signo global: $(-1)^{${e2}} / [(-1)^{${e4}} \\cdot (-1)^{-${e5}}] = ${numSign} / (${denSign}) = ${totalSign > 0 ? '+1' : '-1'}$ (${signWord}). Ahora aplicamos leyes de exponentes en base $${b}$: numerador tiene exponente $0 - ${e1} + ${e2} = ${numExp}$; denominador tiene $-${e3} + ${e4} - ${e5} = ${denExp}$. Restando: $${numExp} - (${denExp}) = ${netExp}$, luego el resultado es $${totalSign < 0 ? '-' : ''}${b}^{${netExp}} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 9. Base fraccionaria negativa con exponente negativo (PDF #6)
    {
      id: 'frac_neg_exp_neg',
      cat: 'Exponentes Negativos',
      tag: 'tag-negativos',
      generate() {
        const pair = pick([
          { p: 1, q: 2, n: pick([3, 4, 5]) },
          { p: 1, q: 3, n: pick([2, 3, 4]) },
          { p: 1, q: 4, n: pick([2, 3]) },
          { p: 1, q: 5, n: pick([2, 3]) },
          { p: 2, q: 3, n: pick([2, 3]) },
          { p: 2, q: 5, n: pick([2, 3]) },
          { p: 3, q: 4, n: 2 }
        ]);
        const sign = pair.n % 2 === 0 ? 1 : -1;
        const ans = makeRat(sign * Math.pow(pair.q, pair.n), Math.pow(pair.p, pair.n));

        const opts = ensureDistinctRatOptions(ans, [
          ratNeg(ans),
          ratInv(ans),
          makeRat(sign * pair.q * pair.n, pair.p),
          makeRat(-sign * pair.q * pair.n, pair.p)
        ]);

        return {
          q: `Calcula el valor exacto de $\\left(-\\dfrac{${pair.p}}{${pair.q}}\\right)^{-${pair.n}}$:`,
          opts,
          exp: `El exponente negativo invierte la fracción conservando su signo: $\\left(-\\dfrac{${pair.p}}{${pair.q}}\\right)^{-${pair.n}} = \\left(-\\dfrac{${pair.q}}{${pair.p}}\\right)^{${pair.n}} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 10. Decimales y números mixtos con exponentes negativos (PDF #2a)
    {
      id: 'decimal_mixto_div',
      cat: 'Exponentes Negativos',
      tag: 'tag-negativos',
      generate() {
        const cfg = pick([
          { dec: '0.75', p: 3, q: 4, mix: '1\\dfrac{1}{3}' },
          { dec: '0.4',  p: 2, q: 5, mix: '2\\dfrac{1}{2}' },
          { dec: '0.8',  p: 4, q: 5, mix: '1\\dfrac{1}{4}' },
          { dec: '0.6',  p: 3, q: 5, mix: '1\\dfrac{2}{3}' }
        ]);
        const k = randInt(2, 4);
        const sameExp = pick([true, true, false]);
        const k2 = sameExp ? k : k - 1;
        const d = pick([2, 3, 4, 5]);
        const m = d <= 3 ? pick([1, 2]) : 1;
        const isMinus = pick([true, false]);

        // (p/q)^(-k) / (q/p)^(k2) = (q/p)^(k - k2)
        const divRes = sameExp ? makeRat(1, 1) : makeRat(cfg.q, cfg.p);
        const term2 = makeRat(Math.pow(d, m), 1);
        const ans = isMinus ? ratSub(divRes, term2) : ratAdd(divRes, term2);

        const opStr = isMinus ? '-' : '+';
        const wrongOp = isMinus ? ratAdd(divRes, term2) : ratSub(divRes, term2);
        const wrongNoInv = isMinus ? ratSub(divRes, ratInv(term2)) : ratAdd(divRes, ratInv(term2));

        const opts = ensureDistinctRatOptions(ans, [
          wrongOp,
          ratNeg(ans),
          wrongNoInv,
          ratAdd(ans, makeRat(1, 1))
        ]);

        return {
          q: `Calcula el valor exacto de $(${cfg.dec})^{-${k}} \\div \\left(${cfg.mix}\\right)^{${k2}} ${opStr} \\left(\\dfrac{1}{${d}}\\right)^{-${m}}$:`,
          opts,
          exp: `Convertimos a fracción: $${cfg.dec} = \\dfrac{${cfg.p}}{${cfg.q}}$ y $${cfg.mix} = \\dfrac{${cfg.q}}{${cfg.p}}$. Luego $\\left(\\dfrac{${cfg.p}}{${cfg.q}}\\right)^{-${k}} = \\left(\\dfrac{${cfg.q}}{${cfg.p}}\\right)^{${k}}$. Al dividir entre $\\left(\\dfrac{${cfg.q}}{${cfg.p}}\\right)^{${k2}}$ obtenemos $${ratToLatex(divRes)}$. Además $\\left(\\dfrac{1}{${d}}\\right)^{-${m}} = ${d}^{${m}} = ${term2.n}$. Finalmente: $${ratToLatex(divRes)} ${opStr} ${term2.n} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 11. Suma de decimales negativos con exponentes negativos (PDF #2c)
    {
      id: 'decimales_neg_suma',
      cat: 'Exponentes Negativos',
      tag: 'tag-negativos',
      generate() {
        const t1 = pick([
          { dec: '0.3', p: 3, q: 10 },
          { dec: '0.4', p: 2, q: 5 },
          { dec: '0.6', p: 3, q: 5 },
          { dec: '0.8', p: 4, q: 5 },
          { dec: '0.7', p: 7, q: 10 }
        ]);
        const t2 = pick([
          { dec: '0.2', inv: 5, k: 3 },  // (-5)^3 = -125
          { dec: '0.2', inv: 5, k: 2 },  // (-5)^2 = 25
          { dec: '0.5', inv: 2, k: 3 },  // (-2)^3 = -8
          { dec: '0.25', inv: 4, k: 2 }, // (-4)^2 = 16
          { dec: '0.5', inv: 2, k: 4 }   // (-2)^4 = 16
        ]);

        const val1 = makeRat(-t1.q, t1.p);
        const val2 = makeRat(Math.pow(-t2.inv, t2.k), 1);
        const ans = ratAdd(val1, val2);

        const opts = ensureDistinctRatOptions(ans, [
          ratAdd(ratNeg(val1), val2),
          ratSub(val1, val2),
          ratNeg(ans),
          ratAdd(makeRat(-t1.p, t1.q), val2)
        ]);

        return {
          q: `Calcula el resultado exacto de $(- ${t1.dec})^{-1} + (- ${t2.dec})^{-${t2.k}}$:`,
          opts,
          exp: `Expresamos cada decimal como fracción: $(- ${t1.dec})^{-1} = \\left(-\\dfrac{${t1.p}}{${t1.q}}\\right)^{-1} = ${ratToLatex(val1)}$; y $(- ${t2.dec})^{-${t2.k}} = \\left(-\\dfrac{1}{${t2.inv}}\\right)^{-${t2.k}} = (-${t2.inv})^{${t2.k}} = ${val2.n}$. Sumando ambas fracciones: $${ratToLatex(val1)} ${val2.n < 0 ? '- ' + Math.abs(val2.n) : '+ ' + val2.n} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 12. Potencias negativas anidadas con fracciones (PDF #2e)
    {
      id: 'potencias_neg_anidadas',
      cat: 'Exponentes Negativos',
      tag: 'tag-negativos',
      generate() {
        const a = randInt(2, 5);
        const frac = pick([
          { p: 3, q: 4 },
          { p: 2, q: 3 },
          { p: 2, q: 5 },
          { p: 3, q: 5 },
          { p: 4, q: 5 }
        ]);
        const b = pick([2, 3]);
        const m = b === 2 ? pick([2, 3]) : 2;
        const isPlusLast = pick([true, true, false]);
        const opStr = isPlusLast ? '+' : '-';

        const v1 = makeRat(a, 1);
        const v2 = makeRat(frac.q * frac.q, frac.p * frac.p);
        const v3 = makeRat(Math.pow(b, m), 1);

        const sum12 = ratAdd(v1, v2);
        const ans = isPlusLast ? ratAdd(sum12, v3) : ratSub(sum12, v3);

        const wrongNoSq = isPlusLast
          ? ratAdd(ratAdd(v1, makeRat(frac.q, frac.p)), v3)
          : ratSub(ratAdd(v1, makeRat(frac.q, frac.p)), v3);
        const wrongNoInvMid = isPlusLast
          ? ratAdd(ratAdd(v1, makeRat(frac.p * frac.p, frac.q * frac.q)), v3)
          : ratSub(ratAdd(v1, makeRat(frac.p * frac.p, frac.q * frac.q)), v3);
        const wrongOppLast = isPlusLast ? ratSub(sum12, v3) : ratAdd(sum12, v3);

        const opts = ensureDistinctRatOptions(ans, [wrongNoSq, wrongNoInvMid, wrongOppLast, ratAdd(ans, makeRat(1, 1))]);

        return {
          q: `Calcula el valor exacto de $\\left(\\dfrac{1}{${a}}\\right)^{-1} + \\left[\\left(\\dfrac{${frac.p}}{${frac.q}}\\right)^{-1}\\right]^{2} ${opStr} (${b}^{-${m}})^{-1}$:`,
          opts,
          exp: `Evaluamos cada término: $\\left(\\dfrac{1}{${a}}\\right)^{-1} = ${a}$; $\\left[\\left(\\dfrac{${frac.p}}{${frac.q}}\\right)^{-1}\\right]^{2} = \\left(\\dfrac{${frac.q}}{${frac.p}}\\right)^{2} = ${ratToLatex(v2)}$; y $(${b}^{-${m}})^{-1} = ${b}^{${m}} = ${v3.n}$. Operando: $${a} + ${ratToLatex(v2)} ${opStr} ${v3.n} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 13. Notación científica elevada a potencia (PDF #4)
    {
      id: 'notacion_cientifica_pot',
      cat: 'Notación y Signos',
      tag: 'tag-notacion',
      generate() {
        const p = pick([2, 2, 3]);
        const a = p === 2 ? randInt(2, 9) : randInt(2, 4);
        const n = randInt(3, 7); // n >= 3 evita colisión entre -2n y -n^2

        const ansCoef = Math.pow(a, p);
        const ansExp = -n * p;

        const correct = `$${ansCoef} \\cdot 10^{${ansExp}}$`;
        const d1 = `$${a * p} \\cdot 10^{${ansExp}}$`;
        const d2 = `$${ansCoef} \\cdot 10^{${-n}}$`;
        const d3 = `$${ansCoef} \\cdot 10^{${p === 2 ? -(n * n) : -n - p}}$`;
        const d4 = `$${a} \\cdot 10^{${ansExp}}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4, `$${ansCoef} \\cdot 10^{${Math.abs(ansExp)}}$`]);

        return {
          q: `Si $x = ${a} \\cdot 10^{-${n}}$, entonces $x^{${p}}$ es igual a:`,
          opts,
          exp: `Aplicamos potencia de un producto: $x^{${p}} = (${a} \\cdot 10^{-${n}})^{${p}} = ${a}^{${p}} \\cdot (10^{-${n}})^{${p}} = ${ansCoef} \\cdot 10^{-${n} \\cdot ${p}} = \\boxed{${ansCoef} \\cdot 10^{${ansExp}}}$.`
        };
      }
    },

    // 14. Suma de potencias iguales (PDF #7)
    {
      id: 'suma_potencias_iguales',
      cat: 'Notación y Signos',
      tag: 'tag-notacion',
      generate() {
        const b = pick([2, 3, 4, 5]);
        const n = randInt(2, 8);
        const terms = Array(b).fill(`${b}^{${n}}`).join(' + ');

        const candidates = [
          { text: `$${b}^{${n + 1}}$`, effExp: n + 1 },
          { text: `$${b}^{${b * n}}$`, effExp: b * n },
          { text: `$${b * b}^{${n}}$`, effExp: 2 * n },
          { text: `$${b * b}^{${b * n}}$`, effExp: 2 * b * n },
          { text: `$${b}^{${n + b}}$`, effExp: n + b },
          { text: `$${b}^{${n + 2}}$`, effExp: n + 2 },
          { text: `$${b}^{${n + 3}}$`, effExp: n + 3 }
        ];
        const seenExp = new Set();
        const opts = [];
        for (let i = 0; i < candidates.length && opts.length < 4; i++) {
          if (!seenExp.has(candidates[i].effExp)) {
            seenExp.add(candidates[i].effExp);
            opts.push(candidates[i].text);
          }
        }

        return {
          q: `¿Cuál es la forma simplificada de $${terms}$?`,
          opts,
          exp: `Hay $${b}$ sumandos idénticos iguales a $${b}^{${n}}$, por lo que podemos factorizar: $${b} \\cdot ${b}^{${n}} = ${b}^{1} \\cdot ${b}^{${n}} = ${b}^{1 + ${n}} = \\boxed{${b}^{${n + 1}}}$.`
        };
      }
    },

    // 15. Trampa de signo con y sin paréntesis (PDF #8)
    {
      id: 'trampa_signo_parentesis',
      cat: 'Notación y Signos',
      tag: 'tag-notacion',
      generate() {
        const mode = pick(['simple', 'combinada']);
        if (mode === 'simple') {
          const a = randInt(3, 9);
          const n = a <= 4 ? pick([2, 4]) : 2;
          const val = -Math.pow(a, n);
          const ans = makeRat(val, 1);
          const opts = ensureDistinctRatOptions(ans, [
            makeRat(-val, 1),
            makeRat(-a * n, 1),
            makeRat(a * n, 1),
            makeRat(val - a, 1)
          ]);
          return {
            q: `El valor de $-${a}^{${n}}$ es:`,
            opts,
            exp: `Como no hay paréntesis alrededor de $-${a}$, el exponente $${n}$ afecta únicamente a $${a}$ y el signo menos queda fuera: $-${a}^{${n}} = -(${a}^{${n}}) = \\boxed{${val}}$.`
          };
        }

        const [a, b] = pickDistinct([2, 3, 4, 5, 6, 7], 2);
        const op = pick(['+', '-']);
        const val = op === '+' ? (-(a * a) + b * b) : (-(a * a) - b * b);
        const ans = makeRat(val, 1);
        const wrongTreatPos = op === '+' ? (a * a + b * b) : (a * a - b * b);
        const wrongSecondNeg = op === '+' ? (-(a * a) - b * b) : (-(a * a) + b * b);

        const opts = ensureDistinctRatOptions(ans, [
          makeRat(wrongTreatPos, 1),
          makeRat(wrongSecondNeg, 1),
          makeRat(-val, 1),
          makeRat(val + 2, 1)
        ]);

        return {
          q: `Calcula el valor exacto de $-${a}^{2} ${op} (-${b})^{2}$:`,
          opts,
          exp: `Sin paréntesis $-${a}^{2} = -${a * a}$, mientras que con paréntesis $(- ${b})^{2} = ${b * b}$. Luego: $-${a * a} ${op} ${b * b} = \\boxed{${val}}$.`
        };
      }
    },

    // 16. Exponentes fraccionarios positivos combinados (PDF #2d)
    {
      id: 'exp_frac_positivos',
      cat: 'Exponentes Fraccionarios',
      tag: 'tag-fraccionarios',
      generate() {
        const sq1 = pick([
          { base: 100, r: 10 }, { base: 81, r: 9 }, { base: 64, r: 8 }, { base: 49, r: 7 }, { base: 36, r: 6 }
        ]);
        const sq2 = pick([
          { base: 9, r: 3 }, { base: 16, r: 4 }, { base: 25, r: 5 }, { base: 36, r: 6 }
        ]);
        const cb = pick([
          { base: 8, r: 2 }, { base: 27, r: 3 }, { base: 64, r: 4 }, { base: 125, r: 5 }
        ]);
        const ft = pick([
          { base: 16, r: 2 }, { base: 81, r: 3 }
        ]);

        const c1 = randInt(2, 4);
        const k2 = randInt(1, 3); // coef k2 / r2
        const c3 = randInt(2, 4);
        const k4 = pick([1, 2, 4].filter((v) => v !== ft.r)); // coef k4 / r4

        const v1 = c1 * sq1.r;
        const v2 = k2;
        const v3 = c3 * cb.r;
        const v4 = k4;

        const ansVal = v1 - v2 + v3 - v4;
        const ans = makeRat(ansVal, 1);

        const opts = ensureDistinctRatOptions(ans, [
          makeRat(v1 + v2 + v3 - v4, 1),
          makeRat(v1 - v2 + v3 + v4, 1),
          makeRat(v1 - v2 - v3 - v4, 1),
          makeRat(ansVal + 2, 1),
          makeRat(ansVal - 3, 1)
        ]);

        return {
          q: `Calcula: $${c1} \\cdot ${sq1.base}^{1/2} - \\dfrac{${k2}}{${sq2.r}} \\cdot ${sq2.base}^{1/2} + ${c3} \\cdot ${cb.base}^{1/3} - \\dfrac{${k4}}{${ft.r}} \\cdot ${ft.base}^{1/4}$`,
          opts,
          exp: `Convertimos cada exponente fraccionario en raíz: $${sq1.base}^{1/2} = ${sq1.r}$, $${sq2.base}^{1/2} = ${sq2.r}$, $${cb.base}^{1/3} = ${cb.r}$ y $${ft.base}^{1/4} = ${ft.r}$. Sustituyendo: $${c1}(${sq1.r}) - \\dfrac{${k2}}{${sq2.r}}(${sq2.r}) + ${c3}(${cb.r}) - \\dfrac{${k4}}{${ft.r}}(${ft.r}) = ${v1} - ${v2} + ${v3} - ${v4} = \\boxed{${ansVal}}$.`
        };
      }
    },

    // 17. Fracciones con exponentes fraccionarios negativos (PDF #2f)
    {
      id: 'frac_exp_frac_neg',
      cat: 'Exponentes Fraccionarios',
      tag: 'tag-fraccionarios',
      generate() {
        const t1 = pick([
          { B: 4, k: 2, r: 2 }, { B: 9, k: 2, r: 3 }, { B: 16, k: 2, r: 4 },
          { B: 25, k: 2, r: 5 }, { B: 36, k: 2, r: 6 }, { B: 49, k: 2, r: 7 }
        ]);
        const t2 = pick([
          { B: 16, k: 4, r: 2 }, { B: 81, k: 4, r: 3 }, { B: 8, k: 3, r: 2 }, { B: 27, k: 3, r: 3 }
        ]);
        const t3 = pick([
          { B: 32, k: 5, r: 2 }, { B: 64, k: 3, r: 4 }, { B: 125, k: 3, r: 5 }, { B: 243, k: 5, r: 3 }
        ]);

        const ansVal = t1.r + t2.r - t3.r;
        const ans = makeRat(ansVal, 1);
        const recSum = ratSub(ratAdd(makeRat(1, t1.r), makeRat(1, t2.r)), makeRat(1, t3.r));

        const opts = ensureDistinctRatOptions(ans, [
          makeRat(t1.r + t2.r + t3.r, 1),
          makeRat(t1.r - t2.r - t3.r, 1),
          recSum,
          makeRat(-ansVal, 1),
          makeRat(ansVal + 2, 1)
        ]);

        return {
          q: `Calcula: $\\left(\\dfrac{1}{${t1.B}}\\right)^{-1/${t1.k}} + \\left(\\dfrac{1}{${t2.B}}\\right)^{-1/${t2.k}} - \\left(\\dfrac{1}{${t3.B}}\\right)^{-1/${t3.k}}$`,
          opts,
          exp: `El exponente negativo invierte cada fracción y luego aplicamos la raíz correspondiente: $${t1.B}^{1/${t1.k}} + ${t2.B}^{1/${t2.k}} - ${t3.B}^{1/${t3.k}} = \\sqrt{${t1.B}} + \\sqrt[${t2.k}]{${t2.B}} - \\sqrt[${t3.k}]{${t3.B}} = ${t1.r} + ${t2.r} - ${t3.r} = \\boxed{${ansVal}}$.`
        };
      }
    },

    // 18. Exponentes decimales negativos (PDF #2g)
    {
      id: 'exp_decimales_neg',
      cat: 'Exponentes Fraccionarios',
      tag: 'tag-fraccionarios',
      generate() {
        const t1 = pick([
          { B: 16, dec: '-0.25', frac: '-1/4', k: 4, r: 2 },
          { B: 81, dec: '-0.25', frac: '-1/4', k: 4, r: 3 },
          { B: 256, dec: '-0.25', frac: '-1/4', k: 4, r: 4 }
        ]);
        const t2 = pick([
          { B: 4, dec: '-0.5', frac: '-1/2', k: 2, r: 2 },
          { B: 9, dec: '-0.5', frac: '-1/2', k: 2, r: 3 },
          { B: 16, dec: '-0.5', frac: '-1/2', k: 2, r: 4 },
          { B: 25, dec: '-0.5', frac: '-1/2', k: 2, r: 5 },
          { B: 36, dec: '-0.5', frac: '-1/2', k: 2, r: 6 },
          { B: 100, dec: '-0.5', frac: '-1/2', k: 2, r: 10 }
        ]);
        const t3 = pick([
          { B: 32, dec: '-0.2', frac: '-1/5', k: 5, r: 2 },
          { B: 243, dec: '-0.2', frac: '-1/5', k: 5, r: 3 }
        ]);

        const v1 = makeRat(1, t1.r);
        const v2 = makeRat(1, t2.r);
        const v3 = makeRat(1, t3.r);
        const ans = ratSub(ratAdd(v1, v2), v3);

        const wrongPlus = ratAdd(ratAdd(v1, v2), v3);
        const wrongPosExp = makeRat(t1.r + t2.r - t3.r, 1);

        const opts = ensureDistinctRatOptions(ans, [
          wrongPlus,
          ratNeg(ans),
          wrongPosExp,
          ratSub(ratSub(v1, v2), v3)
        ]);

        return {
          q: `Calcula el valor exacto de $${t1.B}^{${t1.dec}} + ${t2.B}^{${t2.dec}} - ${t3.B}^{${t3.dec}}$:`,
          opts,
          exp: `Convertimos cada exponente decimal a fracción: $${t1.dec} = ${t1.frac}$, $${t2.dec} = ${t2.frac}$ y $${t3.dec} = ${t3.frac}$. Luego: $\\dfrac{1}{\\sqrt[${t1.k}]{${t1.B}}} + \\dfrac{1}{\\sqrt{${t2.B}}} - \\dfrac{1}{\\sqrt[${t3.k}]{${t3.B}}} = \\dfrac{1}{${t1.r}} + \\dfrac{1}{${t2.r}} - \\dfrac{1}{${t3.r}} = \\boxed{${ratToLatex(ans)}}$.`
        };
      }
    },

    // 19. Reducción de radicales algebraicos (PDF #3a)
    {
      id: 'radicales_algebraicos',
      cat: 'Radicales',
      tag: 'tag-radicales',
      generate() {
        const v = pick(['a', 'x', 'm', 'y']);
        const [r1, r2, r3] = pickDistinct([2, 3, 4, 5, 6, 7, 8, 9], 3);
        const s2 = pick([1, 1, -1]);
        const s3 = pick([1, 1, -1]);
        let coef = r1 + s2 * r2 + s3 * r3;
        let op2 = s2 > 0 ? '+' : '-';
        let op3 = s3 > 0 ? '+' : '-';
        if (coef <= 1) {
          coef = r1 + r2 + r3;
          op2 = '+';
          op3 = '+';
        }

        const sumSq = r1 * r1 + (op2 === '+' ? r2 * r2 : -r2 * r2) + (op3 === '+' ? r3 * r3 : -r3 * r3);

        const correct = `$${coef}${v}$`;
        const d1 = `$${coef}${v}^2$`;
        const d2 = `$${Math.abs(sumSq)}${v}$`;
        const d3 = `$${coef + 2}${v}$`;
        const d4 = `$${r1 + r2 + r3}${v}$`;

        const opts = ensureDistinctOptions(correct, [d1, d2, d3], [d4, `$${coef - 1}${v}$`]);

        return {
          q: `Reduce la expresión $\\sqrt{${r1 * r1}${v}^2} ${op2} \\sqrt{${r2 * r2}${v}^2} ${op3} \\sqrt{${r3 * r3}${v}^2}$ (asumiendo $${v} > 0$):`,
          opts,
          exp: `Extraemos la raíz cuadrada exacta de cada término (como $${v} > 0$, $\\sqrt{${v}^2} = ${v}$): $${r1}${v} ${op2} ${r2}${v} ${op3} ${r3}${v} = \\boxed{${coef}${v}}$.`
        };
      }
    },

    // 20. Radicales numéricos con raíces cúbicas negativas (PDF #3b)
    {
      id: 'radicales_numericos',
      cat: 'Radicales',
      tag: 'tag-radicales',
      generate() {
        const [c1, c2] = pickDistinct([
          { rad: -8, r: -2 },
          { rad: -27, r: -3 },
          { rad: -64, r: -4 },
          { rad: -125, r: -5 }
        ], 2);
        const f1 = pick([
          { rad: 16, r: 2 },
          { rad: 81, r: 3 },
          { rad: 256, r: 4 }
        ]);
        const s1 = pick([
          { rad: 9, r: 3 },
          { rad: 16, r: 4 },
          { rad: 25, r: 5 },
          { rad: 36, r: 6 },
          { rad: 49, r: 7 },
          { rad: 64, r: 8 }
        ]);

        const ansVal = c1.r + f1.r + c2.r + s1.r;
        const ans = makeRat(ansVal, 1);

        const wrongPosCubes = Math.abs(c1.r) + f1.r + Math.abs(c2.r) + s1.r;
        const wrongOneCube = Math.abs(c1.r) + f1.r + c2.r + s1.r;
        const wrongOtherCube = c1.r + f1.r + Math.abs(c2.r) + s1.r;

        const opts = ensureDistinctRatOptions(ans, [
          makeRat(wrongPosCubes, 1),
          makeRat(wrongOneCube, 1),
          makeRat(wrongOtherCube, 1),
          makeRat(-ansVal, 1)
        ]);

        return {
          q: `Calcula el valor de $\\sqrt[3]{${c1.rad}} + \\sqrt[4]{${f1.rad}} + \\sqrt[3]{${c2.rad}} + \\sqrt{${s1.rad}}$:`,
          opts,
          exp: `Las raíces de índice impar conservan el signo negativo del radicando: $\\sqrt[3]{${c1.rad}} = ${c1.r}$, $\\sqrt[4]{${f1.rad}} = ${f1.r}$, $\\sqrt[3]{${c2.rad}} = ${c2.r}$ y $\\sqrt{${s1.rad}} = ${s1.r}$. Sumando: $(${c1.r}) + ${f1.r} + (${c2.r}) + ${s1.r} = \\boxed{${ansVal}}$.`
        };
      }
    }
  ];

  function generarConjunto(cantidad) {
    const n = Math.min(Math.max(1, cantidad || 10), TEMPLATES.length);
    // Selección estratificada por categoría para cubrir todos los temas en cada examen
    const byCat = {};
    TEMPLATES.forEach((tpl) => {
      if (!byCat[tpl.cat]) byCat[tpl.cat] = [];
      byCat[tpl.cat].push(tpl);
    });

    const cats = secureShuffle(Object.keys(byCat));
    const chosen = [];
    const usedIds = new Set();

    // 1 de cada categoría primero (6 categorías)
    for (let i = 0; i < cats.length && chosen.length < n; i++) {
      const tpl = pick(byCat[cats[i]]);
      chosen.push(tpl);
      usedIds.add(tpl.id);
    }

    // Completar el resto aleatoriamente sin repetir plantilla
    const remaining = secureShuffle(TEMPLATES.filter((t) => !usedIds.has(t.id)));
    for (let i = 0; i < remaining.length && chosen.length < n; i++) {
      chosen.push(remaining[i]);
    }

    return secureShuffle(chosen).map((tpl) => {
      const raw = tpl.generate();
      const tagged = raw.opts.map((text, idx) => ({ text, correct: idx === 0 }));
      const shuffled = secureShuffle(tagged);
      return {
        templateId: tpl.id,
        cat: tpl.cat,
        tag: tpl.tag,
        q: raw.q,
        opts: shuffled.map((o) => o.text),
        ans: shuffled.findIndex((o) => o.correct),
        exp: raw.exp
      };
    });
  }

  root.ExponentsEngine = {
    TEMPLATES: TEMPLATES,
    generarConjunto: generarConjunto,
    generarSessionId: generarSessionId,
    secureShuffle: secureShuffle
  };
})(typeof window !== 'undefined' ? window : globalThis);
