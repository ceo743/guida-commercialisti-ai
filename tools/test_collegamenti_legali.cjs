// Privacy e cookie devono aprire una pagina nostra. Il 30/12/2026 i tre documenti Google collegati davano errore 410.
const { execSync } = require('child_process');
const fs = require('fs');
const file = execSync('git ls-files "*.html" "tools/*.py"', { encoding: 'utf8' }).trim().split('\n');
const errori = [];
for (const nome of file) {
  const testo = fs.readFileSync(nome, 'utf8');
  if (testo.includes('docs.google.com/document/')) errori.push(nome + ': collegamento a un documento Google');
  if (testo.includes('id="fieldPrivacy"') && !testo.includes('href="https://commercialista-ai.davidecaiazzo.it/privacy"')) {
    errori.push(nome + ': il modulo non porta all\'informativa');
  }
}
if (errori.length) { console.error(errori.join('\n')); process.exit(1); }
console.log(file.length + ' file controllati, collegamenti a posto');
