/* =================== PLANCHES DE SPRITES (pixel art 160x128) =================== */
// Chaque créature a une bande PNG de 6 cases de 160x128, nettoyée depuis les planches dessinées :
// face, attaque, dos, puis les 3 poses de la planche « K.O. ou sous effet ».
// Facultatif : une bande `<id>-dos` de 2 cases (dos attaque, dos sonnée) pour le monstre du joueur,
// et une case pour chaque PNJ et pour la capsule. Ce qui manque garde son rendu actuel : la pose
// de dos fixe, les grilles 16x16 de data.js.

const CELL_W = 160, CELL_H = 128;

// Remplacé par build.js : dans la version tout-en-un, les PNG sont embarqués en base64.
const SHEET_INLINE = null;

// Position des poses dans la bande. Une lignée dont la planche K.O. serait dessinée dans un autre
// ordre aurait ici sa propre entrée ; la série rétro les dessine toutes effet d'abord.
const POSE_FIXE = {face:0, attaque:1, dos:2};
const POSE_KO = {autre:{effet:3, ko:4}};

const SHEETS = {};

const UNIQUES = ["npc_hiker", "npc_mamie", "npc_kid", "capsule"];
// Bandes de dos facultatives réellement fournies. Les déclarer évite de chercher des fichiers
// absents, ce qui remplit la console d'erreurs en file://. Une créature absente de la liste
// garde sa pose de dos fixe en attaque et sous effet. La série rétro les a toutes.
const BANDES_DOS = LINES.flatMap(l => l.stages.map(st => st.id));

// Charge toutes les bandes avant de construire les écrans. Une bande absente ou en échec
// n'empêche pas le jeu de démarrer : son sujet garde son rendu de secours.
function loadSheets(){
  const creatures = LINES.flatMap(l => l.stages.map(st => st.id));
  const ids = [...creatures, ...BANDES_DOS.map(id => id + "-dos"), ...UNIQUES];
  return Promise.all(ids.map(id => new Promise(res => {
    // Version tout-en-un : seules les bandes embarquées existent, inutile de chercher les autres.
    if(SHEET_INLINE && !SHEET_INLINE[id]) return res();
    const im = new Image();
    im.onload = () => { SHEETS[id] = im; res(); };
    im.onerror = () => res();
    im.src = SHEET_INLINE ? SHEET_INLINE[id] : "sprites/" + id + ".png";
  })));
}

function poseIndex(line, pose){
  if(pose in POSE_FIXE) return POSE_FIXE[pose];
  return (POSE_KO[line.type] || POSE_KO.autre)[pose];
}

// Dessine une case d'une bande dans un canvas de combat (160x128), en miroir si demandé.
function drawCell(canvas, im, index, miroir){
  canvas.width = CELL_W; canvas.height = CELL_H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CELL_W, CELL_H);
  if(miroir){ ctx.translate(CELL_W, 0); ctx.scale(-1, 1); }
  ctx.drawImage(im, index*CELL_W, 0, CELL_W, CELL_H, 0, 0, CELL_W, CELL_H);
}

// Dessine une pose dans un canvas de combat. Sans bande, retombe sur la grille 16x16, agrandie x7
// et posée en bas de la case comme les nouvelles poses.
function drawPose(canvas, line, id, pose, flipSecours, miroir){
  const im = SHEETS[id];
  if(im) return drawCell(canvas, im, poseIndex(line, pose), miroir);
  canvas.width = CELL_W; canvas.height = CELL_H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CELL_W, CELL_H);
  const petit = document.createElement("canvas");
  petit.width = petit.height = 16;
  drawSprite(petit, id, flipSecours);
  ctx.drawImage(petit, (CELL_W-112)/2, CELL_H-116, 112, 112);
}

// Pose de repos d'un combattant : de face pour l'adversaire, de dos pour le monstre du joueur.
// Sous un état (brûlure, gel…), chacun prend sa pose d'effet.
function idlePose(m, isEnemy){
  if(isEnemy) return m.status ? "effet" : "face";
  return m.status ? "effet" : "dos";
}
function drawFighter(m, isEnemy, pose){
  const cv = $(isEnemy ? "#cv-enemy" : "#cv-player"), id = stage(m).id;
  pose = pose || idlePose(m, isEnemy);
  if(!isEnemy){
    // Le K.O. de face sert aussi au joueur : couchée, la créature se lit dans les deux sens. En
    // miroir, sa tête pointe vers l'adversaire.
    if(pose === "ko") return drawPose(cv, m.line, id, "ko", false, true);
    // Attaque et effet vus de dos, si la bande de dos existe ; sinon la pose de dos fixe, car la
    // pose de face montrerait soudain le visage du monstre qu'on voit de dos.
    if(pose === "attaque" || pose === "effet"){
      const dos = SHEETS[id + "-dos"];
      if(dos) return drawCell(cv, dos, pose === "attaque" ? 0 : 1);
      pose = "dos";
    }
  }
  drawPose(cv, m.line, id, pose, isEnemy);
}

// Recadre la pose de face sur la créature : sert aux vignettes (titre, choix, Monstridex, camp).
const cadres = {};
function cadreFace(id){
  if(cadres[id]) return cadres[id];
  const c = document.createElement("canvas");
  c.width = CELL_W; c.height = CELL_H;
  const ctx = c.getContext("2d");
  ctx.drawImage(SHEETS[id], 0, 0, CELL_W, CELL_H, 0, 0, CELL_W, CELL_H);
  let a;
  try{ a = ctx.getImageData(0, 0, CELL_W, CELL_H).data; }
  catch(e){
    // Image chargée en file:// (index.html ouvert directement) : le navigateur interdit d'en lire
    // les pixels. La vignette prend alors la case entière, plus petite mais juste.
    return (cadres[id] = {x:0, y:0, w:CELL_W, h:CELL_H});
  }
  let x0 = CELL_W, y0 = CELL_H, x1 = 0, y1 = 0;
  for(let y=0; y<CELL_H; y++) for(let x=0; x<CELL_W; x++){
    if(a[(y*CELL_W+x)*4+3]){ x0 = Math.min(x0,x); x1 = Math.max(x1,x); y0 = Math.min(y0,y); y1 = Math.max(y1,y); }
  }
  return (cadres[id] = {x:x0, y:y0, w:x1-x0+1, h:y1-y0+1});
}

// Vignette carrée de `size` px. La créature y entre entière, centrée, posée en bas.
// Plus petite que nature, la réduction est lissée : un plus proche voisin la rendrait hachée.
// Avec `echelleCommune`, toutes les créatures sont réduites d'autant (une case = 96 px de jeu,
// la taille d'un stade 3) : la croissance d'une lignée se voit, au lieu que chacune remplisse.
function drawThumb(canvas, id, size, echelleCommune){
  if(!SHEETS[id]){ canvas.width = canvas.height = 16; drawSprite(canvas, id); return; }
  const r = window.devicePixelRatio || 1, px = Math.round(size*r);
  canvas.width = canvas.height = px;
  const ctx = canvas.getContext("2d");
  const b = cadreFace(id);
  let k = Math.min(px/b.w, px/b.h);
  if(echelleCommune) k = Math.min(k, px/96);
  ctx.imageSmoothingEnabled = k < 1;
  ctx.imageSmoothingQuality = "high";
  const w = b.w*k, h = b.h*k;
  ctx.drawImage(SHEETS[id], b.x, b.y, b.w, b.h, (px-w)/2, px-h, w, h);
}
