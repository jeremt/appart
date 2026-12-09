import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Chaque constructeur reçoit (largeur, profondeur) en cm et renvoie un Group :
// origine au centre de l'emprise au sol, face avant orientée vers +z.

const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.75, ...o});

export const MAT = {
    white: std(0xf1efea, {roughness: 0.6}),
    gloss: std(0xf8f8f6, {roughness: 0.25}),
    front: std(0xe8e3d8, {roughness: 0.45}),
    wood: std(0x7a5236),
    oak: std(0xc49a6c, {roughness: 0.6}),
    dark: std(0x2a2c30, {roughness: 0.5}),
    black: std(0x101113, {roughness: 0.15}),
    screen: std(0x05070a, {roughness: 0.08, metalness: 0.2}),
    metal: std(0xc9cdd2, {metalness: 0.85, roughness: 0.28}),
    steel: std(0xa3a8ae, {metalness: 0.7, roughness: 0.35}),
    fabric: std(0x5b6874, {roughness: 0.95}),
    cushion: std(0x7b8997, {roughness: 0.95}),
    ceramic: std(0xffffff, {roughness: 0.12}),
    counter: std(0x8a8c8f, {roughness: 0.4}),
    leaf: std(0x3f7a3c, {roughness: 0.8, flatShading: true}),
    leaf2: std(0x5a9a4a, {roughness: 0.8, flatShading: true}),
    pot: std(0xb8643c),
    mirror: std(0xd5dee6, {metalness: 0.9, roughness: 0.06}),
    leather: std(0x1b1b1d, {roughness: 0.38}),
    leatherSeat: std(0x232325, {roughness: 0.42}),
    beige: std(0xb39b82, {roughness: 0.95}),
    walnut: std(0x5a3d2b, {roughness: 0.55}),
    blackMetal: std(0x1d1e20, {roughness: 0.45, metalness: 0.5}),
    duvet: std(0x3b3d44, {roughness: 0.95}),
    linen: std(0xe9e7e2, {roughness: 0.9}),
    cardboard: std(0xb08a5a, {roughness: 0.9}),
    pink: std(0xc96b6b, {roughness: 0.6}),
    plastic: std(0xf4f4f2, {roughness: 0.35}),
    groove: std(0x9a9a98, {roughness: 0.6}),
    chrome: std(0xf2f2f2, {metalness: 1, roughness: 0.12}),
    matteBlack: std(0x151617, {roughness: 0.5, metalness: 0.3}),
    glass: new THREE.MeshPhysicalMaterial({
        color: 0xd8eef5,
        transparent: true,
        opacity: 0.25,
        roughness: 0.05,
        depthWrite: false,
    }),
};

function B(g, x1, x2, y1, y2, z1, z2, mat) {
    const m = new THREE.Mesh(
        new THREE.BoxGeometry((x2 - x1) / 100, (y2 - y1) / 100, (z2 - z1) / 100),
        mat,
    );
    m.position.set((x1 + x2) / 200, (y1 + y2) / 200, (z1 + z2) / 200);
    m.castShadow = mat !== MAT.glass;
    m.receiveShadow = true;
    g.add(m);
    return m;
}

// Boîte à arêtes arrondies (textiles, coussins) : mêmes conventions que B, rayon r en cm.
function RB(g, x1, x2, y1, y2, z1, z2, r, mat) {
    const m = new THREE.Mesh(new RoundedBoxGeometry((x2 - x1) / 100, (y2 - y1) / 100, (z2 - z1) / 100, 4, r / 100), mat);
    m.position.set((x1 + x2) / 200, (y1 + y2) / 200, (z1 + z2) / 200);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// Cylindre centré en (x, y, z) ; `alongZ` le couche selon l'axe z (hublot, bouton…).
function Cyl(g, rTop, rBot, h, x, y, z, mat, alongZ = false) {
    const m = new THREE.Mesh(
        new THREE.CylinderGeometry(rTop / 100, rBot / 100, h / 100, 32),
        mat,
    );
    m.position.set(x / 100, y / 100, z / 100);
    if (alongZ) m.rotation.x = Math.PI / 2;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

function table(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 75;
    B(g, -hw, hw, h - 4, h, -hd, hd, MAT.oak);
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
            const x = sx * (hw - 6),
                z = sz * (hd - 6);
            B(g, x - 2.5, x + 2.5, 0, h - 4, z - 2.5, z + 2.5, MAT.wood);
        }
    return g;
}

// Cuisine : façades blanches brillantes, plan stratifié gris clair (relevés sur les photos).
const kitchenWhite = std(0xf6f6f4, {roughness: 0.32});
const worktop = std(0x9fa1a4, {roughness: 0.4});
const inoxFridge = std(0x80858a, {metalness: 0.55, roughness: 0.38});

// Frigo top inox encastré sous le plan : corps, porte basse, freezer en haut, poignée verticale.
function underFridge(g, fw, hd) {
    inoxFridge.envMap = MAT.chrome.envMap;
    const zf = hd - 3;
    B(g, -fw / 2, fw / 2, 2, 85, -hd + 1.5, zf, inoxFridge);
    B(g, -fw / 2 + 0.3, fw / 2 - 0.3, 3, 84.5, zf, zf + 1.5, inoxFridge); // porte unique
    B(g, -fw / 2 + 2.5, -fw / 2 + 4.5, 45, 80, zf + 1.5, zf + 3.8, MAT.steel); // poignée
    B(g, -fw / 2 + 2, fw / 2 - 2, 0.5, 2, zf - 5, zf, MAT.dark); // pieds / grille
}

// Poignée barre ronde de 16 cm (entraxe 128 mm) sur deux pieds, horizontale, centrée en (cx, y),
// posée sur la façade dont la face avant est en z = zf.
function barHandle(g, cx, y, zf) {
    const p = 3.2; // saillie
    rod(g, [cx - 8, y, zf + p], [cx + 8, y, zf + p], 0.6, MAT.metal);
    for (const x of [cx - 6.4, cx + 6.4]) rod(g, [x, y, zf], [x, y, zf + p], 0.45, MAT.metal);
}

function kitchenBase(g, w, d, hole, fridge = false, doorW = 0) {
    const hw = w / 2,
        hd = d / 2;
    B(g, -hw, hw, 0, 9, -hd, hd - 6, MAT.dark);
    if (fridge) {
        // caisson ouvert (joues, fond, dessus) dans lequel glisse le frigo
        for (const s of [-1, 1]) B(g, s * hw - (s > 0 ? 2 : 0), s * hw + (s < 0 ? 2 : 0), 9, 87, -hd, hd - 2, kitchenWhite);
        B(g, -hw, hw, 9, 87, -hd, -hd + 1.5, kitchenWhite);
        B(g, -hw, hw, 85, 87, -hd, hd - 2, kitchenWhite);
        underFridge(g, w - 7, hd);
    } else {
        B(g, -hw, hw, 9, 87, -hd, hd - 2, MAT.white);
        if (doorW) {
            // une seule porte de `doorW` cm côté +x, le reste en panneau plein
            B(g, hw - doorW + 0.3, hw - 0.3, 10, 86, hd - 2, hd, kitchenWhite);
            barHandle(g, hw - doorW + 12, 80, hd); // calée à gauche (photo)
            B(g, -hw + 0.3, hw - doorW - 0.3, 10, 86, hd - 2, hd, kitchenWhite);
        } else {
            const n = Math.max(1, Math.round(w / 55)),
                dw = w / n;
            for (let i = 0; i < n; i++) {
                const a = -hw + i * dw + 0.3,
                    b = a + dw - 0.6;
                B(g, a, b, 10, 86, hd - 2, hd, kitchenWhite);
                barHandle(g, (a + b) / 2, 80, hd);
            }
        }
    }
    if (hole) holedTop(g, -hw, hw, -hd, hd + 1, 87, 90, hole, worktop);
    else B(g, -hw, hw, 87, 90, -hd, hd + 1, worktop);
}

// Prise double blanche posée sur le carrelage (x, y = centre, cm), au fond (z = -hd + 1).
function socketPlate(g, x, y, z) {
    B(g, x - 7.5, x + 7.5, y - 4, y + 4, z, z + 0.8, kitchenWhite);
    for (const dx of [-3.7, 3.7]) {
        Cyl(g, 2.6, 2.6, 0.2, x + dx, y, z + 0.9, MAT.white, true);
        Cyl(g, 1.7, 1.7, 0.1, x + dx, y, z + 1.05, MAT.gloss, true);
    }
}

// ---------- Rubans LED ----------
// Ruban : diffuseur opalin blanc chaud, éteint le jour, lumineux la nuit (mode nuit).
const ledMat = std(0xfff6e8, {roughness: 0.4, emissive: 0xffdcae, emissiveIntensity: 0.02});
ledMat.userData.night = 3.5;

function ledStrip(g, x1, x2, y1, y2, z1, z2) {
    const m = B(g, x1, x2, y1, y2, z1, z2, ledMat);
    m.castShadow = false;
    return m;
}

// Lumière surfacique (RectAreaLight) émise par un ruban : `pos` / `target` en cm, allumée la nuit.
function stripLight(g, w, h, pos, target, intensity) {
    const l = new THREE.RectAreaLight(0xffdcae, intensity, w / 100, h / 100);
    l.position.set(pos[0] / 100, pos[1] / 100, pos[2] / 100);
    l.lookAt(target[0] / 100, target[1] / 100, target[2] / 100);
    l.userData.nightOnly = true;
    l.visible = false;
    g.add(l);
    return l;
}

// Caisson haut ouvert (joues, fond, dessus, dessous) entre y0 et y1, façade à z = zf.
function openCarcass(g, hw, hd, y0, y1, zf, inner = MAT.white) {
    B(g, -hw, -hw + 1.5, y0, y1, -hd, zf, MAT.white);
    B(g, hw - 1.5, hw, y0, y1, -hd, zf, MAT.white);
    B(g, -hw, hw, y1 - 1.5, y1, -hd, zf, MAT.white);
    B(g, -hw, hw, y0, y0 + 1.5, -hd, zf, MAT.white);
    B(g, -hw + 1.5, hw - 1.5, y0 + 1.5, y1 - 1.5, -hd, -hd + 1, inner);
}

// Micro-ondes posable noir (photo) : ~44 x 34 x 26 cm, porte vitrée fumée à gauche, panneau de commandes à droite
// (afficheur + 2 boutons rotatifs). Origine au centre du fond, posé en y ; sur le dessus, une pile de livres.
function microwaveBlack(g, x, y, z0) {
    const body = std(0x1b1c1e, {roughness: 0.45, metalness: 0.2}),
        W = 44,
        H = 26,
        zf = z0 + 34,
        x0 = x - W / 2,
        x1 = x + W / 2,
        px = x1 - 11; // séparation porte / panneau
    B(g, x0, x1, y + 1, y + H, z0, zf, body);
    for (const fx of [x0 + 3, x1 - 3]) for (const fz of [z0 + 3, zf - 3]) Cyl(g, 1, 1, 1, fx, y + 0.5, fz, MAT.matteBlack);
    // porte : cadre noir brillant, vitre fumée, poignée encastrée sur le bord droit
    B(g, x0 + 0.5, px - 0.3, y + 1.5, y + H - 0.5, zf, zf + 0.6, std(0x0c0c0d, {roughness: 0.15, metalness: 0.3}));
    B(g, x0 + 4, px - 5, y + 5, y + H - 4.5, zf + 0.6, zf + 0.8, std(0x2a2d30, {roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.9}));
    B(g, px - 2.5, px - 1, y + 4, y + H - 4, zf + 0.6, zf + 1.6, MAT.chrome);
    // panneau de commandes : afficheur et deux boutons chromés
    B(g, px, x1 - 0.5, y + 1.5, y + H - 0.5, zf, zf + 0.4, std(0x2b2c2f, {roughness: 0.4}));
    B(g, px + 2.5, x1 - 3, y + H - 5.5, y + H - 3, zf + 0.4, zf + 0.6, std(0x101418, {emissive: 0x2a8a5a, emissiveIntensity: 0.4}));
    for (const ky of [y + 15, y + 7.5]) Cyl(g, 2.2, 2.2, 1.8, (px + x1) / 2, ky, zf + 1.3, MAT.chrome, true);
    // dessus : livres couchés
    const top = y + H;
    let h = top;
    for (const [bw, bd, bh, c] of [[24, 17, 2.4, 0xc9772f], [22, 15, 1.8, 0xe8dcc0], [20, 14, 2.2, 0x6b7f8c]]) {
        B(g, x0 + 3, x0 + 3 + bw, h, h + bh, z0 + 6, z0 + 6 + bd, std(c, {roughness: 0.8}));
        h += bh;
    }
}

// Verre à pied : pied, jambe fine, calice évasé.
function stemGlass(g, x, y, z, s = 1) {
    const pts = [[0, 0], [3.2, 0], [3.2, 0.3], [0.4, 0.5], [0.4, 8], [2.6, 9.5], [3.4, 13], [3.2, 17], [0, 17.2]].map(
        ([r, h]) => new THREE.Vector2((r * s) / 100, (h * s) / 100),
    );
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), MAT.glass);
    m.position.set(x / 100, y / 100, z / 100);
    g.add(m);
}

// Hotte visière inox : chassis avec 4 boutons, vitre inclinée qui avance au-dessus des feux. Fond contre le mur (-z).
function hood(g, hw, hd) {
    const hx = hw - 2.5;
    B(g, -hx, hx, 150, 168, -hd, -hd + 24, MAT.steel);
    B(g, -hx, hx, 150, 153, -hd + 24, -hd + 47, MAT.steel);
    B(g, -hx, hx, 150, 152.5, -hd + 47, -hd + 50, MAT.steel);
    for (let i = 0; i < 4; i++) Cyl(g, 0.9, 0.9, 1, -hx + 8 + i * 4, 151.2, -hd + 51, MAT.matteBlack, true);
    B(g, -hx + 3, -hx + 4.4, 150.6, 151.8, -hd + 50, -hd + 50.4, std(0xd8231b, {emissive: 0x801010, emissiveIntensity: 0.6}));
    const v = new THREE.Group();
    B(v, -hx + 1, hx - 1, -0.3, 0.3, -9.6, 9.6, std(0x1e2a26, {roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85}));
    v.rotation.x = 0.896; // bord bas vers l'avant, bord haut vers le mur
    v.position.set(0, 1.585, (-hd + 40) / 100);
    g.add(v);
}

function wallCabinets(g, w, d, mode = 'doors') {
    const hw = w / 2,
        hd = d / 2,
        zf = -hd + 33;
    const niche = std(0x45474b, {roughness: 0.7});
    if (mode === 'micro') {
        // micro-ondes posé dans une niche ouverte (50 cm de haut), abattant au-dessus
        openCarcass(g, hw, hd, 150, 215, zf, niche);
        B(g, -hw + 1.5, hw - 1.5, 189, 191, -hd, zf, MAT.white);
        B(g, -hw + 1.5, hw - 1.5, 151.5, 152, -hd + 1, zf, niche);
        microwaveBlack(g, -6, 152, -hd + 1.5);
        // rouleau d'essuie-tout debout à droite du micro-ondes (tube en carton visible au centre)
        Cyl(g, 6, 6, 24, 23, 152 + 12, -hd + 17, std(0xfbfbf8, {roughness: 1}));
        Cyl(g, 2, 2, 24.2, 23, 152 + 12.1, -hd + 17, std(0xb08a5a, {roughness: 0.9}));
        B(g, -hw + 0.3, hw - 0.3, 191.5, 214.5, zf, zf + 2, kitchenWhite);
        barHandle(g, -hw + 12, 194, zf + 2); // calée à gauche (photo)
    } else if (mode === 'hood') {
        hood(g, hw, hd);
        B(g, -hw, hw, 168, 215, -hd, zf, MAT.white);
        B(g, -hw + 0.3, hw - 0.3, 168.5, 214.5, zf, zf + 2, kitchenWhite);
        barHandle(g, hw - 12, 171, zf + 2); // calée à droite (photo)
        return;
    } else {
        // une seule porte, poignée en bas calée à gauche (photo)
        B(g, -hw, hw, 150, 215, -hd, zf, MAT.white);
        B(g, -hw + 0.3, hw - 0.3, 151, 214, zf, zf + 2, kitchenWhite);
        barHandle(g, -hw + 12, 154, zf + 2);
    }
    // ruban LED sous les meubles hauts, côté façade, qui éclaire le plan de travail
    ledStrip(g, -hw + 1, hw - 1, 149.4, 150, -hd + 27, -hd + 30);
    stripLight(g, w - 2, 3, [0, 149, -hd + 28.5], [0, 0, -hd + 28.5], 6);
}

function counter(w, d) {
    const g = new THREE.Group();
    kitchenBase(g, w, d, undefined, true);
    wallCabinets(g, w, d, 'micro');
    socketPlate(g, 0, 105, -d / 2 + 1);
    return g;
}

// Robinet col de cygne chromé : fût vertical puis arc au-dessus de la cuve (vers +x), bec orienté vers le bas.
function swanNeck(g, x, z) {
    const pts = [new THREE.Vector3(x, 90.4, z), new THREE.Vector3(x, 100, z), new THREE.Vector3(x, 108, z)];
    for (let a = Math.PI * 5 / 6; a >= 0; a -= Math.PI / 6) pts.push(new THREE.Vector3(x + 10 + 10 * Math.cos(a), 108 + 10 * Math.sin(a), z));
    pts.push(new THREE.Vector3(x + 20, 104, z), new THREE.Vector3(x + 20, 100.5, z));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.divideScalar(100))), 48, 0.0095, 8), MAT.chrome);
    m.castShadow = true;
    g.add(m);
    Cyl(g, 1.9, 2.2, 3, x, 91.9, z, MAT.chrome);
    rod(g, [x, 96, z + 1], [x, 98.5, z + 9], 0.6, MAT.chrome); // levier
}

// Évier inox une cuve + égouttoir nervuré (côté plaques), dans le plan gris ; robinet col de cygne.
function sink(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    const inox = std(0xd0d3d6, {metalness: 1, roughness: 0.3, envMap: MAT.chrome.envMap});
    const plate = {cx: 0, cz: 1.5, w: 76, d: 54, r: 1.5};
    kitchenBase(g, w, d, plate, false, 60);
    // cuve côté angle (+x local = côté cloison), égouttoir vers les plaques
    const bowlHole = {cx: 15.5, cz: 1.5, w: 40, d: 40, r: 6};
    holedTop(g, -38.5, 38.5, plate.cz - 27.5, plate.cz + 27.5, 89.6, 90.4, bowlHole, inox);
    basin(g, bowlHole, 90, 17, inox);
    for (let i = 0; i < 11; i++) B(g, -36 + i * 2.8, -34.8 + i * 2.8, 90.4, 90.8, -22, 26, inox);
    swanNeck(g, -1, -hd + 10);
    wallCabinets(g, w, d);
    return g;
}

// Congélateur top Thomson THTTFZ5WH (L 55 x P 58 x H 85 cm, porte ouvrant à droite) :
// origine au centre de l'emprise, au sol, face avant vers +z.
function topFreezer() {
    const g = new THREE.Group(),
        fw = 55,
        hz = 29;
    B(g, -fw / 2, fw / 2, 1.5, 85, -hz, hz - 2, MAT.gloss);
    B(g, -fw / 2, fw / 2, 0, 1.5, -hz + 2, hz - 6, MAT.dark); // pieds
    B(g, -fw / 2 + 0.3, fw / 2 - 0.3, 9, 84.5, hz - 2, hz, MAT.gloss);
    B(g, -fw / 2 + 3, -fw / 2 + 5, 55, 78, hz, hz + 2.5, MAT.plastic); // poignée verticale
    B(g, -fw / 2 + 2, fw / 2 - 2, 2, 8, hz - 2, hz - 1.6, MAT.groove); // grille de ventilation
    return g;
}

// Table à induction 4 foyers encastrée dans le plan gris, au-dessus d'un four encastré 60 cm
// (façade inox, hublot vitré, bandeau de commande) et d'un tiroir.
function cooker(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    // joues latérales qui portent le plan de travail
    for (const s of [-1, 1]) B(g, s * hw - (s > 0 ? 2 : 0), s * hw + (s < 0 ? 2 : 0), 0, 87, -hd, hd - 2, MAT.white);
    B(g, -hw, hw, 85, 87, -hd, -hd + 3, MAT.white); // traverse arrière
    B(g, -hw, hw, 0, 9, -hd, hd - 6, MAT.dark); // socle
    // four encastré : caisson noir, façade inox à fleur de la joue
    const ow = w - 4,
        zf = hd - 2;
    B(g, -hw + 2, hw - 2, 28, 85, -hd + 3, zf, MAT.black);
    B(g, -ow / 2, ow / 2, 59, 84, zf, zf + 2, MAT.steel); // bandeau de commande
    B(g, -ow / 2 + 3, ow / 2 - 3, 78, 81, zf + 2, zf + 2.4, MAT.black); // afficheur
    for (const x of [-ow / 2 + 7, ow / 2 - 7]) Cyl(g, 2, 2, 1.6, x, 66, zf + 2.8, MAT.metal, true);
    B(g, -ow / 2, ow / 2, 29, 59, zf, zf + 2, MAT.steel); // porte
    B(g, -ow / 2 + 4, ow / 2 - 4, 33, 55, zf + 2, zf + 2.5, MAT.screen); // hublot
    B(g, -ow / 2 + 5, ow / 2 - 5, 56.5, 58, zf + 2.5, zf + 4.5, MAT.metal); // poignée
    // tiroir sous le four
    B(g, -hw + 0.3, hw - 0.3, 10, 28, zf, zf + 2, kitchenWhite);
    barHandle(g, 0, 22, zf + 2);
    // table vitrocéramique noire affleurante, 4 foyers
    const pw = w - 4;
    B(g, -hw, hw, 87, 90, -hd, hd + 1, worktop);
    B(g, -pw / 2, pw / 2, 90, 90.4, -hd + 5, hd - 3, MAT.black);
    const px = pw / 4,
        z1 = -hd + 5 + 13,
        z2 = hd - 3 - 17;
    for (const [x, z, r] of [[-px, z1, 7.5], [px, z1, 9], [-px, z2, 8], [px, z2, 6.5]]) Cyl(g, r, r, 0.1, x, 90.45, z, MAT.groove);
    B(g, -pw / 2 + 8, pw / 2 - 8, 90.4, 90.5, hd - 5, hd - 4.4, MAT.groove); // commandes tactiles
    wallCabinets(g, w, d, 'hood');
    return g;
}

function fridge(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 185;
    B(g, -hw, hw, 0, h, -hd, hd - 2, MAT.gloss);
    B(g, -hw + 0.5, hw - 0.5, 2, 61.5, hd - 2, hd, MAT.gloss);
    B(g, -hw + 0.5, hw - 0.5, 62.5, h - 1, hd - 2, hd, MAT.gloss);
    B(g, -hw + 0.5, hw - 0.5, 61.5, 62.5, hd - 2.2, hd - 1, MAT.dark);
    B(g, hw - 6, hw - 4, 66, 96, hd, hd + 3.5, MAT.metal);
    B(g, hw - 6, hw - 4, 30, 58, hd, hd + 3.5, MAT.metal);
    return g;
}

function toilet(w, d) {
    const g = new THREE.Group(),
        hd = d / 2;
    B(g, -18, 18, 38, 78, -hd, -hd + 17, MAT.ceramic);
    B(g, -4, 4, 78, 79, -hd + 6, -hd + 11, MAT.metal);
    Cyl(g, 18, 13, 38, 0, 19, hd - 25, MAT.ceramic).scale.z = 1.3;
    Cyl(g, 18, 18, 2.5, 0, 39.3, hd - 25, MAT.gloss).scale.z = 1.3;
    return g;
}

function bathtub(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        t = 7,
        h = 56;
    B(g, -hw, hw, 0, 14, -hd, hd, MAT.ceramic);
    B(g, -hw + t, hw - t, 14, 17, -hd + t, hd - t, MAT.gloss);
    B(g, -hw, hw, 14, h, -hd, -hd + t, MAT.ceramic);
    B(g, -hw, hw, 14, h, hd - t, hd, MAT.ceramic);
    B(g, -hw, -hw + t, 14, h, -hd + t, hd - t, MAT.ceramic);
    B(g, hw - t, hw, 14, h, -hd + t, hd - t, MAT.ceramic);
    Cyl(g, 2.5, 2.5, 0.4, hw - 18, 17.2, 0, MAT.steel);

    // colonne de douche noire mat, fixée sur le mur d'extrémité (+x, mur de la chambre)
    const blk = MAT.matteBlack,
        wx = hw + 3; // face du mur derrière l'extrémité de la baignoire
    B(g, wx - 2.5, wx, 100, 206, -1.2, 1.2, blk);
    B(g, wx - 30, wx, 204, 206, -1, 1, blk);
    Cyl(g, 12, 12, 1.5, wx - 30, 202.5, 0, blk);
    Cyl(g, 2.6, 2.6, 30, wx - 2, 100, 0, blk, true);
    Cyl(g, 3.2, 3.2, 3, wx - 2, 100, -15, blk, true);
    Cyl(g, 3.2, 3.2, 3, wx - 2, 100, 15, blk, true);
    Cyl(g, 1.2, 1.4, 18, wx - 4, 150, 2, blk);
    Cyl(g, 4, 2, 5, wx - 4, 161, 2, blk);
    B(g, wx - 3, wx, 162, 166, 0, 4, blk);

    // pare-baignoire verrière : cadre noir 85 x 140 cm sur le rebord avant, côté mur (+x)
    const s1 = hw,
        s0 = hw - 85,
        zs = hd - 3.5,
        y0 = h,
        y1 = h + 140,
        f = 2.2;
    const frame = (x1, x2, ya, yb) => B(g, x1, x2, ya, yb, zs - 1, zs + 1, blk);
    frame(s0, s0 + f, y0, y1);
    frame(s1 - f, s1, y0, y1);
    frame(s0, s1, y1 - f, y1);
    frame(s0, s1, y0, y0 + f);
    const mid = s0 + 85 * 0.55;
    frame(mid - f / 2, mid + f / 2, y0, y1);
    B(g, s0 + f, s1 - f, y0 + f, y1 - f, zs - 0.4, zs + 0.4, MAT.glass);
    // porte-serviette côté extérieur
    B(g, s0 + 2, mid - 2, y0 + 80, y0 + 82.5, zs + 5, zs + 7.5, blk);
    for (const x of [s0 + 3, mid - 3]) B(g, x - 1, x + 1, y0 + 80, y0 + 82.5, zs + 1, zs + 5, blk);
    return g;
}

function plant(w, d) {
    const g = new THREE.Group(),
        rr = Math.min(w, d) / 2;
    Cyl(g, rr * 0.6, rr * 0.45, 32, 0, 16, 0, MAT.pot);
    Cyl(g, rr * 0.55, rr * 0.55, 1, 0, 31.5, 0, MAT.dark);
    const f1 = new THREE.Mesh(new THREE.IcosahedronGeometry((rr * 0.95) / 100, 1), MAT.leaf);
    f1.position.y = (32 + rr * 1.1) / 100;
    f1.scale.y = 1.4;
    const f2 = new THREE.Mesh(new THREE.IcosahedronGeometry((rr * 0.6) / 100, 1), MAT.leaf2);
    f2.position.set(rr * 0.003, (32 + rr * 2.1) / 100, -rr * 0.002);
    for (const f of [f1, f2]) {
        f.castShadow = f.receiveShadow = true;
        g.add(f);
    }
    return g;
}

// ---------- Meubles relevés sur les photos ----------

function poster(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    B(g, -hw, hw, 125, 225, -hd, hd, MAT.black);
    B(g, -hw + 4, hw - 4, 135, 215, hd - 0.4, hd + 0.2, MAT.fabric);
    B(g, -6, 6, 150, 200, hd, hd + 0.4, MAT.linen);
    return g;
}

// Lit 160 x 200 : pieds métal et sommier tapissier sombre, linge « Bed Linen » de niteris (Sketchfab, CC BY 4.0) :
// matelas, couette matelassée, plaid replié au pied, oreillers rectangulaires. Le cadre et la tête de lit du modèle
// sont retirés à la préparation du fichier (tête de lit en noyer à part) ; le matelas est calé sur w x d et posé
// sur le sommier. Les plis sont dans la géométrie (Marvelous Designer) ; teinte gaze beige.
let bedLinen = null;
function linenBed(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) B(g, sx * (hw - 6) - 2, sx * (hw - 6) + 2, 0, 10, sz * (hd - 6) - 2, sz * (hd - 6) + 2, MAT.metal);
    RB(g, -hw, hw, 10, 32, -hd, hd, 2, MAT.dark); // sommier tapissier
    if (!bedLinen) bedLinen = std(0xd8cfbf, {roughness: 0.95, side: THREE.DoubleSide});
    const linen = gltfModel('/models/bed-linen.glb', w, d, {
        backNode: 'Object_11', // oreillers
        fitNode: 'Object_10', // matelas
        dress(m) {
            m.material = bedLinen;
        },
    });
    linen.position.y = 0.31;
    g.add(linen);
    return g;
}

// Tête de lit-tablette en noyer : caisson fermé à façade rainurée, dessus large pour poser
// livres, verre d'eau, vase…
function walnutHeadboard(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 100,
        wood = walnutWood();
    B(g, -hw, hw, 0, h - 3, -hd, -hd + 1.5, wood); // dos
    for (const x of [-hw, hw - 1.8]) B(g, x, x + 1.8, 0, h - 3, -hd, hd, wood); // joues
    B(g, -hw + 1.8, hw - 1.8, 1, h - 3, hd - 1.8, hd, wood); // façade
    for (let x = -hw + 12; x < hw - 6; x += 12) B(g, x - 0.3, x + 0.3, 1, h - 3, hd, hd + 0.2, MAT.dark); // rainures
    B(g, -hw - 1, hw + 1, h - 3, h, -hd, hd + 1.5, wood); // tablette, légèrement débordante
    // quelques objets posés
    const rnd = seeded(5);
    let y = h;
    for (const [bw, bh] of [[24, 3], [21, 2.5], [19, 3.5]]) {
        B(g, -hw + 12, -hw + 12 + bw, y, y + bh, -hd + 2, -hd + 2 + 15, std([0x2f3e5c, 0xe8e0cf, 0xb5563a][Math.floor(rnd() * 3)], {roughness: 0.8}));
        y += bh;
    }
    Cyl(g, 4.5, 3.5, 18, hw - 18, h + 9, 0, stoneware('beige'));
    Cyl(g, 3.2, 2.8, 9, hw - 34, h + 4.5, 2, MAT.glass);
    return g;
}

// Armoire blanche à façade quadrillée (portes sans poignées, rainures grises).
function wardrobeGrid(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 200;
    B(g, -hw, hw, 0, h, -hd, hd - 1, MAT.plastic);
    B(g, -hw + 1, hw - 1, 2, h - 1, hd - 1, hd, MAT.plastic);
    const line = (x1, x2, y1, y2) => B(g, x1, x2, y1, y2, hd, hd + 0.3, MAT.groove);
    line(-0.4, 0.4, 2, h - 1);
    for (const y of [40, 70, 100, 140]) line(-hw + 1, 0, y - 0.4, y + 0.4);
    line(-hw / 2 - 0.4, -hw / 2 + 0.4, 40, 100);
    line(0, hw - 1, 40 - 0.4, 40 + 0.4);
    B(g, -hw + 8, hw - 20, h, h + 25, -hd + 8, hd - 8, MAT.cardboard);
    return g;
}

// Meuble vasque long avec lave-linge sous le plan (côté -x) et grand miroir.
function vanityWasher(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        top = 88,
        ww = 60;
    const cx = (-hw + 1 + ww - 2 + hw) / 2;
    const hole = {cx, cz: 3, w: 40, d: d - 20, r: 9};
    holedTop(g, -hw, hw, -hd, hd, top - 4, top, hole, MAT.gloss);
    basin(g, hole, top, 14, MAT.ceramic);
    // lave-linge
    const x0 = -hw + 1,
        x1 = x0 + ww - 2;
    B(g, x0, x1, 0, 84, -hd + 2, hd - 4, MAT.gloss);
    Cyl(g, 15, 15, 3, (x0 + x1) / 2, 42, hd - 2.5, MAT.steel, true);
    Cyl(g, 11, 11, 3.4, (x0 + x1) / 2, 42, hd - 2.2, MAT.black, true);
    B(g, x0 + 2, x1 - 2, 74, 82, hd - 4, hd - 3.6, MAT.front);
    // caisson à tiroirs suspendu
    B(g, x1 + 1, hw, 30, top - 4, -hd, hd - 1, MAT.gloss);
    for (const y of [32, 50, 68]) B(g, x1 + 1.5, hw - 0.5, y, y + 16.5, hd - 1, hd, MAT.plastic);
    // mitigeur
    Cyl(g, 1.3, 1.3, 16, cx, top + 8, -hd + 6, MAT.metal);
    B(g, cx - 1, cx + 1, top + 14, top + 16, -hd + 6, -hd + 15, MAT.metal);
    // miroir
    B(g, -hw + 2, hw - 2, 105, 185, -hd, -hd + 1, MAT.mirror);
    // ruban LED tout autour du miroir (rétroéclairage en bordure)
    const zl = -hd + 0.2,
        zl2 = -hd + 1.4;
    ledStrip(g, -hw + 1, hw - 1, 185, 186.2, zl, zl2);
    ledStrip(g, -hw + 1, hw - 1, 103.8, 105, zl, zl2);
    ledStrip(g, -hw + 0.8, -hw + 2, 105, 185, zl, zl2);
    ledStrip(g, hw - 2, hw - 0.8, 105, 185, zl, zl2);
    stripLight(g, w - 4, 80, [0, 145, -hd + 3], [0, 145, hd + 50], 1.6); // éclairage du visage / plan vasque
    return g;
}

// ---------- Modèles 3D externes ----------

const gltfLoader = new GLTFLoader();

// Charge un .glb dans un groupe, le tourne pour que l'élément `backNode` soit à l'arrière (-z),
// puis le met exactement aux dimensions w x d (cm) au sol. `dress(mesh)` adapte les matériaux.
// `drop` : nœuds retirés après le calcul de l'orientation ; `fitNode` : nœud dont l'emprise est calée sur w x d
// et dont le bas est posé à y = 0 (par défaut tout le modèle).
function gltfModel(url, w, d, {backNode, dress, drop = [], fitNode}) {
    const g = new THREE.Group();
    gltfLoader.load(url, (gltf) => {
        const inner = gltf.scene;
        inner.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(inner);
        const center = box.getCenter(new THREE.Vector3());
        const back = new THREE.Box3().setFromObject(inner.getObjectByName(backNode)).getCenter(new THREE.Vector3()).sub(center);
        const wrap = new THREE.Group();
        wrap.add(inner);
        let best = 0,
            bestZ = Infinity;
        for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
            const z = -back.x * Math.sin(a) + back.z * Math.cos(a);
            if (z < bestZ) [best, bestZ] = [a, z];
        }
        wrap.rotation.y = best;
        for (const name of drop) {
            const o = inner.getObjectByName(name);
            o?.parent.remove(o);
        }
        wrap.updateMatrixWorld(true);
        const b2 = new THREE.Box3().setFromObject(fitNode ? inner.getObjectByName(fitNode) : wrap);
        const size = b2.getSize(new THREE.Vector3());
        const sx = w / 100 / size.x,
            sz = d / 100 / size.z;
        const outer = new THREE.Group();
        outer.add(wrap);
        outer.scale.set(sx, (sx + sz) / 2, sz);
        const c = b2.getCenter(new THREE.Vector3());
        wrap.position.set(-c.x, -b2.min.y, -c.z);
        inner.traverse((m) => {
            if (!m.isMesh) return;
            m.castShadow = m.receiveShadow = true;
            dress?.(m);
        });
        g.add(outer);
        g.userData.onLoad?.();
    });
    return g;
}

// Canapé OMHU Teddy (modèle officiel), velours côtelé et arceaux chromés.
// Coloris changé via `userData.setColor` (appliqué dès que le modèle est chargé).
let teddyFabric = null;
function teddy(w, d) {
    let color = 0xa0503a;
    const g = gltfModel('/models/teddy.glb', w, d, {
        backNode: 'Handle_Back_Mesh',
        dress(m) {
            if (m.material.name === 'Metal_Material' || m.material.name === 'Paint_Material') {
                m.material = MAT.chrome;
                return;
            }
            if (m.material.name === 'Fabric_Material' && !teddyFabric) {
                teddyFabric = m.material.clone();
                teddyFabric.color.set(color);
                teddyFabric.emissive.set(0x000000);
                teddyFabric.emissiveMap = null;
                teddyFabric.roughness = 1;
                teddyFabric.metalness = 0;
                teddyFabric.metalnessMap = teddyFabric.roughnessMap = null;
            }
            // tissu, coussin « zèbre » du configurateur et dessous : même velours
            if (!teddyFabric) teddyFabric = new THREE.MeshStandardMaterial({color, roughness: 1});
            m.material = teddyFabric;
        },
    });
    g.userData.setColor = (c) => {
        color = c;
        teddyFabric?.color.set(c);
    };
    return g;
}

// ---------- Bar en contreplaqué ----------

// Placage bouleau (fil horizontal, veinage doux, quelques « yeux ») et chant de contreplaqué
// (plis alternés clairs / foncés) pour les tranches visibles.
let plyMats = null;
function plywood() {
    if (plyMats) return plyMats;
    const S = 1024,
        SIZE = 1.2; // la texture couvre 1,2 x 1,2 m
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    let seed = 41;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = 'hsl(36, 40%, 77%)';
    g.fillRect(0, 0, S, S);
    // bandes de teinte (lés de placage)
    for (let y = 0; y < S; y += 60 + r() * 120) {
        g.fillStyle = `hsla(${32 + r() * 8}, 40%, ${70 + r() * 10}%, 0.35)`;
        g.fillRect(0, y, S, 40 + r() * 100);
    }
    // veinage : longues lignes ondulées dans le sens du fil
    for (let i = 0; i < 420; i++) {
        const y = r() * S,
            amp = 1 + r() * 4,
            ph = r() * 6;
        g.strokeStyle = `hsla(30, 35%, ${48 + r() * 18}%, ${0.08 + r() * 0.14})`;
        g.lineWidth = 0.6 + r() * 1.4;
        g.beginPath();
        for (let x = -10; x <= S + 10; x += 16) g.lineTo(x, y + Math.sin(x / (60 + amp * 20) + ph) * amp);
        g.stroke();
    }
    // petits nœuds typiques du bouleau
    for (let i = 0; i < 14; i++) {
        const x = r() * S,
            y = r() * S;
        g.fillStyle = 'rgba(110, 75, 45, 0.35)';
        g.beginPath();
        g.ellipse(x, y, 3 + r() * 4, 1.5 + r() * 1.5, 0, 0, Math.PI * 2);
        g.fill();
    }
    const veneerMap = new THREE.CanvasTexture(c);
    veneerMap.colorSpace = THREE.SRGBColorSpace;
    veneerMap.wrapS = veneerMap.wrapT = THREE.RepeatWrapping;
    veneerMap.repeat.set(1 / SIZE, 1 / SIZE);
    veneerMap.anisotropy = 8;

    // chant : 9 plis sur 18 mm, motif répété verticalement
    const e = document.createElement('canvas');
    e.width = 64;
    e.height = 256;
    const eg = e.getContext('2d');
    const plies = 9;
    for (let i = 0; i < plies; i++) {
        eg.fillStyle = i % 2 ? 'hsl(34, 38%, 62%)' : 'hsl(38, 42%, 82%)';
        eg.fillRect(0, (i * 256) / plies, 64, 256 / plies);
        eg.fillStyle = 'rgba(80, 55, 30, 0.35)';
        eg.fillRect(0, ((i + 1) * 256) / plies - 1.5, 64, 1.5);
    }
    const edgeMap = new THREE.CanvasTexture(e);
    edgeMap.colorSpace = THREE.SRGBColorSpace;

    plyMats = {
        veneer: new THREE.MeshStandardMaterial({map: veneerMap, roughness: 0.55}),
        edge: new THREE.MeshStandardMaterial({map: edgeMap, roughness: 0.7}),
    };
    return plyMats;
}

// Noyer : fil horizontal marqué, tons brun chaud.
let walnutMat = null;
function walnutWood() {
    if (walnutMat) return walnutMat;
    const S = 1024,
        SIZE = 1.2;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    let seed = 77;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = 'hsl(24, 38%, 28%)';
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < S; y += 40 + r() * 100) {
        g.fillStyle = `hsla(${20 + r() * 10}, 40%, ${20 + r() * 14}%, 0.4)`;
        g.fillRect(0, y, S, 30 + r() * 90);
    }
    for (let i = 0; i < 520; i++) {
        const y = r() * S,
            amp = 1 + r() * 5,
            ph = r() * 6;
        g.strokeStyle = `hsla(22, 40%, ${12 + r() * 22}%, ${0.15 + r() * 0.3})`;
        g.lineWidth = 0.6 + r() * 1.8;
        g.beginPath();
        for (let x = -10; x <= S + 10; x += 16) g.lineTo(x, y + Math.sin(x / (50 + amp * 20) + ph) * amp);
        g.stroke();
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(1 / SIZE, 1 / SIZE);
    map.anisotropy = 8;
    walnutMat = new THREE.MeshStandardMaterial({map, roughness: 0.5});
    return walnutMat;
}

// Bois teinté noir (frêne) : fond presque noir, fil encore lisible en reflets légèrement plus clairs.
let blackWoodMat = null;
function blackWood() {
    if (blackWoodMat) return blackWoodMat;
    const S = 512;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    let seed = 131;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = 'hsl(25, 8%, 9%)';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 300; i++) {
        const y = r() * S,
            amp = 1 + r() * 4,
            ph = r() * 6;
        g.strokeStyle = `hsla(25, 8%, ${14 + r() * 12}%, ${0.15 + r() * 0.3})`;
        g.lineWidth = 0.6 + r() * 1.6;
        g.beginPath();
        for (let x = -10; x <= S + 10; x += 16) g.lineTo(x, y + Math.sin(x / (50 + amp * 20) + ph) * amp);
        g.stroke();
    }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
    blackWoodMat = new THREE.MeshStandardMaterial({map, roughness: 0.45});
    return blackWoodMat;
}

// Contour (en m) arrondi seulement côté -x (le côté +x vient contre le mur).
// `cavity` = {depth, endLeft, endRight} : niche ouverte côté +y du contour (= arrière -z du meuble).
function barShape(w, d, rad, cavity) {
    const s = new THREE.Shape(),
        x0 = -w / 2,
        x1 = w / 2,
        y0 = -d / 2,
        y1 = d / 2;
    s.moveTo(x0 + rad, y0);
    s.lineTo(x1, y0);
    s.lineTo(x1, y1);
    if (cavity) {
        const cy = y1 - cavity.depth;
        s.lineTo(x1 - cavity.endRight, y1);
        s.lineTo(x1 - cavity.endRight, cy);
        s.lineTo(x0 + cavity.endLeft, cy);
        s.lineTo(x0 + cavity.endLeft, y1);
    }
    s.lineTo(x0 + rad, y1);
    s.quadraticCurveTo(x0, y1, x0, y1 - rad);
    s.lineTo(x0, y0 + rad);
    s.quadraticCurveTo(x0, y0, x0 + rad, y0);
    return s;
}

// Extrude un contour vertical entre y0 et y1 (cm).
function prism(g, shape, y0, y1, mat) {
    const geo = new THREE.ExtrudeGeometry(shape, {depth: (y1 - y0) / 100, bevelEnabled: false, curveSegments: 10});
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.y = y0 / 100;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// ---------- Support TV à roulettes + TV 55" + Switch ----------

// Support TV Duiliuu à roulettes (Amazon B0D2MCVY3W), cotes de la fiche : base 89 x 69,5 cm, hauteur
// réglable 105,5 -> 129,5 cm (modélisé en position haute), cadre VESA de 91 cm de large. De profil :
// montant vertical sous le cadre, qui se plie à ~80 cm et descend en pente vers les roulettes avant ;
// jambe de force arrière entre l'angle de la base et le montant. Deux étagères en bois sombre.
// TV 55" (dalle 122,8 x 71,4 cm) vissée devant le cadre, centrée sur le support.
const tvGlowMat = std(0xffcf8a, {roughness: 0.5, emissive: 0xffb45a, emissiveIntensity: 0.05});
tvGlowMat.userData.night = 2.5;

// Manette Switch Pro : corps + deux poignées, sticks et boutons ; posée à plat, sticks vers +z (y = dessus du support)
function proController(g, x, y, z, rot, color = 0x222326) {
    const c = new THREE.Group();
    const body = std(color, {roughness: 0.5});
    B(c, -5.5, 5.5, 0, 2.8, -3.2, 3.2, body);
    for (const s of [-1, 1]) {
        const grip = B(c, -2, 2, 0, 2.6, -1, 8, body);
        grip.position.x = (s * 6.2) / 100;
        grip.position.z = 0.006;
        grip.rotation.y = s * 0.28;
    }
    for (const [sx, sz] of [[-5.2, -0.8], [2.6, 2.4]]) Cyl(c, 1.2, 1.4, 1, sx, 3.2, sz, MAT.matteBlack);
    for (const [bx, bz] of [[5, -2.2], [6.4, -0.6], [3.6, -0.6], [5, 1]]) Cyl(c, 0.45, 0.45, 0.4, bx, 3, bz, MAT.white);
    c.position.set(x / 100, y / 100, z / 100);
    c.rotation.y = rot;
    g.add(c);
}

// Tube cintré passant par les points `pts` (cm), coins arrondis de rayon `rad`.
function bentTube(g, pts, r, rad, mat) {
    const v = pts.map((p) => new THREE.Vector3(...p).divideScalar(100));
    const path = new THREE.CurvePath();
    let from = v[0];
    for (let i = 1; i < v.length - 1; i++) {
        const k = Math.min(rad / 100, v[i].distanceTo(v[i - 1]) / 2, v[i].distanceTo(v[i + 1]) / 2);
        const a = v[i].clone().addScaledVector(v[i - 1].clone().sub(v[i]).normalize(), k);
        const b = v[i].clone().addScaledVector(v[i + 1].clone().sub(v[i]).normalize(), k);
        path.add(new THREE.LineCurve3(from, a));
        path.add(new THREE.QuadraticBezierCurve3(a, v[i], b));
        from = b;
    }
    path.add(new THREE.LineCurve3(from, v[v.length - 1]));
    const m = new THREE.Mesh(new THREE.TubeGeometry(path, 24 * v.length, r / 100, 12), mat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// Support TV à roulettes CNTSLNB (86 x 50,5 x 110-126,5, réglé en position haute) : cadre en
// tube inox poli Ø 2,2, chaque colonne se dédoublant en Y vers une roulette avant et une arrière,
// plateau en bois 80 x 24 à rebords de 10 cm (dessus à 43,4 cm), crochets VESA de 42,9 cm.
// Porte la TV 55", la Switch sur son stand et deux manettes Pro posées sur le plateau.
function tvStandEasel(w, d) {
    const g = new THREE.Group(),
        steel = MAT.chrome,
        R = 1.1,
        yTop = 126.5, // traverse haute
        yNode = 30, // départ des jambes
        ux = 37.5, // axe des colonnes
        xb = w / 2 - 2, // roulettes légèrement écartées vers l'extérieur
        zc0 = d / 2 - 2.5, // roulettes avant/arrière
        sy = 43.4, // dessus du plateau
        TW = 122.8,
        TH = 71.4,
        tvY = yTop - 19 - TH / 2, // TV centrée sur les crochets
        zc = 6.1; // milieu de la dalle, devant les crochets
    bentTube(g, [[-ux, yNode, 0], [-ux, yTop, 0], [ux, yTop, 0], [ux, yNode, 0]], R, 6, steel);
    rod(g, [-ux, yTop - 12, 0], [ux, yTop - 12, 0], R, steel); // seconde traverse
    for (const sx of [-1, 1]) {
        bentTube(g, [[sx * xb, 8, zc0], [sx * xb, 13, zc0], [sx * ux, yNode + 2, 0], [sx * xb, 13, -zc0], [sx * xb, 8, -zc0]], R, 4, steel);
        for (const z of [zc0, -zc0]) {
            const x = sx * xb;
            B(g, x - 1.8, x + 1.8, 7.2, 8, z - 1.8, z + 1.8, steel); // platine
            B(g, x - 1.2, x + 1.2, 4, 7.2, z - 0.6, z + 1.4, MAT.matteBlack); // chape pivotante
            Cyl(g, 2.8, 2.8, 2, x, 2.8, z + 1.2, std(0xb9bcbf, {roughness: 0.3, transparent: true, opacity: 0.85}), true).rotation.z = Math.PI / 2;
            B(g, x - 0.8, x + 0.8, 5.5, 6.2, z + 1.4, z + 3.6, MAT.matteBlack); // frein
        }
    }
    // plateau bois : fond, rebord arrière percé (passe-câbles) et joues latérales
    B(g, -40, 40, sy - 2, sy, -12, 12, MAT.walnut);
    B(g, -40, 40, sy, sy + 10, -12, -10.5, MAT.walnut);
    for (const sx of [-1, 1]) B(g, sx * 38.6, sx * 40, sy, sy + 10, -10.5, 12, MAT.walnut);
    Cyl(g, 1.8, 1.8, 1.6, -30, sy + 6, -11.25, MAT.dark, true);
    // crochets VESA devant la traverse, TV devant les crochets
    for (const x of [-20, 20]) B(g, x - 1.6, x + 1.6, yTop - 38.9, yTop + 4, R, R + 1.6, MAT.matteBlack);
    B(g, -TW / 2, TW / 2, tvY, tvY + TH, zc - 1.2, zc + 1.2, MAT.dark); // dalle
    B(g, -TW / 2 + 20, TW / 2 - 20, tvY + 10, tvY + TH - 10, R + 1.6, zc - 1.2, MAT.dark); // dos
    B(g, -TW / 2 + 0.6, TW / 2 - 0.6, tvY + 2, tvY + TH - 0.6, zc + 1.2, zc + 1.4, MAT.screen); // écran
    B(g, -9, 9, tvY - 0.8, tvY + 1.6, zc + 0.6, zc + 1.6, MAT.steel);
    const glow = B(g, -TW / 2 + 10, TW / 2 - 10, tvY - 1.2, tvY - 0.4, zc - 1, zc + 1, tvGlowMat);
    glow.castShadow = false;
    // Switch sur un stand noir : dock noir, console insérée, Joy-Con néon
    const sz = -5,
        sx0 = -10;
    const black = std(0x1a1b1d, {roughness: 0.4});
    B(g, sx0 - 10, sx0 + 10, sy, sy + 0.8, sz - 4, sz + 4, black); // socle du stand
    B(g, sx0 - 9.8, sx0 + 9.8, sy + 0.8, sy + 11, sz - 3, sz - 1.4, black); // dossier
    B(g, sx0 - 9.8, sx0 + 9.8, sy + 0.8, sy + 2.2, sz - 1.4, sz + 3.5, black); // lèvre avant
    B(g, sx0 - 9.5, sx0 + 9.5, sy + 2.2, sy + 10.6, sz - 1.4, sz - 0.2, MAT.dark); // console
    B(g, sx0 - 8.1, sx0 + 8.1, sy + 2.8, sy + 10, sz - 0.2, sz - 0.05, MAT.screen); // écran
    B(g, sx0 - 10.4, sx0 - 8.1, sy + 2.1, sy + 10.7, sz - 1.5, sz - 0.12, std(0xe4002b, {roughness: 0.4})); // Joy-Con gauche
    B(g, sx0 + 8.1, sx0 + 10.4, sy + 2.1, sy + 10.7, sz - 1.5, sz - 0.12, std(0x00a0e6, {roughness: 0.4})); // Joy-Con droit
    // deux manettes Pro à côté
    proController(g, 11, sy, -2, 0.2);
    proController(g, 26, sy, -2, -0.2, 0xe9e9e6);
    return g;
}

// ---------- Vasques creusées ----------

const rrect = (P, cx, cy, w, h, r) => {
    const p = new P(),
        x = cx - w / 2,
        y = cy - h / 2;
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r);
    p.quadraticCurveTo(x, y, x + r, y);
    return p;
};
const cm = (v) => v / 100;

// Plan percé : rectangle [x1, x2] x [z1, z2] (cm) d'épaisseur y0 -> y1, trou arrondi `hole`.
function holedTop(g, x1, x2, z1, z2, y0, y1, hole, mat) {
    // contour dans le repère de la forme : sy = -z
    const s = rrect(THREE.Shape, cm((x1 + x2) / 2), cm(-(z1 + z2) / 2), cm(x2 - x1), cm(z2 - z1), 0);
    s.holes.push(rrect(THREE.Path, cm(hole.cx), cm(-hole.cz), cm(hole.w), cm(hole.d), cm(hole.r)));
    return prism(g, s, y0, y1, mat);
}

// Cuve sous le trou : parois de 1,2 cm, fond et bonde.
function basin(g, hole, yTop, depth, mat) {
    const t = 1.2;
    // cuve légèrement plus étroite que le trou : ses parois ne sont pas coplanaires avec celles du plan (z-fighting)
    const e = 0.15;
    const inner = (K) => rrect(K, cm(hole.cx), cm(-hole.cz), cm(hole.w - 2 * e), cm(hole.d - 2 * e), cm(hole.r - e));
    const ring = rrect(THREE.Shape, cm(hole.cx), cm(-hole.cz), cm(hole.w + 2 * t), cm(hole.d + 2 * t), cm(hole.r + t));
    ring.holes.push(inner(THREE.Path));
    prism(g, ring, yTop - depth, yTop - 0.05, mat);
    prism(g, inner(THREE.Shape), yTop - depth - t, yTop - depth, mat);
    Cyl(g, 2.2, 2.2, 0.3, hole.cx, yTop - depth + 0.15, hole.cz, MAT.metal);
    Cyl(g, 1.2, 1.2, 0.4, hole.cx, yTop - depth + 0.25, hole.cz, MAT.dark);
}

// ---------- Monstera ----------

// Feuille de monstera : cœur pointu percé de fenêtres allongées, creusée et retombante.
// Repère local : base en (0, 0), pointe en (0, L) sur l'axe y, face vers +z.
function monsteraLeaf(L, W, rnd) {
    const half = [
        [0, 0.1],
        [0.17, 0],
        [0.35, 0.05],
        [0.47, 0.2],
        [0.5, 0.4],
        [0.47, 0.6],
        [0.37, 0.79],
        [0.21, 0.92],
        [0, 1],
    ];
    const s = new THREE.Shape();
    const pts = [...half.map(([x, y]) => [x, y]), ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    pts.forEach(([x, y], i) => (i ? s.lineTo(x * W, y * L) : s.moveTo(x * W, y * L)));
    // fenêtres : fentes partant près de la nervure vers le bord, de chaque côté
    const n = 3 + Math.floor(rnd() * 2);
    for (const side of [-1, 1])
        for (let i = 0; i < n; i++) {
            const y0 = 0.2 + (i * 0.6) / n + rnd() * 0.04;
            const x0 = 0.07 + rnd() * 0.04,
                x1 = 0.36 + rnd() * 0.07;
            const y1 = y0 + 0.08 + rnd() * 0.05,
                hw = 0.018 + rnd() * 0.01;
            const h = new THREE.Path();
            h.moveTo(side * x0 * W, (y0 - hw) * L);
            h.lineTo(side * x1 * W, (y1 - hw) * L);
            h.lineTo(side * (x1 + 0.02) * W, y1 * L);
            h.lineTo(side * x1 * W, (y1 + hw) * L);
            h.lineTo(side * x0 * W, (y0 + hw) * L);
            if (side > 0) h.closePath();
            s.holes.push(side > 0 ? h : new THREE.Path(h.getPoints().reverse()));
        }
    const geo = new THREE.ShapeGeometry(s, 6);
    // courbure : creusée de part et d'autre de la nervure + pointe qui retombe
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / W,
            y = p.getY(i) / L;
        p.setZ(i, (x * x * 0.35 * W - y * y * 0.28 * L) * 0.6);
    }
    geo.computeVertexNormals();
    return geo;
}

function monstera(w, d) {
    const g = new THREE.Group();
    let seed = 2024;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const terracotta = std(0xc4552b, {roughness: 0.55});
    const leafMat = new THREE.MeshStandardMaterial({color: 0x245f29, roughness: 0.55, side: THREE.DoubleSide});
    const stemMat = std(0x6f9a3e, {roughness: 0.6});
    const potH = 30;
    Cyl(g, 16, 12, potH, 0, potH / 2, 0, terracotta);
    Cyl(g, 16.6, 16.6, 2, 0, potH - 1, 0, terracotta);
    Cyl(g, 15.2, 15.2, 1, 0, potH - 2, 0, std(0x3a2a1e, {roughness: 1}));

    const up = new THREE.Vector3(0, 1, 0);
    const count = 17;
    for (let i = 0; i < count; i++) {
        const phi = i * 2.39996 + rnd() * 0.4; // angle d'or : feuilles bien réparties
        const young = i >= count - 3;
        const h = young ? 45 + rnd() * 20 : 50 + rnd() * 55;
        const r = young ? 6 + rnd() * 8 : 12 + rnd() * 22;
        const base = new THREE.Vector3((Math.cos(phi) * 3) / 100, (potH - 2) / 100, (Math.sin(phi) * 3) / 100);
        const end = new THREE.Vector3((Math.cos(phi) * r) / 100, (potH + h) / 100, (Math.sin(phi) * r) / 100);
        const mid = new THREE.Vector3((Math.cos(phi) * r * 0.35) / 100, (potH + h * 0.65) / 100, (Math.sin(phi) * r * 0.35) / 100);
        const stem = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([base, mid, end]), 12, 0.0075, 6), stemMat);
        stem.castShadow = true;
        g.add(stem);

        const L = young ? 20 + rnd() * 8 : 36 + rnd() * 18;
        const leaf = new THREE.Mesh(monsteraLeaf(L / 100, (L * (0.85 + rnd() * 0.1)) / 100, rnd), leafMat);
        // orientation : la feuille part vers l'extérieur, légèrement inclinée vers le bas, face au ciel
        const tilt = young ? -0.3 + rnd() * 0.3 : 0.1 + rnd() * 0.45;
        const dir = new THREE.Vector3(Math.cos(phi) * Math.cos(tilt), -Math.sin(tilt), Math.sin(phi) * Math.cos(tilt)).normalize();
        const xAxis = new THREE.Vector3().crossVectors(up, dir).normalize();
        const zAxis = new THREE.Vector3().crossVectors(xAxis, dir).normalize();
        if (zAxis.y < 0) zAxis.negate(), xAxis.negate();
        leaf.matrixAutoUpdate = false;
        leaf.matrix.makeBasis(xAxis, dir, zAxis).setPosition(end);
        leaf.castShadow = leaf.receiveShadow = true;
        g.add(leaf);
        // nervure centrale plus claire
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.004, (L * 0.9) / 100, 0.003), stemMat);
        rib.position.set(0, (L * 0.45) / 100, 0.002);
        leaf.add(rib);
    }
    // taille proportionnelle à l'emprise (70 cm = grande plante)
    g.scale.setScalar(Math.min(w, d) / 70);
    return g;
}

// ---------- Chaises empilées GOPLUS ----------

// Tube lissé passant par des points (cm).
function tubePath(g, pts, r, mat) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x / 100, y / 100, z / 100)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, r / 100, 8), mat);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// Chaise Tolix (51 x 44 x 85) : assise bois, jupe en tôle à arches, pieds évasés,
// dossier en arceau avec un panneau central embouti.
// Repère local : centre de l'emprise au sol, face avant vers +z.
function goplusChair(metal, wood, inset) {
    const g = new THREE.Group();
    // jupe sous l'assise (quatre côtés) et arches entre les pieds
    B(g, -20, 20, 37, 43, 18.5, 19.5, metal);
    B(g, -20, 20, 37, 43, -19.5, -18.5, metal);
    B(g, -20, -19, 37, 43, -19.5, 19.5, metal);
    B(g, 19, 20, 37, 43, -19.5, 19.5, metal);
    const arch = (pt) => tubePath(g, [[-1, 0], [-0.6, 0.62], [0, 0.78], [0.6, 0.62], [1, 0]].map(([u, v]) => pt(u * 19, 23 + v * 14)), 0.8, metal);
    arch((u, y) => [u, y, 19.5]);
    arch((u, y) => [u, y, -19.5]);
    arch((u, y) => [-19.5, y, u]);
    arch((u, y) => [19.5, y, u]);
    // pieds évasés, légèrement arqués
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
            tubePath(g, [[sx * 18, 40, sz * 18], [sx * 19.5, 22, sz * 19.5], [sx * 21.5, 4, sz * 21.5], [sx * 22, 0, sz * 22]], 1.5, metal);
            Cyl(g, 1.7, 1.5, 1.2, sx * 22, 0.6, sz * 22, MAT.matteBlack);
        }
    // assise bois à bords arrondis, posée dans la jupe
    RB(g, -20.5, 20.5, 43, 46, -20.5, 20.5, 1.2, wood);
    // dossier : arceau qui part des pieds arrière et se referme en haut
    tubePath(g, [[-18, 43, -18], [-21, 58, -21.5], [-22, 72, -25], [-17, 83, -28], [0, 85.5, -29], [17, 83, -28], [22, 72, -25], [21, 58, -21.5], [18, 43, -18]], 0.9, metal);
    // panneau central (légèrement incliné vers l'arrière) et son embouti en trapèze
    const panel = new THREE.Group();
    panel.position.set(0, 68 / 100, -25.5 / 100);
    panel.rotation.x = -0.2;
    B(panel, -8.5, 8.5, -17, 17, -0.4, 0.4, metal);
    B(panel, -5, 5, -12, 12, 0.4, 0.8, inset);
    g.add(panel);
    return g;
}

// Lot de 4 chaises GOPLUS empilées (chacune relevée de 11 cm et avancée de 2 cm), avec la Monstera
// posée sur l'assise de la chaise du dessus.
function stackedChairs(w, d) {
    const g = new THREE.Group();
    const metal = std(0x4d4a46, {metalness: 0.75, roughness: 0.42, envMap: MAT.chrome.envMap});
    const inset = std(0x5b5853, {metalness: 0.7, roughness: 0.5, envMap: MAT.chrome.envMap});
    const wood = std(0x5b3c27, {roughness: 0.7});
    let top;
    for (let k = 0; k < 4; k++) {
        const c = goplusChair(metal, wood, inset);
        c.position.set(0, (k * 11) / 100, (d / 2 - 28 + k * 2) / 100);
        g.add(c);
        top = c.position;
    }
    const plant = monstera(40, 40);
    plant.position.set(top.x, top.y + 0.46, top.z);
    g.add(plant);
    return g;
}

// ---------- Onewheel sur son support ----------

// Onewheel rangé debout (nez en haut) dans un support métal noir.
// Planche ~70 x 23 cm, roue de 29 cm de diamètre et 15 cm de large au centre, essieu selon x.
function onewheelStand(w, d) {
    const g = new THREE.Group();
    const rail = std(0x6a6f77, {roughness: 0.35, metalness: 0.7, envMap: MAT.chrome.envMap});
    const grip = std(0x111112, {roughness: 0.95});
    const rubber = std(0x161616, {roughness: 0.85});
    const hub = std(0xc4c8cc, {roughness: 0.3, metalness: 0.85, envMap: MAT.chrome.envMap});
    const blk = MAT.matteBlack;

    // support : socle, berceau et montants qui enserrent les rails
    B(g, -18, 18, 0, 2, -14, 14, blk);
    B(g, -14, 14, 2, 10, -7.5, -6, blk);
    B(g, -14, 14, 2, 10, 6, 7.5, blk);
    for (const sx of [-1, 1]) B(g, sx * 13, sx * 15, 2, 46, -3, 3, blk);

    // planche : rails latéraux, plateaux, patins, boîtiers batterie / contrôleur sous le deck
    const y0 = 4,
        y1 = 74,
        yc = (y0 + y1) / 2;
    for (const sx of [-1, 1]) B(g, sx * 10, sx * 12.5, y0, y1, -2.5, 2.5, rail);
    B(g, -10, 10, y0, yc - 10, -1.5, 1.5, rail);
    B(g, -10, 10, yc + 10, y1, -1.5, 1.5, rail);
    B(g, -10, 10, y0 + 2, yc - 11, 1.5, 3, grip); // patin arrière
    B(g, -10, 10, yc + 11, y1 - 2, 1.5, 3, grip); // patin avant (capteur)
    B(g, -9, 9, y0 + 4, yc - 12, -5, -1.5, rail);
    B(g, -9, 9, yc + 12, y1 - 4, -5, -1.5, rail);
    B(g, -11.5, 11.5, y0 - 2, y0, -3, 3, rubber); // pare-chocs
    B(g, -11.5, 11.5, y1, y1 + 2, -3, 3, rubber);
    // phares : blanc à l'avant (en haut), rouge à l'arrière
    B(g, -6, 6, y1 + 0.5, y1 + 2.3, 1, 3.2, std(0xffffff, {emissive: 0xffffff, emissiveIntensity: 1.2}));
    B(g, -6, 6, y0 - 2.3, y0 - 0.5, 1, 3.2, std(0xff2a1a, {emissive: 0xff2a1a, emissiveIntensity: 0.9}));

    // roue : pneu, moyeu, garde-boue au-dessus du deck
    Cyl(g, 14.5, 14.5, 15, 0, yc, 0, rubber).rotation.z = Math.PI / 2;
    Cyl(g, 15.2, 15.2, 9, 0, yc, 0, rubber).rotation.z = Math.PI / 2;
    Cyl(g, 8.5, 8.5, 16, 0, yc, 0, hub).rotation.z = Math.PI / 2;
    const fender = new THREE.Mesh(
        new THREE.CylinderGeometry(0.168, 0.168, 0.14, 28, 1, true, -Math.PI / 2, Math.PI),
        new THREE.MeshStandardMaterial({color: 0x151515, roughness: 0.6, side: THREE.DoubleSide}),
    );
    fender.rotation.z = Math.PI / 2;
    fender.position.y = yc / 100;
    fender.castShadow = true;
    g.add(fender);
    return g;
}

// ---------- Tapis imprimé ----------

// Tapis Homcomodar Beige Vintage (160 x 230, poil ras 0,5 cm, dos antidérapant) : motif persan
// délavé crème / sable / olive, médaillon central et bordure. Texture = photo produit redressée en
// vue de dessus puis symétrisée (public/textures). L'image couvre le tapis : largeur locale w = 160.
let rugTex = null;
function printedRug(w, d) {
    const g = new THREE.Group(),
        h = 0.6;
    if (!rugTex) {
        rugTex = new THREE.TextureLoader().load('/textures/tapis-homcomodar-beige.jpg');
        rugTex.colorSpace = THREE.SRGBColorSpace;
        rugTex.anisotropy = 8;
    }
    const side = std(0xe6e0d4, {roughness: 1}),
        top = new THREE.MeshStandardMaterial({map: rugTex, roughness: 1});
    const m = B(g, -w / 2, w / 2, 0, h, -d / 2, d / 2, [side, side, top, side, side, side]);
    m.castShadow = false;
    return g;
}

// ---------- Barre aimantée à couteaux ----------

// Barre en bois de 40 cm fixée au mur (dos -z), couteaux japonais lame vers le haut et manche
// vers le bas, relevés sur photo (IMG_6514) : couperet chinois, gyuto, petty, yanagiba, bunka damassé.
// Origine au sol de l'objet, barre centrée à 25 cm : poser avec `elev`.
function knifeBar(w, d) {
    const g = new THREE.Group(),
        hd = d / 2,
        yc = 25,
        zb = -hd + 2; // façade de la barre, où se plaquent les lames
    const steel = std(0xc9ccd0, {metalness: 0.9, roughness: 0.22, envMap: MAT.chrome.envMap});
    const damascus = std(0x9da2a8, {metalness: 0.85, roughness: 0.4, envMap: MAT.chrome.envMap});
    const horn = std(0x121212, {roughness: 0.3});
    B(g, -w / 2, w / 2, yc - 2.6, yc + 2.6, -hd, zb, std(0x9c5a35, {roughness: 0.6}));

    // lame : contour (cm, relatif au centre de la barre) extrudé sur 0,2 cm contre la barre
    const blade = (pts, mat) => {
        const sh = new THREE.Shape();
        sh.moveTo(...pts[0]);
        for (const p of pts.slice(1)) p.length === 4 ? sh.quadraticCurveTo(...p) : sh.lineTo(...p);
        const geo = new THREE.ExtrudeGeometry(sh, {depth: 0.2, bevelEnabled: false, curveSegments: 8});
        geo.scale(0.01, 0.01, 0.01);
        const m = new THREE.Mesh(geo, mat);
        m.position.set(0, yc / 100, zb / 100);
        m.castShadow = true;
        g.add(m);
    };
    // manche cylindrique ou octogonal (wa-handle), de y0 à y1 sous la barre
    const handle = (x, y0, y1, r, mat, seg = 24) => {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r / 100, r / 100, (y1 - y0) / 100, seg), mat);
        m.position.set(x / 100, (yc + (y0 + y1) / 2) / 100, (zb + r) / 100);
        m.rotation.y = Math.PI / seg;
        m.castShadow = true;
        g.add(m);
    };

    // couperet chinois
    blade([[-15.6, -7.6], [-6.3, -7.6], [-6.3, 13], [-15.6, 13]], steel);
    handle(-7.9, -9.3, -7.6, 1.2, MAT.chrome);
    handle(-7.9, -17.9, -9.3, 1.3, std(0x6b5030, {roughness: 0.6}));
    // gyuto, manche occidental en palissandre
    blade([[-4.1, -11.7], [-0.6, -11.7], [-0.9, 6, -2.9, 12.4], [-4, 5, -4.1, -11.7]], steel);
    RB(g, -3.6, -1.2, yc - 22.3, yc - 11.7, zb, zb + 1.6, 0.6, std(0x5a2e1e, {roughness: 0.5}));
    // petty, manche noir
    blade([[1.8, -6.6], [5.5, -6.6], [4.8, 2, 0.9, 6.3], [1.6, 1, 1.8, -6.6]], steel);
    RB(g, 2.5, 5.4, yc - 16.6, yc - 6.6, zb, zb + 1.8, 0.8, horn);
    // yanagiba, manche en magnolia à virole noire
    blade([[6.8, -7.1], [9.6, -7.1], [9.6, 8], [8.8, 13.9], [6.8, 6, 6.8, -7.1]], steel);
    handle(8.1, -8.7, -7.1, 1, horn, 8);
    handle(8.1, -17.4, -8.7, 1.05, std(0xd8c08a, {roughness: 0.7}), 8);
    // bunka damassé, pointe kiritsuke, manche en bois sombre
    blade([[11.4, -5.8], [16, -5.8], [16, 5], [14.3, 12.4], [11.4, 8], [11.4, -5.8]], damascus);
    handle(12.7, -7.9, -5.8, 1.15, horn, 8);
    handle(12.7, -8.1, -7.9, 1.2, MAT.linen, 8);
    handle(12.7, -16.6, -8.1, 1.25, std(0x3a2418, {roughness: 0.5}), 8);
    return g;
}

// ---------- Porte-manteau mural ----------

// Planche en chêne à 5 patères noires (dos -z), deux manteaux, une écharpe et une casquette accrochés.
// Manteau suspendu par sa bride : trapèze épaules arrondies, extrudé avec un biseau doux.
// (x, yb) = position de la patère, z0 = profondeur du dos de la patère, len = longueur du manteau.
function hungCoat(g, x, yb, len, color, z0) {
    const sh = new THREE.Shape(),
        top = 17,
        bot = 24;
    sh.moveTo(-bot, -len);
    sh.lineTo(bot, -len);
    sh.lineTo(top, -8);
    sh.quadraticCurveTo(top - 2, 0, 4, 0);
    sh.lineTo(-4, 0);
    sh.quadraticCurveTo(-top + 2, 0, -top, -8);
    sh.lineTo(-bot, -len);
    const geo = new THREE.ExtrudeGeometry(sh, {depth: 6, bevelEnabled: true, bevelThickness: 2, bevelSize: 1.5, bevelSegments: 3, curveSegments: 8});
    geo.scale(0.01, 0.01, 0.01);
    const m = new THREE.Mesh(geo, std(color, {roughness: 0.95}));
    m.position.set(x / 100, (yb + 2.5) / 100, (z0 + 2) / 100);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    B(g, x - 5, x + 5, yb - 1.5, yb + 3.5, z0 + 1.5, z0 + 11, std(color, {roughness: 0.95})); // col
}

// ---------- Meuble d'entrée Amig Lukïen ----------

// Porte-manteau + banc + étagères à chaussures, métal noir et MDF bois foncé (Amazon B0DK8WDHZN) :
// 66 x 32,5 x 183 cm. Comme sur la photo : un petit banc à 4 pieds carrés (assise 66 x 30 à 47 cm,
// deux grilles à chaussures à 15 et 31 cm), dont les deux pieds arrière montent en tubes ronds jusqu'à
// 183 cm, reliés en haut par une barre qui part en avant côté gauche. Deux planches de bois vieilli à
// crochets (4 + 3 = 7 crochets doubles) entre les tubes. Dos contre le mur (-z).
function entryCoatBench(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 183;
    const blk = MAT.blackMetal,
        seatWood = std(0x7b5b3c, {roughness: 0.7}),
        boardWood = std(0x5a4632, {roughness: 0.75});
    const xp = hw - 1.6, // axe des pieds / tubes
        zb = -hd + 1.6,
        zf = hd - 1.6,
        top = h - 1.5;
    const ball = (x, y, z, r, mat) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(r / 100, 14, 10), mat);
        b.position.set(x / 100, y / 100, z / 100);
        b.castShadow = true;
        g.add(b);
    };
    // pieds avant (carrés) + patins réglables
    for (const sx of [-1, 1]) {
        B(g, sx * xp - 1, sx * xp + 1, 1.5, 45, zf - 1, zf + 1, blk);
        Cyl(g, 1.3, 1.3, 1.5, sx * xp, 0.75, zf, MAT.black);
        Cyl(g, 1.3, 1.3, 1.5, sx * xp, 0.75, zb, MAT.black);
    }
    // tubes arrière ronds, du sol à 183 cm, avec une bague à 72 cm ; barre du haut + retour avant à gauche
    for (const sx of [-1, 1]) {
        rod(g, [sx * xp, 1.5, zb], [sx * xp, top, zb], 1, blk);
        Cyl(g, 1.5, 1.5, 4, sx * xp, 72, zb, blk);
        ball(sx * xp, top, zb, 1.05, blk);
    }
    rod(g, [-xp, top, zb], [xp, top, zb], 1, blk);
    rod(g, [-xp, top, zb], [-xp, top, zf - 4], 1, blk);
    ball(-xp, top, zf - 4, 1.05, blk);
    // cadre sous l'assise
    for (const sx of [-1, 1]) B(g, sx * xp - 1, sx * xp + 1, 42.5, 45, zb, zf, blk);
    B(g, -xp, xp, 42.5, 45, zf - 1, zf + 1, blk);
    B(g, -xp, xp, 42.5, 45, zb - 1, zb + 1, blk);
    // banc 66 x 30
    B(g, -hw, hw, 45, 47, -hd + 1.25, hd - 1.25, seatWood);
    // deux grilles à chaussures : cadre + barres
    for (const y of [15, 31]) {
        B(g, -xp, xp, y, y + 1, -hd + 2.6, -hd + 3.8, blk);
        B(g, -xp, xp, y, y + 1, hd - 3.8, hd - 2.6, blk);
        for (const sx of [-1, 1]) B(g, sx * xp - 0.6, sx * xp + 0.6, y, y + 1, -hd + 2.6, hd - 2.6, blk);
        for (let i = 0; i < 12; i++) {
            const z = -hd + 4.5 + (i * (d - 9)) / 11;
            B(g, -xp, xp, y, y + 0.6, z - 0.3, z + 0.3, blk);
        }
    }
    // chaussures, orientées pointe vers l'avant
    const shoe = (x, y, color, sole) => {
        RB(g, x - 4.2, x + 4.2, y, y + 2, -hd + 4, hd - 4.5, 1, std(sole, {roughness: 0.8}));
        RB(g, x - 4, x + 4, y + 2, y + 6.5, -hd + 5, hd - 5.5, 2.4, std(color, {roughness: 0.6}));
        RB(g, x - 3.8, x + 3.8, y + 5, y + 10, -hd + 5, -hd + 12, 2, std(color, {roughness: 0.6}));
    };
    const xs = [-26, -16, -6, 4, 14, 24];
    xs.forEach((x, i) => shoe(x, 16, [0xb08050, 0xb08050, 0x1c1c1c, 0x1c1c1c, 0xcfdbe8, 0xcfdbe8][i], 0xd8d0c0));
    xs.forEach((x, i) => shoe(x, 32, [0x3a2a20, 0x3a2a20, 0x2a2420, 0x2a2420, 0x74869b, 0x74869b][i], 0x1a1a1a));
    // vêtements pliés sur le banc (moitié gauche ; le sac à chaussons occupe l'autre)
    [[-30, -17, [0x8d97a6, 0x5f6f8c, 0x7c8590]], [-15, -3, [0x6e7a8c, 0x8d97a6, 0x5f6f8c]]].forEach(([x0, x1, cols]) =>
        cols.forEach((c, i) => RB(g, x0, x1, 47 + i * 3, 50 + i * 3, -9, 9, 0.8, std(c, {roughness: 1}))),
    );
    // deux planches de bois vieilli sur les tubes : 4 crochets en haut, 3 en bas (côté droit)
    const zp = zb + 1,
        zr = zp + 1.8;
    B(g, -xp + 1, xp - 1, 150, 161, zp, zr, boardWood);
    B(g, -xp + 1, xp - 1, 112, 123, zp, zr, boardWood);
    // crochet double en fer forgé : un long crochet qui retombe et une petite pointe au-dessus
    const hook = (x, yc) => {
        B(g, x - 0.5, x + 0.5, yc - 0.5, yc + 0.5, zr, zr + 5, blk);
        B(g, x - 0.5, x + 0.5, yc - 6, yc + 0.5, zr + 4, zr + 5, blk);
        ball(x, yc - 6.2, zr + 4.5, 0.9, blk);
        B(g, x - 0.5, x + 0.5, yc + 2.2, yc + 3, zr, zr + 3.2, blk);
        ball(x, yc + 3.2, zr + 3.2, 0.7, blk);
    };
    [-22.5, -7.5, 7.5, 22.5].forEach((x) => hook(x, 156));
    [6, 17, 28].forEach((x) => hook(x, 118));
    // manteau camel sur cintre au premier crochet (déborde à gauche du meuble), chapeau bleu sur le dernier
    hungCoat(g, -22.5, 153, 75, 0xb08d62, zr);
    const felt = std(0x27406f, {roughness: 0.9});
    Cyl(g, 10, 10, 0.8, 22.5, 150, zr + 9, felt, true);
    Cyl(g, 5.8, 5.8, 6.5, 22.5, 150, zr + 12.4, felt, true);
    Cyl(g, 5.9, 5.9, 1.2, 22.5, 150, zr + 10.2, MAT.black, true);
    return g;
}

// ---------- Rice cooker ----------

// Cuiseur à riz 1 L : corps blanc arrondi, couvercle bombé à charnière, bouton d'ouverture,
// bandeau de commande incliné et poignée de transport. Environ L 26 x P 34 x H 23 cm.
function riceCooker(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    const body = std(0xf3f1ec, {roughness: 0.35});
    RB(g, -hw, hw, 0.6, 16, -hd + 1, hd - 3, 4, body);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Cyl(g, 1, 1, 0.6, sx * (hw - 4), 0.3, sz * (hd - 6), MAT.dark);
    // couvercle bombé
    const lid = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), body);
    lid.scale.set((hw - 0.5) / 100, 6 / 100, (hd - 4) / 100);
    lid.position.set(0, 16 / 100, -1 / 100);
    lid.castShadow = lid.receiveShadow = true;
    g.add(lid);
    Cyl(g, 3, 3, 0.8, 0, 21.8, -4, MAT.groove); // évent vapeur
    // bandeau de commande incliné et bouton d'ouverture
    const panel = B(g, -hw + 4, hw - 4, -3, 3, -0.5, 0.5, MAT.screen);
    panel.position.set(0, 10 / 100, (hd - 2.6) / 100);
    panel.rotation.x = -0.35;
    B(g, -3, 3, 15, 18.5, hd - 4, hd - 1.5, MAT.groove);
    // poignée de transport repliée à l'arrière
    B(g, -hw + 5, hw - 5, 16, 18, -hd + 0.5, -hd + 2.5, MAT.groove);
    return g;
}

// ---------- Ninja Double Stack XL (SL400EU) ----------

// Friteuse sans huile à deux tiroirs superposés : L 28 x P 47 x H 38,5 cm (fiche produit),
// coque gris anthracite, tableau de commande sur le dessus à l'avant.
function ninjaDoubleStack(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 38.5;
    const shell = std(0x3d4044, {roughness: 0.45});
    const drawer = std(0x2a2c2f, {roughness: 0.35});
    RB(g, -hw, hw, 0.8, h, -hd, hd - 3, 2.5, shell);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) Cyl(g, 1.2, 1.2, 0.8, sx * (hw - 4), 0.4, sz * (hd - 6), MAT.black);
    // deux tiroirs, chacun avec sa poignée en saillie
    for (const [y0, y1] of [[2, 16], [17, 31]]) {
        RB(g, -hw + 1, hw - 1, y0, y1, hd - 4, hd, 1.2, drawer);
        B(g, -6, 6, y1 - 7, y1 - 4, hd, hd + 4.5, MAT.matteBlack);
        B(g, -6.05, 6.05, y1 - 7.05, y1 - 6, hd - 0.05, hd + 1, MAT.dark);
    }
    // tableau de commande : bandeau noir brillant incliné en haut de la façade
    B(g, -hw + 2, hw - 2, 32, h - 0.2, hd - 3.6, hd - 2.6, MAT.screen);
    B(g, -4, 4, 34, 36, hd - 2.6, hd - 2.5, std(0xffffff, {emissive: 0xffffff, emissiveIntensity: 0.4}));
    Cyl(g, 1.8, 1.8, 1, hw - 5.5, 35, hd - 2.4, MAT.steel, true);
    // grille d'aération arrière
    for (let i = 0; i < 6; i++) B(g, -hw + 6, hw - 6, 22 + i * 2, 22.8 + i * 2, -hd - 0.3, -hd + 0.5, MAT.black);
    return g;
}

// ---------- Batterie de cuisine (inox, manches laiton) ----------

let cookware;
function cookwareMat() {
    cookware ??= {
        inox: std(0xd4d7da, {metalness: 0.95, roughness: 0.22, envMap: MAT.chrome.envMap, side: THREE.DoubleSide}),
        brass: std(0xc9a25a, {metalness: 0.9, roughness: 0.35, envMap: MAT.chrome.envMap}),
    };
    return cookware;
}

// cuve en révolution : fond plat, bords évasés (poêle) ou droits (casserole), ouverte vers +z
function vessel(r, depth, flare) {
    const pts = [];
    const rb = r - flare;
    pts.push(new THREE.Vector2(0, 0));
    for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        pts.push(new THREE.Vector2((rb + (r - rb) * Math.pow(t, 0.7)) / 100, (depth * t) / 100));
    }
    pts.push(new THREE.Vector2((r + 0.4) / 100, depth / 100)); // lèvre roulée
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), cookwareMat().inox);
    m.rotation.x = Math.PI / 2; // axe de révolution vers +z : intérieur face à la pièce
    m.castShadow = m.receiveShadow = true;
    return m;
}

// ---------- Grille murale de cuisine ----------

// Grille en fil inox fixée au mur (dos en -z) : ustensiles suspendus en haut,
// panier à épices au milieu, poêles et casseroles accrochées en bas.
function kitchenGrid(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    const steel = std(0x9ea3a8, {metalness: 0.9, roughness: 0.35, envMap: MAT.chrome.envMap});
    const wood = std(0xb88a5a, {roughness: 0.6});
    const y0 = 80,
        y1 = 200,
        zg = -hd + 2; // plan de la grille, 2 cm devant le mur

    // grille : fils fusionnés en un seul maillage
    const wires = [];
    const wire = (x1, x2, ya, yb, z1, z2) => {
        const geo = new THREE.BoxGeometry((x2 - x1) / 100, (yb - ya) / 100, (z2 - z1) / 100);
        geo.translate((x1 + x2) / 200, (ya + yb) / 200, (z1 + z2) / 200);
        wires.push(geo);
    };
    for (let x = -hw; x <= hw + 0.01; x += 5) wire(x - 0.2, x + 0.2, y0, y1, zg - 0.2, zg + 0.2);
    for (let y = y0; y <= y1 + 0.01; y += 5) wire(-hw, hw, y - 0.2, y + 0.2, zg + 0.2, zg + 0.6);
    for (const x of [-hw, hw]) wire(x - 0.5, x + 0.5, y0, y1, zg - 0.5, zg + 0.6);
    for (const y of [y0, y1]) wire(-hw, hw, y - 0.5, y + 0.5, zg - 0.5, zg + 0.6);
    for (const [x, y] of [[-hw + 4, y1 - 4], [hw - 4, y1 - 4], [-hw + 4, y0 + 4], [hw - 4, y0 + 4]]) wire(x - 1, x + 1, y - 1, y + 1, -hd, zg); // pattes de fixation
    const grid = new THREE.Mesh(mergeGeometries(wires), steel);
    grid.castShadow = grid.receiveShadow = true;
    g.add(grid);

    const hook = (x, y) => B(g, x - 0.25, x + 0.25, y - 3, y + 1, zg + 0.5, zg + 2.5, steel);

    // --- bas : ustensiles sur crochets en S (sous la poêle et le wok, loin des tiroirs) ---
    const yh = 120;
    const tools = [
        (x) => {
            // pince
            const a = B(g, -0.6, 0.6, yh - 32, yh, zg + 2, zg + 2.6, steel);
            a.position.x = (x - 1.2) / 100;
            a.rotation.z = 0.06;
            const b = B(g, -0.6, 0.6, yh - 32, yh, zg + 2.7, zg + 3.3, steel);
            b.position.x = (x + 1.2) / 100;
            b.rotation.z = -0.06;
        },
        (x) => {
            // louche
            B(g, x - 0.6, x + 0.6, yh - 26, yh, zg + 2, zg + 2.6, steel);
            const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), steel);
            bowl.material.side = THREE.DoubleSide;
            bowl.rotation.x = -Math.PI / 2;
            bowl.position.set(x / 100, (yh - 30) / 100, (zg + 3) / 100);
            bowl.castShadow = true;
            g.add(bowl);
        },
        (x) => {
            // fouet
            Cyl(g, 0.8, 0.8, 12, x, yh - 6, zg + 3, steel);
            for (let k = 0; k < 4; k++) {
                const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0015, 4, 20), steel);
                loop.scale.y = 2.6;
                loop.rotation.y = (k * Math.PI) / 4;
                loop.position.set(x / 100, (yh - 19) / 100, (zg + 3) / 100);
                g.add(loop);
            }
        },
        (x) => {
            // spatule ajourée, manche bois
            B(g, x - 0.9, x + 0.9, yh - 16, yh, zg + 2, zg + 3, wood);
            B(g, x - 0.4, x + 0.4, yh - 22, yh - 16, zg + 2.3, zg + 2.7, steel);
            B(g, x - 4, x + 4, yh - 33, yh - 22, zg + 2.3, zg + 2.7, steel);
        },
        (x) => {
            // écumoire
            B(g, x - 0.6, x + 0.6, yh - 24, yh, zg + 2, zg + 2.6, steel);
            const s = Cyl(g, 4.2, 4.2, 0.6, x, yh - 28, zg + 2.6, steel, true);
            s.scale.y = 1.25;
        },
        (x) => {
            // cuillère en bois
            B(g, x - 0.7, x + 0.7, yh - 24, yh, zg + 2, zg + 3, wood);
            const s = Cyl(g, 2.6, 2.6, 0.8, x, yh - 27, zg + 2.6, wood, true);
            s.scale.y = 1.5;
        },
        (x) => {
            // brosse
            B(g, x - 0.8, x + 0.8, yh - 14, yh, zg + 2, zg + 3, wood);
            B(g, x - 1.8, x + 1.8, yh - 22, yh - 14, zg + 1.8, zg + 3.6, wood);
            B(g, x - 1.5, x + 1.5, yh - 23, yh - 14, zg + 3.6, zg + 5.2, std(0x3b2a1c, {roughness: 1}));
        },
    ];
    tools.forEach((t, i) => {
        const x = -hw + 7 + (i * (w - 14)) / (tools.length - 1);
        hook(x, yh + 2);
        t(x);
    });

    // --- milieu gauche : panier grillagé avec bocaux d'épices, sous la poêle, à côté du wok ---
    const yb = 131,
        bx1 = -hw + 4,
        bx2 = -3,
        bz1 = zg + 0.6,
        bz2 = zg + 11;
    B(g, bx1, bx2, yb, yb + 0.6, bz1, bz2, steel);
    B(g, bx1, bx2, yb + 7, yb + 7.6, bz2 - 0.6, bz2, steel);
    B(g, bx1, bx2, yb + 3.5, yb + 4, bz2 - 0.6, bz2, steel);
    for (const x of [bx1, bx2]) B(g, x - 0.3, x + 0.3, yb, yb + 8, bz1, bz2, steel);
    const spices = [0xc2571d, 0x8e2b1c, 0x5f7330, 0xd99a2b, 0x9b3a2a];
    spices.forEach((c, i) => {
        const x = bx1 + 4 + i * ((bx2 - bx1 - 8) / (spices.length - 1));
        Cyl(g, 2.6, 2.6, 9, x, yb + 5.1, zg + 6, MAT.glass);
        Cyl(g, 2.4, 2.4, 7, x, yb + 4.2, zg + 6, std(c, {roughness: 0.9}));
        Cyl(g, 2.7, 2.7, 1.6, x, yb + 10.3, zg + 6, MAT.matteBlack);
    });

    // --- haut : poêle inox à manche laiton et wok, suspendus par le manche ---
    const {inox, brass} = cookwareMat();
    // manche laiton effilé avec trou de suspension et deux rivets
    const handle = (p, len, z) => {
        const h = Cyl(p, 0.75, 1.15, len, 0, -len / 2, z, brass);
        h.castShadow = true;
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.004, 8, 16), brass);
        eye.position.set(0, 0, z / 100);
        p.add(eye);
    };
    const yp = y1 - 4;
    const pan = (x, r, depth, tilt = 0) => {
        const p = new THREE.Group();
        const zb = zg + 2.5; // le fond touche presque la grille
        const body = vessel(r, depth, r * 0.22);
        body.position.set(0, -(r + 20) / 100, zb / 100);
        p.add(body);
        handle(p, 20, zb + depth * 0.7);
        for (const sx of [-1, 1]) {
            const rv = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), inox);
            rv.position.set((sx * 1.4) / 100, -(20.5) / 100, (zb + depth * 0.7) / 100);
            p.add(rv);
        }
        p.position.set(x / 100, yp / 100, 0);
        p.rotation.z = tilt;
        g.add(p);
        hook(x, yp + 2);
    };
    pan(-hw + 16, 14, 4.5, 0.04); // poêle 28 cm

    // wok de Buyer Carbone Plus 5114.35 : Ø 35,5 cm, 8,5 cm de creux, 69,5 cm avec la queue en feuillard.
    // Suspendu par la queue, ouverture contre la grille, fond bombé côté pièce.
    {
        const carbon = std(0x5f6266, {metalness: 0.8, roughness: 0.45, envMap: MAT.chrome.envMap, side: THREE.DoubleSide});
        const R = 17.75,
            D = 8.5,
            L = 69.5 - 2 * R,
            x = hw - 18.5,
            zr = zg + 1.5; // plan du bord et de la queue
        const pts = [];
        for (let i = 0; i <= 14; i++) {
            const rr = (R * i) / 14;
            pts.push(new THREE.Vector2(rr / 100, (D * (rr / R) ** 2) / 100));
        }
        const bowl = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), carbon);
        bowl.rotation.x = -Math.PI / 2; // ouverture vers -z
        bowl.position.set(x / 100, (yp - L - R) / 100, (zr + D) / 100);
        bowl.castShadow = bowl.receiveShadow = true;
        g.add(bowl);
        const lip = new THREE.Mesh(new THREE.TorusGeometry(R / 100, 0.003, 6, 48), carbon);
        lip.position.set(x / 100, (yp - L - R) / 100, zr / 100);
        g.add(lip);
        B(g, x - 1.3, x + 1.3, yp - L, yp, zr, zr + 0.4, carbon); // queue en feuillard
        B(g, x - 2.2, x + 2.2, yp - L - 4, yp - L + 1, zr, zr + 0.5, carbon); // platine rivetée
        for (const sx of [-1, 1]) Cyl(g, 0.5, 0.5, 0.5, x + sx * 1.2, yp - L - 1.5, zr + 0.6, carbon, true);
        const eye = new THREE.Mesh(new THREE.TorusGeometry(0.008, 0.003, 8, 16), carbon);
        eye.position.set(x / 100, (yp - 1.5) / 100, (zr + 0.2) / 100);
        g.add(eye);
        hook(x, yp + 2);
    }

    return g;
}

// ---------- Suspension papier ----------

// Suspension IKEA GULLSUDARE Ø70 : boule de papier de riz tendue sur un fil d'acier en spirale
// (nervures horizontales), ouverte en haut et en bas, cordon blanc jusqu'au plafond.
// Origine au bas de l'abat-jour : `elev` = hauteur du bas de la boule, plafond à 250 cm.
function paperPendant(w, d, ceiling = 105) {
    const g = new THREE.Group();
    const R = Math.min(w, d) / 2,
        H = 66, // boule légèrement aplatie par le poids du papier
        ribs = 17;
    const paper = std(0xf4f1ea, {roughness: 0.92, side: THREE.DoubleSide, emissive: 0xffe2b8, emissiveIntensity: 0.04});
    paper.userData.night = 0.9;
    // profil : de l'ouverture du bas (Ø 22) à celle du haut (Ø 12), papier légèrement bombé entre deux fils
    const pts = [];
    const a0 = Math.asin(11 / R),
        a1 = Math.PI - Math.asin(6 / R);
    for (let i = 0; i <= ribs * 4; i++) {
        const a = a0 + ((a1 - a0) * i) / (ribs * 4);
        const bulge = 1 + 0.012 * Math.sin(((i % 4) / 4) * Math.PI);
        pts.push(new THREE.Vector2((Math.sin(a) * R * bulge) / 100, ((1 - Math.cos(a)) * H) / 2 / 100));
    }
    const shade = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), paper);
    shade.receiveShadow = true; // ne porte pas d'ombre : la lumière du séjour est à l'intérieur
    g.add(shade);
    // anneau du haut, cordon et cache-piton au plafond
    const cord = std(0xf2f0ec, {roughness: 0.55});
    const ringY = H - (1 + Math.cos(a1)) * H / 2;
    rod(g, [-6, ringY, 0], [6, ringY, 0], 0.15, MAT.metal);
    rod(g, [0, ringY, -6], [0, ringY, 6], 0.15, MAT.metal);
    Cyl(g, 1.4, 1.4, 6, 0, ringY + 1, 0, cord); // douille
    rod(g, [0, ringY + 4, 0], [0, ceiling - 1.5, 0], 0.3, cord);
    Cyl(g, 5.5, 5.5, 2, 0, ceiling - 1, 0, cord);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 10), std(0xfff4e0, {emissive: 0xffe2b0, emissiveIntensity: 0.05}));
    bulb.material.userData.night = 3;
    bulb.position.set(0, (H / 2 + 6) / 100, 0);
    g.add(bulb);
    // halo vers le plafond et les murs proches (l'éclairage principal reste le spot du séjour)
    const light = new THREE.PointLight(0xffd9a8, 1.2, 1.8, 2);
    light.position.copy(bulb.position);
    light.userData.nightOnly = true;
    light.visible = false;
    g.add(light);
    return g;
}

// ---------- Balcon : guirlande et plantes ----------

const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function foliage(g, x, y, z, r, mat, sy = 0.75) {
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(r / 100, 1), mat);
    f.position.set(x / 100, y / 100, z / 100);
    f.scale.y = sy;
    f.castShadow = f.receiveShadow = true;
    g.add(f);
    return f;
}

// Guirlande guinguette : câble en festons accroché à 2,35 m le long de l'axe x, ampoules globe.
// Les ampoules s'allument (et éclairent) en mode nuit.
function stringLights(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        H = 235,
        sag = 22,
        swags = 4;
    const hookY = (x) => {
        const t = ((x + hw) / w) * swags; // position dans les festons
        const u = t - Math.floor(t);
        return H - sag * (1 - (2 * u - 1) ** 2);
    };
    const pts = [];
    for (let i = 0; i <= 160; i++) {
        const x = -hw + (i / 160) * w;
        pts.push(new THREE.Vector3(x / 100, hookY(x) / 100, 0));
    }
    const cable = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 320, 0.002, 4), MAT.matteBlack);
    g.add(cable);
    for (let i = 0; i <= swags; i++) B(g, -hw + (i * w) / swags - 0.4, -hw + (i * w) / swags + 0.4, H - 1, H + 4, -0.5, 0.5, MAT.metal); // crochets
    // ampoules multicolores (couleurs en alternance), éteintes le jour, vives la nuit
    const palette = [0xff3b3b, 0xffc21a, 0x2fd36b, 0x2f8bff, 0xff7a1a, 0xd14bff];
    const bulbs = palette.map((c) => {
        const m = std(c, {roughness: 0.2, emissive: c, emissiveIntensity: 0.12, transparent: true, opacity: 0.9});
        m.userData.night = 1.1; // assez faible pour garder la couleur après tone mapping
        return m;
    });
    const n = Math.floor(w / 24);
    for (let i = 0; i < n; i++) {
        const x = -hw + 12 + i * ((w - 24) / (n - 1));
        const y = hookY(x);
        Cyl(g, 0.6, 0.6, 3, x, y - 1.5, 0, MAT.matteBlack);
        const globe = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10), bulbs[i % bulbs.length]);
        globe.position.set(x / 100, (y - 5.5) / 100, 0);
        g.add(globe);
    }
    // quelques sources réelles réparties le long de la guirlande (nuit seulement)
    for (let i = 0; i < 4; i++) {
        const x = -hw + w * (0.125 + i * 0.25);
        const light = new THREE.PointLight([0xffb27a, 0xffd0f0, 0xc8e0ff, 0xfff0a0][i], 1.6, 4, 1.5);
        light.position.set(x / 100, (hookY(x) - 8) / 100, 0);
        light.userData.nightOnly = true;
        light.visible = false;
        g.add(light);
    }
    return g;
}

// Jardinière accrochée au garde-corps (face avant +z vers le balcon) avec lavande.
function railPlanter(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2;
    const rnd = seeded(7 + Math.round(w));
    const box = std(0x3b3d40, {roughness: 0.7});
    B(g, -hw, hw, 0, 17, -hd + 2, hd, box);
    B(g, -hw + 1, hw - 1, 15, 16, -hd + 3, hd - 1, std(0x3a2a1e, {roughness: 1}));
    for (const x of [-hw + 10, hw - 10]) {
        B(g, x - 1, x + 1, 10, 30, -hd, -hd + 2, MAT.matteBlack); // crochets sur la main courante
        B(g, x - 1, x + 1, 28, 30, -hd - 6, -hd, MAT.matteBlack);
    }
    const stem = std(0x7d8f63, {roughness: 0.8});
    const flower = std(0x8a6fc0, {roughness: 0.7});
    const base = new THREE.MeshStandardMaterial({color: 0x8fa07c, roughness: 0.85, flatShading: true});
    for (let i = 0; i < 4; i++) foliage(g, -hw + 9 + i * ((w - 18) / 3), 20, 1, 8, base, 0.6);
    for (let i = 0; i < 34; i++) {
        const x = -hw + 4 + rnd() * (w - 8),
            z = -hd + 5 + rnd() * (d - 9),
            h = 16 + rnd() * 14;
        const s = Cyl(g, 0.25, 0.3, h, x, 16 + h / 2, z, stem);
        s.rotation.z = (rnd() - 0.5) * 0.4;
        s.rotation.x = (rnd() - 0.5) * 0.4;
        const tip = Cyl(g, 0.9, 0.6, 5, 0, h / 2, 0, flower);
        g.remove(tip);
        s.add(tip);
        tip.position.set(0, (h / 2 + 1) / 100, 0);
    }
    return g;
}

// Petit pot d'aromatique en terre cuite : feuillage en touffes.
function herbPot(g, x, y, z, r, color, rnd) {
    const terracotta = std(0xb8613a, {roughness: 0.8});
    const mat = new THREE.MeshStandardMaterial({color, roughness: 0.8, flatShading: true});
    Cyl(g, r, r * 0.75, r * 1.6, x, y + r * 0.8, z, terracotta);
    Cyl(g, r + 0.6, r + 0.6, 2, x, y + r * 1.6 - 1, z, terracotta);
    for (let k = 0; k < 6; k++) foliage(g, x + (rnd() - 0.5) * r, y + r * 1.6 + 3 + rnd() * r * 0.8, z + (rnd() - 0.5) * r, r * 0.45 + rnd() * r * 0.3, mat, 0.9);
}

// Petite étagère d'angle en teck à deux niveaux, garnie d'aromatiques et d'un arrosoir.
function herbShelf(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 72;
    const rnd = seeded(23);
    const teak = std(0x9a6a43, {roughness: 0.7});
    for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
            const x = sx * (hw - 2),
                z = sz * (hd - 2);
            B(g, x - 2, x + 2, 0, h, z - 2, z + 2, teak);
        }
    // plateaux à lattes
    for (const y of [25, h - 3]) {
        const n = 5,
            sw = d / n;
        for (let i = 0; i < n; i++) B(g, -hw, hw, y, y + 2.5, -hd + i * sw + 0.4, -hd + (i + 1) * sw - 0.4, teak);
    }
    // basilic, romarin, thym, persil, menthe
    const top = h - 0.5;
    herbPot(g, -hw + 10, top, -2, 7.5, 0x4f8f3a, rnd);
    herbPot(g, 1, top, 2, 6.5, 0x50663f, rnd);
    herbPot(g, hw - 9, top, -3, 6, 0x6c7d4e, rnd);
    herbPot(g, -hw + 12, 27.5, 0, 7, 0x3f8a3c, rnd);
    herbPot(g, 6, 27.5, -2, 6.5, 0x5ea64a, rnd);
    // arrosoir en zinc au sol
    const zinc = std(0x9aa2a6, {metalness: 0.6, roughness: 0.4, envMap: MAT.chrome.envMap});
    Cyl(g, 7, 8, 18, hw - 9, 9, 4, zinc);
    const spout = Cyl(g, 0.8, 1.4, 20, hw - 9 + 9, 16, 4, zinc);
    spout.rotation.z = -0.9;
    return g;
}

// Tube droit entre deux points (cm), rayon r.
function rod(g, a, b, r, mat) {
    const A = new THREE.Vector3(...a).divideScalar(100),
        Bv = new THREE.Vector3(...b).divideScalar(100);
    const dir = Bv.clone().sub(A);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r / 100, r / 100, dir.length(), 10), mat);
    m.position.copy(A).add(Bv).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// ---------- Étagères murales ----------

// Affiche abstraite peinte sur canvas, palette chaude (rouille, ocre, brun, crème, touches de bleu).
function artMaterial(kind, w, h) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = Math.round((512 * h) / w);
    const g = c.getContext('2d'),
        W = c.width,
        H = c.height;
    const rnd = seeded(kind.length * 17 + 3);
    const fill = (col, x, y, ww, hh) => {
        g.fillStyle = col;
        g.fillRect(x, y, ww, hh);
    };
    const ell = (col, x, y, rx, ry, rot = 0) => {
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
        g.fill();
    };
    const stroke = (col, lw, pts) => {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(pts[0], pts[1]);
        for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
        g.stroke();
    };
    // fond « peint » : aplat + voiles irréguliers
    const wash = (base, tones, n) => {
        fill(base, 0, 0, W, H);
        g.globalAlpha = 0.18;
        for (let i = 0; i < n; i++) ell(tones[i % tones.length], rnd() * W, rnd() * H, 30 + rnd() * 120, 20 + rnd() * 80, rnd() * 3);
        g.globalAlpha = 1;
    };
    if (kind === 'face') {
        // visage masque bleu-gris, branche de feuilles et bol, sur fond rouille
        wash('#a8452c', ['#8e3520', '#c0603a'], 40);
        fill('#7a3a26', 0, H * 0.62, W, H * 0.38);
        stroke('#e7d6bd', 6, [W * 0.18, H * 0.6, W * 0.2, H * 0.35, W * 0.24, H * 0.08]);
        for (let i = 0; i < 6; i++) {
            const t = 0.12 + i * 0.08,
                s = i % 2 ? 1 : -1;
            ell('#e7d6bd', W * (0.21 + s * 0.06), H * t + 20, 34, 12, s * 0.6);
        }
        g.fillStyle = '#8ea3a8';
        g.beginPath();
        g.roundRect(W * 0.42, H * 0.14, W * 0.42, H * 0.36, 60);
        g.fill();
        fill('#5a2a22', W * 0.58, H * 0.24, W * 0.06, H * 0.18);
        ell('#f2ece1', W * 0.73, H * 0.26, 26, 12);
        ell('#2a1e1a', W * 0.73, H * 0.26, 8, 8);
        g.fillStyle = '#efe2c8';
        g.beginPath();
        g.ellipse(W * 0.6, H * 0.72, W * 0.3, H * 0.13, 0, 0, Math.PI);
        g.fill();
        ell('#b5432e', W * 0.48, H * 0.76, 22, 22);
        g.strokeStyle = '#b5432e';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(W * 0.7, H * 0.74, 30, 0, Math.PI * 2);
        g.stroke();
    } else if (kind === 'poster') {
        // figures cubistes + bandeau texte, façon affiche d'expo
        wash('#d8b98f', ['#c9a271', '#e6cfa8'], 20);
        fill('#7c8f6b', 0, 0, W * 0.4, H * 0.45);
        fill('#2f3e5c', 0, H * 0.45, W * 0.3, H * 0.33);
        ell('#c7c5a6', W * 0.3, H * 0.25, W * 0.13, H * 0.14);
        ell('#8b4a2b', W * 0.64, H * 0.3, W * 0.12, H * 0.1);
        g.fillStyle = '#8b4a2b';
        g.beginPath();
        g.moveTo(W * 0.48, H * 0.78);
        g.quadraticCurveTo(W * 0.5, H * 0.38, W * 0.66, H * 0.4);
        g.quadraticCurveTo(W * 0.86, H * 0.42, W * 0.84, H * 0.78);
        g.fill();
        ell('#f1e8d8', W * 0.4, H * 0.66, W * 0.16, H * 0.06, -0.3);
        fill('#f4eee2', 0, H * 0.8, W, H * 0.2);
        g.fillStyle = '#1d1d1f';
        g.font = `bold ${Math.round(H * 0.07)}px Helvetica, Arial, sans-serif`;
        g.textAlign = 'center';
        g.fillText('MODERNE  1932', W / 2, H * 0.93);
    } else if (kind === 'grass') {
        // herbes sèches peintes en touches serrées sur fond rouille
        wash('#9a4a2a', ['#7d3a20', '#b86a3e'], 30);
        for (let i = 0; i < 420; i++) {
            const x = rnd() * W,
                y = H * (0.25 + rnd() * 0.75),
                len = 20 + rnd() * 70,
                a = -Math.PI / 2 + (rnd() - 0.5) * 0.9;
            g.strokeStyle = ['#e6d3a8', '#b9a27a', '#6f6a3e', '#f2e6c8', '#3d2a1c'][Math.floor(rnd() * 5)];
            g.lineWidth = 1 + rnd() * 2.5;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
            g.stroke();
        }
    } else if (kind === 'bird') {
        // oiseau-trait bleu Klein sur orange vif
        wash('#d0602f', ['#bf5225', '#e07a45'], 25);
        stroke('#1f3fb0', 26, [W * 0.25, H * 0.25, W * 0.45, H * 0.45, W * 0.5, H * 0.55, W * 0.6, H * 0.4, W * 0.78, H * 0.2]);
        stroke('#1f3fb0', 18, [W * 0.5, H * 0.55, W * 0.45, H * 0.7, W * 0.38, H * 0.82]);
        ell('#7fb2e8', W * 0.52, H * 0.5, 10, 26, 0.4);
    } else {
        // lavis orangé et tracés fins au crayon
        wash('#c26a3a', ['#a8502a', '#d98a55', '#8e3f22'], 60);
        for (let i = 0; i < 7; i++) {
            const p = [];
            for (let k = 0; k < 9; k++) p.push(rnd() * W, rnd() * H);
            stroke(i % 3 ? '#f0dfc7' : '#3a2418', 1.5, p);
        }
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return std(0xffffff, {map: t, roughness: 0.85});
}

// Tableau encadré centré en (x, y), dos au mur en -z : cadre de 2 cm, passe-partout blanc optionnel.
function framedArt(g, x, y, w, h, zBack, kind, frameMat, mat = 5) {
    const f = 2,
        zf = zBack + 2.5;
    B(g, x - w / 2, x + w / 2, y - h / 2, y + h / 2, zBack, zf - 0.6, frameMat);
    B(g, x - w / 2 + f, x + w / 2 - f, y - h / 2 + f, y + h / 2 - f, zf - 0.6, zf - 0.4, MAT.linen);
    const aw = w - 2 * (f + mat),
        ah = h - 2 * (f + mat);
    B(g, x - aw / 2, x + aw / 2, y - ah / 2, y + ah / 2, zf - 0.4, zf - 0.2, artMaterial(kind, aw, ah));
    // bordure du cadre en relief
    B(g, x - w / 2, x + w / 2, y + h / 2 - f, y + h / 2, zf - 0.6, zf, frameMat);
    B(g, x - w / 2, x + w / 2, y - h / 2, y - h / 2 + f, zf - 0.6, zf, frameMat);
    B(g, x - w / 2, x - w / 2 + f, y - h / 2, y + h / 2, zf - 0.6, zf, frameMat);
    B(g, x + w / 2 - f, x + w / 2, y - h / 2, y + h / 2, zf - 0.6, zf, frameMat);
}

// Mur de cadres asymétrique au-dessus du canapé : 5 formats et cadres dépareillés (blanc, rouge, chêne,
// noir, noyer), grand portrait légèrement décentré à gauche, petits formats en grappe à droite.
function sofaArt(w, d) {
    const g = new THREE.Group(),
        zBack = -d / 2;
    const red = std(0xa8432e, {roughness: 0.5});
    framedArt(g, -10, 150, 50, 70, zBack, 'face', MAT.white, 4); // 50 x 70
    framedArt(g, -63, 158, 40, 55, zBack, 'poster', red, 0); // 40 x 55
    framedArt(g, 40, 168, 45, 35, zBack, 'grass', MAT.oak, 3); // 45 x 35
    framedArt(g, 34, 125, 30, 40, zBack, 'bird', MAT.matteBlack, 3); // 30 x 40
    framedArt(g, 78, 140, 28, 36, zBack, 'wash', MAT.walnut, 0); // 28 x 36
    return g;
}

// Grès émaillé moucheté (beige ou noir) : texture de petites taches.
const speckleMats = {};
function stoneware(kind) {
    if (speckleMats[kind]) return speckleMats[kind];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = kind === 'black' ? '#1f1e1d' : '#d8ccb6';
    g.fillRect(0, 0, 256, 256);
    let seed = kind === 'black' ? 3 : 9;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 900; i++) {
        g.fillStyle = kind === 'black' ? `rgba(200,190,170,${0.15 + r() * 0.3})` : `rgba(70,50,35,${0.25 + r() * 0.5})`;
        g.beginPath();
        g.arc(r() * 256, r() * 256, 0.4 + r() * 1.3, 0, Math.PI * 2);
        g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    speckleMats[kind] = new THREE.MeshStandardMaterial({map: t, roughness: kind === 'black' ? 0.55 : 0.4, side: THREE.DoubleSide});
    return speckleMats[kind];
}

// Bol en révolution (rayon r, hauteur h) posé en (x, y, z).
function bowl(g, x, y, z, r, h, mat) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
        const t = i / 10;
        pts.push(new THREE.Vector2((r * 0.45 + r * 0.55 * Math.sin((t * Math.PI) / 2)) / 100, (h * t) / 100));
    }
    const m = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...pts], 28), mat);
    m.position.set(x / 100, y / 100, z / 100);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
}

// ---------- Colonnes de rangement ----------

// Lampe en papier type Akari : lanterne ovoïde nervurée sur un pied métal, s'allume la nuit.
function paperLamp(g, x, y, z, r = 9, h = 24) {
    const paper = std(0xf6f1e6, {roughness: 0.9, emissive: 0xffe4b8, emissiveIntensity: 0.06, side: THREE.DoubleSide});
    paper.userData.night = 1.6;
    const pts = [];
    for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        pts.push(new THREE.Vector2((r * Math.sin(Math.PI * (0.08 + t * 0.84))) / 100, (h * t) / 100));
    }
    const shade = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), paper);
    shade.position.set(x / 100, (y + 3) / 100, z / 100);
    g.add(shade);
    for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const rr = r * Math.sin(Math.PI * (0.08 + t * 0.84));
        const rib = new THREE.Mesh(new THREE.TorusGeometry(rr / 100, 0.0015, 4, 32), std(0xe6dccb));
        rib.rotation.x = Math.PI / 2;
        rib.position.set(x / 100, (y + 3 + h * t) / 100, z / 100);
        g.add(rib);
    }
    for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) rod(g, [x, y, z], [x + Math.cos(a) * 5, y + 3, z + Math.sin(a) * 5], 0.25, MAT.matteBlack);
    const light = new THREE.PointLight(0xffd29a, 1, 2.2, 1.6);
    light.position.set(x / 100, (y + 3 + h / 2) / 100, z / 100);
    light.userData.nightOnly = true;
    light.visible = false;
    g.add(light);
}

// Boîte de rangement (tissu ou kraft) avec poignée découpée en façade (+z).
function storageBox(g, x0, x1, y, z0, z1, h, color) {
    B(g, x0, x1, y, y + h, z0, z1, std(color, {roughness: 0.95}));
    B(g, (x0 + x1) / 2 - 4, (x0 + x1) / 2 + 4, y + h - 7, y + h - 4.5, z1, z1 + 0.2, MAT.dark);
}

// Ossature commune des colonnes ouvertes : 4 montants métal noir, tablettes chêne (`levels` = dessous
// de chaque tablette, la dernière étant le plateau du haut) et fond chêne.
// Panneau d'aggloméré « marron rustique » : texture de veines claires/sombres générée une fois.
let rusticWoodMat;
function rusticWood() {
    if (rusticWoodMat) return rusticWoodMat;
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const x = c.getContext('2d'),
        rnd = seeded(101);
    x.fillStyle = '#8a5a34';
    x.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 70; i++) {
        const dark = rnd() < 0.55;
        x.strokeStyle = dark ? `rgba(70,40,20,${0.15 + rnd() * 0.3})` : `rgba(200,150,95,${0.1 + rnd() * 0.25})`;
        x.lineWidth = 0.5 + rnd() * 2;
        const y0 = rnd() * 64;
        x.beginPath();
        x.moveTo(0, y0);
        x.bezierCurveTo(85, y0 + (rnd() - 0.5) * 8, 170, y0 + (rnd() - 0.5) * 8, 256, y0 + (rnd() - 0.5) * 6);
        x.stroke();
    }
    for (let i = 0; i < 8; i++) {
        x.fillStyle = `rgba(55,30,15,${0.2 + rnd() * 0.2})`;
        x.beginPath();
        x.ellipse(rnd() * 256, rnd() * 64, 4 + rnd() * 8, 1.5 + rnd() * 2, 0, 0, Math.PI * 2);
        x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    rusticWoodMat = std(0xffffff, {map: t, roughness: 0.7});
    return rusticWoodMat;
}

// VASAGLE BARNET LLS101B01, 6 niveaux, 40 x 30 x 187,5 cm : 4 montants en tube acier noir 2,5 cm reliés en haut
// par une traverse avant-arrière de chaque côté, 6 tablettes marron rustique (dessus à 10 → 177,5 cm, ~33,5 cm
// d'écart) posées sur des cornières latérales, croisillon en X au dos entre la 3e et la 4e tablette, patins réglables.
// La case 4 (110,5 → 144) est laissée vide côté +x : avec rot 180, c'est le côté de la gaine et du thermostat.
function vasagleBarnet(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        H = 187.5,
        t = 2.5, // section des tubes
        th = 1.5, // épaisseur des tablettes
        levels = [10, 43.5, 77, 110.5, 144, 177.5], // dessus des tablettes
        frame = std(0x1b1c1e, {roughness: 0.5, metalness: 0.5, envMap: MAT.chrome.envMap}),
        wood = rusticWood(),
        rnd = seeded(188);
    const lx = hw - t / 2,
        lz = hd - t / 2;
    for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
            B(g, sx * lx - t / 2, sx * lx + t / 2, 1, H - t, sz * lz - t / 2, sz * lz + t / 2, frame);
            Cyl(g, 1, 1, 1, sx * lx, 0.5, sz * lz, MAT.matteBlack); // patin réglable
        }
        B(g, sx * lx - t / 2, sx * lx + t / 2, H - t, H, -hd, hd, frame); // traverse haute avant-arrière
        for (const y of levels) B(g, sx > 0 ? hw - t - 1 : -hw + t, sx > 0 ? hw - t : -hw + t + 1, y - th - 2, y - th, -hd + t, hd - t, frame); // cornière sous la tablette
    }
    for (const y of levels) B(g, -hw + t, hw - t, y - th, y, -hd + 0.3, hd - 0.3, wood);
    // croisillon en X au dos, entre les tablettes 3 et 4
    const zb = -hd + t / 2,
        y0 = levels[2] + 1,
        y1 = levels[3] - th - 1;
    rod(g, [-lx, y0, zb], [lx, y1, zb], 0.3, frame);
    rod(g, [lx, y0, zb], [-lx, y1, zb], 0.3, frame);
    const ix = hw - t - 0.5; // demi-largeur utile
    // case 1 (bas) : boîte de rangement en lin
    storageBox(g, -ix, ix, levels[0], -hd + 2, hd - 3, 28, 0xcdbfa6);
    // case 2 : rangée de livres
    bookRow(g, -ix, ix, levels[1], -hd + 1.5, 30, rnd);
    // case 3 : plante en pot + petite pile de livres
    herbPot(g, -8, levels[2], 0, 7, 0x3f7f3a, seeded(57));
    bookStack(g, 7, levels[2], 0, 2, rnd);
    // case 4 (thermostat) : seulement une petite bougie à l'opposé, tout le côté +x reste libre
    Cyl(g, 3, 3, 6, -ix + 4, levels[3] + 3, 6, std(0xf4efe6, {roughness: 0.7}));
    Cyl(g, 3.1, 3.1, 0.3, -ix + 4, levels[3] + 6.15, 6, std(0x2a2c30, {roughness: 0.4}));
    // case 5 : lampe en papier
    paperLamp(g, 0, levels[4], 0, 10, 22);
    // dessus : deux livres et un petit vase en grès
    bookStack(g, -5, levels[5], 1, 2, rnd);
    Cyl(g, 2.5, 3.5, 9, 10, levels[5] + 4.5, -2, std(0xb59a7a, {roughness: 0.9}));
    return g;
}

// Bocal de conservation en verre : corps transparent rempli à 75 % (`fill` = couleur du contenu),
// couvercle bois avec joint noir. `y` = dessus de la tablette.
function glassJar(g, x, y, z, r, h, fill) {
    const lidH = 2.5,
        bodyH = h - lidH;
    Cyl(g, r, r, 0.6, x, y + 0.3, z, MAT.glass);
    Cyl(g, r, r, bodyH, x, y + bodyH / 2, z, MAT.glass);
    Cyl(g, r - 0.5, r - 0.5, bodyH * 0.75, x, y + 0.6 + (bodyH * 0.75) / 2, z, std(fill, {roughness: 1}));
    Cyl(g, r - 0.3, r - 0.3, 0.6, x, y + bodyH + 0.3, z, MAT.black);
    Cyl(g, r + 0.2, r + 0.2, lidH - 0.6, x, y + bodyH + 0.6 + (lidH - 0.6) / 2, z, MAT.walnut);
}

// ---------- Interphone et clavier d'alarme (muraux, mur sud de l'entrée) ----------

// Combiné mains libres blanc 11,5 x 16 x 2,5 cm : écran sombre en haut, haut-parleur et trois touches dessous.
function intercom(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 16,
        shell = std(0xf4f3ef, {roughness: 0.4}),
        grey = std(0xb9bab7, {roughness: 0.5});
    RB(g, -hw, hw, 0, h, -hd, hd, 0.6, shell);
    B(g, -3.6, 3.6, 9.2, 14.2, hd - 0.1, hd + 0.05, std(0x1c1f22, {roughness: 0.15})); // écran
    for (let i = 0; i < 4; i++) B(g, -2.2, 2.2, 6.6 + i * 0.6, 6.9 + i * 0.6, hd - 0.1, hd + 0.05, grey); // haut-parleur
    for (const x of [-3, 0, 3]) Cyl(g, 0.75, 0.75, 0.3, x, 3, hd, grey, true); // touches
    return g;
}

// Clavier d'alarme blanc 8 x 12,5 x 2 cm : voyant en haut, 4 x 3 touches grises.
function alarmKeypad(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 12.5,
        shell = std(0xf4f3ef, {roughness: 0.4}),
        key = std(0xc6c7c4, {roughness: 0.5});
    RB(g, -hw, hw, 0, h, -hd, hd, 0.5, shell);
    B(g, -2.5, 2.5, 10.4, 11.4, hd - 0.1, hd + 0.05, std(0x2a2d30, {roughness: 0.2})); // voyants
    for (let r = 0; r < 4; r++)
        for (const x of [-2.2, 0, 2.2]) B(g, x - 0.8, x + 0.8, 1.4 + r * 2.1, 2.8 + r * 2.1, hd - 0.1, hd + 0.25, key);
    return g;
}

// Thermostat d'ambiance blanc 8,5 x 8,5 x 2,5 cm : petit écran sombre, deux touches dessous.
function thermostat(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 8.5,
        shell = std(0xf4f3ef, {roughness: 0.4}),
        key = std(0xc6c7c4, {roughness: 0.5});
    RB(g, -hw, hw, 0, h, -hd, hd, 0.8, shell);
    B(g, -2.6, 2.6, 4.2, 7, hd - 0.1, hd + 0.05, std(0x1c1f22, {roughness: 0.15})); // écran
    for (const x of [-1.6, 1.6]) Cyl(g, 0.7, 0.7, 0.3, x, 2.2, hd, key, true);
    return g;
}

// Garniture de la gaine technique maçonnée de l'entrée (le mur est creusé dans structure.js) :
// porte pleine dans le premier renfoncement, livres et déco dans les niches. `w` x `d` = largeur x profondeur
// des niches, origine au centre du renfoncement au sol, face du mur en z = +d/2 ; `cuts` = [[bas, haut, profondeur]…].
export function gaineFill(w, d, cuts) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        rnd = seeded(28);
    const [[d0, d1, dd], ...niches] = cuts;
    // porte : panneau peint à fleur du mur, petit jeu tout autour, serrure côté gauche (vu de face)
    B(g, -hw + 0.4, hw - 0.4, d0 + 0.4, d1 - 0.4, hd - dd + 0.3, hd - 0.2, MAT.gloss);
    Cyl(g, 1, 1, 0.8, -hw + 5, d1 - 10, hd + 0.1, MAT.metal, true);
    Cyl(g, 0.35, 0.35, 0.3, -hw + 5, d1 - 10, hd + 0.6, MAT.dark, true);
    const z0 = -hd,
        x0 = -hw + 0.5,
        x1 = hw - 0.5;
    const [[n0, n0t], [n1, n1t], [n2, n2t]] = niches;
    // niche basse : bol en grès, petite plante, pile de livres couchés
    bowl(g, x0 + 8, n0, z0 + 9, 5.5, 5, stoneware('cream'));
    herbPot(g, -2, n0, z0 + 9, 4.5, 0x4f8a44, rnd);
    bookStack(g, x1 - 11, n0, z0 + 9, 3, rnd);
    // niche du milieu : livres debout sur les deux tiers, petit vase noir à droite
    bookRow(g, x0, x0 + (x1 - x0) * 0.65, n1, z0, n1t - n1 - 1, rnd);
    Cyl(g, 2.5, 3.5, 13, x1 - 7, n1 + 6.5, z0 + 9, stoneware('black'));
    // niche haute : rangée de livres, quelques-uns couchés au bout
    bookRow(g, x0, x1 - 15, n2, z0, n2t - n2 - 1, rnd);
    bookStack(g, x1 - 7.5, n2, z0 + 9, 4, rnd);
    return g;
}

// Colonne de salle de bain blanche : porte en bas, niches ouvertes avec serviettes et papier.
function bathColumn(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        h = 180;
    const white = MAT.gloss;
    B(g, -hw, hw, 0, h, -hd, -hd + 1.5, white); // fond
    for (const sx of [-1, 1]) B(g, sx > 0 ? hw - 1.8 : -hw, sx > 0 ? hw : -hw + 1.8, 0, h, -hd, hd, white); // côtés
    for (const y of [8, 82, 118, 152, h - 2]) B(g, -hw, hw, y - 1.8, y, -hd, hd, white);
    B(g, -hw + 1.8, hw - 1.8, 0, 8, -hd + 2, hd - 2, MAT.dark); // socle, entre les côtés
    B(g, -hw + 0.3, hw - 0.3, 8.3, 80, hd - 1.8, hd, white); // porte
    B(g, hw - 5, hw - 3.5, 55, 75, hd, hd + 1.5, MAT.metal);
    // serviettes roulées (deux niveaux)
    const towel = [0xe9e3d6, 0xb9a88e, 0xe9e3d6];
    for (let i = 0; i < 3; i++) {
        const x = -hw + 7 + i * ((w - 14) / 2);
        Cyl(g, 5.5, 5.5, d - 6, x, 82 + 5.5, 1, std(towel[i], {roughness: 1}), true);
    }
    B(g, -hw + 3, hw - 3, 118, 128, -hd + 3, hd - 4, std(0xb9a88e, {roughness: 1})); // serviettes pliées
    B(g, -hw + 4, hw - 4, 128, 136, -hd + 4, hd - 5, std(0xe9e3d6, {roughness: 1}));
    // rouleaux de papier toilette
    for (const [x, y] of [[-8, 152], [4, 152], [-2, 162]]) Cyl(g, 5.5, 5.5, 10, x, y + 5, 0, std(0xfbfbf8, {roughness: 1}));
    return g;
}

// ---------- Sèche-serviettes électrique blanc 114 x 40 cm (Castorama FIO1140-400E1B) ----------

function towelRadiator(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        y0 = 60, // fixé au mur, bas à 60 cm du sol
        h = 114,
        z = -hd + 5.5; // axe des barreaux, à ~5 cm du mur
    const white = MAT.gloss;
    // collecteurs verticaux
    for (const x of [-hw + 1.5, hw - 1.5]) rod(g, [x, y0, z], [x, y0 + h, z], 1.5, white);
    // barreaux ronds, par groupes (espaces pour glisser les serviettes)
    const groups = [[5, 6], [40, 6], [78, 7]];
    for (const [start, n] of groups)
        for (let i = 0; i < n; i++) {
            const y = y0 + start + i * 4.2;
            rod(g, [-hw + 1.5, y, z], [hw - 1.5, y, z], 1.1, white);
        }
    // bouchons haut / bas et pattes de fixation murales
    for (const x of [-hw + 1.5, hw - 1.5]) {
        for (const y of [y0, y0 + h]) Cyl(g, 1.5, 1.5, 0.6, x, y, z, white);
        for (const y of [y0 + 20, y0 + h - 10]) rod(g, [x, y, -hd], [x, y, z], 0.7, white);
    }
    // boîtier de commande électrique en bas à droite
    B(g, hw - 9, hw - 1, y0 - 2, y0 + 14, z - 2, z + 3, white);
    // serviette pliée sur le groupe du milieu
    const towel = std(0xb9a88e, {roughness: 1});
    const top = y0 + 40 + 5 * 4.2 + 1.5;
    B(g, -hw + 5, hw - 5, top - 1.5, top, z - 2.5, z + 2.5, towel);
    B(g, -hw + 5, hw - 5, top - 34, top, z - 3.5, z - 2.5, towel); // pan arrière
    B(g, -hw + 5, hw - 5, top - 30, top, z + 2.5, z + 3.5, towel); // pan avant
    return g;
}

// ---------- Radiateur à panneaux (chauffage central, type 21) ----------

// Double panneau acier blanc à cannelures verticales, grille de convection sur le dessus,
// robinet thermostatique en haut à gauche, purgeur en haut à droite, tubes d'arrivée en bas à droite.
// `h` = hauteur du radiateur (cm), bas à 15 cm du sol.
function panelRadiator(w, d, h = 60) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        y0 = 15,
        y1 = y0 + h,
        zb = -hd + 3, // dos du panneau arrière (3 cm du mur, consoles)
        zf = hd; // face avant
    const white = MAT.gloss,
        dark = std(0x6e6e6a, {roughness: 0.8});
    // corps : deux panneaux et convecteur entre les deux (vu en sombre par la grille)
    B(g, -hw + 1, hw - 1, y0 + 1, y1 - 1, zb + 2, zf - 2, dark);
    B(g, -hw, hw, y0, y1, zb, zb + 2, white);
    B(g, -hw, hw, y0, y1, zf - 2, zf - 0.4, white);
    // cannelures verticales de la face avant
    for (let x = -hw + 4; x <= hw - 4; x += 5) B(g, x - 1.2, x + 1.2, y0 + 3, y1 - 3, zf - 0.4, zf, white);
    // joues latérales
    for (const s of [-1, 1]) B(g, s * hw - (s > 0 ? 0.5 : 0), s * hw + (s < 0 ? 0.5 : 0), y0, y1 - 0.5, zb + 2, zf - 2, white);
    // grille du dessus : lamelles perpendiculaires au mur
    for (let x = -hw + 1.5; x <= hw - 1.5; x += 1.4) B(g, x - 0.35, x + 0.35, y1 - 0.4, y1, zb + 2, zf - 2, white);
    // consoles murales
    for (const x of [-hw + 10, hw - 10]) B(g, x - 1.5, x + 1.5, y1 - 8, y1 - 3, -hd, zb, white);
    // robinet thermostatique (tête blanche horizontale) en haut à gauche, purgeur à droite
    const chrome = MAT.chrome;
    rod(g, [-hw, y1 - 4, zb + 4], [-hw - 3, y1 - 4, zb + 4], 0.9, chrome);
    rod(g, [-hw - 3, y1 - 4, zb + 4], [-hw - 10, y1 - 4, zb + 4], 2.4, white);
    rod(g, [hw, y1 - 4, zb + 4], [hw + 1.5, y1 - 4, zb + 4], 0.7, chrome);
    // tubes d'arrivée / retour en bas à droite, vers le sol
    for (const z of [zb + 1, zb + 4]) rod(g, [hw - 4, y0, z], [hw - 4, 0, z], 0.8, chrome);
    return g;
}

function tallPanelRadiator(w, d) {
    return panelRadiator(w, d, 70);
}

// ---------- Table basse / table à manger convertible : plateau noyer live edge, pieds bois noir ----------

// Tube rectangulaire (section a x b cm) entre deux points (cm), orienté pour que b soit horizontal.
function beam(g, p, q, a, b, mat) {
    const A = new THREE.Vector3(...p).divideScalar(100),
        Q = new THREE.Vector3(...q).divideScalar(100);
    const dir = Q.clone().sub(A);
    const m = new THREE.Mesh(new THREE.BoxGeometry(b / 100, dir.length(), a / 100), mat);
    m.position.copy(A).add(Q).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// Pied fuselé qui descend de l'origine (axe de la charnière) sur une longueur L, section centrée
// de a0 x b0 en haut à a1 x b1 en bas, incliné de `ang` (rad, > 0 : pied vers +x). Fil dans la longueur.
function taperedLeg(g, L, a0, a1, b0, b1, ang, mat) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    geo.translate(0.5, 0, 0);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const s = p.getX(i);
        p.setXYZ(i, (s * L) / 100, (p.getY(i) * (a0 + (a1 - a0) * s)) / 100, (p.getZ(i) * (b0 + (b1 - b0) * s)) / 100);
    }
    geo.rotateZ(-Math.PI / 2);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.rotation.z = ang;
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
}

// Inspirée de la table convertible de Family Handyman (familyhandyman.com/project/coffee-dining-table),
// ramenée à 120 x 80 et calée sur les photos du modèle live edge en chêne. Plateau en noyer à chants
// doublés (5 cm), deux traverses de fixation à ±28 cm du centre (environ au quart de la longueur).
// Sous chacune, à l'avant et à l'arrière, une paire de pieds assemblés à mi-bois en V (pied long +
// pied court à 80°, sans traverse) pivote sur une charnière à tête de boulon chromée :
// - table basse (35 cm) : les pieds longs partent en biais vers le centre, se croisent sous la
//   table et touchent le sol vers la charnière opposée (les paires de gauche et de droite sont
//   décalées en profondeur), les pieds courts descendent presque droits, un peu évasés : 8 pieds au sol ;
// - table à manger (75 cm) : les paires pivotent vers l'extérieur ; les pieds longs restent évasés
//   de 10° vers les bouts et les pieds courts viennent à plat contre le dessous du plateau, vers les bouts.
// `userData.setMode('coffee' | 'dining', instant)` choisit le mode, `userData.tick(dt)` anime la bascule
// (le plateau monte ou descend en suivant le pied long qui reste au sol).
function convertibleTable(w, d) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        t = 5, // épaisseur vue du plateau (panneau 2 cm + chants retombants 3 cm)
        slab = 2,
        band = 7, // largeur des bandes de doublage sous les bords
        xh = 28, // axe des charnières (le pied court rangé s'arrête avant le bout du plateau)
        P = 2.5, // axe sous les traverses de fixation
        R = 2.5, // demi-section des pieds en haut
        H = {coffee: 35, dining: 75},
        SPLAY = (10 * Math.PI) / 180, // évasement des pieds longs vers les bouts en table à manger
        ALPHA = Math.PI / 2 - SPLAY, // angle du V : pied court à plat sous le plateau en table à manger
        wood = walnutWood(),
        legWood = blackWood(); // pieds, têtes et chapes de charnière en bois noir
    const lift = new THREE.Group();
    g.add(lift);
    // live edge sur les longs côtés : bord ondulé (retrait 0 à LE cm), chant clair d'aubier,
    // légère contre-dépouille (la bande de doublage rentre un peu plus que le plateau)
    const LE = 3.2,
        UNDER = 1.2,
        sap = std(0x9a7650, {roughness: 0.85}),
        edge = (s, x) => {
            const p = s > 0 ? [0.7, 2.9, 4.1] : [2.2, 0.4, 5.3];
            const v = 0.5 + 0.28 * Math.sin(x * 0.045 + p[0]) + 0.14 * Math.sin(x * 0.13 + p[1]) + 0.08 * Math.sin(x * 0.31 + p[2]);
            return LE * Math.min(1, Math.max(0, v));
        },
        xs = [];
    for (let x = -hw; x < hw; x += 2) xs.push(x);
    xs.push(hw);
    // prisme vertical de y0 à y1 (cm) sur un contour [x, z] (cm)
    const prism = (pts, y0, y1) => {
        const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x / 100, -z / 100)));
        const geo = new THREE.ExtrudeGeometry(sh, {depth: (y1 - y0) / 100, bevelEnabled: false});
        geo.rotateX(-Math.PI / 2);
        geo.translate(0, y0 / 100, 0);
        const m = new THREE.Mesh(geo, [wood, sap]);
        m.castShadow = m.receiveShadow = true;
        lift.add(m);
    };
    prism([...xs.map((x) => [x, hd - edge(1, x)]), ...xs.toReversed().map((x) => [x, -hd + edge(-1, x)])], t - slab, t);
    for (const s of [-1, 1]) {
        prism([...xs.map((x) => [x, s * (hd - edge(s, x) - UNDER)]), [hw, s * (hd - band)], [-hw, s * (hd - band)]], 0, t - slab);
        B(lift, s > 0 ? hw - band : -hw, s > 0 ? hw : -hw + band, 0, t - slab, -hd + band, hd - band, wood);
        B(lift, s * xh - 7.5, s * xh + 7.5, 0, t - slab, -hd + band, hd - band, wood);
    }

    // pied long évasé de SPLAY en table à manger ; inclinaison φ vers le centre en table basse
    const reach = (L, a) => L * Math.cos(a) + R * Math.sin(Math.abs(a)), // hauteur entre l'axe et le sol
        Ld = (H.dining - t - P - R * Math.sin(SPLAY)) / Math.cos(SPLAY),
        Pc = H.coffee - t - P;
    let lo = 0,
        hi = Math.PI / 2;
    for (let i = 0; i < 40; i++) {
        const m = (lo + hi) / 2;
        reach(Ld, m) > Pc ? (lo = m) : (hi = m);
    }
    const phi = lo,
        gam = ALPHA - phi, // pied court en table basse
        S = (Pc - R * Math.sin(gam)) / Math.cos(gam);

    const pairs = [];
    for (const side of [1, -1]) {
        const end = new THREE.Group();
        end.scale.x = side; // bout gauche = miroir du bout droit
        lift.add(end);
        const zp = side > 0 ? hd - 9 : hd - 16; // paires décalées pour se croiser sans se toucher
        for (const z of [-zp, zp]) {
            B(end, xh - 1.5, xh + 1.5, -P, 0, z - 2.5, z + 2.5, legWood); // chape de charnière
            const p = new THREE.Group();
            p.position.set(xh / 100, -P / 100, z / 100);
            end.add(p);
            taperedLeg(p, Ld, 2 * R, 3.6, 2 * R, 3.6, 0, legWood);
            taperedLeg(p, S, 2 * R, 3.6, 2 * R, 3.6, ALPHA, legWood);
            Cyl(p, R, R, 2 * R, 0, 0, 0, legWood, true); // tête arrondie autour de l'axe
            Cyl(p, 0.9, 0.9, 0.5, 0, 0, Math.sign(z) * (R + 0.25), MAT.chrome, true); // tête de boulon
            pairs.push(p);
        }
    }

    // k : 0 = table basse, 1 = table à manger
    const ease = (v) => v * v * (3 - 2 * v);
    let k = 0,
        target = 0;
    const apply = () => {
        const a = -phi + (phi + SPLAY) * ease(k);
        for (const p of pairs) p.rotation.z = a;
        lift.position.y = (reach(Ld, a) + P) / 100;
    };
    g.userData.setMode = (mode, instant) => {
        target = mode === 'dining' ? 1 : 0;
        if (instant) k = target;
        apply();
    };
    g.userData.tick = (dt) => {
        if (k === target) return false;
        k = target > k ? Math.min(target, k + dt / 1.6) : Math.max(target, k - dt / 1.6);
        apply();
        return true;
    };
    apply();
    return g;
}

// ---------- Étagère IKEA KALLAX ----------

// Étagère IKEA KALLAX (2 cases de large, n de haut) : cadre extérieur épais (~3,9 cm),
// tablettes et montant intérieurs fins (~1,7 cm), cases d'environ 33,5 cm.
function kallax(w, d, h = 146.5, cols = 2, rows = 4) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        t = 3.9,
        ti = 1.7,
        mat = MAT.white;
    B(g, -hw, -hw + t, 0, h, -hd, hd, mat); // joues
    B(g, hw - t, hw, 0, h, -hd, hd, mat);
    B(g, -hw + t, hw - t, 0, t, -hd, hd, mat); // socle
    B(g, -hw + t, hw - t, h - t, h, -hd, hd, mat); // dessus
    const cw = (w - 2 * t - (cols - 1) * ti) / cols,
        ch = (h - 2 * t - (rows - 1) * ti) / rows;
    for (let i = 1; i < cols; i++) {
        const x = -hw + t + i * cw + (i - 1) * ti;
        B(g, x, x + ti, t, h - t, -hd, hd, mat);
    }
    for (let j = 1; j < rows; j++) {
        const y = t + j * ch + (j - 1) * ti;
        B(g, -hw + t, hw - t, y, y + ti, -hd, hd, mat);
    }
    return g;
}

// Rangée de livres debout, dos vers l'avant (+z), calée au fond de la case (z0 = fond).
const BOOK_COLORS = [0x2f3e5c, 0xe8e0cf, 0x8a3b2e, 0x4b6b4f, 0xc9a66b, 0x1f1f22, 0xa9b4bc, 0x6d4c63, 0xd8c3a5, 0x3b5f73];
function bookRow(g, x0, x1, y, z0, maxH, rnd) {
    let x = x0;
    while (x < x1 - 1.5) {
        const t = Math.min(1.6 + rnd() * 2.6, x1 - x),
            h = Math.min(maxH, 19 + rnd() * 9),
            dd = 13 + rnd() * 7;
        B(g, x, x + t - 0.15, y, y + h, z0, z0 + dd, std(BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)], {roughness: 0.8}));
        x += t;
    }
}

// Pile de livres couchés, centrée en (cx, cz).
function bookStack(g, cx, y, cz, n, rnd) {
    for (let i = 0; i < n; i++) {
        const w = 15 + rnd() * 7,
            dd = 11 + rnd() * 6,
            t = 1.8 + rnd() * 1.8,
            dx = (rnd() - 0.5) * 2;
        B(g, cx - w / 2 + dx, cx + w / 2 + dx, y, y + t, cz - dd / 2, cz + dd / 2, std(BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)], {roughness: 0.8}));
        y += t;
    }
    return y;
}

// Feuille de pothos : cœur pointu, légèrement creusé. Base en (0, 0), pointe en (0, L), face +z.
function pothosLeafGeo(L) {
    const s = new THREE.Shape(),
        W = L * 0.8;
    s.moveTo(0, 0.08 * L);
    s.bezierCurveTo(0.25 * W, -0.08 * L, 0.62 * W, 0.12 * L, 0.5 * W, 0.42 * L);
    s.bezierCurveTo(0.4 * W, 0.7 * L, 0.12 * W, 0.86 * L, 0, L);
    s.bezierCurveTo(-0.12 * W, 0.86 * L, -0.4 * W, 0.7 * L, -0.5 * W, 0.42 * L);
    s.bezierCurveTo(-0.62 * W, 0.12 * L, -0.25 * W, -0.08 * L, 0, 0.08 * L);
    const geo = new THREE.ShapeGeometry(s, 5);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i) / W;
        p.setZ(i, x * x * 0.3 * W);
    }
    geo.scale(0.01, 0.01, 0.01);
    geo.computeVertexNormals();
    return geo;
}

// Pothos doré en pot posé en (x, y, z) : touffe de feuilles sur le pot et lianes qui retombent.
// `vines` = listes de points [x, y, z] (cm) que suit chaque liane, depuis le pot.
function pothos(g, x, y, z, vines, rnd) {
    const potH = 12;
    Cyl(g, 7.5, 6, potH, x, y + potH / 2, z, std(0xf0ece4, {roughness: 0.5}));
    Cyl(g, 6.8, 6.8, 0.6, x, y + potH - 0.8, z, std(0x3b2a1e, {roughness: 1}));
    const mats = [
        std(0x3f7d34, {roughness: 0.55, side: THREE.DoubleSide}),
        std(0x5a9440, {roughness: 0.55, side: THREE.DoubleSide}),
        std(0x8fae4a, {roughness: 0.55, side: THREE.DoubleSide}), // panachure jaune
    ];
    const stem = std(0x5b7d3a, {roughness: 0.8});
    const geos = [pothosLeafGeo(6), pothosLeafGeo(7.5), pothosLeafGeo(9)];
    const leaf = (px, py, pz, yaw, tipDown) => {
        const piv = new THREE.Object3D();
        piv.position.set(px / 100, py / 100, pz / 100);
        piv.rotation.order = 'YXZ';
        piv.rotation.y = yaw + (rnd() - 0.5) * 0.8;
        const m = new THREE.Mesh(geos[Math.floor(rnd() * 3)], mats[rnd() < 0.25 ? 2 : rnd() < 0.5 ? 1 : 0]);
        m.rotation.order = 'ZXY';
        m.rotation.z = tipDown ? Math.PI + (rnd() - 0.5) * 1.6 : (rnd() - 0.5) * 1.6;
        m.rotation.x = tipDown ? 0.5 + rnd() * 0.4 : -0.5 - rnd() * 0.5;
        m.castShadow = true;
        piv.add(m);
        g.add(piv);
    };
    // touffe sur le pot
    for (let i = 0; i < 14; i++) {
        const a = rnd() * Math.PI * 2,
            r = 2 + rnd() * 6;
        leaf(x + Math.cos(a) * r, y + potH + 1 + rnd() * 7, z + Math.sin(a) * r, Math.PI / 2 - a, false);
    }
    // lianes : feuilles alternées tous les ~4,5 cm, orientées vers l'extérieur
    for (const pts of vines) {
        const P = [[x, y + potH, z], ...pts];
        for (let i = 1; i < P.length; i++) rod(g, P[i - 1], P[i], 0.22, stem);
        let side = 1;
        for (let i = 1; i < P.length; i++) {
            const [ax, ay, az] = P[i - 1],
                [bx, by, bz] = P[i];
            const len = Math.hypot(bx - ax, by - ay, bz - az),
                n = Math.max(1, Math.round(len / 4.5));
            const down = by < ay - 2,
                yaw = Math.atan2(bx - x, bz - z);
            for (let k = 0; k < n; k++) {
                const t = (k + 0.5) / n;
                leaf(ax + (bx - ax) * t + side * 1.2, ay + (by - ay) * t, az + (bz - az) * t, yaw, down);
                side = -side;
            }
        }
    }
}

// KALLAX de la chambre garnie : boîtes en tissu, livres, déco, pothos sur le dessus.
function kallaxDecor(w, d) {
    const h = 146.5,
        g = kallax(w, d, h),
        hw = w / 2,
        hd = d / 2,
        t = 3.9,
        ti = 1.7,
        cw = (w - 2 * t - ti) / 2,
        ch = (h - 2 * t - 3 * ti) / 4,
        rnd = seeded(2024);
    const cx = (c) => -hw + t + c * (cw + ti), // bord gauche de la colonne c
        cy = (r) => t + r * (ch + ti); // fond de la rangée r
    const z0 = -hd + 1.5;
    // rangée du bas : deux boîtes en tissu (type DRÖNA) beige et gris
    storageBox(g, cx(0) + 0.5, cx(0) + cw - 0.5, cy(0), -hd + 2, hd - 0.8, ch - 1.5, 0xcdbfa6);
    storageBox(g, cx(1) + 0.5, cx(1) + cw - 0.5, cy(0), -hd + 2, hd - 0.8, ch - 1.5, 0x8d8f8c);
    // 2e rangée : livres à gauche, boîte kraft à droite
    bookRow(g, cx(0) + 0.5, cx(0) + cw - 0.5, cy(1), z0, ch - 1, rnd);
    storageBox(g, cx(1) + 0.5, cx(1) + cw - 0.5, cy(1), -hd + 2, hd - 0.8, ch - 1.5, 0xa37a50);
    // 3e rangée : vase en grès + pile de livres à gauche, demi-rangée de livres + bougie à droite
    const top2 = bookStack(g, cx(0) + 10, cy(2), 0, 3, rnd);
    Cyl(g, 3, 4.5, 16, cx(0) + 25, cy(2) + 8, -2, std(0xb59a7a, {roughness: 0.9}));
    Cyl(g, 1.6, 3, 4, cx(0) + 25, cy(2) + 18, -2, std(0xb59a7a, {roughness: 0.9}));
    for (const [dx, hh] of [[-1, 30], [0.8, 26], [-0.2, 22]]) rod(g, [cx(0) + 25, cy(2) + 18, -2], [cx(0) + 25 + dx * 5, cy(2) + hh, -2 + dx * 2], 0.15, std(0xb8a07a, {roughness: 1})); // herbes séchées
    Cyl(g, 3, 3, 0.4, cx(0) + 10, top2 + 0.2, 0, std(0x1f1f22, {roughness: 0.6})); // dessous de verre
    bookRow(g, cx(1) + 0.5, cx(1) + 17, cy(2), z0, ch - 1, rnd);
    Cyl(g, 3.5, 3.5, 7, cx(1) + 25, cy(2) + 3.5, 4, std(0xf4efe6, {roughness: 0.7})); // bougie en verre
    Cyl(g, 3.6, 3.6, 0.3, cx(1) + 25, cy(2) + 7.15, 4, std(0x2a2c30, {roughness: 0.4}));
    // rangée du haut : cadre photo + petite pile à gauche, livres penchés + objet en grès à droite
    B(g, cx(0) + 4, cx(0) + 20, cy(3), cy(3) + 21, -hd + 4, -hd + 5.5, std(0x1f1f22, {roughness: 0.5}));
    B(g, cx(0) + 5.8, cx(0) + 18.2, cy(3) + 1.8, cy(3) + 19.2, -hd + 5.5, -hd + 5.6, std(0xd9cdb8, {roughness: 0.9}));
    bookStack(g, cx(0) + 25, cy(3), 6, 2, rnd);
    bookRow(g, cx(1) + 0.5, cx(1) + 12, cy(3), z0, ch - 1, rnd);
    const lean = new THREE.Group();
    bookRow(lean, 0, 6, 0, z0, ch - 4, rnd);
    lean.position.set((cx(1) + 12.2) / 100, cy(3) / 100, 0);
    lean.rotation.z = -0.32;
    g.add(lean);
    Cyl(g, 4.5, 4.5, 9, cx(1) + 25, cy(3) + 4.5, 2, std(0x6f7d6a, {roughness: 0.85}));
    // dessus : pile de livres à gauche, pothos à droite dont les lianes retombent devant et sur le côté
    bookStack(g, -hw + 14, h, -2, 2, rnd);
    const px = hw - 14,
        pz = -2,
        fz = hd + 1.2,
        sx = hw + 1.2;
    pothos(g, px, h, pz, [
        [[px - 6, h + 2, fz - 4], [px - 9, h + 0.5, fz], [px - 10, h - 25, fz + 1.5], [px - 7, h - 52, fz + 2]],
        [[px + 2, h + 2, fz - 3], [px + 3, h + 0.5, fz], [px + 4, h - 30, fz + 1.5], [px + 1, h - 70, fz + 2.5]],
        [[sx - 4, h + 2, pz + 4], [sx, h + 0.5, pz + 6], [sx + 1.5, h - 35, pz + 10], [sx + 2, h - 60, pz + 8]],
        [[px - 16, h + 1.5, pz - 2], [px - 26, h + 0.5, pz + 4], [px - 30, h + 0.5, fz - 3]],
    ], rnd);
    return g;
}

// Salon de jardin bas : structure aluminium anthracite, coussins écrus. Assise à 28 cm, dossier à 62 cm.
// Face avant vers +z ; `seats` = nombre de places (canapé 2 places ou fauteuil 1 place).
const gardenFrame = std(0x2c2e31, {roughness: 0.5, metalness: 0.4, envMap: MAT.chrome.envMap});
const gardenCushion = std(0xd9d2c3, {roughness: 0.95});
function gardenSeat(w, d, seats) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        aw = 9; // accoudoirs
    for (const sx of [-1, 1]) {
        B(g, sx > 0 ? hw - aw : -hw, sx > 0 ? hw : -hw + aw, 12, 42, -hd, hd, gardenFrame);
        B(g, sx * (hw - 3) - 2, sx * (hw - 3) + 2, 0, 12, -hd + 3, hd - 3, gardenFrame); // pieds
    }
    B(g, -hw, hw, 12, 24, -hd, hd, gardenFrame); // assise
    B(g, -hw, hw, 12, 62, -hd, -hd + 6, gardenFrame); // dossier
    const iw = w - 2 * aw,
        cw = iw / seats;
    for (let i = 0; i < seats; i++) {
        const x0 = -iw / 2 + i * cw + 0.5,
            x1 = x0 + cw - 1;
        RB(g, x0, x1, 24, 34, -hd + 6, hd - 1, 3, gardenCushion);
        RB(g, x0, x1, 34, 62, -hd + 6, -hd + 17, 4, gardenCushion);
    }
    return g;
}
const gardenSofa = (w, d) => gardenSeat(w, d, 2);

// Table basse de jardin faite maison (bois de récup grisé par le soleil, plateau = 1 carreau 60 x 60 gris
// effet béton) : 70 x 70 x H40. Cadre de 5 cm en onglet autour du carreau, 4 pieds carrés 6 x 6 aux angles
// sous le cadre, traverses sous le plateau entre les pieds.
let concreteTileMat;
function reclaimedTileTable(w, d) {
    const g = new THREE.Group(),
        H = 40,
        fw = 5, // largeur du cadre
        ft = 4, // épaisseur du cadre
        leg = 6,
        hw = w / 2,
        hd = d / 2;
    // bois de récup : teintes brun grisé légèrement différentes d'une pièce à l'autre
    const woods = [0x7d6a55, 0x857260, 0x76644f, 0x8a7a68].map((c) => std(c, {roughness: 0.9}));
    if (!concreteTileMat) {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        const x = c.getContext('2d');
        x.fillStyle = '#9d9c97';
        x.fillRect(0, 0, 256, 256);
        let seed = 7;
        const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
        // nuages clairs/sombres puis piqûres
        for (let i = 0; i < 90; i++) {
            const v = 140 + Math.floor(rnd() * 40);
            x.fillStyle = `rgba(${v},${v},${v - 4},0.10)`;
            x.beginPath();
            x.arc(rnd() * 256, rnd() * 256, 10 + rnd() * 40, 0, Math.PI * 2);
            x.fill();
        }
        for (let i = 0; i < 1400; i++) {
            const v = rnd() < 0.5 ? 110 : 185;
            x.fillStyle = `rgba(${v},${v},${v},0.35)`;
            x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd(), 1 + rnd());
        }
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        concreteTileMat = std(0xffffff, {map: t, roughness: 0.8});
    }
    // pieds aux angles, sous le cadre
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sz], i) => {
        const x0 = sx * (hw - leg / 2),
            z0 = sz * (hd - leg / 2);
        B(g, x0 - leg / 2, x0 + leg / 2, 0, H - ft, z0 - leg / 2, z0 + leg / 2, woods[i]);
    });
    // traverses entre les pieds, en retrait de 1 cm des faces extérieures
    const ty0 = H - ft - 8, ty1 = H - ft, tt = 2.5;
    B(g, -hw + leg, hw - leg, ty0, ty1, -hd + 1, -hd + 1 + tt, woods[1]);
    B(g, -hw + leg, hw - leg, ty0, ty1, hd - 1 - tt, hd - 1, woods[2]);
    B(g, -hw + 1, -hw + 1 + tt, ty0, ty1, -hd + leg, hd - leg, woods[3]);
    B(g, hw - 1 - tt, hw - 1, ty0, ty1, -hd + leg, hd - leg, woods[0]);
    // support du carreau (contreplaqué) puis carreau affleurant le haut du cadre
    B(g, -hw + fw, hw - fw, H - ft, H - 1.2, -hd + fw, hd - fw, woods[1]);
    B(g, -hw + fw + 0.1, hw - fw - 0.1, H - 1.2, H - 0.1, -hd + fw + 0.1, hd - fw - 0.1, concreteTileMat);
    // cadre : 4 planches trapézoïdales en onglet (forme en m, y du shape = -z monde, symétrique ici)
    const m = (v) => v / 100;
    const board = (pts, mat) => prism(g, new THREE.Shape(pts.map(([px, pz]) => new THREE.Vector2(m(px), m(-pz)))), H - ft, H, mat);
    board([[-hw, -hd], [hw, -hd], [hw - fw, -hd + fw], [-hw + fw, -hd + fw]], woods[0]);
    board([[hw, hd], [-hw, hd], [-hw + fw, hd - fw], [hw - fw, hd - fw]], woods[2]);
    board([[-hw, hd], [-hw, -hd], [-hw + fw, -hd + fw], [-hw + fw, hd - fw]], woods[3]);
    board([[hw, -hd], [hw, hd], [hw - fw, hd - fw], [hw - fw, -hd + fw]], woods[1]);
    return g;
}

// IKEA GLADOM (504.119.90) : table/plateau Ø45 x 53 cm en acier laqué noir, plateau amovible à bord relevé,
// 4 pieds tubulaires légèrement évasés reliés par un croisillon.
function gladomTable(w, d) {
    const g = new THREE.Group(),
        r = Math.min(w, d) / 2,
        black = std(0x151515, {roughness: 0.45, metalness: 0.5, envMap: MAT.chrome.envMap});
    // plateau : fond + bord relevé (cylindre ouvert, double face)
    Cyl(g, r - 0.3, r - 0.3, 0.8, 0, 49.9, 0, black);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(r / 100, (r - 0.4) / 100, 0.035, 48, 1, true), std(0x151515, {roughness: 0.45, metalness: 0.5, envMap: MAT.chrome.envMap, side: THREE.DoubleSide}));
    rim.position.y = 0.5125;
    rim.castShadow = rim.receiveShadow = true;
    g.add(rim);
    // anneau support sous le plateau
    const ring = new THREE.Mesh(new THREE.TorusGeometry((r - 4) / 100, 0.006, 8, 48), black);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.489;
    g.add(ring);
    // pieds : de l'anneau vers le sol, légèrement évasés
    const feet = [];
    for (let i = 0; i < 4; i++) {
        const a = Math.PI / 4 + (i * Math.PI) / 2,
            c = Math.cos(a),
            s = Math.sin(a);
        rod(g, [c * (r - 4), 48.9, s * (r - 4)], [c * (r - 1), 0.6, s * (r - 1)], 0.7, black);
        Cyl(g, 0.9, 0.9, 0.6, c * (r - 1), 0.3, s * (r - 1), std(0x222222, {roughness: 0.9}));
        feet.push([c, s]);
    }
    // croisillon à mi-hauteur entre les pieds opposés
    const k = (r - 4) + ((r - 1) - (r - 4)) * (48.9 - 18) / 48.3;
    rod(g, [feet[0][0] * k, 18, feet[0][1] * k], [feet[2][0] * k, 18, feet[2][1] * k], 0.5, black);
    rod(g, [feet[1][0] * k, 18.6, feet[1][1] * k], [feet[3][0] * k, 18.6, feet[3][1] * k], 0.5, black);
    return g;
}

// ---------- Moulin à poivre, pot à sel en bois, huile d'olive ----------
// Posés sur le plan de travail à droite des plaques : poser avec `elev` (plan à 90 cm).
function condiments() {
    const g = new THREE.Group();
    const wood = std(0x6b4630, {roughness: 0.6});
    const lightWood = std(0xb98a58, {roughness: 0.7});
    const glass = std(0x2c4a1f, {roughness: 0.15, metalness: 0.1});
    // moulin à poivre : fût en noyer galbé, chapeau, bouton en inox
    Cyl(g, 2.6, 3.4, 4, -7, 2, 0, wood);
    Cyl(g, 1.9, 2.6, 8, -7, 8, 0, wood);
    Cyl(g, 2.3, 1.9, 2, -7, 13, 0, wood);
    Cyl(g, 0.6, 0.6, 1.4, -7, 15.2, 0, MAT.metal);
    Cyl(g, 1.4, 1.4, 0.5, -7, 16.1, 0, MAT.metal);
    // pot à sel en bois clair, sel visible
    Cyl(g, 4, 3.6, 5.5, 1, 2.75, 0, lightWood);
    Cyl(g, 3.2, 3.2, 0.2, 1, 5.5, 0, MAT.white);
    // bouteille d'huile d'olive : verre vert, épaulement, goulot, bouchon doseur, étiquette
    const bx = 9;
    Cyl(g, 3.4, 3.4, 12, bx, 6, 0, glass);
    Cyl(g, 1.3, 3.4, 4, bx, 14, 0, glass);
    Cyl(g, 1.3, 1.3, 6, bx, 19, 0, glass);
    Cyl(g, 1.5, 1.5, 2.5, bx, 23.2, 0, MAT.metal);
    B(g, bx - 2.2, bx + 2.2, 3, 11, 3.4, 3.5, MAT.white);
    B(g, bx - 1.5, bx + 1.5, 7, 9, 3.5, 3.55, MAT.dark);
    return g;
}

// ---------- Petits meubles blancs, à côté du bar ----------

const paintWhite = std(0xf3f2ee, {roughness: 0.5});

// Bouteille en révolution : corps, épaulement, goulot (cm).
function bottle(g, x, y, z, color, h = 30, r = 3.7) {
    const pts = [[0, 0], [r, 0], [r, 0.4], [r, h * 0.6], [r * 0.45, h * 0.8], [r * 0.45, h - 1.5], [r * 0.52, h - 1.5], [r * 0.52, h], [0, h]].map(
        ([a, b]) => new THREE.Vector2(a / 100, b / 100),
    );
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), std(color, {roughness: 0.12, metalness: 0.1}));
    m.position.set(x / 100, y / 100, z / 100);
    m.castShadow = true;
    g.add(m);
}

// Étagère ouverte en noyer, en bout de bar : elle enveloppe tout le bar en profondeur (dos compris) et prolonge l'étagère
// du dos, avec la même épaisseur (w = 15 cm). Collée au caisson voisin (côté +x), arrondie à son bout libre (-x).
// Casiers irréguliers, ouverts côté bout libre : trois colonnes de largeurs différentes, planches à des hauteurs
// différentes, un petit casier cloisonné. Dessus en bois à hauteur `top`. Origine au centre de l'emprise ; séjour = -z.
function roundedShelf(w, d, top = 90) {
    const g = new THREE.Group(),
        hw = w / 2,
        hd = d / 2,
        R = 7,
        t = 1.8,
        m = (v) => v / 100;
    const veneer = walnutWood();
    const board = (y0, y1) => prism(g, barShape(m(w), m(d), m(R)), y0, y1, veneer);
    B(g, -hw + 1, hw - 1, 0, 6, -hd + 2, hd - 14, veneer); // socle en retrait
    board(6, 6 + t);
    board(top - 2.2, top);
    for (const s of [-1, 1]) B(g, -hw + R, hw, 6 + t, top - 2.2, s < 0 ? -hd : hd - t, s < 0 ? -hd + t : hd, veneer); // joues
    B(g, hw - t, hw, 6, top - 2.2, -hd, hd, veneer); // fond côté caissons
    const x0 = -hw + 1.2,
        x1 = hw - t,
        zi0 = -hd + t,
        zi1 = hd - t,
        L = zi1 - zi0,
        c1 = zi0 + L * 0.26,
        c2 = zi0 + L * 0.56;
    for (const c of [c1, c2]) B(g, x0, x1, 6 + t, top - 2.2, c - t / 2, c + t / 2, veneer);
    const cols = [
        [zi0, c1 - t / 2],
        [c1 + t / 2, c2 - t / 2],
        [c2 + t / 2, zi1],
    ];
    const at = (k, f) => cols[k][0] + (cols[k][1] - cols[k][0]) * f;
    const shelves = [[30, 60], [22, 46, 68], [38, 64]];
    shelves.forEach((ys, k) => ys.forEach((y) => B(g, x0, x1, y, y + t, cols[k][0], cols[k][1], veneer)));
    B(g, x0, x1, 64 + t, top - 2.2, at(2, 0.45) - t / 2, at(2, 0.45) + t / 2, veneer); // petit casier cloisonné en haut
    const cx = -0.5,
        y0 = 6 + t;
    // colonne 1 (étroite)
    bottle(g, cx, y0, at(0, 0.3), 0x1f3a24, 24, 3.2);
    bottle(g, cx, y0, at(0, 0.72), 0x2b1d20, 20, 3.0);
    stemGlass(g, cx, 30 + t, at(0, 0.28));
    stemGlass(g, cx, 30 + t, at(0, 0.72));
    bottle(g, cx, 60 + t, at(0, 0.3), 0x6b3a14, 25, 3.3);
    mug(g, cx, 60 + t, at(0, 0.75), 0xe8e0cf, 3.2, 8);
    // colonne 2
    mug(g, cx, y0, at(1, 0.28), 0xb5563a, 3.6, 8);
    mug(g, cx, y0, at(1, 0.72), 0x3a3d41, 3.6, 8);
    [[0.25, 0x7c8f6b], [0.75, 0xd9a43a]].forEach(([f, c]) => Cyl(g, 3.5, 3.5, 12, cx, 22 + t + 6, at(1, f), std(c, {roughness: 0.35, metalness: 0.4})));
    for (const f of [0.28, 0.72]) Cyl(g, 3.2, 2.8, 9, cx, 46 + t + 4.5, at(1, f), MAT.glass);
    mug(g, cx, 68 + t, at(1, 0.5), 0x7c8f6b, 3.6, 8);
    // colonne 3 (large)
    [[0.1, 0x5f7a3a, 29, 3.4], [0.24, 0xcfe0d8, 26, 3.2], [0.38, 0x1f3a24, 27, 3.3], [0.52, 0x6b3a14, 24, 3.3], [0.66, 0x2b1d20, 29, 3.4], [0.88, 0xd9e8e4, 22, 3.8]].forEach(([f, c, h, r]) => bottle(g, cx, y0, at(2, f), c, h, r));
    Cyl(g, 3.6, 3, 17, cx, 38 + t + 8.5, at(2, 0.2), MAT.chrome);
    Cyl(g, 2.2, 3.2, 5, cx, 38 + t + 19.5, at(2, 0.2), MAT.chrome);
    bottle(g, cx, 38 + t, at(2, 0.5), 0xd9e8e4, 22, 4);
    mug(g, cx, 38 + t, at(2, 0.78), 0xb5563a, 3.6, 8);
    mug(g, cx, 64 + t, at(2, 0.22), 0xe8e0cf, 3.6, 8);
    bottle(g, cx, 64 + t, at(2, 0.72), 0x6b3a14, 14, 3);
    mug(g, cx, 64 + t, at(2, 0.93), 0x3a3d41, 3, 7);
    return g;
}

// Mug en céramique avec anse (base en y), anse côté +x.
function mug(g, x, y, z, color, r = 4, h = 9) {
    const mat = std(color, {roughness: 0.3});
    Cyl(g, r, r * 0.92, h, x, y + h / 2, z, mat);
    const handle = new THREE.Mesh(new THREE.TorusGeometry((h * 0.28) / 100, 0.006, 6, 14, Math.PI), mat);
    handle.rotation.z = -Math.PI / 2;
    handle.position.set((x + r) / 100, (y + h * 0.5) / 100, z / 100);
    g.add(handle);
}

// Théière en fonte ronde : corps en révolution, bec, couvercle et anse (base en y).
function teapot(g, x, y, z) {
    const iron = std(0x2b2d2c, {roughness: 0.55, metalness: 0.4});
    const pts = [];
    for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        pts.push(new THREE.Vector2((5 + 3.5 * Math.sin(t * Math.PI)) / 100, (11 * t) / 100));
    }
    const body = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), ...pts], 24), iron);
    body.position.set(x / 100, y / 100, z / 100);
    body.castShadow = true;
    g.add(body);
    Cyl(g, 4.2, 4.6, 1.2, x, y + 11.6, z, iron);
    Cyl(g, 0.8, 1, 1.5, x, y + 12.9, z, iron);
    const spout = Cyl(g, 0.7, 1.5, 7, x - 9.5, y + 7.5, z, iron);
    spout.rotation.z = 0.9;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.004, 6, 20, Math.PI), iron);
    handle.position.set(x / 100, (y + 12) / 100, z / 100);
    g.add(handle);
}

// Dos du bar côté séjour : étagère fine en noyer (profondeur `depth`), fond miroir, deux niveaux sur trois travées,
// garnie d'accessoires de bar (bouteilles, verres, shaker) et de thé (théière, tasses, boîtes). Face avant vers -z,
// fond posé contre le dos des caissons en z = zb. Dessus à 90 cm, au niveau du plan de travail.
function barBackShelf(g, x0, x1, zb, depth) {
    const veneer = walnutWood(),
        zf = zb - depth,
        t = 1.8,
        mid = 46,
        top = 90,
        bays = 3,
        bw = (x1 - x0) / bays;
    B(g, x0 + 1, x1 - 1, 0, 6, zf + 2, zb, veneer); // socle en retrait
    B(g, x0, x1, 6, 6 + t, zf, zb, veneer);
    B(g, x0, x1, mid, mid + t, zf, zb, veneer);
    B(g, x0, x1, top - 2.2, top, zf, zb, veneer);
    for (let i = 0; i <= bays; i++) {
        const x = x0 + i * bw;
        B(g, Math.max(x0, x - t / 2), Math.min(x1, x + t / 2), 6, top - 2.2, zf, zb, veneer);
    }
    B(g, x0 + t, x1 - t, 6 + t, top - 2.2, zb - 0.6, zb, MAT.mirror);
    const y1 = 6 + t,
        y2 = mid + t,
        zc = zb - depth / 2,
        bx = (i, f) => x0 + i * bw + f * bw;
    // travée 1 : bouteilles en bas, verres à pied et tumblers en haut
    [[0.2, 0x1f3a24, 30], [0.42, 0x6b3a14, 26], [0.62, 0xcfe0d8, 28], [0.82, 0x2b1d20, 31]].forEach(([f, c, h]) => bottle(g, bx(0, f), y1, zc, c, h, 3.4));
    for (const f of [0.18, 0.38, 0.58]) stemGlass(g, bx(0, f), y2, zc);
    for (const f of [0.78, 0.88]) Cyl(g, 3.2, 2.8, 9, bx(0, f), y2 + 4.5, zc - 2 + (f > 0.8 ? 4 : 0), MAT.glass);
    // travée 2 : théière et boîtes à thé en haut, pile de tasses et soucoupes en bas
    teapot(g, bx(1, 0.32), y2, zc);
    [[0.62, 0x7c8f6b], [0.74, 0xb5563a], [0.86, 0xd9a43a]].forEach(([f, c]) => Cyl(g, 3.5, 3.5, 12, bx(1, f), y2 + 6, zc, std(c, {roughness: 0.35, metalness: 0.4})));
    for (let i = 0; i < 3; i++) Cyl(g, 7, 6, 1, bx(1, 0.25), y1 + 0.5 + i * 1.1, zc, std(0xf1eee8, {roughness: 0.3}));
    for (let i = 0; i < 2; i++) mug(g, bx(1, 0.25), y1 + 3.3 + i * 7.2, zc, 0xf1eee8, 3.8, 7);
    mug(g, bx(1, 0.55), y1, zc, 0x3a3d41);
    mug(g, bx(1, 0.78), y1, zc, 0xb5563a);
    // travée 3 : shaker, carafe et bouteilles en bas, mugs et bocal de thé en haut
    Cyl(g, 4, 3.2, 18, bx(2, 0.2), y1 + 9, zc, MAT.chrome);
    Cyl(g, 2.2, 3.5, 5, bx(2, 0.2), y1 + 20.5, zc, MAT.chrome);
    bottle(g, bx(2, 0.45), y1, zc, 0xd9e8e4, 24, 4.5);
    bottle(g, bx(2, 0.68), y1, zc, 0x5f7a3a, 29, 3.4);
    bottle(g, bx(2, 0.86), y1, zc, 0x2b1d20, 30, 3.6);
    for (const [f, c] of [[0.2, 0x7c8f6b], [0.42, 0xe8e0cf]]) mug(g, bx(2, f), y2, zc, c);
    Cyl(g, 5, 5, 15, bx(2, 0.72), y2 + 7.5, zc, MAT.glass);
    Cyl(g, 4.6, 4.6, 9, bx(2, 0.72), y2 + 4.6, zc, std(0x6b4a2a, {roughness: 0.9}));
    Cyl(g, 5.2, 5.2, 2, bx(2, 0.72), y2 + 16, zc, MAT.walnut);
}

// Poubelle à pédale SONGMICS PLUSHIC LTB593E01 (30 L, inox argent, couvercle noir) : ~34 x 28,5 x 54,4 cm
// (dimensions de la gamme, non confirmées pour cette référence). Origine au sol, centrée en (x, z), pédale côté +z.
function pedalBin(g, x, z) {
    const bw = 34,
        bd = 28.5,
        bh = 54.4;
    const steel = std(0xc3c6ca, {roughness: 0.3, metalness: 0.8, envMap: MAT.chrome.envMap});
    B(g, x - bw / 2, x + bw / 2, 3, bh - 4, z - bd / 2, z + bd / 2, steel);
    B(g, x - bw / 2 + 1, x + bw / 2 - 1, 0, 3, z - bd / 2 + 1, z + bd / 2 - 1, MAT.matteBlack); // socle
    B(g, x - bw / 2 - 0.3, x + bw / 2 + 0.3, bh - 4, bh, z - bd / 2 - 0.3, z + bd / 2 + 0.3, MAT.matteBlack); // couvercle
    B(g, x - 5, x + 5, 0.5, 2.2, z + bd / 2, z + bd / 2 + 7, MAT.matteBlack); // pédale
}

// Bar : trois caissons blancs (60, 30 et 40 cm), façades blanches à poignées barre de 16 cm, sous un plan de travail stratifié gris de
// 186 x 63,5 x 2,8 cm (gabarit IKEA standard) arrondi en bout, qui couvre aussi l'étagère ouverte. Côté +x : contre la cloison.
// 1 : congélateur top Thomson THTTFZ5WH ; niche poubelle de 36 cm ; 2 : grand tiroir ; 3 : 5 tiroirs (en bout).
// Façades côté cuisine (+z local) ; côté séjour, étagère fine en noyer à fond miroir de 20 cm sur toute la longueur
// des caissons. Le meuble est construit puis miroité en x pour que le mur reste côté +x.
function ikeaBar(w, d) {
    const g = new THREE.Group(),
        m = (v) => v / 100,
        hw = w / 2,
        hd = d / 2,
        cd = 60, // profondeur des caissons
        back = 15, // profondeur de l'étagère côté séjour (150 mm)
        z0 = -hd + back, // dos des caissons : emprise = 15 + 63,5 (plan de travail) = 78,5 cm
        z1 = z0 + cd,
        cws = [60, 30, 40], // largeurs des caissons depuis le mur
        gap = 36, // niche de la poubelle entre le congélateur et les tiroirs
        top = 87.2; // dessus des caissons (plan : 87,2 -> 90)
    const cx = cws.map((cw, i) => hw - cws.slice(0, i).reduce((a, b) => a + b, 0) - (i > 0 ? gap : 0) - cw / 2);
    const drawers = (x, n, CW) => {
        const fh = (top - 6.5) / n;
        for (let i = 0; i < n; i++) {
            const y0 = 6.5 + i * fh + 0.2,
                y1 = 6.5 + (i + 1) * fh - 0.2;
            B(g, x - CW / 2 + 0.4, x + CW / 2 - 0.4, y0, y1, z1 - 1.8, z1, paintWhite);
            barHandle(g, x, y1 - Math.min(5, fh / 3), z1);
        }
    };
    // caissons : socle en retrait, joues, fond, dessus
    cx.forEach((x, i) => {
        const CW = cws[i];
        B(g, x - CW / 2 + 1, x + CW / 2 - 1, 0, 6, z0 + 1, z1 - 4, paintWhite);
        B(g, x - CW / 2, x - CW / 2 + 1.8, 6, top, z0 + 1, z1 - 1.8, paintWhite);
        B(g, x + CW / 2 - 1.8, x + CW / 2, 6, top, z0 + 1, z1 - 1.8, paintWhite);
        B(g, x - CW / 2, x + CW / 2, 6, 7.8, z0 + 1, z1 - 1.8, paintWhite);
        B(g, x - CW / 2, x + CW / 2, top - 1.8, top, z0 + 1, z1 - 1.8, paintWhite);
        B(g, x - CW / 2, x + CW / 2, 6, top, z0, z0 + 1, paintWhite);
    });
    const CW = cws[0];
    // niche poubelle : fond blanc + poubelle SONGMICS, façade alignée sur les tiroirs
    const gx = cx[0] - CW / 2 - gap / 2;
    B(g, gx - gap / 2, gx + gap / 2, 0, top, z0 + 0.05, z0 + 1, paintWhite);
    pedalBin(g, gx, z1 - 14.5);
    // 1 : congélateur top Thomson (55 x 58 x 85) glissé dans le caisson de 60, porte à fleur des autres façades
    const c1 = cx[0];
    B(g, c1 - CW / 2 + 1.8, c1 + CW / 2 - 1.8, 85, top - 1.8, z0 + 1, z1 - 1.8, paintWhite);
    const fr = topFreezer();
    fr.scale.x = -1; // double miroir : porte et poignée gardent leur sens
    fr.position.set(m(c1), 0, m(z1 - 29));
    g.add(fr);
    // 2 : grand tiroir, 3 : colonne de 5 tiroirs en bout
    drawers(cx[1], 1, cws[1]);
    drawers(cx[2], 5, cws[2]);
    // plan de travail 63,5 x 2,8 cm, bords droits, à fleur des trois caissons
    const cw = cws.reduce((a, b) => a + b, 0) + gap;
    B(g, hw - cw, hw, top, 90, z0, z0 + 63.5, worktop);
    barBackShelf(g, hw - cw, hw, z0, back);
    // étagère en bois collée au dernier caisson, même profondeur que celle du dos, sur toute la profondeur du bar
    const sd = back + 63.5;
    const sh = roundedShelf(back, sd, 90);
    sh.position.set(m(hw - cw - back / 2), 0, m(z0 - back + sd / 2));
    g.add(sh);
    g.scale.x = -1; // avec rot -90 : façades vers la cuisine, mur côté y petit
    return g;
}


// ---------- Balcon : guéridon bistrot fonte + marbre, chaise pliante en bois ----------


// Texture de marbre blanc de Carrare procédurale : fond crème, nuages gris, veines sinueuses ramifiées.
let _marbleTex;
function marbleTexture() {
    if (_marbleTex) return _marbleTex;
    const S = 1024,
        c = document.createElement('canvas');
    c.width = c.height = S;
    const x = c.getContext('2d');
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bg = x.createLinearGradient(0, 0, S, S);
    bg.addColorStop(0, '#f4f2ee');
    bg.addColorStop(0.5, '#ebe9e5');
    bg.addColorStop(1, '#f2f0ec');
    x.fillStyle = bg;
    x.fillRect(0, 0, S, S);
    // nuages gris très doux
    for (let i = 0; i < 70; i++) {
        const cx = rnd() * S,
            cy = rnd() * S,
            r = 40 + rnd() * 150,
            gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        gr.addColorStop(0, `rgba(150,152,158,${0.05 + rnd() * 0.07})`);
        gr.addColorStop(1, 'rgba(150,152,158,0)');
        x.fillStyle = gr;
        x.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    }
    // veines : marche aléatoire à direction dominante diagonale, avec ramifications
    const vein = (px, py, ang, len, w, depth) => {
        x.beginPath();
        x.moveTo(px, py);
        const pts = [[px, py]];
        for (let i = 0; i < len; i++) {
            ang += (rnd() - 0.5) * 0.5;
            px += Math.cos(ang) * 7;
            py += Math.sin(ang) * 7;
            x.lineTo(px, py);
            pts.push([px, py]);
        }
        x.lineWidth = w;
        x.stroke();
        if (depth < 3)
            for (let k = 0; k < 3; k++) {
                const [bx, by] = pts[Math.floor(rnd() * pts.length)];
                vein(bx, by, ang + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), len * 0.45, w * 0.55, depth + 1);
            }
    };
    for (const [blur, a, w, col] of [
        [7, 0.22, 7, '110,112,120'],
        [2.5, 0.35, 2.6, '95,98,106'],
        [0.6, 0.5, 1, '70,72,80'],
    ]) {
        x.filter = `blur(${blur}px)`;
        seed = 11;
        for (let i = 0; i < 4; i++) {
            x.strokeStyle = `rgba(${col},${a})`;
            vein(rnd() * S * 0.5, rnd() * S, 0.6 + rnd() * 0.5, 90, w, 0);
        }
    }
    // quelques veinules dorées
    x.filter = 'blur(1.5px)';
    seed = 31;
    x.strokeStyle = 'rgba(190,165,120,0.28)';
    for (let i = 0; i < 2; i++) vein(rnd() * S, rnd() * S, 0.8, 60, 2, 1);
    x.filter = 'none';
    _marbleTex = new THREE.CanvasTexture(c);
    _marbleTex.colorSpace = THREE.SRGBColorSpace;
    _marbleTex.anisotropy = 8;
    return _marbleTex;
}

// Guéridon : plateau marbre blanc veiné (Ø w, 2 cm) sur plateau de fonte, colonne et pied tripode en fonte noire.
function marbleBistroTable(w, d) {
    const g = new THREE.Group(),
        r = Math.min(w, d) / 2,
        iron = std(0x1b1c1e, {roughness: 0.5, metalness: 0.6}),
        marble = std(0xffffff, {roughness: 0.14, map: marbleTexture()});
    const H = 72;
    const top = Cyl(g, r, r, 2, 0, H - 1, 0, marble);
    top.material = [marble, marble, marble]; // flanc, dessus, dessous : même veinage
    // chant biseauté : fine bague légèrement plus claire sous le plateau
    Cyl(g, r - 0.4, r - 0.4, 0.4, 0, H - 2.2, 0, std(0xdedcd8, {roughness: 0.3}));
    Cyl(g, r - 0.3, r - 0.3, 1.2, 0, H - 2.6, 0, iron);
    Cyl(g, r - 2.5, r - 2.5, 0.8, 0, H - 3.6, 0, iron);
    // colonne balustre tournée en fonte (profil de révolution : bagues, renflement, cou)
    const prof = [
        [0, 9], [5.2, 9], [5.6, 10.5], [4.2, 12.5], [3.4, 14], [3.0, 17], [3.6, 20], [4.4, 23],
        [4.6, 26], [4.0, 29], [3.0, 31], [2.6, 34], [2.6, 44], [3.2, 46], [3.2, 47.5], [2.4, 49],
        [2.4, 55], [3.4, 57], [3.4, 58.5], [2.6, 60], [2.2, 62], [4.2, 63.5], [6, 65], [7.5, 66.5],
        [7.5, 68.2], [0, 68.2],
    ].map(([x, y]) => new THREE.Vector2(x / 100, y / 100));
    const col = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), iron);
    col.castShadow = col.receiveShadow = true;
    g.add(col);
    // pied : 3 jambes en S qui partent du collier, s'évasent en volute et se posent sur un patin
    const taper = (pts, r0, r1) => {
        for (let k = 0; k < pts.length - 1; k++) {
            const A = new THREE.Vector3(...pts[k]).divideScalar(100),
                Bv = new THREE.Vector3(...pts[k + 1]).divideScalar(100),
                dir = Bv.clone().sub(A),
                ra = (r0 + (r1 - r0) * (k / (pts.length - 1))) / 100,
                rb = (r0 + (r1 - r0) * ((k + 1) / (pts.length - 1))) / 100;
            const m = new THREE.Mesh(new THREE.CylinderGeometry(rb, ra, dir.length() * 1.04, 12), iron);
            m.position.copy(A).add(Bv).multiplyScalar(0.5);
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
            m.castShadow = m.receiveShadow = true;
            g.add(m);
        }
    };
    for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3 + Math.PI / 2,
            c = Math.cos(a),
            sn = Math.sin(a);
        // profil (rayon, hauteur) : sort du collier, monte un peu puis redescend en arc vers le sol
        const curve = new THREE.CatmullRomCurve3(
            [[5, 11], [10, 13.5], [16, 12.5], [21, 9], [25, 5.2], [27.5, 2.2], [28.5, 1.4]].map(
                ([rr, y]) => new THREE.Vector3(c * rr, y, sn * rr),
            ),
        );
        const pts = curve.getPoints(14).map((v) => [v.x, v.y, v.z]);
        taper(pts, 2.4, 1.2);
        // volute : petit disque-patin à plat sur le sol
        Cyl(g, 2.6, 2.6, 1.4, c * 28.5, 0.7, sn * 28.5, iron);
        // nervure entre le collier et la jambe
        rod(g, [c * 5.5, 9.5, sn * 5.5], [c * 14, 11, sn * 14], 0.9, iron);
    }
    // plateau de fonte : 3 petits tasseaux de renfort sous le marbre
    return g;
}

// IKEA TÄRNÖ (900.954.28) : chaise pliante en acier époxy noir, 5 lattes d'assise et 2 lattes de dossier en acacia teinté brun clair.
// Cotes fiche : 39 x 40 x 79, assise 39 x 28 à 45 cm.
function tarnoChair(w, d) {
    const g = new THREE.Group(),
        steel = std(0x151517, {roughness: 0.5, metalness: 0.45, envMap: MAT.chrome.envMap}),
        acacia = std(0x9b6a3b, {roughness: 0.65}),
        hw = w / 2 - 3, // axe des tubes latéraux
        zr = -d / 2, // arrière
        zf = d / 2; // avant
    const SY = 45; // hauteur d'assise
    // tous les tubes partent/arrivent sur un autre tube (rien dans le vide)
    const rzAt = (y) => zr + 1 + (10 * (y - 0.8)) / (SY - 1 - 0.8); // z du montant arrière à la hauteur y
    for (const sx of [-hw, hw]) {
        // montant arrière : pied -> charnière d'assise -> haut du dossier
        rod(g, [sx, 0.8, zr + 1], [sx, SY - 1, zr + 11], 0.8, steel);
        rod(g, [sx, SY - 1, zr + 11], [sx, 78, zr + 6], 0.8, steel);
        // rail d'assise : de la charnière arrière à l'avant
        rod(g, [sx, SY - 1, zr + 11], [sx, SY - 1, zf - 2], 0.7, steel);
        // pied avant : du bout du rail jusqu'au sol
        rod(g, [sx, SY - 1, zf - 2], [sx, 0.8, zf - 1], 0.8, steel);
        // X : branche A (avant du rail -> pied arrière), branche B (montant arrière -> pied avant)
        rod(g, [sx, SY - 1, zf - 6], [sx, 0.8, zr + 1], 0.7, steel);
        rod(g, [sx, 30, rzAt(30)], [sx, 0.8, zf - 1], 0.7, steel);
        // patins sous les pieds
        B(g, sx - 1.2, sx + 1.2, 0, 1.4, zr - 0.6, zr + 2.6, steel);
        B(g, sx - 1.2, sx + 1.2, 0, 1.4, zf - 2.6, zf + 0.4, steel);
    }
    // traverses entre les deux côtés, posées sur les pieds
    rod(g, [-hw, 1.2, zf - 1], [hw, 1.2, zf - 1], 0.6, steel);
    rod(g, [-hw, 1.2, zr + 1], [hw, 1.2, zr + 1], 0.6, steel);
    // 5 lattes d'assise (39 x 28) posées sur les rails
    const sd = 28,
        n = 5,
        gap = 0.8,
        sl = (sd - gap * (n - 1)) / n;
    for (let i = 0; i < n; i++) {
        const z1 = zf - i * (sl + gap);
        B(g, -w / 2, w / 2, SY - 0.3, SY + 1.7, z1 - sl, z1, acacia);
    }
    // 2 lattes de dossier fixées devant les montants
    const bz = (y) => zr + 11 - ((y - (SY - 1)) / (78 - (SY - 1))) * 5;
    for (const [y0, y1] of [[63, 70], [71.5, 78.5]]) {
        const zc = bz((y0 + y1) / 2) + 1.6;
        B(g, -w / 2, w / 2, y0, y1, zc - 0.9, zc + 0.9, acacia);
    }
    return g;
}

export const BUILDERS = {
    marbleBistroTable,
    tarnoChair,
    kallax,
    kallaxDecor,
    walnutHeadboard,
    ikeaBar,
    condiments,
    convertibleTable,
    vasagleBarnet,
    intercom,
    alarmKeypad,
    thermostat,
    bathColumn,
    towelRadiator,
    panelRadiator,
    tallPanelRadiator,
    sofaArt,
    herbShelf,
    gardenSofa,
    gladomTable,
    reclaimedTileTable,
    stringLights,
    railPlanter,
    paperPendant,
    kitchenGrid,
    knifeBar,
    riceCooker,
    ninjaDoubleStack,
    printedRug,
    onewheelStand,
    monstera,
    stackedChairs,
    tvStandEasel,
    teddy,
    entryCoatBench,
    poster,
    linenBed,
    wardrobeGrid,
    vanityWasher,
    table,
    counter,
    sink,
    cooker,
    fridge,
    toilet,
    bathtub,
    plant,
};
