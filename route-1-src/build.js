// Construit dist/route-1.html (version mono-fichier) à partir des sources.
// Usage : node build.js
const fs = require('fs'), path = require('path');
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g,
  (_, p) => '<style>\n' + fs.readFileSync(p, 'utf8') + '\n</style>');

// Les bandes de sprites sont embarquées en base64 : le fichier se partage seul, sans dossier.
const sheets = {};
for (const f of fs.readdirSync('sprites').filter(f => f.endsWith('.png')).sort()) {
  sheets[path.basename(f, '.png')] =
    'data:image/png;base64,' + fs.readFileSync(path.join('sprites', f)).toString('base64');
}
const inline = js => {
  const avant = 'const SHEET_INLINE = null;';
  if (!js.includes(avant)) return js;
  return js.replace(avant, 'const SHEET_INLINE = ' + JSON.stringify(sheets) + ';');
};

html = html.replace(/<script src="([^"]+)"><\/script>/g,
  // Fonction de remplacement : un contenu qui porte des « $ » n'est pas réinterprété.
  (_, p) => '<script>\n' + inline(fs.readFileSync(p, 'utf8')) + '\n</script>');
// Images d'interface (logos, fonds, icônes, favicon) : chaque chemin images/… devient une donnée
// embarquée, qu'il vienne du HTML ou d'une feuille de style (../images/…).
html = html.replace(/(?:\.\.\/)?images\/([\w.-]+)\.(png|ico)/g, (_, nom, ext) =>
  'data:image/' + (ext === 'ico' ? 'x-icon' : 'png') + ';base64,' +
  fs.readFileSync(path.join('images', nom + '.' + ext)).toString('base64'));
// Police pixel (étape 7) : embarquée elle aussi, le jeu ne contacte aucun serveur de polices.
html = html.replace(/(?:\.\.\/)?fonts\/([\w.-]+)\.ttf/g, (_, nom) =>
  'data:font/ttf;base64,' + fs.readFileSync(path.join('fonts', nom + '.ttf')).toString('base64'));
// Version (point 0) : écrite une seule fois, dans package.json ; la source affiche « dev ».
const version = JSON.parse(fs.readFileSync('../package.json', 'utf8')).version;
html = html.replace('<span data-version>dev</span>', '<span data-version>' + version + '</span>');
fs.mkdirSync('dist', {recursive:true});
fs.writeFileSync('dist/route-1.html', html);
console.log('dist/route-1.html généré (' + html.length + ' caractères, '
  + Object.keys(sheets).length + ' planches de sprites)');
