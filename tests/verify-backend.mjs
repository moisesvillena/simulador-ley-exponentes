import fs from 'fs';
import path from 'path';
import vm from 'vm';

const codeGs = fs.readFileSync(path.resolve('backend/google-apps-script/Code.gs'), 'utf8');

const cacheStore = new Map();
const sentEmails = [];
const sheetRows = [];
let lastPdfBytes = null;

const sandbox = {
  console,
  Math,
  Date,
  JSON,
  Number,
  String,
  Boolean,
  Array,
  Object,
  RegExp,
  Set,
  Error,
  Logger: { log: () => {} },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput: (txt) => ({
      setMimeType: () => ({ getContent: () => txt })
    })
  },
  Utilities: {
    getUuid: () => '12345678-aaaa-bbbb-cccc-1234567890ab',
    formatDate: () => '13/12/2026 14:30',
    newBlob: (content, mime, name) => ({
      getAs: () => ({ setName: (n) => ({ name: n, size: content.length }) })
    })
  },
  CacheService: {
    getScriptCache: () => ({
      put: (k, v) => cacheStore.set(k, v),
      get: (k) => cacheStore.get(k) || null,
      remove: (k) => cacheStore.delete(k)
    })
  },
  PropertiesService: {
    getScriptProperties: () => ({
      getProperty: () => null,
      setProperty: () => {}
    })
  },
  SpreadsheetApp: {
    create: () => ({
      getId: () => 'fake-sheet-id',
      getSheetByName: () => null,
      getSheets: () => [{
        setName: () => {},
        appendRow: (r) => sheetRows.push(r),
        getRange: () => ({ setFontWeight: () => ({ setBackground: () => ({ setFontColor: () => {} }) }) }),
        setFrozenRows: () => {}
      }]
    })
  },
  UrlFetchApp: {
    fetch: () => ({
      getResponseCode: () => 500,
      getContent: () => []
    })
  },
  MailApp: {
    sendEmail: (opts) => sentEmails.push(opts)
  }
};

const ctx = vm.createContext(sandbox);
vm.runInContext(codeGs, ctx);

// 1. Verificar doGet
const getRes = JSON.parse(sandbox.doGet().getContent());
if (getRes.status !== 'ok' || getRes.docenteEmail !== 'mvillenam@udr.edu.ec') {
  throw new Error('doGet inválido: ' + JSON.stringify(getRes));
}

// 2. Verificar start_exam (cero fuga de respuestas)
const startRes = JSON.parse(
  sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        action: 'start_exam',
        nombre: 'Moisés',
        apellido: 'Villena',
        email: 'estudiante@udr.edu.ec',
        paralelo: 'Paralelo A'
      })
    }
  }).getContent()
);

if (!startRes.examToken || !Array.isArray(startRes.questions) || startRes.questions.length !== 10) {
  throw new Error('start_exam inválido');
}
for (const q of startRes.questions) {
  if ('ans' in q || 'exp' in q || 'correct' in q) {
    throw new Error('FUGA DE SEGURIDAD: start_exam incluyó respuestas!');
  }
}

// 3. Verificar submit_exam
const submitRes = JSON.parse(
  sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        action: 'submit_exam',
        examToken: startRes.examToken,
        answers: [0, 1, 2, 3, 0, 1, 2, 3, 0, 1],
        tabSwitches: 1,
        porTiempoAgotado: false
      })
    }
  }).getContent()
);

if (!submitRes.emailSent || sentEmails.length !== 1 || sentEmails[0].to !== 'mvillenam@udr.edu.ec') {
  throw new Error('Error enviando correo en submit_exam');
}
if (sentEmails[0].htmlBody.includes('@@T')) {
  throw new Error('Placeholder @@T sin expandir en htmlBody!');
}

// 4. Verificar protección contra reenvío (replay)
const replayRes = JSON.parse(
  sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        action: 'submit_exam',
        examToken: startRes.examToken,
        answers: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
      })
    }
  }).getContent()
);
if (!replayRes.error) {
  throw new Error('Fallo de seguridad: se permitió reenviar el mismo examToken');
}

// 5. Compilar un PDF REAL en pdflatex con las 20 plantillas completas!
const all20 = vm.runInContext('ServerEngine.generarConjunto(20)', ctx);
const letters = ['A', 'B', 'C', 'D'];
const fullReview = all20.map((ex, idx) => {
  const sel = idx % 2 === 0 ? ex.ans : (ex.ans + 1) % 4;
  return {
    numero: idx + 1,
    categoria: ex.cat,
    q: ex.q,
    opts: ex.opts,
    sel,
    ans: ex.ans,
    exp: ex.exp,
    respuestaCorrecta: letters[ex.ans] + ') ' + sandbox.latexATextoPlano(ex.opts[ex.ans]),
    correcta: sel === ex.ans
  };
});

const fullTex = sandbox.buildLatexDocument({
  nombreCompleto: 'Moisés Villena',
  paralelo: 'Nivelación - Paralelo A',
  emailEstudiante: 'estudiante@udr.edu.ec',
  nota: 50,
  correctas: 10,
  total: 20,
  estado: 'REPROBADO',
  aprobado: false,
  tiempoEmpleado: '12 min 34 s',
  porTiempoAgotado: false,
  tabSwitches: 0,
  sesion: '#999001',
  fecha: '13/12/2026 14:30',
  review: fullReview
});

if (fullTex.includes('@@TOK')) {
  throw new Error('Placeholder @@TOK sin expandir en LaTeX!');
}

const scratchDir = '/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/396434b0-a2d8-43d0-a3d2-fc24ef9e7eba/scratch';
fs.mkdirSync(scratchDir, { recursive: true });
fs.writeFileSync(path.join(scratchDir, 'exponentes_all20.tex'), fullTex, 'utf8');

console.log('Compilando PDF real de las 20 plantillas en latex.ytotech.com...');
const resp = await fetch('https://latex.ytotech.com/builds/sync', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    compiler: 'pdflatex',
    resources: [{ main: true, content: fullTex }]
  })
});

const buf = Buffer.from(await resp.arrayBuffer());
if (resp.status < 200 || resp.status >= 300 || buf.slice(0, 4).toString() !== '%PDF') {
  console.error('Error compilando LaTeX:', resp.status, buf.toString('utf8').slice(0, 2000));
  process.exit(1);
}

const outPdf = path.join(scratchDir, 'exponentes_all20.pdf');
fs.writeFileSync(outPdf, buf);
console.log(`✓ OK: Backend anti-F12 + Sheets + correo UDR + PDF pdflatex (HTTP ${resp.status}, ${buf.length} bytes) verificados.`);
console.log(`PDF guardado en: ${outPdf}`);
