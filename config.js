/**
 * Configuración del Simulador de Ley de los Exponentes y Radicales
 * ================================================================
 * Cuando despliegues tu servidor en Google Apps Script (backend/google-apps-script/Code.gs),
 * pega la URL terminada en "/exec" en backendUrl para activar:
 *  1) Modo seguro anti-F12 (las respuestas nunca viajan al navegador)
 *  2) Guardado automático en Google Sheets
 *  3) Envío automático del informe PDF compilado en LaTeX a mvillenam@udr.edu.ec
 */
window.SIMULADOR_CONFIG = {
  docenteEmail: 'mvillenam@udr.edu.ec',
  institucion: 'Matemática Básica · Leyes de los Exponentes y Radicales',
  backendType: 'apps_script',
  backendUrl: 'https://script.google.com/macros/s/AKfycbwCOncd6MKrhwFO5ioN84V7IKhOQhYay5J9F8FgbVMzSCvE_LbIFVQMpekuieWHW3v1/exec',
  supabaseAnonKey: '',
  examQuestionCount: 10,
  examDurationMinutes: 25,
  passingScorePercent: 60
};
