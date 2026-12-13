/**
 * ============================================================================
 * BACKEND SEGURO — LEY DE LOS EXPONENTES Y RADICALES (GOOGLE APPS SCRIPT)
 * ============================================================================
 * 1. Genera 10 ejercicios de Ley de los Exponentes y Radicales 100% aleatorios EN EL SERVIDOR.
 * 2. Cero respuestas en el navegador (inmune a F12).
 * 3. Guarda las notas en Google Sheets ("Resultados - Simulador de Ley de los Exponentes"),
 *    compila un PDF oficial en LaTeX (pdflatex) y lo envía adjunto a mvillenam@udr.edu.ec.
 */

const CONFIG = {
  DOCENTE_EMAIL: 'mvillenam@udr.edu.ec',
  EXAM_QUESTION_COUNT: 10,
  EXAM_DURATION_MINUTES: 25,
  PASSING_SCORE_PERCENT: 60,
  SPREADSHEET_NAME: 'Resultados - Simulador de Ley de los Exponentes',
  SPREADSHEET_ID: ''
};

// ---------------- Motor Paramétrico de Exponentes y Radicales ----------------
const __engineScope = {};
(function (root) {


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

})(__engineScope);

const ServerEngine = __engineScope.ExponentsEngine;

// ---------------- Endpoints Web App ----------------
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet() {
  return jsonResponse({
    status: 'ok',
    service: 'Simulador de Ley de los Exponentes - Servidor Seguro',
    docenteEmail: CONFIG.DOCENTE_EMAIL
  });
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const body = JSON.parse(raw);
    if (body.action === 'start_exam') return jsonResponse(handleStartExam(body));
    if (body.action === 'submit_exam') return jsonResponse(handleSubmitExam(body));
    return jsonResponse({ error: 'Acción no reconocida.' });
  } catch (err) {
    return jsonResponse({ error: err && err.message ? err.message : String(err) });
  }
}

function handleStartExam(body) {
  const nombre = String(body.nombre || '').trim().slice(0, 60);
  const apellido = String(body.apellido || '').trim().slice(0, 60);
  const email = String(body.email || '').trim().slice(0, 100);
  const paralelo = String(body.paralelo || '').trim().slice(0, 40);

  if (nombre.length < 2 || apellido.length < 2) {
    throw new Error('Nombre y apellido son obligatorios.');
  }

  const generated = ServerEngine.generarConjunto(CONFIG.EXAM_QUESTION_COUNT);
  const sesion = ServerEngine.generarSessionId();
  const examToken = Utilities.getUuid().replace(/-/g, '') + '-' + Date.now();
  const durationSeconds = CONFIG.EXAM_DURATION_MINUTES * 60;
  const startedAt = Date.now();
  const expiresAt = startedAt + durationSeconds * 1000;

  const sessionRecord = {
    examToken: examToken,
    sesion: sesion,
    nombre: nombre,
    apellido: apellido,
    email: email,
    paralelo: paralelo,
    startedAt: startedAt,
    expiresAt: expiresAt,
    items: generated
  };

  CacheService.getScriptCache().put('exp_exam_' + examToken, JSON.stringify(sessionRecord), 7200);

  const publicQuestions = generated.map(function (item) {
    return { cat: item.cat, tag: item.tag, q: item.q, opts: item.opts };
  });

  return {
    examToken: examToken,
    sesion: sesion,
    durationSeconds: durationSeconds,
    expiresAt: expiresAt,
    questions: publicQuestions
  };
}

function handleSubmitExam(body) {
  const examToken = String(body.examToken || '').trim();
  const answers = Array.isArray(body.answers) ? body.answers : [];
  const tabSwitches = Math.max(0, Number(body.tabSwitches) || 0);
  const porTiempoAgotado = Boolean(body.porTiempoAgotado);

  if (!examToken) throw new Error('Token de examen inválido.');

  const cache = CacheService.getScriptCache();
  const rawSession = cache.get('exp_exam_' + examToken);
  if (!rawSession) {
    throw new Error('La sesión del examen expiró o ya fue enviada anteriormente.');
  }
  cache.remove('exp_exam_' + examToken);

  const session = JSON.parse(rawSession);
  const letters = ['A', 'B', 'C', 'D'];
  let correctas = 0;

  const review = session.items.map(function (ex, idx) {
    const sel = typeof answers[idx] === 'number' ? answers[idx] : -1;
    const ok = sel === ex.ans;
    if (ok) correctas++;
    return {
      numero: idx + 1,
      categoria: ex.cat,
      q: ex.q,
      opts: ex.opts,
      sel: sel,
      ans: ex.ans,
      exp: ex.exp,
      pregunta: latexATextoPlano(ex.q),
      respuestaEstudiante: (sel >= 0 && sel < ex.opts.length)
        ? (letters[sel] + ') ' + latexATextoPlano(ex.opts[sel]))
        : 'Sin responder',
      respuestaCorrecta: letters[ex.ans] + ') ' + latexATextoPlano(ex.opts[ex.ans]),
      correcta: ok
    };
  });

  const total = session.items.length;
  const nota = Math.round((correctas / total) * 100);
  const aprobado = nota >= CONFIG.PASSING_SCORE_PERCENT;
  const estado = aprobado ? 'APROBADO' : 'REPROBADO';

  const maxSec = CONFIG.EXAM_DURATION_MINUTES * 60;
  const elapsedSec = Math.min(maxSec, Math.max(1, Math.round((Date.now() - session.startedAt) / 1000)));
  const tiempoEmpleado = Math.floor(elapsedSec / 60) + ' min ' + String(elapsedSec % 60).padStart(2, '0') + ' s';
  const fecha = Utilities.formatDate(new Date(), 'America/Guayaquil', 'dd/MM/yyyy HH:mm');
  const nombreCompleto = session.nombre + ' ' + session.apellido;

  const detalleTexto = review.map(function (d) {
    return d.numero + '. [' + (d.correcta ? 'OK' : 'X') + '] (' + d.categoria + ') ' + d.pregunta +
      '\n   Respondido: ' + d.respuestaEstudiante +
      '\n   Correcta:   ' + d.respuestaCorrecta;
  }).join('\n');

  const asunto = 'Informe Ley de los Exponentes - ' + nombreCompleto + ' (' + nota + '%)';
  const cuerpoPlano = [
    'INFORME DE EXAMEN FINAL - LEY DE LOS EXPONENTES Y RADICALES',
    '===========================================================',
    'Estudiante:           ' + nombreCompleto,
    session.paralelo ? ('Paralelo / Curso:     ' + session.paralelo) : null,
    session.email ? ('Correo estudiante:    ' + session.email) : null,
    'Calificación:         ' + nota + '% (' + correctas + ' de ' + total + ' correctas)',
    'Estado:               ' + estado,
    'Tiempo empleado:      ' + tiempoEmpleado + (porTiempoAgotado ? ' (tiempo agotado)' : ''),
    'Cambios de pestaña:   ' + tabSwitches,
    'ID de sesión:         ' + session.sesion,
    'Fecha y hora:         ' + fecha,
    '',
    'Se adjunta el informe oficial en PDF compilado con LaTeX.'
  ].filter(Boolean).join('\n');

  // 1. Guardar en Google Sheets
  try {
    saveResultToSheet({
      fecha: fecha,
      sesion: session.sesion,
      nombre: session.nombre,
      apellido: session.apellido,
      paralelo: session.paralelo,
      email: session.email,
      nota: nota,
      correctas: correctas + '/' + total,
      estado: estado,
      tiempoEmpleado: tiempoEmpleado,
      tabSwitches: tabSwitches,
      detalleTexto: detalleTexto
    });
  } catch (sheetErr) {
    Logger.log('Error guardando en Sheets: ' + sheetErr);
  }

  // 2. Generar PDF en LaTeX real (con respaldo automático) y enviar correo
  let emailSent = false;
  let emailError = '';
  let pdfMethod = 'none';
  try {
    const safeName = (session.nombre + '_' + session.apellido)
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '') || 'Estudiante';
    const safeSes = String(session.sesion || '').replace(/[^a-zA-Z0-9]/g, '');
    const pdfFilename = 'Informe_Exponentes_' + safeName + '_' + safeSes + '.pdf';

    const reportModel = {
      nombreCompleto: nombreCompleto,
      paralelo: session.paralelo,
      emailEstudiante: session.email,
      nota: nota,
      correctas: correctas,
      total: total,
      estado: estado,
      aprobado: aprobado,
      tiempoEmpleado: tiempoEmpleado,
      porTiempoAgotado: porTiempoAgotado,
      tabSwitches: tabSwitches,
      sesion: session.sesion,
      fecha: fecha,
      review: review
    };

    const pdfResult = generateExamPdfAttachment(reportModel, pdfFilename);
    pdfMethod = pdfResult.method;
    const htmlBody = buildHtmlEmail(reportModel, Boolean(pdfResult.blob));

    const mailOptions = {
      to: CONFIG.DOCENTE_EMAIL,
      subject: asunto,
      body: cuerpoPlano,
      htmlBody: htmlBody,
      name: 'Simulador de Ley de los Exponentes'
    };
    if (session.email) mailOptions.replyTo = session.email;
    if (pdfResult.blob) mailOptions.attachments = [pdfResult.blob];

    MailApp.sendEmail(mailOptions);
    emailSent = true;
  } catch (mailErr) {
    emailError = mailErr && mailErr.message ? mailErr.message : String(mailErr);
  }

  return {
    nombre: session.nombre,
    apellido: session.apellido,
    nombreCompleto: nombreCompleto,
    paralelo: session.paralelo,
    emailEstudiante: session.email,
    correctas: correctas,
    total: total,
    nota: nota,
    aprobado: aprobado,
    estado: estado,
    tiempoEmpleado: tiempoEmpleado,
    tabSwitches: tabSwitches,
    sesion: session.sesion,
    fecha: fecha,
    asunto: asunto,
    cuerpoPlano: cuerpoPlano,
    emailSent: emailSent,
    emailError: emailError,
    pdfMethod: pdfMethod,
    review: review
  };
}

function getOrCreateSpreadsheet() {
  const props = PropertiesService.getScriptProperties();
  let ssId = CONFIG.SPREADSHEET_ID || props.getProperty('AUTO_EXP_SPREADSHEET_ID');
  let ss = null;
  if (ssId) {
    try { ss = SpreadsheetApp.openById(ssId); } catch (_) { ss = null; }
  }
  if (!ss) {
    ss = SpreadsheetApp.create(CONFIG.SPREADSHEET_NAME);
    props.setProperty('AUTO_EXP_SPREADSHEET_ID', ss.getId());
  }
  let sheet = ss.getSheetByName('Resultados_Examenes');
  if (!sheet) {
    sheet = ss.getSheets()[0];
    sheet.setName('Resultados_Examenes');
    sheet.appendRow([
      'Fecha y Hora', 'Sesión', 'Nombre', 'Apellido', 'Paralelo',
      'Correo Estudiante', 'Nota (%)', 'Correctas', 'Estado',
      'Tiempo Empleado', 'Cambios de Pestaña', 'Detalle de Respuestas'
    ]);
    sheet.getRange(1, 1, 1, 12).setFontWeight('bold').setBackground('#3b140d').setFontColor('#ffffff');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function saveResultToSheet(row) {
  const sheet = getOrCreateSpreadsheet();
  sheet.appendRow([
    row.fecha, row.sesion, row.nombre, row.apellido, row.paralelo,
    row.email, row.nota, row.correctas, row.estado,
    row.tiempoEmpleado, row.tabSwitches, row.detalleTexto
  ]);
}

function esc(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ---------------- Generador de PDF en LaTeX Real ----------------
function escapeLatexText(str) {
  return String(str || '')
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/([#$%&_{}])/g, '\\$1')
    .replace(/\^/g, '\\textasciicircum{}')
    .replace(/~/g, '\\textasciitilde{}');
}

function formatTextSegmentToLatex(seg) {
  let s = String(seg || '');
  const tokens = [];
  s = s.replace(/<br\s*\/?>/gi, function () {
    tokens.push(' \\newline ');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    tokens.push('\\textbf{' + escapeLatexText(inner) + '}');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<em>([\s\S]*?)<\/em>/gi, function (_, inner) {
    tokens.push('\\textit{' + escapeLatexText(inner) + '}');
    return '@@TOK' + (tokens.length - 1) + '@@';
  });
  s = s.replace(/<[^>]+>/g, '');
  s = escapeLatexText(s);
  for (let pass = 0; pass < 4 && /@@TOK\d+@@/.test(s); pass++) {
    s = s.replace(/@@TOK(\d+)@@/g, function (_, idx) {
      return tokens[Number(idx)] || '';
    });
  }
  return s;
}

function formatMixedToLatex(str) {
  const pre = String(str || '').replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    return inner.indexOf('$') !== -1 ? inner : ('<strong>' + inner + '</strong>');
  });
  const parts = pre.split('$');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) out += formatTextSegmentToLatex(parts[i]);
    else out += '$' + parts[i] + '$';
  }
  return out;
}

function buildLatexDocument(d) {
  const letters = ['A', 'B', 'C', 'D'];
  const statusColor = d.aprobado ? 'okgreen' : 'errred';

  const questionsTex = d.review.map(function (r) {
    const badge = r.correcta
      ? '\\textcolor{okgreen}{\\textbf{$\\checkmark$ Correcta}}'
      : '\\textcolor{errred}{\\textbf{$\\times$ Incorrecta}}';
    const borderCol = r.correcta ? 'okgreen' : 'errred';
    const bgCol = r.correcta ? 'okbg' : 'errbg';

    const stuLatex = (r.sel >= 0 && r.opts && r.opts[r.sel])
      ? ('\\textbf{' + letters[r.sel] + ')} ' + formatMixedToLatex(r.opts[r.sel]))
      : '\\textit{Sin responder}';
    const corrLatex = (r.opts && r.opts[r.ans])
      ? ('\\textbf{' + letters[r.ans] + ')} ' + formatMixedToLatex(r.opts[r.ans]))
      : escapeLatexText(r.respuestaCorrecta);

    return [
      '\\needspace{7\\baselineskip}',
      '\\noindent\\colorbox{' + bgCol + '}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep\\relax}{%',
      '  \\textbf{Pregunta ' + r.numero + '} \\hfill \\textcolor{muted}{\\small ' + escapeLatexText(r.categoria) + '} \\quad ' + badge,
      '}}\\par\\vspace{4pt}',
      '\\noindent\\begin{tabular}{!{\\color{' + borderCol + '}\\vrule width 2.5pt}p{\\dimexpr\\textwidth-14pt\\relax}}',
      '\\textbf{Ejercicio:} ' + formatMixedToLatex(r.q) + ' \\\\[8pt]',
      '\\textbf{Respuesta del estudiante:} ' + stuLatex + ' \\\\[8pt]',
      (!r.correcta ? ('\\textbf{Respuesta correcta:} ' + corrLatex + ' \\\\[8pt]') : ''),
      '{\\small\\color{slate}\\textbf{Procedimiento:} ' + formatMixedToLatex(r.exp) + '}',
      '\\end{tabular}\\par\\vspace{10pt}'
    ].filter(Boolean).join('\n');
  }).join('\n\n');

  const summaryRows = [
    '\\rowcolor{cardbg}\\textbf{Estudiante:} & ' + escapeLatexText(d.nombreCompleto) + ' \\\\',
    d.paralelo ? ('\\textbf{Paralelo / Curso:} & ' + escapeLatexText(d.paralelo) + ' \\\\') : null,
    d.emailEstudiante ? ('\\textbf{Correo estudiante:} & ' + escapeLatexText(d.emailEstudiante) + ' \\\\') : null,
    '\\rowcolor{cardbg}\\textbf{Calificación:} & \\textcolor{' + statusColor + '}{\\large\\textbf{' + d.nota + '\\%}} (' + d.correctas + ' de ' + d.total + ' correctas) --- \\textcolor{' + statusColor + '}{\\textbf{' + escapeLatexText(d.estado) + '}} \\\\',
    '\\textbf{Tiempo empleado:} & ' + escapeLatexText(d.tiempoEmpleado + (d.porTiempoAgotado ? ' (tiempo agotado)' : '')) + ' \\\\',
    '\\rowcolor{cardbg}\\textbf{Cambios de pestaña:} & ' + d.tabSwitches + ' \\\\'
  ].filter(Boolean).join('\n');

  return [
    '\\documentclass[11pt,a4paper]{article}',
    '\\usepackage[utf8]{inputenc}',
    '\\usepackage[T1]{fontenc}',
    '\\usepackage{lmodern}',
    '\\usepackage[margin=1.8cm, top=2.1cm, bottom=2.1cm]{geometry}',
    '\\usepackage{amsmath, amssymb}',
    '\\usepackage[table]{xcolor}',
    '\\usepackage{booktabs, fancyhdr, needspace}',
    '',
    '\\definecolor{siennadark}{HTML}{3B140D}',
    '\\definecolor{slate}{HTML}{44403C}',
    '\\definecolor{muted}{HTML}{78716C}',
    '\\definecolor{okgreen}{HTML}{047857}',
    '\\definecolor{okbg}{HTML}{ECFDF5}',
    '\\definecolor{errred}{HTML}{B91C1C}',
    '\\definecolor{errbg}{HTML}{FEF2F2}',
    '\\definecolor{cardbg}{HTML}{FAF7F4}',
    '\\definecolor{linegray}{HTML}{E7E2DC}',
    '',
    '\\pagestyle{fancy}',
    '\\fancyhf{}',
    '\\lhead{\\small\\color{muted}Simulador de Ley de los Exponentes y Radicales --- Matemática Básica}',
    '\\rhead{\\small\\color{muted}Sesión ' + escapeLatexText(d.sesion) + '}',
    '\\cfoot{\\small\\color{muted}Página \\thepage}',
    '\\renewcommand{\\headrulewidth}{0.4pt}',
    '\\setlength{\\parindent}{0pt}',
    '',
    '\\begin{document}',
    '',
    '\\noindent\\colorbox{siennadark}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep\\relax}{%',
    '  \\vspace{6pt}',
    '  {\\color{white}\\Large\\textbf{Informe de Examen Final --- Ley de los Exponentes}}\\\\[3pt]',
    '  {\\color{linegray}\\small Matemática Básica (UDR) $\\cdot$ Sesión ' + escapeLatexText(d.sesion) + ' $\\cdot$ ' + escapeLatexText(d.fecha) + '}',
    '  \\vspace{6pt}',
    '}}\\par\\vspace{12pt}',
    '',
    '\\noindent\\renewcommand{\\arraystretch}{1.35}',
    '\\begin{tabular}{p{4.3cm}p{12.1cm}}',
    '\\toprule',
    summaryRows,
    '\\bottomrule',
    '\\end{tabular}\\par\\vspace{14pt}',
    '',
    '{\\large\\bfseries\\color{siennadark}Detalle de Ejercicios y Procedimientos}',
    '\\vspace{6pt}',
    '\\hrule',
    '\\vspace{10pt}',
    '',
    questionsTex,
    '',
    '\\end{document}'
  ].join('\n');
}

function generateExamPdfAttachment(d, pdfFilename) {
  try {
    const texSource = buildLatexDocument(d);
    const resp = UrlFetchApp.fetch('https://latex.ytotech.com/builds/sync', {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        compiler: 'pdflatex',
        resources: [{ main: true, content: texSource }]
      }),
      muteHttpExceptions: true
    });
    const code = resp.getResponseCode();
    if (code >= 200 && code < 300) {
      const bytes = resp.getContent();
      if (bytes && bytes.length > 100 && bytes[0] === 37 && bytes[1] === 80 && bytes[2] === 68 && bytes[3] === 70) {
        return {
          blob: resp.getBlob().setName(pdfFilename).setContentType('application/pdf'),
          method: 'pdflatex'
        };
      }
    }
  } catch (texErr) {
    Logger.log('Aviso pdflatex remoto, usando respaldo PDF HTML: ' + texErr);
  }

  try {
    const pdfHtml = buildVisualPdfHtml(d);
    const pdfBlob = Utilities.newBlob(pdfHtml, 'text/html', pdfFilename.replace(/\.pdf$/i, '.html'))
      .getAs('application/pdf')
      .setName(pdfFilename);
    return { blob: pdfBlob, method: 'html_pdf_fallback' };
  } catch (pdfErr) {
    Logger.log('Error generando PDF respaldo: ' + pdfErr);
    return { blob: null, method: 'none' };
  }
}

// ---------------- Renderizador Visual HTML para Correo y PDF Respaldo ----------------
function parseLatexToVisualHtml(tex) {
  let i = 0;
  function readGroup() {
    while (i < tex.length && tex[i] === ' ') i++;
    if (tex[i] === '{') {
      i++;
      let depth = 1, start = i;
      while (i < tex.length && depth > 0) {
        if (tex[i] === '{') depth++;
        else if (tex[i] === '}') depth--;
        i++;
      }
      return tex.slice(start, i - 1);
    }
    if (tex[i] === '\\') {
      const start = i++;
      while (i < tex.length && /[a-zA-Z]/.test(tex[i])) i++;
      return tex.slice(start, i);
    }
    return tex[i++] || '';
  }

  let out = '';
  while (i < tex.length) {
    const ch = tex[i];
    if (ch === '\\') {
      i++;
      if (tex[i] === '%' || tex[i] === '$' || tex[i] === ';' || tex[i] === ',') {
        out += (tex[i] === ';' || tex[i] === ',') ? '&nbsp;' : esc(tex[i]);
        i++;
        continue;
      }
      let cmd = '';
      while (i < tex.length && /[a-zA-Z]/.test(tex[i])) cmd += tex[i++];
      if (cmd === 'frac' || cmd === 'dfrac' || cmd === 'tfrac') {
        const num = readGroup();
        const den = readGroup();
        out += '<table cellpadding="0" cellspacing="0" style="display:inline-table;vertical-align:middle;margin:0 3px;border-collapse:collapse;line-height:1.15;">' +
          '<tr><td style="text-align:center;border-bottom:1.2px solid #1c1917;padding:0 4px 2px;font-size:0.9em;">' + parseLatexToVisualHtml(num) + '</td></tr>' +
          '<tr><td style="text-align:center;padding:2px 4px 0;font-size:0.9em;">' + parseLatexToVisualHtml(den) + '</td></tr>' +
          '</table>';
      } else if (cmd === 'sqrt') {
        let indexHtml = '';
        while (i < tex.length && tex[i] === ' ') i++;
        if (tex[i] === '[') {
          i++;
          let idxStart = i;
          while (i < tex.length && tex[i] !== ']') i++;
          const idxStr = tex.slice(idxStart, i);
          if (tex[i] === ']') i++;
          indexHtml = '<sup style="font-size:0.68em;margin-right:-2px;">' + esc(idxStr) + '</sup>';
        }
        const body = readGroup();
        out += '<span style="white-space:nowrap;">' + indexHtml + '&radic;<span style="border-top:1.2px solid #1c1917;padding:1px 3px 0 2px;display:inline-block;">' + parseLatexToVisualHtml(body) + '</span></span>';
      } else if (cmd === 'boxed') {
        out += '<span style="border:1.3px solid #1c1917;padding:2px 6px;border-radius:4px;display:inline-block;background:#ffffff;">' + parseLatexToVisualHtml(readGroup()) + '</span>';
      } else if (cmd === 'text') {
        out += '<span style="font-style:normal;">' + esc(readGroup()) + '</span>';
      } else if (cmd === 'cdot') { out += ' &middot; ';
      } else if (cmd === 'div') { out += ' &divide; ';
      } else if (cmd === 'times') { out += ' &times; ';
      } else if (cmd === 'pm') { out += ' &plusmn; ';
      } else if (cmd === 'neq') { out += ' &ne; ';
      } else if (cmd === 'ge') { out += ' &ge; ';
      } else if (cmd === 'le') { out += ' &le; ';
      } else if (cmd === 'Rightarrow') { out += ' &rArr; ';
      } else if (cmd === 'left' || cmd === 'right') {
        // omit
      } else if (cmd) {
        out += esc(cmd);
      }
    } else if (ch === '^') {
      i++;
      out += '<sup style="font-size:0.74em;">' + parseLatexToVisualHtml(readGroup()) + '</sup>';
    } else if (ch === '_') {
      i++;
      out += '<sub style="font-size:0.74em;">' + parseLatexToVisualHtml(readGroup()) + '</sub>';
    } else if (ch === '{' || ch === '}') {
      i++;
    } else {
      out += esc(ch);
      i++;
    }
  }
  return out;
}

function renderMixedMathHtml(text) {
  const pre = String(text || '').replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) {
    return inner.indexOf('$') !== -1 ? inner : ('<strong>' + inner + '</strong>');
  });
  const parts = pre.split('$');
  let out = '';
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      let seg = parts[i];
      const tokens = [];
      seg = seg.replace(/<br\s*\/?>/gi, function () { tokens.push('<br>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = seg.replace(/<strong>([\s\S]*?)<\/strong>/gi, function (_, inner) { tokens.push('<strong>' + esc(inner) + '</strong>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = seg.replace(/<em>([\s\S]*?)<\/em>/gi, function (_, inner) { tokens.push('<em>' + esc(inner) + '</em>'); return '@@T' + (tokens.length - 1) + '@@'; });
      seg = esc(seg);
      for (let pass = 0; pass < 4 && /@@T\d+@@/.test(seg); pass++) {
        seg = seg.replace(/@@T(\d+)@@/g, function (_, idx) { return tokens[Number(idx)] || ''; });
      }
      out += seg;
    } else {
      out += '<span style="font-family:Cambria Math,Georgia,Times New Roman,serif;font-size:1.06em;color:#1c1917;">' +
        parseLatexToVisualHtml(parts[i]) + '</span>';
    }
  }
  return out;
}

function buildQuestionCardsHtml(d) {
  const letters = ['A', 'B', 'C', 'D'];
  return d.review.map(function (r) {
    const borderCol = r.correcta ? '#059669' : '#dc2626';
    const headBg = r.correcta ? '#ecfdf5' : '#fef2f2';
    const badgeText = r.correcta ? '&#10003; Correcta' : '&#10005; Incorrecta';

    const stuHtml = (r.sel >= 0 && r.opts && r.opts[r.sel])
      ? ('<strong>' + letters[r.sel] + ')</strong> ' + renderMixedMathHtml(r.opts[r.sel]))
      : '<em style="color:#78716c;">Sin responder</em>';
    const corrHtml = (r.opts && r.opts[r.ans])
      ? ('<strong>' + letters[r.ans] + ')</strong> ' + renderMixedMathHtml(r.opts[r.ans]))
      : esc(r.respuestaCorrecta);

    return '<div style="border:1px solid #e7e2dc;border-left:4px solid ' + borderCol + ';border-radius:8px;margin-bottom:14px;overflow:hidden;page-break-inside:avoid;">' +
      '<div style="background:' + headBg + ';padding:8px 14px;border-bottom:1px solid #e7e2dc;font-size:13px;">' +
      '<strong style="color:#1c1917;">Pregunta ' + r.numero + '</strong>' +
      '<span style="color:#78716c;margin-left:8px;">&middot; ' + esc(r.categoria) + '</span>' +
      '<span style="float:right;font-weight:700;color:' + borderCol + ';">' + badgeText + '</span>' +
      '</div>' +
      '<div style="padding:12px 14px;background:#ffffff;font-size:13.5px;line-height:1.7;">' +
      '<div style="margin-bottom:8px;"><strong style="color:#44403c;">Ejercicio:</strong> ' + renderMixedMathHtml(r.q) + '</div>' +
      '<div style="margin-bottom:6px;"><strong style="color:#44403c;">Respondido:</strong> ' + stuHtml + '</div>' +
      (!r.correcta ? ('<div style="margin-bottom:6px;"><strong style="color:#047857;">Respuesta correcta:</strong> ' + corrHtml + '</div>') : '') +
      '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed #d6cec5;font-size:12.5px;color:#57534e;">' +
      '<strong>Procedimiento:</strong> ' + renderMixedMathHtml(r.exp) +
      '</div></div></div>';
  }).join('');
}

function buildVisualPdfHtml(d) {
  const badgeColor = d.aprobado ? '#047857' : '#b91c1c';
  return '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><style>body{font-family:Helvetica,Arial,sans-serif;color:#1c1917;margin:0;padding:18px 22px;font-size:13px;}</style></head><body>' +
    '<div style="background:#3b140d;color:#ffffff;padding:18px 22px;border-radius:8px;margin-bottom:16px;">' +
    '<div style="font-size:19px;font-weight:700;">Informe de Examen Final &middot; Ley de los Exponentes</div>' +
    '<div style="font-size:12px;opacity:0.85;margin-top:4px;">Matem&aacute;tica B&aacute;sica (UDR) &middot; Sesi&oacute;n ' + esc(d.sesion) + ' &middot; ' + esc(d.fecha) + '</div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13px;border:1px solid #e7e2dc;">' +
    '<tr style="background:#faf7f4;"><td style="padding:8px 12px;color:#57534e;width:180px;"><strong>Estudiante:</strong></td><td style="padding:8px 12px;">' + esc(d.nombreCompleto) + '</td></tr>' +
    (d.paralelo ? '<tr><td style="padding:8px 12px;color:#57534e;"><strong>Paralelo / Curso:</strong></td><td style="padding:8px 12px;">' + esc(d.paralelo) + '</td></tr>' : '') +
    (d.emailEstudiante ? '<tr style="background:#faf7f4;"><td style="padding:8px 12px;color:#57534e;"><strong>Correo estudiante:</strong></td><td style="padding:8px 12px;">' + esc(d.emailEstudiante) + '</td></tr>' : '') +
    '<tr><td style="padding:8px 12px;color:#57534e;"><strong>Calificaci&oacute;n:</strong></td><td style="padding:8px 12px;"><strong style="font-size:16px;color:' + badgeColor + ';">' + d.nota + '%</strong> (' + d.correctas + ' de ' + d.total + ' correctas) &mdash; <strong style="color:' + badgeColor + ';">' + esc(d.estado) + '</strong></td></tr>' +
    '<tr style="background:#faf7f4;"><td style="padding:8px 12px;color:#57534e;"><strong>Tiempo empleado:</strong></td><td style="padding:8px 12px;">' + esc(d.tiempoEmpleado) + (d.porTiempoAgotado ? ' (tiempo agotado)' : '') + '</td></tr>' +
    '<tr><td style="padding:8px 12px;color:#57534e;"><strong>Cambios de pesta&ntilde;a:</strong></td><td style="padding:8px 12px;">' + d.tabSwitches + '</td></tr>' +
    '</table>' +
    '<h3 style="margin:0 0 12px;font-size:15px;color:#3b140d;">Detalle de ejercicios y procedimientos</h3>' +
    buildQuestionCardsHtml(d) +
    '</body></html>';
}

function buildHtmlEmail(d, hasPdfAttachment) {
  const badgeColor = d.aprobado ? '#047857' : '#b91c1c';
  const badgeBg = d.aprobado ? '#ecfdf5' : '#fef2f2';

  return '<div style="font-family:Segoe UI,Helvetica,Arial,sans-serif;max-width:720px;margin:0 auto;color:#1c1917;background:#faf7f4;padding:16px;">' +
    '<div style="background:#3b140d;color:#ffffff;padding:22px 26px;border-radius:12px 12px 0 0;">' +
    '<h2 style="margin:0;font-size:20px;font-weight:700;">Informe de Examen Final &middot; Ley de los Exponentes</h2>' +
    '<p style="margin:5px 0 0;opacity:0.85;font-size:13px;">Matem&aacute;tica B&aacute;sica (UDR) &middot; Sesi&oacute;n ' + esc(d.sesion) + ' &middot; ' + esc(d.fecha) + '</p>' +
    '</div>' +
    '<div style="border:1px solid #e7e2dc;border-top:none;padding:22px 26px;border-radius:0 0 12px 12px;background:#ffffff;">' +
    '<div style="background:' + badgeBg + ';border:1px solid ' + badgeColor + ';border-radius:10px;padding:14px 18px;margin-bottom:18px;">' +
    '<div style="font-size:13px;color:#57534e;margin-bottom:2px;">Resultado obtenido por <strong>' + esc(d.nombreCompleto) + '</strong></div>' +
    '<div style="font-size:24px;font-weight:800;color:' + badgeColor + ';">' + d.nota + '% <span style="font-size:15px;font-weight:600;">(' + d.correctas + ' de ' + d.total + ' correctas &mdash; ' + esc(d.estado) + ')</span></div>' +
    '</div>' +
    '<table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13.5px;">' +
    '<tr><td style="padding:6px 0;color:#57534e;width:170px;"><strong>Estudiante:</strong></td><td>' + esc(d.nombreCompleto) + '</td></tr>' +
    (d.paralelo ? '<tr><td style="padding:6px 0;color:#57534e;"><strong>Paralelo / Curso:</strong></td><td>' + esc(d.paralelo) + '</td></tr>' : '') +
    (d.emailEstudiante ? '<tr><td style="padding:6px 0;color:#57534e;"><strong>Correo estudiante:</strong></td><td>' + esc(d.emailEstudiante) + '</td></tr>' : '') +
    '<tr><td style="padding:6px 0;color:#57534e;"><strong>Tiempo empleado:</strong></td><td>' + esc(d.tiempoEmpleado) + (d.porTiempoAgotado ? ' (tiempo agotado)' : '') + '</td></tr>' +
    '<tr><td style="padding:6px 0;color:#57534e;"><strong>Cambios de pesta&ntilde;a:</strong></td><td>' + d.tabSwitches + '</td></tr>' +
    '</table>' +
    (hasPdfAttachment
      ? '<div style="background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;border-radius:8px;padding:10px 14px;font-size:13px;margin-bottom:20px;">' +
        '<strong>&#128206; PDF en LaTeX adjunto:</strong> Abre el archivo PDF adjunto en este correo para ver o imprimir el informe oficial con tipograf&iacute;a matem&aacute;tica profesional.' +
        '</div>'
      : '') +
    '<h3 style="margin:0 0 12px;font-size:15px;color:#3b140d;border-bottom:2px solid #e7e2dc;padding-bottom:6px;">Detalle de preguntas y procedimientos</h3>' +
    buildQuestionCardsHtml(d) +
    '</div></div>';
}

function latexATextoPlano(texto) {
  let s = String(texto).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '');
  s = s.replace(/\$\$/g, '').replace(/\\\$/g, '$').replace(/\$/g, '');
  s = s.replace(/\\left/g, '').replace(/\\right/g, '').replace(/\\;/g, ' ').replace(/\\,/g, ' ');
  s = s.replace(/\\cdot/g, ' * ').replace(/\\div/g, ' / ').replace(/\\times/g, ' x ').replace(/\\pm/g, ' +- ');
  s = s.replace(/\\ge/g, '>=').replace(/\\le/g, '<=').replace(/\\neq/g, '!=').replace(/\\Rightarrow/g, '=>').replace(/\\%/g, '%');
  return s.replace(/\\[dt]?frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\[([^\]]+)\]\{([^}]+)\}/g, 'raiz_$1($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, 'sqrt($1)')
    .replace(/\\boxed\{([^}]+)\}/g, '$1')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').trim();
}
