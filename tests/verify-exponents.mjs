import '../exponents-engine.js';

const E = globalThis.ExponentsEngine;
if (!E || !Array.isArray(E.TEMPLATES)) {
  throw new Error('ExponentsEngine no se cargó correctamente.');
}

console.log(`Verificando ${E.TEMPLATES.length} plantillas x 300 iteraciones cada una...`);

function checkBalancedDollars(str, ctx) {
  const unescaped = str.replace(/\\\$/g, '');
  const count = (unescaped.match(/\$/g) || []).length;
  if (count % 2 !== 0) {
    throw new Error(`Delimitadores $ desbalanceados en ${ctx}: ${str}`);
  }
}

function evalSimpleLatexNumber(optStr) {
  // Evalúa opciones puramente numéricas ($-27$, $-\dfrac{80}{81}$, $25 \cdot 10^{-6}$, $4^{149}$, etc.)
  const s = optStr.trim();
  if (!s.startsWith('$') || !s.endsWith('$')) return null;
  const inner = s.slice(1, -1).trim();
  // Si contiene letras algebraicas (excepto \dfrac, \cdot), devolvemos null
  const cleaned = inner.replace(/\\dfrac/g, '').replace(/\\cdot/g, '');
  if (/[a-zA-Z]/.test(cleaned)) return null;

  // Fracción: -\dfrac{a}{b} o \dfrac{a}{b}
  let m = inner.match(/^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/);
  if (m) {
    const sign = m[1] === '-' ? -1 : 1;
    return sign * (Number(m[2]) / Number(m[3]));
  }
  // Entero
  m = inner.match(/^(-?\d+)$/);
  if (m) return Number(m[1]);
  // Notación científica: a \cdot 10^{n}
  m = inner.match(/^(-?\d+)\s*\\cdot\s*10\^\{(-?\d+)\}$/);
  if (m) return Number(m[1]) * Math.pow(10, Number(m[2]));
  // Potencia simple: a^{b} -> devolvemos log para evitar Infinity en 4^{149}
  m = inner.match(/^(\d+)\^\{(-?\d+)\}$/);
  if (m) return Number(m[2]) * Math.log(Number(m[1]));

  return null;
}

let totalGenerated = 0;
for (const tpl of E.TEMPLATES) {
  for (let i = 0; i < 300; i++) {
    const raw = tpl.generate();
    totalGenerated++;

    if (!raw.q || !raw.exp || !Array.isArray(raw.opts) || raw.opts.length !== 4) {
      throw new Error(`Estructura inválida en ${tpl.id}`);
    }

    const allText = [raw.q, raw.exp, ...raw.opts].join(' ');
    if (/NaN|undefined|Infinity|null/i.test(allText)) {
      throw new Error(`Valor inválido (NaN/undefined/Infinity) en ${tpl.id}: ${allText}`);
    }

    checkBalancedDollars(raw.q, `${tpl.id}.q`);
    checkBalancedDollars(raw.exp, `${tpl.id}.exp`);
    raw.opts.forEach((o, idx) => checkBalancedDollars(o, `${tpl.id}.opts[${idx}]`));

    // Verificar unicidad de texto
    const uniqueText = new Set(raw.opts);
    if (uniqueText.size !== 4) {
      throw new Error(`Opciones repetidas en ${tpl.id}: ${JSON.stringify(raw.opts)}`);
    }

    // Verificar unicidad numérica para opciones numéricas/exponenciales
    const vals = raw.opts.map(evalSimpleLatexNumber);
    if (vals.every((v) => v !== null && Number.isFinite(v))) {
      for (let a = 0; a < vals.length; a++) {
        for (let b = a + 1; b < vals.length; b++) {
          const scale = Math.max(Math.abs(vals[a]), Math.abs(vals[b]));
          const diff = Math.abs(vals[a] - vals[b]);
          if ((scale === 0 && diff === 0) || (scale > 0 && diff / scale < 1e-9)) {
            throw new Error(
              `Opciones numéricamente equivalentes en ${tpl.id}: ${raw.opts[a]} == ${raw.opts[b]} (${JSON.stringify(raw.opts)})`
            );
          }
        }
      }
    }
  }
}

// Probar generación de conjuntos de examen
const examSet = E.generarConjunto(10);
if (examSet.length !== 10) throw new Error('generarConjunto(10) no devolvió 10 preguntas');
const uniqueIds = new Set(examSet.map((x) => x.templateId));
if (uniqueIds.size !== 10) throw new Error('Se repitieron plantillas en un mismo examen');
const uniqueCats = new Set(examSet.map((x) => x.cat));
if (uniqueCats.size !== 6) throw new Error(`Se esperaban las 6 categorías, llegaron ${uniqueCats.size}`);

console.log(`✓ OK: ${totalGenerated} ejercicios verificados en ${E.TEMPLATES.length} plantillas sin colisiones ni errores.`);
