/* =================== SPRITES (27 + capsule) =================== */
const PAL = {
fire:{k:"#3a2017",o:"#f08a2c",d:"#c45a14",c:"#ffe9c2",r:"#e8401f",y:"#ffd14f",w:"#ffffff"},
water:{k:"#1d2a4a",b:"#5db8e8",l:"#a8e0f5",p:"#f2a0c0",w:"#ffffff",d:"#2e7fb0"},
plant:{k:"#1e3318",g:"#67c44a",d:"#3d8a2a",l:"#b8e986",w:"#ffffff",m:"#8a5a2a"},
elec:{k:"#2a2410",y:"#ffd23f",o:"#f0a020",w:"#ffffff",b:"#4ad0e8",d:"#b87a10"},
rock:{k:"#1f1d24",g:"#9a958f",d:"#5f5a58",l:"#c8c2ba",m:"#5a8a3a",w:"#ffd23f"},
ghost:{k:"#19102e",v:"#8a5ad8",l:"#c0a0f0",d:"#5a30a0",w:"#ffffff",p:"#ff7ab0",y:"#ffd23f"},
ice:{k:"#16263a",b:"#7ac8e8",w:"#ffffff",l:"#d8f0fa",o:"#f0a020",d:"#3a80b0"},
dragon:{k:"#2a0e14",r:"#c43a3a",d:"#8a1f28",o:"#f0883a",y:"#ffd23f",w:"#ffffff",g:"#3a3a4a"},
sludge:{k:"#241430",v:"#9a5ab8",d:"#6a3a88",g:"#b8e04a",w:"#ffffff",y:"#ffd23f"},
caps:{k:"#241420",r:"#ff6b5e",w:"#f4ead0",c:"#ffffff"},
};
const SPRITES = {
flamzou:{pal:PAL.fire,px:[
"...k........k...","..kok......kok..","..kook....kook..","..koookkkkoook..","..kooooooooook..",".koowkoooowkook.",".koowkoooowkook.",".koooooccoooook.","..koocccccook...","...kooooook..r..","..koooooook.ryr.",".kodooooodkryyr.",".kodooooodkkry..",".kddkoookddk....","..kk.koook.k....",".....kk.kk......"]},
flamzar:{pal:PAL.fire,px:[
"..k...rr....k...",".kok..ryr..kok..",".kook.kyk.kook..",".koookkkkkoook..",".kooooooooooook.","koodkoooodkoook.","koodkoooodkoook.","kooooocccoooook.",".koocccccccok.r.","..koocccccok.ryr","..kooooooookryyr",".kodoooooodkkyr.",".kodoooooodkry..",".kddkooookddk...","..kk.koook..k...",".....kk.kk......"]},
flamferno:{pal:PAL.fire,px:[
"...r.k....k.r...","..rykok..kokyr..",".rykoook.koookr.",".kyoooookoooook.","rkooooooooooookr","ykoodkooookdook.","ykoodkooookdook.",".koooocccoooook.","..koccccccccok..","...koooooook.ry.","..kooocccook.ryr",".kodoocccoodkyyr",".kodoooooodkkyr.",".kdkooooookdk...","..kook...kook...","..kkk.....kkk..."]},
aquarin:{pal:PAL.water,px:[
"................",".p..........p...","kpk..kkkk..kpk..","kppkkbbbbkkppk..",".kpbbbbbbbbpk...",".kbbwkbbwkbbk...",".kbbkkbbkkbbk...",".kbbbbbbbbbbk...","..kblllllbbk....","..kbbllllbbbk...",".kbbbbbbbbbbbk..",".kbbbbbbbbbdbk..",".kdbkbbbbkbddk..","..kk.kbbk.kdk...","......kkbbkdk...",".........kkk...."]},
aquadon:{pal:PAL.water,px:[
".p....kk....p...","kpk..klbk..kpk..","kppk.klbbk.kppk.","kpppkkbbbkkpppk.",".kpbbbbbbbbbpk..",".kbbwkbbbwkbbk..",".kbbkkbbbkkbbk..","kbbbbbbbbbbbbbk.","kbblllllllllbbk.","kbbbllllllllbbk.","kbbbbbbbbbbbbbk.",".kdbkbbbbbkbdk..",".kdbkbbbbbkbdk..","..kk.kbbbk.kk...","......kkbbbk....",".........kkk...."]},
tsunamor:{pal:PAL.water,px:[
".kl...kk...lk...","klbk.klbk.kblk..","klbbkklbkkbblk..",".kbbbkbbkbbbk...",".kbbbbbbbbbbk...","kbbwwkbbwwkbbk..","kbbwkkbbwkkbbk..","kbbbbbbbbbbbbbk.","kbkwkwkwkwkwkbk.","kbbkkkkkkkkkbbk.","kbbblllllllbbbk.",".kbbbllllllbbk..","dkbbbbbbbbbbkd..","kdkbkbbbbkbkdk..",".kkdk.kkk.kdkk..","...k.......k...."]},
feuillon:{pal:PAL.plant,px:[
".......kk.......","......klgk......",".....klggk......",".....klggdk.....","......kmdk......",".....kkmkk......","....kggggggk....","...kggggggggk...","..kggwkggwkggk..","..kggkkggkkggk..",".kgggggggggggk..",".kglggggggglgk..",".kgllgggggllgk..",".kdgggggggggdk..","..kddgggggddk...","...kkkkkkkkk...."]},
sylvou:{pal:PAL.plant,px:[
"....kkk.kkk.....","...kdggkggdk....","..kdgglgggdgk...","..kgglggglggk...","...kkgggggkk....",".....kmmk.......","....kggggggk....","...kggggggggk...","..kggwkggwkggk..","..kggkkggkkggk..",".kgggggggggggk..",".kglggggggglgk..",".kgllgggggllgk..",".kdgggggggggdk..","..kdmgggggmdk...","...kmk...kmk...."]},
sylvorak:{pal:PAL.plant,px:[
"...kkkkkkkkk....","..kgglgggldgk...",".kglggggggggdk..","kglgglggglgggdk.","kgggggggggggddk.",".kdggglggggdk...","..kkdgggggdkk...","....kkmmmkk.....","..kmmwkmwkmmk...","..kmmkkmkkmmk...",".kmmmmmmmmmmmk..",".kmkmmkkkmmkmk..",".kmmmkgggkmmmk..","..kkmmgggmmkk...","...kmmk.kmmk....","...kkk...kkk...."]},
zappix:{pal:PAL.elec,px:[
".by........yb...","..yb......by....",".byb......byb...","..ky......yk....","...kkyyyykk.....","..kyyyyyyyyk....",".kyywkyyywkyk...",".kyykkyyykkyk...",".kyyyyyyyyyyk...","..kyykkkkyyk....",".kyyoyyyyoyyk...","kdyyoyyyyoyydk..","kdkyyyyyyyykdk..",".kkyydkkdyykk...","...kdk..kdk.....","...kk....kk....."]},
voltix:{pal:PAL.elec,px:[
"by..b....b...yb.",".yb.yb..by..by..","byb.kyb.byk.byb.",".ky..ky.yk..yk..","...kkyyyyykk....","..kyyyyyyyyyk...","bkyywkyyyywkykb.","bkyykkyyyykkykb.","kbyyyyyyyyyybk..","kbkyykkkkyykbk..",".kyyoyyyyoyyk...","kdyyoyyyyooyydk.","kdkyyyyyyyyykdk.",".kkyydkkdyykk...","..kdk....kdk....","..kk......kk...."]},
fulgurix:{pal:PAL.elec,px:[
".by...yy...yb...","byb..byyb..byb..",".kyb.kyyk.byk...","..kykkyykkyk....","bb.kyyyyyyk.bb..","bbbkyywwyykbbb..","bbkyywkkwyykbb..","bkyyykkkkyyykb..","bkyyyyyyyyyykb..",".kkyokkkkoykk...",".kyyoyyyyooyk...","kdyyooyyooyydk..","kdkyyyyyyyykdk..",".kkdyyddyydkk...","...kdyykyydk....",".....kdkk......."]},
rocabloc:{pal:PAL.rock,px:[
"................","...kkkkkkkkk....","..kgggggggggk...",".kglggggggggdk..",".kgwwkgggwwkdk..",".kgwkkgggwkkdk..",".kgggggggggggk..",".kggdkkkkkdggk..","..kggggggggdk...","..kkkkkkkkkkk...",".kglgkggggkgdk..","kgggkkgmggkkgdk.","kdggkkggggkkddk.",".kkk.kdggdk.kk..","....kddkkddk....","....kkk..kkk...."]},
rocadur:{pal:PAL.rock,px:[
"................","...kkkkkkkkk....","..kgggggggggk...",".kglwwkggwwkdk..",".kglwkkggwkkdk..",".kgggggggggggk..",".kggdkkkkkdggk..","kkkggggggggkkk..","kglkkkkkkkkkldk.","kggkggwwggkggdk.","kggkgwwwwgkggdk.","kdgkggwwggkgddk.",".kkkgggggggkkk..","...kdggggggdk...","..kddgk.kgddk...","..kkkk...kkkk..."]},
rocatitan:{pal:PAL.rock,px:[
".kk........kk...","kllk.kkkk.kllk..","kgllkgggdkllgk..",".kgkgggggdkgk...",".kgwwkggwwkgdk..",".kgwkkggwkkgdk..","kkgggggggggdkk..","kglkdkkkkkdkldk.","kggkgggggggkgdk.","kggkggwwwggkgdk.","kdgkgwwwwwgkddk.","kdgkggwwwggkddk.",".kkkgggggggkkk..","..kdggdkdggdk...",".kddggk.kggddk..",".kkkkk...kkkkk.."]},
spectrou:{pal:PAL.ghost,px:[
".....kkkkkk.....","....kvvvvvvk....","...kvvvvvvvvk...","..kvvlvvvvlvvk..","..kvwkkvvwkkvk..","..kvwkkvvwkkvk..",".kvvvvvvvvvvvvk.",".kvvkvvvvvvkvvk.",".kvvvkkkkkkvvvk.",".kvvvvvvvvvvvvk.",".kvdvvvvvvvvdvk.",".kvvdvvvvvvdvvk.",".kdvvvdvvdvvvdk.","..kdvk.kk.kvdk..","...kk......kk...","................"]},
hantou:{pal:PAL.ghost,px:[
".....kkkkkk.....","...kkvvvvvvkk...","..kvvlvvvvlvvk..","..kvwkkvvwkkvk..","..kvwkkvvwkkvk..",".kvvvvvvvvvvvvk.","kvkvkvvvvvvkvkv.","kvvvkwkkkkwkvvk.","kdvvvkkkkkkvvdk.","kvdvvvvvvvvvdvk.",".kvvvvvvvvvvvk..","kvkvdvvvvvvdvkv.","kdkvvvdvvdvvvkd.",".k.kdvk.kkvdk.k.","....kk....kk....","................"]},
spectroi:{pal:PAL.ghost,px:[
"...y..y.y..y....","...yyyyyyyy.....","..kkvvvvvvkk....",".kvvlvvvvlvvk...",".kvwkkvvwkkvvk..",".kvwkkvvwkkvvk..","kvvvvvvvvvvvvvk.","kdkvkwkkkkwkvdk.","kdvvvkkkkkkvvdk.","kdvvvvvvvvvvvdk.","kddvvvvvvvvvddk.","kdkvdvvvvvvdvkd.",".kkvvvdvvdvvvkk.","..kdvk.kk.kvdk..","...kk......kk...","................"]},
givrette:{pal:PAL.ice,px:[
".....l..l.......","....klkklk......","....kbbbbk......","...kbbbbbbk.....","..kbwkbbwkbk....","..kbkkbbkkbk....","..kbbkookbbk....","..kbbbookbbbk...",".kbbwwwwwwbbk...",".kbkwwwwwwkbk...",".kbkwwwwwwkbk...",".kbbwwwwwwbbk...",".kdbbwwwwbbdk...","..kdbbbbbbdk....","...kokkkkok.....","...koook.oook..."]},
glaciel:{pal:PAL.ice,px:[
"....l.ll.l......","...klklklk......","...klbbbblk.....","..kbbbbbbbk.....",".kbwwkbbwwkbk...",".kbwkkbbwkkbk...",".kbbkkookbbbk...","kbbbbkookbbbbk..","kblwwwwwwwwlbk..","kbkwwwwwwwwkbk..","kbkwwwlwwwwkbk..","kbbwwwwwwwwbbk..","kdbbwwwwwwbbdk..",".kdbbbbbbbbdk...","..kokkkkkkok....","..koook.oook...."]},
polairon:{pal:PAL.ice,px:[
"..l..l..l..l....","..klklklklk.....","..klbbbbbblk....",".kbbbbbbbbbk....","kbwwkbbbwwkbk...","kbwkkbbbwkkbk...","kbbbkoookbbbk...","kbbbkooookbbbk..","klwwwwwwwwwwlk..","kbkwwlbblwwkbk..","kbkwwlbblwwkbk..","kbbwwwwwwwwbbk..","kdbbwwwwwwbbdk..",".kdbbbbbbbbdk...",".kokkkkkkkkok...",".koook..oook...."]},
drakindo:{pal:PAL.dragon,px:[
"....k.....k.....","...kdk...kdk....","..kdrrkkkrrdk...","..kdrrrrrrrdk...","...krwkrrwkrk...","...krkkrrkkrk...","...krrrrrrrrk...","....krookork....","..kk.krrrk.kk...",".kddkkrrrkkddk..",".kdkrryyrrkkdk..","..kkryyyyrkk....","...krryyrrk.....","...krrkkrrk.....","..kork..kork....","..kk......kk...."]},
drakhan:{pal:PAL.dragon,px:[
"..k..k...k..k...",".kok.kdkkdk.kok.",".kokkdrrrrdkkok.","..kdrrrrrrrdk...","..krwkrrrwkrk...","..krkkrrrkkrk...","..krrrrrrrrrk...","...krookoork....","kk..krrrrrk..kk.","kddkkrrrrrkkddk.","kdddkryyrrkdddk.","kdkkryyyyrrkkdk.",".k.krryyrrrk.k..","...krrkkkrrk....","..kork...kork...","..kk.......kk..."]},
drakolosse:{pal:PAL.dragon,px:[
".k.k.......k.k..","kokdk.kkk.kdkok.","kokddkrrrkddkok.",".kkdrrrrrrrdkk..",".kdrrwkrrwkrdk..",".kdrrkkrrkkrdk..","kkdrrrrrrrrrdkk.","kddkroookorkddk.","kdddkrrrrrkdddk.","kddkkryyrrkkddk.","kdkrryyyyyrrkdk.","kkkryyyyyyyrkkk.","..krryyyyyrrk...","..krrrkkkrrrk...",".korrk...krrok..",".kkkk.....kkkk.."]},
bavou:{pal:PAL.sludge,px:[
"................","................","......kkkk......","....kkvvvvkk....","...kvvvvvvvvk...","..kvwwkvvwwkvk..","..kvwkkvwkkvvk..",".kvvvvvvvvvvvk..",".kvkkkkkkkkkvk..",".kvkvgvvgvvkvk..","kvvvkkkkkkkvvvk.","kvdvvvvvvvvvdvk.","kgvvvvvvvvvvvgk.",".kvgvkvvvkgvvk..","..kkkvkkkvkkk...","...g....g......."]},
gluark:{pal:PAL.sludge,px:[
"..g..........g..",".kk....kk...kk..","kvvk..kvvk.kvvk.","kvvkkkvvvvkkvvk.",".kvvvvvvvvvvvk..",".kvwwkvvwwkvvk..",".kvwkkvwkkvvvk..","kvvvvvvvvvvvvvk.","kvkkkkkkkkkkkvk.","kvkvgvvvgvvvkvk.","kvvkkkkkkkkkvvk.","kdvvvvvvvvvvvdk.","kgvvvvvvvvvvvgk.",".kvgvkvvvvkgvk..","..kkkvkkkvkkk...","..g....g....g..."]},
vasaroi:{pal:PAL.sludge,px:[
"..y..y..y..y....","..yyyyyyyyyy....",".kkvvvvvvvvkk...","kvvvvvvvvvvvvk..","kvwwkvvvvwwkvvk.","kvwkkvvvvwkkvvk.","kvvvvvvvvvvvvvk.","kvkkkkkkkkkkkvk.","kvkwkwkwkwkwkvk.","kvkkkkkkkkkkkvk.","kvvvvvvvvvvvvvk.","kdvvvvvvvvvvvdk.","kgvvvvvvvvvvvgk.",".kvgvkvvvvkgvk..","..kkkvkkkvkkk...",".g...g...g...g.."]},
npc_hiker:{pal:{k:"#2a2017",g:"#3d8a2a",s:"#e8b88a",w:"#ffffff",m:"#8a5a2a",o:"#f0a020",b:"#3a5a8a"},px:[
"....kkkkkk......","...kggggggk.....","..kgggggggsk....","..kkssssssk.....","..kswkssswk.....","..kssssssssk....","...ksmmmmsk.....","....kssssk......","..kmkoooookm....",".kmkooooookmk...",".kskoooooooksk..","..kkoooooookk...","...kbbbkbbbk....","...kbbkkkbbk....","...kmmk.kmmk....","...kkk...kkk...."]},
npc_mamie:{pal:{k:"#2a2017",h:"#c8c2ba",s:"#e8c8a0",w:"#ffffff",v:"#8a5ad8",d:"#5a30a0",m:"#8a5a2a"},px:[
".....khhk.......","....khhhhk......","...khhhhhhk.....","...khssssshk....","...kskwkwksk....","...kskkkkksk....","...kssssssk.....","....kssssk......","...kvvvvvvk.....","..kvvvvvvvvk....","..kvvvvvvvvk....",".kskvvvvvvksk...",".kk.kvvvvk.kk...","....kvvvvk......","....kdkkdk......","....kk..kk......"]},
npc_kid:{pal:{k:"#2a2017",r:"#e8401f",s:"#e8b88a",w:"#ffffff",y:"#ffd23f",b:"#3a5a8a",m:"#6a3a20"},px:[
"....kkkkkkk.....","...krrrrrrrk....","..krrrrrrrrrk...","..kkssssssskk...","..kswksswksk....","..kssssssssk....","...kssksssk.....","....kssssk......","...kyyyyyyk.....","..ksyyyyyysk....","..kskyyyyksk....","..kk.kyyk.kk....","....kbbbbk......","....kbkkbk......","....kmk.kmk.....","....kk...kk....."]},
capsule:{pal:PAL.caps,px:[
"...kkkkkk...","..krrrrrrk..",".krrcrrrrrk.",".krrrrrrrrk.","kkkkkkkkkkkk","kkkkwwwwkkkk","kkkkwccwkkkk","kkkkkkkkkkkk",".kwwwwwwwwk.",".kwwwwwwwwk.","..kwwwwwwk..","...kkkkkk..."]},
};

/* =================== TYPES =================== */
const TYPE_COLORS = {Son:"#a85010",Eau:"#3a9ad8",Plante:"#58a838","Électrik":"#d8a818",Roche:"#8a7a5a",Spectre:"#7a4ad8",Glace:"#4ab8d8",Dragon:"#b03a48",Poison:"#b048b8",Normal:"#7a7a72"};
// Son a repris telle quelle la place de Feu (2026-12-20) : triangle des départs et équilibrage
// inchangés. Fort contre Plante et Glace (les vibrations secouent, le cristal se fend), faible
// contre Eau et Roche (l'eau étouffe le son, la pierre absorbe l'onde).
const EFF = {
  Son:{Plante:2,Glace:2,Eau:.5,Roche:.5,Son:.5,Dragon:.5},
  Eau:{Son:2,Roche:2,Plante:.5,Eau:.5,Dragon:.5},
  Plante:{Eau:2,Roche:2,Son:.5,Plante:.5,Glace:.5,Dragon:.5,Poison:.5},
  "Électrik":{Eau:2,Roche:.5,Plante:.5,"Électrik":.5,Dragon:.5},
  Roche:{Son:2,Glace:2,"Électrik":2,Poison:2},
  Spectre:{Spectre:2},
  Glace:{Plante:2,Dragon:2,Son:.5,Eau:.5,Glace:.5},
  Dragon:{Dragon:2},
  Poison:{Plante:2,Poison:.5,Roche:.5},
  Normal:{}
};

/* =================== LIGNÉES (3 stades chacune) =================== */
const EVO_AT = REGLAGES.evolution; // niveau d'évolution stade 1→2 puis 2→3 (reglages.js)
function S(id,name,hp,atk,desc){return {id,name,hp,atk,desc};}
const LINES = [
 {type:"Son", starter:true, ghost:false,
  moves:[{n:"Cri Perçant",p:52,t:"Son"},{n:"Coquillade",p:42,t:"Normal"}],
  // Les identifiants (flamzou…) restent ceux des fichiers de sprites et des anciennes parties.
  stages:[
   S("flamzou","Échoquille",42,13,"Petit lézard des grèves. Il claque ses deux coquilles pour imiter tout ce qu'il entend."),
   S("flamzar","Coquiphone",56,16,"Ses coquilles ont poussé en pavillons : il entend une feuille tomber à cent pas."),
   S("flamferno","Tonitrompe",70,19,"La conque sur son dos fait trembler les vitres. Son cri porte d'un bout à l'autre de la Route.")]},
 {type:"Eau", starter:true, ghost:false,
  moves:[{n:"Jet d'Écume",p:52,t:"Eau"},{n:"Nageoirade",p:42,t:"Normal"}],
  stages:[
   S("aquarin","Aquarin",46,12,"Esprit des mares. Ses branchies roses captent la moindre vibration."),
   S("aquadon","Aquadon",60,15,"Sa crête dorsale fend les torrents les plus violents."),
   S("tsunamor","Tsunamor",74,18,"On dit qu'un seul de ses rugissements peut lever une vague.")]},
 {type:"Plante", starter:true, ghost:false,
  moves:[{n:"Fouet Feuillu",p:52,t:"Plante"},{n:"Roulade",p:42,t:"Normal"}],
  stages:[
   S("feuillon","Feuillon",48,11,"Petit fruit éveillé. La pousse sur sa tête indique son humeur."),
   S("sylvou","Sylvou",62,14,"Un vrai buisson a poussé sur son crâne. Il abrite des oiseaux."),
   S("sylvorak","Sylvorak",76,17,"Totem-arbre ancestral. Sa canopée bruisse même sans vent.")]},
 {type:"Électrik", ghost:false,
  moves:[{n:"Étincelle",p:52,t:"Électrik"},{n:"Vrille",p:42,t:"Normal"}],
  stages:[
   S("zappix","Zappix",40,14,"Insecte survolté. Ses antennes crépitent avant l'orage."),
   S("voltix","Voltix",54,17,"Ses quatre antennes captent la foudre à des kilomètres."),
   S("fulgurix","Fulgurix",68,20,"Frelon-foudre. Son vol laisse une traînée d'éclairs.")]},
 {type:"Roche", ghost:false,
  moves:[{n:"Éboulis",p:52,t:"Roche"},{n:"Marteau",p:42,t:"Normal"}],
  stages:[
   S("rocabloc","Rocabloc",56,12,"Golem tranquille. De la mousse pousse sur ses épaules."),
   S("rocadur","Rocadur",70,15,"Un cristal doré bat dans son torse comme un cœur."),
   S("rocatitan","Rocatitan",84,18,"Colosse cornu. Chaque pas fait trembler la vallée.")]},
 {type:"Spectre", ghost:true,
  moves:[{n:"Ombre Sourde",p:52,t:"Spectre"},{n:"Pichenette",p:42,t:"Normal"}],
  stages:[
   S("spectrou","Spectrou",44,13,"Farceur nocturne. Il sourit toujours, même quand il perd."),
   S("hantou","Hantou",58,16,"Ses crocs ne mordent que les mauvais rêves… en principe."),
   S("spectroi","Spectroi",72,19,"Monarque des limbes. Sa couronne n'a jamais été forgée.")]},
 {type:"Glace", ghost:false,
  moves:[{n:"Souffle Givré",p:52,t:"Glace"},{n:"Glissade",p:42,t:"Normal"}],
  stages:[
   S("givrette","Givrette",46,12,"Pingouin frileux… qui adore pourtant la banquise."),
   S("glaciel","Glaciel",60,15,"Sa crête de glace ne fond jamais, même en plein été."),
   S("polairon","Polairon",74,18,"Empereur des glaces. Son plastron givré dévie les attaques.")]},
 {type:"Dragon", ghost:false,
  moves:[{n:"Souffle Drako",p:52,t:"Dragon"},{n:"Morsure",p:42,t:"Normal"}],
  stages:[
   S("drakindo","Drakindo",50,15,"Dragonneau fier. Son ventre doré brille au combat."),
   S("drakhan","Drakhan",64,18,"Ses cornes s'allongent à chaque victoire remportée."),
   S("drakolosse","Drakolosse",78,21,"Légende des pics. Son plastron d'or aveugle ses rivaux.")]},
 {type:"Poison", ghost:false,
  moves:[{n:"Bave Toxique",p:52,t:"Poison"},{n:"Plaquage Glu",p:42,t:"Normal"}],
  stages:[
   S("bavou","Bavou",44,13,"Petit tas de boue vivante. Il laisse des traces partout."),
   S("gluark","Gluark",58,16,"Sa vase engloutit tout ce qui brille. Ne pas toucher."),
   S("vasaroi","Vasaroi",72,19,"Roi de la vase. Sa couronne flotte sur son sommet gluant.")]},
];

/* =================== ATTAQUES APPRISES (N.7 et N.12) =================== */
// Noms de 13 signes au plus (D62) : chaque attaque tient sur une ligne de sa case en combat.
const LEARN = {
 Son:[{at:7,n:"Onde Spirale",p:62,t:"Son"},{at:12,n:"Grand Fracas",p:74,t:"Son"}],
 Eau:[{at:7,n:"Vague Ronde",p:62,t:"Eau"},{at:12,n:"Hydroblast",p:74,t:"Eau"}],
 Plante:[{at:7,n:"Pluie Pétales",p:62,t:"Plante"},{at:12,n:"Lame Canopée",p:74,t:"Plante"}],
 "Électrik":[{at:7,n:"Volt Piqûre",p:62,t:"Électrik"},{at:12,n:"Mégavolt",p:74,t:"Électrik"}],
 Roche:[{at:7,n:"Roc Poli",p:62,t:"Roche"},{at:12,n:"Avalanche",p:74,t:"Roche"}],
 Spectre:[{at:7,n:"Griffombre",p:62,t:"Spectre"},{at:12,n:"Voile Noir",p:74,t:"Spectre"}],
 Glace:[{at:7,n:"Stalactite",p:62,t:"Glace"},{at:12,n:"Blizzard",p:74,t:"Glace"}],
 Dragon:[{at:7,n:"Queue Drako",p:62,t:"Dragon"},{at:12,n:"Drako-Furie",p:74,t:"Dragon"}],
 Poison:[{at:7,n:"Bombe Vase",p:62,t:"Poison"},{at:12,n:"Marée Toxique",p:74,t:"Poison"}],
};
function learnNew(m){
  for(const L of (LEARN[m.line.type]||[])){
    if(m.lvl >= L.at && !m.moves.some(x=>x.n===L.n)){
      m.moves.push({n:L.n, p:L.p, t:L.t});
      return L.n;
    }
  }
  return null;
}

/* =================== OBJETS TROUVÉS (drops) =================== */
const ITEMS = {
  force:{label:"une Pierre de Force", desc:"+25% dégâts infligés"},
  garde:{label:"une Écaille Garde", desc:"-25% dégâts subis"},
  charme:{label:"un Charme Capsule", desc:"capture facilitée"},
  encens:{label:"un Encens XP", desc:"+50% XP"},
};
function rollDrop(){
  if(Math.random() > REGLAGES.chanceButin) return null;   // chance de butin (reglages.js)
  const r = Math.random();
  if(r<0.32) return "potion";
  if(r<0.47) return "rappel";
  if(r<0.61) return "force";
  if(r<0.74) return "garde";
  if(r<0.87) return "charme";
  return "encens";
}
async function giveDrop(key){
  sfx.catch();
  const c = arenaPos($("#f-player"));
  sparkles(c.x, c.y, 8);
  if(key==="potion"){ potions = Math.min(5, potions+1); await say("L'adversaire a lâché une Potion !", 800); }
  else if(key==="rappel"){ rappels = Math.min(3, rappels+1); await say("Tu trouves un Rappel dans l'herbe !", 800); }
  else{
    const deja = buffActive(key);
    gagnerBonus(key);
    await say(deja ? "Tu trouves "+ITEMS[key].label+". Effet déjà actif : tu la changes en capsule." : "Tu trouves "+ITEMS[key].label+" ! ("+ITEMS[key].desc+" · 3 combats)", 1100);
  }
  stats.drops++; checkAch();
  refreshBars();
}
function tickBuffs(){ for(const k in buffs) if(buffs[k]>0) buffs[k]--; }

/* =================== ÉTATS (brûlure, gel, paralysie, poison) =================== */
const STATUS_CHANCE = REGLAGES.chanceEtat; // sur les attaques élémentaires concernées (reglages.js)
const STATUS = {
 assourdi:{tag:"ASSOURDI", c:"#a85010", onset:" est assourdi !",  dot:0.06},
 poison:{tag:"POISON", c:"#b048b8", onset:" est empoisonné !",  dot:0.08},
 freeze:{tag:"GELÉ",   c:"#4ab8d8", onset:" est gelé !",        dot:0},
 para:  {tag:"PARA",   c:"#d8a818", onset:" est paralysé !",    dot:0},
};
const TYPE_TO_STATUS = {Son:"assourdi", Poison:"poison", Glace:"freeze", "Électrik":"para"};

// Phrase d'entrée du gardien de Route, une par lignée (vague 2, Q5 : la même phrase revenait pour
// chaque Alpha). Le nom de la créature remplace {nom}.
const PHRASES_GARDIEN = {
  "Son":      "Un écho grave fait trembler le sentier. {nom} ALPHA chante pour toi seul.",
  "Eau":      "La brume monte du sol. {nom} ALPHA sort de l'eau sans un bruit.",
  "Plante":   "Les feuilles se referment derrière toi. {nom} ALPHA attendait à l'ombre.",
  "Électrik": "L'air pique la peau. {nom} ALPHA crépite au sommet de la Route.",
  "Roche":    "Le sol gronde sous tes pas. {nom} ALPHA se dresse comme un rempart.",
  "Spectre":  "Les ombres s'allongent d'un coup. {nom} ALPHA était là depuis le début.",
  "Glace":    "Ton souffle fume. {nom} ALPHA fige le chemin derrière lui.",
  "Dragon":   "Un battement d'ailes couvre le ciel. {nom} ALPHA descend te barrer la route.",
  "Poison":   "Une odeur âcre emplit l'air. {nom} ALPHA sort des fourrés.",
};
const phraseGardien = (ligne, nom) => (PHRASES_GARDIEN[ligne.type] || "{nom} ALPHA t'attend.").replace("{nom}", nom);

