/* =================== PLANCHES DE SPRITES (pixel art 160x128) =================== */
// Chaque créature a une bande PNG de 6 cases de 160x128, nettoyée depuis les planches dessinées :
// face, attaque, dos, puis les 3 poses de la planche « K.O. ou sous effet ».
// Les grilles 16x16 de data.js restent le rendu de secours si une bande ne charge pas.

const CELL_W = 160, CELL_H = 128;

// Remplacé par build.js : dans la version tout-en-un, les PNG sont embarqués en base64.
const SHEET_INLINE = null;

// Position des poses dans la bande. L'ordre de la planche K.O. dépend de la lignée :
// la lignée Feu a été dessinée K.O. d'abord, les autres effet d'abord.
const POSE_FIXE = {face:0, attaque:1, dos:2};
const POSE_KO = {Feu:{ko:3, effet:4}, autre:{effet:3, ko:4}};

const SHEETS = {};

// Charge toutes les bandes avant de construire les écrans. Une bande en échec n'empêche pas le
// jeu de démarrer : la créature garde son sprite de secours.
function loadSheets(){
  const ids = LINES.flatMap(l => l.stages.map(st => st.id));
  return Promise.all(ids.map(id => new Promise(res => {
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

// Dessine une pose dans un canvas de combat (160x128). Sans bande, retombe sur la grille 16x16,
// agrandie x7 et posée en bas de la case comme les nouvelles poses.
function drawPose(canvas, line, id, pose, flipSecours){
  canvas.width = CELL_W; canvas.height = CELL_H;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, CELL_W, CELL_H);
  const im = SHEETS[id];
  if(im){
    ctx.drawImage(im, poseIndex(line, pose)*CELL_W, 0, CELL_W, CELL_H, 0, 0, CELL_W, CELL_H);
    return;
  }
  const petit = document.createElement("canvas");
  petit.width = petit.height = 16;
  drawSprite(petit, id, flipSecours);
  ctx.drawImage(petit, (CELL_W-112)/2, CELL_H-116, 112, 112);
}

// Pose de repos d'un combattant : de face pour l'adversaire, de dos pour le monstre du joueur.
// Sous un état (brûlure, gel…), l'adversaire prend sa pose d'effet.
function idlePose(m, isEnemy){
  if(!isEnemy) return "dos";
  return m.status ? "effet" : "face";
}
function drawFighter(m, isEnemy, pose){
  const cv = $(isEnemy ? "#cv-enemy" : "#cv-player");
  drawPose(cv, m.line, stage(m).id, pose || idlePose(m, isEnemy), isEnemy);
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
