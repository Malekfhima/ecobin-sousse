# Boîtier capteur EcoBin

Un seul bloc, vissé **sur le couvercle du bac**. Les capteurs regardent vers le bas par une fenêtre découpée dans ce couvercle ; l'écran, les LED et la charge restent accessibles dehors.

| Fermé | Éclaté |
|---|---|
| ![Boîtier fermé](images/ferme.png) | ![Vue éclatée](images/eclate.png) |
| **Intérieur** | **Dessous** |
| ![Intérieur](images/interieur.png) | ![Dessous](images/dessous.png) |

Couleurs : jaune = plaque à trous, gris foncé = ESP32, bleu = HC-SR04, blanc = DHT22, vert = accu, rouge = chargeur, violet = élévateur 5 V, gris = buzzer et interrupteur.

## Fichiers

| Fichier | Rôle | Taille (mm) |
|---|---|---|
| `stl/boitier.stl` | Corps, avec les pattes de fixation | 177 × 89 × 39 |
| `stl/couvercle.stl` | Couvercle, déjà tourné pour l'impression | 150 × 94 × 9 |
| `stl/gabarit.stl` | Gabarit de découpe du couvercle du bac | 177 × 89 × 1,2 |
| `ecobin-boitier.scad` | Modèle modifiable, à ouvrir dans OpenSCAD (gratuit) | |

**Avant d'imprimer, mesurez vos composants.** Les modules vendus sous le même nom n'ont pas tous les mêmes cotes. Corrigez la section « Composants » du fichier `.scad`, puis F6 et exportez en STL. À contrôler surtout : trous de la plaque et de l'OLED, position de la zone visible de l'OLED, support d'accu, interrupteur.

## Matériel

| Composant | Cote prévue (mm) |
|---|---|
| ESP32 DevKitC sur barrettes femelles | 54,4 × 27,9 |
| Plaque à trous 5 × 7 cm | 70 × 50, trous à 66 × 46 |
| HC-SR04 | 45 × 20 |
| DHT22 nu (sans circuit) | 25,1 × 15,1 × 7,7 |
| Écran OLED SSD1306 0,96" I2C | 27,3 × 27,8 |
| 3 LED 5 mm (verte, jaune, rouge) et 3 résistances 220 Ω | |
| Buzzer | Ø 12 × 9,5 |
| Accu 18650 et son support | 77 × 21 × 19 |
| Chargeur TP4056 USB-C **avec protection** (bornes OUT+/OUT−) | 28 × 17 |
| Élévateur MT3608, réglé sur 5 V | 36 × 17 |
| Interrupteur KCD11 | découpe 13,6 × 9 |
| Résistances : 1 kΩ, 2 kΩ, 2 × 100 kΩ, et 10 kΩ pour le DHT22 | |
| Vis : 4 M3 × 12 fraisées (couvercle), 4 M2 × 6 (plaque), 4 M2 × 4 (OLED), 4 M4 avec écrous (bac) | |
| Plexi 1 mm | 30,5 × 19,5 |
| Joint mousse, silicone neutre, 2 colliers | |

## Impression

- **PETG ou ASA, pas de PLA** : le PLA ramollit vers 60 °C, température atteignable au soleil et seuil de l'alerte incendie.
- Couche 0,2 mm, 4 périmètres, remplissage 25 %, sans support. Environ 180 g de matière.
- Imprimez d'abord le gabarit : il est rapide et permet de contrôler l'emplacement sur le bac.

## Câblage : différences avec Wokwi

Les broches ne changent pas. Quatre points diffèrent sur le vrai montage :

1. **ECHO du HC-SR04 sort en 5 V**, l'ESP32 n'accepte que 3,3 V. Pont diviseur : ECHO → 1 kΩ → GPIO 18, puis GPIO 18 → 2 kΩ → GND.
2. **Le potentiomètre est remplacé par l'accu** : après l'interrupteur → 100 kΩ → GPIO 34, puis GPIO 34 → 100 kΩ → GND. Dans le programme :
   ```cpp
   float batterie = analogReadMilliVolts(BATTERIE) * 2 / 1000.0;
   ```
3. **DHT22 nu** : ajoutez 10 kΩ entre sa broche de données et 3,3 V.
4. **Alimentation** : accu → TP4056 (B+/B−) ; OUT+ → interrupteur → MT3608 → broche 5V de l'ESP32 et VCC du HC-SR04. Toutes les masses sont reliées.

Réglez le MT3608 à 5,0 V au multimètre **avant** de brancher l'ESP32. Ne branchez pas l'USB de l'ESP32 pendant que le MT3608 l'alimente : coupez l'interrupteur.

## Montage

1. Programmez et testez tout sur table. Le port USB de l'ESP32 n'est accessible que couvercle ouvert.
2. Soudez les barrettes et les résistances sur la plaque à trous, puis vissez-la sur ses 4 plots.
3. Posez le HC-SR04, cylindres vers le bas. Soudez des fils directement : les connecteurs Dupont ne passent pas. Mettez un cordon de silicone autour des cylindres.
4. Posez le DHT22 grille vers le bas dans son logement. Fermez le passage des fils au silicone, sans boucher la grille.
5. Glissez le TP4056 (USB-C dans l'ouverture arrière) et le MT3608, avec un point de silicone chacun. Fixez l'accu avec les deux colliers.
6. Montez l'interrupteur et le buzzer. Sur le couvercle : plexi collé, OLED vissé, LED collées. Laissez assez de fil pour l'ouvrir.
7. Posez le gabarit sur le couvercle du bac, percez les 4 trous de 4,5 mm et découpez la fenêtre de 44 × 50 mm.
8. Collez le joint mousse sous le boîtier, autour de la fenêtre, puis vissez.
9. Mesurez la distance entre le HC-SR04 et le fond du bac vide. Mettez cette valeur en cm dans `HAUTEUR` (programme) et dans la hauteur du bac (application).

## Limites

- Modèle vérifié sur ordinateur (pièces fermées, aucune collision entre composants simplifiés), **pas encore imprimé ni monté**.
- Protégé des projections, pas étanche : l'USB-C, l'interrupteur et les trous du buzzer restent ouverts. Prévoyez un bouchon silicone sur l'USB-C.
- Le programme actuel garde le Wi-Fi allumé en permanence. Estimation : 12 à 20 h pour un accu de 3000 mAh. Il faudra une mise en veille entre les mesures pour tenir plusieurs semaines.
- Un accu lithium ne doit pas être chargé au-dessus de 45 °C : ne chargez pas le boîtier en plein soleil.
