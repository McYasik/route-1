// Aperçu du lien (Open Graph) : quand on colle l'adresse du site dans une messagerie, un titre, une
// description et une image s'affichent. L'image est publiée à côté du jeu par Netlify.
const fs = require("node:fs");
const path = require("node:path");
const {test, assert} = require("./outils.js");

const SRC = path.join(__dirname, "..");
const SITE = "https://route1-play.netlify.app/";
const meta = (html, attr, nom) => (new RegExp('<meta ' + attr + '="' + nom + '" content="([^"]*)"').exec(html) || [])[1];

test("aperçu du lien : titre, description, image absolue, carte large", () => {
  const html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  assert.ok(meta(html, "name", "description")?.length > 40);
  assert.equal(meta(html, "property", "og:url"), SITE);
  assert.equal(meta(html, "property", "og:image"), SITE + "apercu.png");
  assert.equal(meta(html, "property", "og:image:width"), "1200");
  assert.equal(meta(html, "property", "og:image:height"), "630");
  assert.ok(meta(html, "property", "og:image:alt"));
  assert.ok(meta(html, "property", "og:title") && meta(html, "property", "og:description"));
  assert.equal(meta(html, "name", "twitter:card"), "summary_large_image");
});

test("aperçu du lien : l'image existe (1200 × 630) et Netlify la publie", () => {
  const png = fs.readFileSync(path.join(SRC, "images", "apercu.png"));
  assert.equal(png.readUInt32BE(16), 1200);
  assert.equal(png.readUInt32BE(20), 630);
  const toml = fs.readFileSync(path.join(SRC, "..", "netlify.toml"), "utf8");
  assert.ok(/cp route-1-src\/images\/apercu\.png _site\/apercu\.png/.test(toml));
  // Le jeu tout-en-un garde l'adresse absolue : le build n'embarque pas cette image.
  const dist = fs.readFileSync(path.join(SRC, "dist", "route-1.html"), "utf8");
  assert.ok(dist.includes('content="' + SITE + 'apercu.png"'));
});
