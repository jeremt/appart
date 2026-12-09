import * as THREE from 'three';

// Plan « Clos Bérénice » — bâtiment B, appartement 28 (T2, 1er étage).
// Toutes les cotes sont en centimètres, plan remis à l'endroit (titre lisible) :
// origine = coin intérieur haut-gauche de la chambre, x vers la droite (vers le balcon), y vers le bas.
// Cotes du plan : 612 (largeur intérieure, entrée -> façade balcon) et 628 (profondeur intérieure).
// Le reste est relevé à l'échelle sur le plan (~1,5 px/cm) puis recalé sur ces deux cotes.

export const H_WALL = 250; // hauteur sous plafond
export const EXT = 20; // épaisseur des murs extérieurs
export const INT = 10; // épaisseur des cloisons
export const IW = 612;
export const IH = 628;

// Conversion plan (cm) -> monde three.js (m), appartement centré sur l'origine.
export const OX = IW / 200;
export const OZ = IH / 200;
export const toWorld = (x, y, h = 0) => new THREE.Vector3(x / 100 - OX, h / 100, y / 100 - OZ);
export const toPlan = (wx, wz) => ({x: (wx + OX) * 100, y: (wz + OZ) * 100});

// Repères (cm)
const BATH_X = 215; // cloison salle de bain | chambre : x 215 -> 225
const SPLIT_Y = 309; // cloison séjour | chambre et salle de bain | cuisine : y 309 -> 319
const BATH_TOP = 32; // le mur extérieur de la salle de bain est en retrait de 32 cm sur la chambre
const STEP_X = 195; // décroché du mur extérieur

// Murs : rectangles dans le plan. `out` = face extérieure (index de face BoxGeometry : +x, -x, +y, -y, +z, -z).
export const walls = [
    {x1: STEP_X, y1: -EXT, x2: IW, y2: 0, out: 5}, // nord, chambre
    {x1: STEP_X, y1: 0, x2: BATH_X, y2: BATH_TOP - EXT, out: 1}, // décroché
    {x1: -EXT, y1: BATH_TOP - EXT, x2: BATH_X, y2: BATH_TOP, out: 5}, // nord, salle de bain
    {x1: -EXT, y1: BATH_TOP, x2: 0, y2: IH, out: 1}, // ouest (palier, porte d'entrée)
    {x1: -EXT, y1: IH, x2: IW + EXT, y2: IH + EXT, out: 4}, // sud
    {x1: IW, y1: -EXT, x2: IW + EXT, y2: IH, out: 0}, // est, façade balcon
    {x1: BATH_X, y1: 0, x2: BATH_X + INT, y2: SPLIT_Y + INT}, // salle de bain | chambre
    {x1: 0, y1: SPLIT_Y, x2: BATH_X, y2: SPLIT_Y + INT}, // salle de bain | cuisine
    {x1: BATH_X + INT, y1: SPLIT_Y, x2: IW, y2: SPLIT_Y + INT}, // chambre | séjour
    {x1: 0, y1: BATH_TOP, x2: 35, y2: 94}, // gaine technique (angle baignoire)
    {x1: 0, y1: 228, x2: 56, y2: SPLIT_Y}, // placard + gaine (GCH / PL)
    // gaine technique logement (tableau électrique), maçonnée et creusée côté entrée (photo) : bords de 6 cm,
    // porte pleine en bas, 3 niches ouvertes en haut. `recess` : creux sur la face y1, de a1 à a2,
    // `cuts` = [bas, haut, profondeur] ; `fill` = garniture (gaineFill dans furniture.js).
    {x1: 228, y1: 602, x2: 294, y2: IH, recess: {a1: 234, a2: 288, cuts: [[5, 124, 2.5], [134, 162, 20], [168, 196, 20], [202, 230, 20]]}, fill: 'gaine'},
    // couloir de l'immeuble autour du palier (hors appartement)
    {x1: -260, y1: 420, x2: -EXT, y2: 440, out: 5}, // nord
    {x1: -260, y1: 700, x2: -EXT, y2: 720, out: 4}, // sud
    {x1: -260, y1: 440, x2: -240, y2: 700, out: 1}, // ouest, en face de la porte
    {x1: -40, y1: IH + EXT, x2: -EXT, y2: 700, out: 0}, // retour au sud du mur de façade
];

// Ouvertures. Les portes ont `leaves` (charnière côté 'start' ou 'end' de l'ouverture)
// et `swing` (+1 / -1 : sens d'ouverture le long de l'axe perpendiculaire au mur) ; `maxAngle` = butée d'ouverture en degrés (90 par défaut).
export const openings = [
    {id: 'entree', kind: 'door', name: "Porte d'entrée", x1: -EXT, y1: 536, x2: 0, y2: 616, top: 215, leaves: ['end'], swing: 1, open: false, exterior: true, maxAngle: 75},
    {id: 'pf-sejour', kind: 'door', name: 'Porte-fenêtre séjour', x1: IW, y1: 328, x2: IW + EXT, y2: 419, top: 215, leaves: ['start'], swing: -1, open: false, style: 'glass'},
    {id: 'fixe-sejour', kind: 'window', x1: IW, y1: 419, x2: IW + EXT, y2: 581, bottom: 0, top: 215},
    {id: 'pf-chambre', kind: 'door', name: 'Porte-fenêtre chambre', x1: IW, y1: 156, x2: IW + EXT, y2: 243, top: 215, leaves: ['end'], swing: -1, open: false, style: 'glass'},
    {id: 'p-chambre', kind: 'door', name: 'Porte chambre', x1: BATH_X + INT, y1: SPLIT_Y, x2: 307, y2: SPLIT_Y + INT, top: 205, leaves: ['start'], swing: -1, open: true},
    {id: 'p-sdb', kind: 'door', name: 'Porte salle de bain', x1: BATH_X, y1: 143, x2: BATH_X + INT, y2: 224, top: 205, leaves: ['start'], swing: 1, open: true},
];

// Pièces : `area` = surface indiquée sur le plan.
export const rooms = [
    {name: 'Séjour + Cuisine', rects: [[0, SPLIT_Y + INT, IW, IH]], floor: 'tileLight', area: 18.6, label: [400, 470]},
    {name: 'Chambre', rects: [[BATH_X + INT, 0, IW, SPLIT_Y], [BATH_X + INT, SPLIT_Y, 307, SPLIT_Y + INT]], floor: 'tileDark', area: 12.0},
    {name: 'Bain + WC', rects: [[0, BATH_TOP, BATH_X, SPLIT_Y], [BATH_X, 143, BATH_X + INT, 224]], floor: 'tileDark', area: 5.85, label: [130, 185], small: true},
    {name: 'Balcon', rects: [], floor: 'deck', area: 7.0, label: [708, 380], small: true},
];

// Dalle sous l'appartement (emprise extérieure, avec le décroché).
export const footprint = [
    [STEP_X, -EXT, IW + EXT, IH + EXT],
    [-EXT, BATH_TOP - EXT, STEP_X, IH + EXT],
];

// Extérieur : balcon (côté façade) et palier (devant la porte d'entrée).
export const balcony = {x1: IW + EXT, y1: 124, x2: IW + EXT + 152, y2: 623};
export const landing = {x1: -260, y1: 420, x2: -EXT, y2: 720};

// Zones où l'on peut marcher en visite (les murs gèrent le reste).
export const walkable = [
    [-EXT, -EXT, IW + EXT, IH + EXT],
    [IW, balcony.y1 + 25, balcony.x2 - 25, balcony.y2 - 25],
    [landing.x1 + 20, landing.y1 + 20, 0, landing.y2 - 20],
];

export const spawn = {x: -150, y: 576};

// Lignes de cote affichées en vue plan : [x1, y1, x2, y2] (horizontales ou verticales).
export const dimensions = [
    [0, -55, IW, -55], // 612
    [-60, 0, -60, IH], // 628
    [BATH_X + INT, 28, IW, 28],
    [585, 0, 585, SPLIT_Y],
    [0, 600, IW, 600],
    [560, SPLIT_Y + INT, 560, IH],
    [0, 110, BATH_X, 110],
    [190, BATH_TOP, 190, SPLIT_Y],
    [balcony.x1, balcony.y2 + 35, balcony.x2, balcony.y2 + 35],
    [balcony.x2 + 35, balcony.y1, balcony.x2 + 35, balcony.y2],
];

// Faïence murale autour de la baignoire : [x1, y1, x2, y2, h0, h1] (plaques de 1 cm).
export const wallTiles = [
    [35, BATH_TOP, BATH_X, BATH_TOP + 1, 0, 210],
    [BATH_X - 1, BATH_TOP + 1, BATH_X, 101, 0, 210],
    [35, BATH_TOP + 1, 36, 94, 0, 210],
    // crédence de la cuisine : carreaux anthracite sur le mur de l'évier et des plaques, et sur la cloison côté évier
    [0, SPLIT_Y + INT, 1, 523, 90, 150, 'kitchenTile'],
    [0, SPLIT_Y + INT, 63, SPLIT_Y + INT + 1, 90, 150, 'kitchenTile'],
];

// Coloris unis du canapé OMHU Teddy (velours côtelé) : teinte relevée sur les photos produit,
// `id` = variante Shopify (arceaux chromés) pour le lien « Voir le produit ».
const TEDDY_URL = 'https://omhucph.com/en-fr/products/teddy?variant=';
const teddyColors = [
    {code: '5769', name: 'Cream white', color: 0xf2e5de, id: 41248910082157},
    {code: '5768', name: 'Sand', color: 0xc6b3a3, id: 41248910114925},
    {code: '5779', name: 'Yellow', color: 0xf7c755, id: 41248910377069},
    {code: '5774', name: 'Mustard', color: 0xd08a16, id: 41248910409837},
    {code: '5780', name: 'Tangerine', color: 0xfca429, id: 41248910442605},
    {code: '5781', name: 'Orange', color: 0xcd6e2e, id: 41248910475373},
    {code: '5782', name: 'Rust', color: 0xa0503a, id: 41248910508141},
    {code: '5764', name: 'Rose', color: 0xcb9294, id: 41248910540909},
    {code: '5784', name: 'Blush', color: 0xe6bba9, id: 41248910639213},
    {code: '5763', name: 'Lavender', color: 0xcba7a3, id: 41248952942701},
    {code: '5793', name: 'Purple', color: 0xc6a1a7, id: 41248910606445},
    {code: '5772', name: 'Blue', color: 0x3c6691, id: 41248910180461},
    {code: '5770', name: 'Slate', color: 0xc1c0bb, id: 41248910671981},
    {code: '5771', name: 'Turquoise', color: 0x94cbcd, id: 41248910213229},
    {code: '5773', name: 'Emerald', color: 0x465040, id: 41248910245997},
    {code: '5776', name: 'Sage', color: 0x98a68f, id: 41248910278765},
    {code: '5778', name: 'Olive', color: 0xada976, id: 41248910344301},
    {code: '5777', name: 'Moss', color: 0x797859, id: 41248910311533},
    {code: '5765', name: 'Brown', color: 0x58463e, id: 41248910147693},
    {code: '5761', name: 'Charcoal', color: 0x959a9d, id: 41248910704749},
    {code: '5786', name: 'Black', color: 0x3b3b3b, id: 41248910737517},
    {code: 'C004', name: 'Candyfloss', color: 0xffdeff, id: 58193113809280},
    {code: 'C003', name: 'Pickle', color: 0x489e6b, id: 58193167679872},
    {code: 'C005', name: 'Hot pink', color: 0xe55697, id: 58193145332096},
    {code: 'C002', name: 'Slushie Blue', color: 0x048edc, id: 58193042145664},
].map((v) => ({...v, url: TEDDY_URL + v.id}));

// Équipements et meubles, relevés sur le plan et les photos.
// `r` = emprise [x1, y1, x2, y2], `rot` = orientation de la face avant
// (0 : vers le bas du plan, 90 : vers la droite, -90 : vers la gauche, 180 : vers le haut).
// `c` + `size` = centre + [largeur, profondeur] locales.
// `heightRange` = [min, max] cm pour un meuble à hauteur réglable (curseur du panneau).
// `modes` = configurations au choix ({code, name}, la première par défaut), boutons du panneau.
// `wall` = fixé au mur (ou posé sur une étagère murale) : masqué quand ce mur est coupé en 3D libre.
// `variants` = coloris au choix ({code, name, color, url}), `variant` = code par défaut.
export const furnitureDefs = [
    // Bain + WC
    {id: 'baignoire', type: 'bathtub', name: 'Baignoire', r: [42, BATH_TOP, 212, 101], rot: 0},
    {id: 'meuble-vasque', type: 'vanityWasher', name: 'Meuble vasque + lave-linge', r: [0, 104, 52, 226], rot: 90},
    {id: 'wc', type: 'toilet', name: 'WC', r: [56, 257, 121, 296], rot: 90},
    {
        id: 'seche-serviettes',
        wall: true,
        type: 'towelRadiator',
        name: 'Sèche-serviettes électrique 400 W (Castorama FIO1140-400E1B)',
        r: [BATH_X - 10, 102, BATH_X, 142],
        rot: -90,
        url: 'https://www.castorama.fr/mkp/s-che-serviette-lectrique-blanc-hxl-1140x400mm-400-watt-400-watt-fio1140-400e1b/7421125280697_CAFR.prd',
    },
    {id: 'colonne-sdb', type: 'bathColumn', name: 'Colonne de rangement', r: [180, 256, 215, 296], rot: -90},
    // Cuisine
    {id: 'evier', type: 'sink', name: 'Évier', r: [0, SPLIT_Y + INT, 63, 402], rot: 90},
    {id: 'plan-travail', type: 'counter', name: 'Plan de travail + frigo top inox + micro-ondes noir posé dans la niche (livres dessus, essuie-tout à droite)', r: [0, 402, 63, 464], rot: 90},
    {id: 'plaques', type: 'cooker', name: 'Plaques à induction 4 feux + four encastré 60 cm', r: [0, 464, 63, 523], rot: 90},
    {id: 'grille-cuisine', wall: true, type: 'kitchenGrid', name: 'Grille murale ustensiles, poêle + wok de Buyer Carbone Plus 35 cm (5114.35)', r: [80, SPLIT_Y + INT, 150, SPLIT_Y + INT + 20], rot: 0},
    // bar : 3 caissons blancs (congélateur, 5 tiroirs, grand tiroir) sous un plan de travail, puis étagère en bois arrondie
    {id: 'bar', type: 'ikeaBar', name: 'Bar : caissons et façades blancs + niche poubelle SONGMICS LTB593E01 + grand tiroir + 5 tiroirs + plan de travail 63,5 cm + congélateur top Thomson THTTFZ5WH + étagère en bois arrondie de 15 cm + dos en étagère noyer fine (15 cm) à fond miroir, accessoires bar et thé', r: [151.5, SPLIT_Y + INT, 230, SPLIT_Y + INT + 181], rot: -90, url: 'https://www.darty.com/nav/achat/gros_electromenager/congelateur-armoire/congelateur_sous_plan/thomson_thttfz5wh.html'},
    // au mur au-dessus du bar
    {id: 'barre-couteaux', wall: true, type: 'knifeBar', name: 'Barre aimantée à couteaux', r: [163, SPLIT_Y + INT, 203, SPLIT_Y + INT + 4], rot: 0, elev: 120},
    {id: 'condiments', type: 'condiments', name: 'Moulin à poivre, pot à sel en bois, huile d\'olive', r: [18, 440, 38, 462], rot: 90, elev: 90},
    // Séjour
    {id: 'canape', type: 'teddy', name: 'Canapé OMHU Teddy', r: [325, SPLIT_Y + INT, 525, SPLIT_Y + INT + 100], rot: 0, variants: teddyColors, variant: '5782'},
    // suspension papier au-dessus de la table basse, dans l'axe du canapé (bas de la boule à 145 cm, plafond à 250)
    {id: 'suspension-salon', type: 'paperPendant', name: 'Suspension IKEA GULLSUDARE Ø70, papier de riz fait main (805.836.16)', c: [425, 475], size: [70, 70], rot: 0, elev: 145, url: 'https://www.ikea.com/fr/fr/p/gullsudare-abat-jour-suspension-blanc-fait-main-80583616/'},
    {id: 'tableaux-canape', wall: true, type: 'sofaArt', name: 'Mur de cadres au-dessus du canapé : 5 affiches, cadres dépareillés', r: [330, SPLIT_Y + INT, 520, SPLIT_Y + INT + 3], rot: 0},
    // centré sous la table basse, dans le sens de la table (230 le long de x)
    {id: 'tapis', type: 'printedRug', name: 'Tapis Homcomodar Beige Vintage 160 x 230, lavable, poil ras', r: [305, 395, 535, 555], rot: 90, url: 'https://www.amazon.fr/dp/B0DCV96QMX'},
    // inspirée du projet Family Handyman (lien = le tuto), adaptée à l'emprise 120 x 80 de l'ancienne table
    {id: 'table-basse', type: 'convertibleTable', name: 'Table basse / table à manger convertible, plateau noyer live edge et pieds bois noir (120 x 80, 35 ou 75 cm)', r: [360, 435, 480, 515], rot: 0, modes: [{code: 'coffee', name: 'Table basse'}, {code: 'dining', name: 'Table à manger'}], url: 'https://www.familyhandyman.com/project/coffee-dining-table/'},
    {id: 'meuble-tv', type: 'tvStandEasel', name: 'Support TV à roulettes CNTSLNB inox + plateau bois (86 x 50,5 x 126,5) + TV 55" + Nintendo Switch et 2 manettes', r: [382, 577.5, 468, 628], rot: 180, url: 'https://www.amazon.fr/dp/B0FRXT8XT2'},
    // à gauche du meuble TV, contre le mur sud (photo IMG_6673)
    {id: 'radiateur-salon', wall: true, type: 'panelRadiator', name: 'Radiateur à panneaux 80 x 60', r: [500, 616, 580, 628], rot: 180},
    // contre le flanc de la gaine technique (0,5 cm de jeu avec le thermostat) : la case 4 (110,5 → 144 cm), devant le thermostat, reste presque vide
    {id: 'etagere-salon', type: 'vasagleBarnet', name: 'Bibliothèque VASAGLE BARNET 6 niveaux, marron rustique et noir (LLS101B01, 40 x 30 x 187,5)', r: [297, 598, 337, 628], rot: 180, url: 'https://www.amazon.fr/dp/B08NWVJNZS'},
    // à gauche du canapé, contre la cloison (laisse 68 cm de passage devant la porte de la chambre)
    // pile de 4 chaises GOPLUS (51 x 44 x 85 l'unité) dans le coin sud-est, tournée à 45° vers le canapé, avec la Monstera sur l'assise
    {id: 'chaises-empilees', type: 'stackedChairs', name: 'Lot de 4 chaises GOPLUS empilées (métal + assise bois, vintage) + Monstera posée sur l\'assise', c: [576, 592], size: [51, 50], rot: -135, links: [{label: 'Chaises GOPLUS', url: 'https://www.amazon.fr/dp/B094VBZF92'}]},
    // thermostat du chauffage, sur le flanc gauche (côté séjour) de la gaine technique, centré à ~115 cm
    {id: 'thermostat', wall: true, type: 'thermostat', name: "Thermostat d'ambiance (8,5 x 8,5)", r: [294, 606, 296.5, 614.5], rot: 90, elev: 110.75},
    // mur sud, à droite de la gaine technique : interphone (28,5 cm de la gaine, bas à 111,5 cm) puis, 10 cm plus loin, clavier d'alarme centré sur la même hauteur
    {id: 'interphone', wall: true, type: 'intercom', name: 'Interphone (11,5 x 16)', r: [188, 625.5, 199.5, 628], rot: 180, elev: 111.5},
    {id: 'alarme', wall: true, type: 'alarmKeypad', name: "Clavier d'alarme (8 x 12,5)", r: [170, 626, 178, 628], rot: 180, elev: 113.25},
    // juste après le vantail de la porte d'entrée ouverte (80 cm) : porte-manteau + banc + étagères à chaussures
    // Onewheel au sol, entre la porte d'entrée et le meuble à chaussures (2 cm de jeu) : la porte s'arrête à 75° devant lui
    {id: 'onewheel', type: 'onewheelStand', name: 'Onewheel sur support', c: [73, 613], size: [40, 30], rot: 180},
    {id: 'meuble-entree', type: 'entryCoatBench', name: 'Amig Lukïen : porte-manteau avec banc et étagères à chaussures (183 x 66 x 32,5)', r: [95, 595.5, 161, 628], rot: 180, url: 'https://www.amazon.fr/dp/B0DK8WDHZN'},
    // Chambre
    // lit tête au mur nord, centré sur ce mur (x 225 -> 612)
    {id: 'lit', type: 'linenBed', name: 'Lit 160 x 200 (linge : modèle « Bed Linen » par niteris, CC BY 4.0)', c: [418.5, 118], size: [160, 200], rot: 0},
    {id: 'tete-de-lit', type: 'walnutHeadboard', name: 'Tête de lit-tablette en noyer', c: [418.5, 9], size: [148, 18], rot: 0},
    {id: 'armoire', type: 'wardrobeGrid', name: 'Armoire', r: [BATH_X + INT, 30, 285, 140], rot: 90},
    // à droite du lit, contre le mur nord
    {id: 'kallax-chambre', type: 'kallaxDecor', name: 'Étagère IKEA KALLAX blanc 77x147 (802.758.87) : boîtes en tissu, livres, déco, pothos sur le dessus', r: [510, 0, 586.5, 39], rot: 0, url: 'https://www.ikea.com/fr/fr/p/kallax-etagere-blanc-80275887/'},
    // contre la cloison (photo IMG_6672)
    {id: 'radiateur-chambre', wall: true, type: 'tallPanelRadiator', name: 'Radiateur à panneaux 60 x 70', r: [542, SPLIT_Y - 12, 602, SPLIT_Y], rot: 180},
    // Balcon
    {id: 'guirlande', type: 'stringLights', name: 'Guirlande guinguette', r: [771, 132, 777, 612], rot: 90},
    {id: 'jardiniere-1', type: 'railPlanter', name: 'Jardinière de lavande', r: [758, 190, 778, 260], rot: -90, elev: 70},
    {id: 'jardiniere-2', type: 'railPlanter', name: 'Jardinière de lavande', r: [758, 300, 778, 370], rot: -90, elev: 70},
    {id: 'etagere-aromatiques', type: 'herbShelf', name: 'Étagère d\'aromatiques', r: [722, 130, 778, 165], rot: 0},
    // coin café entre les deux portes-fenêtres : guéridon fonte + marbre Ø60, chaise pliante en bois face à lui
    {id: 'gueridon-balcon', type: 'marbleBistroTable', name: 'Guéridon bistrot en fonte et marbre (Ø 60 x 72)', c: [712, 285], size: [60, 60], rot: 0},
    {id: 'chaise-pliante-balcon', type: 'tarnoChair', name: 'Chaise pliable IKEA TÄRNÖ noir/brun clair (900.954.28, 39 x 40 x 79)', c: [664, 285], size: [39, 40], rot: 90, url: 'https://www.ikea.com/fr/fr/p/taernoe-chaise-exterieur-pliable-noir-teinte-brun-clair-90095428/'},
    // salon de jardin bas (canapé au sud face au nord, table d'appoint devant)
    {id: 'salon-canape', type: 'gardenSofa', name: 'Canapé de jardin bas 2 places', r: [640, 553, 770, 623], rot: 180},
    // table basse faite maison : bois de récup grisé, plateau = un carreau 60 x 60 gris (18 cm devant le canapé)
    {id: 'salon-table', type: 'reclaimedTileTable', name: 'Table basse de jardin faite maison : bois de récup, carreau 60 x 60 (70 x 70 x 40)', c: [705, 500], size: [70, 70], rot: 0},
];
