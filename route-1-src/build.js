// Construit dist/route-1.html (version mono-fichier) à partir des sources.
// Usage : node build.js
const fs = require('fs'), path = require('path');
let html = fs.readFileSync('index.html', 'utf8');
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g,
  (_, p) => '<style>\n' + fs.readFileSync(p, 'utf8') + '\n</style>');
html = html.replace(/<script src="([^"]+)"><\/script>/g,
  (_, p) => '<script>\n' + fs.readFileSync(p, 'utf8') + '\n</script>');
fs.mkdirSync('dist', {recursive:true});
fs.writeFileSync('dist/route-1.html', html);
console.log('dist/route-1.html généré (' + html.length + ' caractères)');
