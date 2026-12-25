// EcoBin - boitier capteur en un seul bloc, a visser SUR le couvercle du bac.
// Les capteurs regardent vers le bas a travers une fenetre decoupee dans ce couvercle.
// Cotes en mm. Origine : coin interieur avant gauche, z = 0 sous le boitier.
// Ouvrir dans OpenSCAD (gratuit), choisir "piece", puis F6 et exporter en STL.

piece = "eclate"; // [boitier, couvercle, gabarit, composants, assemblage, eclate]
composant = -1;   // -1 = tous ; sinon numero du composant (verification)

/* [Boitier] */
interieur = [140, 84, 36];
paroi = 2.5;
fond = 3;
dessus = 3;
jeu = 0.35;          // entre couvercle et boitier ; augmenter si le couvercle force
jupe = [2, 6];       // rebord du couvercle : epaisseur, hauteur

/* [Composants : MESURER LES VOTRES avant d'imprimer] */
plaque = [70, 50, 1.6];       // plaque a trous 5x7 cm
plaque_trous = [66, 46];      // entraxe de ses 4 trous
hc = [20, 45, 1.6];           // HC-SR04
hc_entraxe = 26;              // entre ses deux cylindres
hc_diam = 16;
hc_hauteur = 12;              // hauteur des cylindres au-dessus du circuit
dht = [15.1, 25.1, 7.7];
oled = [27.3, 27.8, 1.2];
oled_trous = [23.5, 23.8];
oled_fenetre = [25, 14];
oled_decalage = 0;            // decalage de la zone visible selon l'avant/arriere
pile = [77, 21, 19];          // support 1 x 18650 avec son accu
tp = [17, 28, 1.6];           // chargeur TP4056 USB-C avec protection
mt = [17, 36, 1.6];           // elevateur MT3608
inter = [9, 13.6];            // decoupe de l'interrupteur KCD11
buzzer = [12, 9.5];
led = 5;

/* [Positions] */
p_plaque = [9, 2];
p_hc = [98, 30.5];            // centre
p_dht = [112, 13];
p_pile = [9, 57];
p_tp = [90, 55.8];
p_mt = [113, 41];
p_oled = [44, 30];            // centre
p_inter = [40, 22];           // y, z
p_buzzer = [118, 22];         // x, z
p_led = [[72, 30], [90, 30], [108, 30]];
noms_led = ["OK", "MOYEN", "PLEIN"];
fenetre = [[85, 6], [44, 50]]; // decoupe dans le couvercle du bac : position, taille
oreilles_y = [14, 70];
oreille_x = 9;                // axe de la vis, mesure depuis la paroi exterieure

/* [Hidden] */
$fn = 48;
e = 0.01;
haut = fond + interieur.z;
coin = 8;
appui_plaque = 4;
appui_hc = 4.5;

module arrondi(taille, r, h) {
  linear_extrude(h) offset(r) offset(-r) square(taille);
}
module coins() {
  for (x = [coin / 2, interieur.x - coin / 2], y = [coin / 2, interieur.y - coin / 2]) translate([x, y, 0]) children();
}
module trous_plaque() {
  c = p_plaque + [plaque.x, plaque.y] / 2;
  for (x = [-1, 1], y = [-1, 1]) translate([c.x + x * plaque_trous.x / 2, c.y + y * plaque_trous.y / 2, 0]) children();
}
module trous_oreilles() {
  for (x = [-paroi - oreille_x, interieur.x + paroi + oreille_x], y = oreilles_y) translate([x, y, 0]) children();
}
module oreilles(h) {
  for (y = oreilles_y, s = [0, 1]) hull() {
    translate([s ? interieur.x + paroi + oreille_x : -paroi - oreille_x, y, 0]) cylinder(d = 14, h = h);
    translate([s ? interieur.x + e : -paroi + e, y - 10, 0]) cube([paroi - 2 * e, 20, h]);
  }
}
// Deux glissieres et une butee pour une petite carte posee a plat (cotes du circuit, jeu 0.3).
module glissieres(p, c, butee = true) {
  translate([p.x, p.y, fond - e]) {
    for (x = [-1.8, c.x + 0.3]) translate([x, 2, 0]) cube([1.5, c.y - 4, 5]);
    for (x = [0, c.x - 1.5]) translate([x, 2, 0]) cube([1.5, c.y - 4, 2]);
    if (butee) translate([3, -1.8, 0]) cube([c.x - 6, 1.5, 5]);
  }
}

module boitier() {
  difference() {
    union() {
      difference() {
        translate([-paroi, -paroi, 0]) arrondi([interieur.x + 2 * paroi, interieur.y + 2 * paroi], 5, haut);
        translate([0, 0, fond]) arrondi([interieur.x, interieur.y], 2.5, haut);
      }
      oreilles(4);
      // Colonnes des vis du couvercle.
      intersection() {
        arrondi([interieur.x, interieur.y], 2.5, haut);
        coins() translate([-coin / 2, -coin / 2, fond - e]) cube([coin, coin, haut - fond]);
      }
      trous_plaque() translate([0, 0, fond - e]) cylinder(d = 5.4, h = appui_plaque);
      // HC-SR04 : quatre equerres qui le centrent.
      translate([p_hc.x, p_hc.y, fond - e]) difference() {
        for (x = [-1, 1], y = [-1, 1]) scale([x, y, 1]) translate([hc.x / 2 - 3, hc.y / 2 - 3, 0]) cube([4.7, 4.7, appui_hc + 2.5]);
        translate([-hc.x / 2 - 0.3, -hc.y / 2 - 0.3, appui_hc]) cube([hc.x + 0.6, hc.y + 0.6, 9]);
      }
      // DHT22 : logement ferme cote electronique, a etancher au silicone.
      translate([p_dht.x - 1.8, p_dht.y - 1.8, fond - e]) difference() {
        cube([dht.x + 3.6, dht.y + 3.6, dht.z + 1]);
        translate([1.5, 1.5, -1]) cube([dht.x + 0.6, dht.y + 0.6, 20]);
        translate([dht.x / 2 - 3, dht.y, 3]) cube([10, 9, 20]); // passage des fils
      }
      // Accu : berceau avec passages pour deux colliers.
      translate([p_pile.x, p_pile.y, fond - e]) for (x = [0, 27, 54]) translate([x + 2, 0, 0]) {
        cube([18, pile.y, 2.5]);
        for (y = [-1.8, pile.y + 0.3]) translate([0, y, 0]) cube([18, 1.5, 10]);
      }
      glissieres(p_tp, tp);
      glissieres(p_mt, mt);
      translate([p_mt.x + 3, p_mt.y + mt.y + 0.3, fond - e]) cube([mt.x - 6, 1.5, 5]);
      // Buzzer : bague contre la paroi avant, sur un pied pour s'imprimer sans support.
      translate([p_buzzer.x - 5, -e, fond - e]) cube([10, 7, p_buzzer.y - fond - buzzer.x / 2 - 0.7]);
      translate([p_buzzer.x, -e, p_buzzer.y]) rotate([-90, 0, 0]) difference() {
        cylinder(d = buzzer.x + 3.4, h = 7);
        translate([0, 0, -1]) cylinder(d = buzzer.x + 0.4, h = 20);
      }
    }
    coins() translate([0, 0, haut - 14]) cylinder(d = 2.6, h = 20);
    trous_plaque() translate([0, 0, fond + 0.6]) cylinder(d = 1.8, h = 20);
    trous_oreilles() translate([0, 0, -1]) cylinder(d = 4.5, h = 20);
    for (s = [-1, 1]) translate([p_hc.x, p_hc.y + s * hc_entraxe / 2, -1]) cylinder(d = hc_diam + 0.6, h = fond + 2);
    // Grille du DHT22.
    for (i = [0:5]) translate([p_dht.x + 2, p_dht.y + 2 + i * 3, -1]) cube([dht.x - 4, 1.6, fond + 2]);
    // Prise USB-C de charge, interrupteur, son du buzzer.
    translate([p_tp.x + tp.x / 2 - 6.5, interieur.y - 1, fond + 1.1]) cube([13, paroi + 2, 7]);
    translate([interieur.x - 1, p_inter.x - inter.x / 2, p_inter.y - inter.y / 2]) cube([paroi + 2, inter.x, inter.y]);
    for (a = [0:60:300]) translate([p_buzzer.x + 3 * cos(a), -paroi - 1, p_buzzer.y + 3 * sin(a)]) rotate([-90, 0, 0]) cylinder(d = 1.8, h = paroi + 2, $fn = 16);
  }
}

module couvercle() {
  b = paroi + jeu + jupe.x;
  difference() {
    union() {
      difference() {
        translate([-b, -b, haut - jupe.y]) arrondi([interieur.x + 2 * b, interieur.y + 2 * b], 5 + jeu + jupe.x, dessus + jupe.y);
        translate([-paroi - jeu, -paroi - jeu, haut - jupe.y - 1]) arrondi([interieur.x + 2 * (paroi + jeu), interieur.y + 2 * (paroi + jeu)], 5 + jeu, jupe.y + 1);
      }
      for (x = [-1, 1], y = [-1, 1]) translate([p_oled.x + x * oled_trous.x / 2, p_oled.y + y * oled_trous.y / 2, haut - 1.8]) cylinder(d = 4, h = 1.8 + e);
      for (p = p_led) translate([p.x, p.y, haut - 2]) cylinder(d = led + 4, h = 2 + e);
    }
    // Vis M3 a tete fraisee.
    coins() {
      translate([0, 0, haut - 1]) cylinder(d = 3.4, h = 9);
      translate([0, 0, haut + dessus - 1.8]) cylinder(d1 = 3.4, d2 = 7, h = 1.8 + e);
    }
    // Ecran : fenetre et feuillure pour un plexi de 1 mm colle.
    translate([p_oled.x - oled_fenetre.x / 2, p_oled.y + oled_decalage - oled_fenetre.y / 2, haut - 3]) cube([oled_fenetre.x, oled_fenetre.y, 9]);
    translate([p_oled.x - oled_fenetre.x / 2 - 3, p_oled.y + oled_decalage - oled_fenetre.y / 2 - 3, haut + dessus - 1.1]) cube([oled_fenetre.x + 6, oled_fenetre.y + 6, 9]);
    for (x = [-1, 1], y = [-1, 1]) translate([p_oled.x + x * oled_trous.x / 2, p_oled.y + y * oled_trous.y / 2, haut - 2]) cylinder(d = 1.7, h = 3.2);
    for (i = [0:2]) translate([p_led[i].x, p_led[i].y, 0]) {
      translate([0, 0, haut - 3]) cylinder(d = led + 0.3, h = 9);
      translate([0, -10, haut + dessus - 0.6]) linear_extrude(2) text(noms_led[i], size = 3.4, font = "Liberation Sans:style=Bold", halign = "center");
    }
    translate([interieur.x / 2, 58, haut + dessus - 0.6]) linear_extrude(2) text("EcoBin", size = 13, font = "Liberation Sans:style=Bold", halign = "center");
  }
}

// Gabarit fin : a poser sur le couvercle du bac pour tracer la fenetre et les 4 trous.
module gabarit() {
  difference() {
    union() {
      translate([-paroi, -paroi, 0]) arrondi([interieur.x + 2 * paroi, interieur.y + 2 * paroi], 5, 1.2);
      oreilles(1.2);
    }
    translate([fenetre[0].x, fenetre[0].y, -1]) cube([fenetre[1].x, fenetre[1].y, 9]);
    translate([8, 8, -1]) cube([66, 68, 9]);
    trous_oreilles() translate([0, 0, -1]) cylinder(d = 4.5, h = 9);
  }
}

// --- Composants simplifies : apercu et verification des collisions ---
nb_composants = 9;
module composant(i) {
  zp = fond + appui_plaque;
  if (i == 0) color("#c8963c") translate([p_plaque.x, p_plaque.y, zp]) cube(plaque);
  if (i == 1) color("#1f2937") translate([p_plaque.x + 1, p_plaque.y + 21, zp + plaque.z]) { // ESP32 sur barrettes femelles
    translate([0, 0, 11]) cube([54.4, 27.9, 1.6]);
    for (y = [0.5, 24.9]) translate([5, y, 0]) cube([48, 2.5, 11]);
    translate([30, 5, 12.6]) cube([25.5, 18, 3.2]);
    translate([-1, 10, 12.6]) cube([7, 8, 3]);
  }
  if (i == 2) color("#2563eb") translate([p_hc.x, p_hc.y, fond + appui_hc]) {
    translate([-hc.x / 2, -hc.y / 2, 0]) cube(hc);
    for (s = [-1, 1]) translate([0, s * hc_entraxe / 2, -hc_hauteur]) cylinder(d = hc_diam, h = hc_hauteur);
    translate([-hc.x / 2 - 6, -5, -2.5]) cube([8, 10, 2.5]);
  }
  if (i == 3) color("white") translate([p_dht.x, p_dht.y, fond]) cube(dht);
  if (i == 4) color("#0f172a") translate([p_oled.x - oled.x / 2, p_oled.y - oled.y / 2, haut - 1.8 - oled.z]) {
    cube(oled);
    translate([0.3, 5, oled.z]) cube([26.7, 17.5, 1.5]);
    translate([8.6, oled.y - 3, -9]) cube([10.2, 2.5, 9]);
  }
  if (i == 5) color("#16a34a") translate([p_pile.x, p_pile.y, fond + 2.5]) cube(pile);
  if (i == 6) color("#dc2626") translate([p_tp.x, p_tp.y, fond + 2]) {
    cube(tp);
    translate([tp.x / 2 - 4.5, 21.5, tp.z]) cube([9, 7.3, 3.2]);
  }
  if (i == 7) color("#7c3aed") translate([p_mt.x, p_mt.y, fond + 2]) { cube(mt); translate([2, 6, mt.z]) cube([13, 22, 6]); }
  if (i == 8) color("#475569") {
    translate([p_buzzer.x, 0, p_buzzer.y]) rotate([-90, 0, 0]) cylinder(d = buzzer.x, h = buzzer.y);
    translate([interieur.x - 11, p_inter.x - 4.2, p_inter.y - 6.5]) cube([13.4, 8.4, 13]);
    translate([interieur.x + paroi, p_inter.x - 5.25, p_inter.y - 7.5]) cube([2, 10.5, 15]);
  }
  if (i >= 9) color(["#22c55e", "#eab308", "#ef4444"][i - 9]) translate([p_led[i - 9].x, p_led[i - 9].y, haut - 3]) {
    cylinder(d = led, h = 6.1); translate([0, 0, 6.1]) sphere(d = led); cylinder(d = 5.8, h = 1);
  }
}
module composants() { if (composant >= 0) composant(composant); else for (i = [0:nb_composants + 2]) composant(i); }

if (piece == "boitier") boitier();
// Couvercle livre tete en bas : c'est son sens d'impression.
if (piece == "couvercle") translate([0, interieur.y, haut + dessus]) rotate([180, 0, 0]) couvercle();
if (piece == "couvercle_en_place") couvercle();
if (piece == "gabarit") gabarit();
if (piece == "composants") composants();
if (piece == "assemblage" || piece == "eclate") {
  color("#166534") boitier();
  composants();
  translate([0, 0, piece == "eclate" ? 60 : 0]) color("#22c55e") couvercle();
}
