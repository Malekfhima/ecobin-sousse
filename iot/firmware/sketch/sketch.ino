#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <DHT.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <time.h>

const char* BROKER = "broker.hivemq.com";    // broker public gratuit
const char* PREFIXE = "wk-a3d073bbddd2";     // identique au relais : ne pas changer
const char* BIN_ID = "BIN-001";              // identique a l'app
const float LAT = 35.8256, LNG = 10.6369;
const float HAUTEUR = 100, ZONE_MORTE = 5;   // cm, comme dans l'app

#define TRIG 5
#define ECHO 18
#define DHT_PIN 4
#define LED_VERTE 25
#define LED_JAUNE 26
#define LED_ROUGE 27
#define BUZZER 14
#define BATTERIE 34

WiFiClient net;
PubSubClient mqtt(net);
DHT dht(DHT_PIN, DHT22);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);

float tempAvant = NAN;
unsigned long msAvant = 0, derniereMesure = 0, dernierEssai = 0;
bool feu = false;

void message(const char* texte) {
  Serial.println(texte);
  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.println(texte);
  oled.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED_VERTE, OUTPUT);
  pinMode(LED_JAUNE, OUTPUT);
  pinMode(LED_ROUGE, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  dht.begin();
  Wire.begin(21, 22);
  oled.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  oled.setTextColor(SSD1306_WHITE);

  message("Connexion WiFi...");
  WiFi.begin("Wokwi-GUEST", "", 6);
  while (WiFi.status() != WL_CONNECTED) delay(200);

  message("Mise a l'heure...");
  configTime(0, 0, "pool.ntp.org");           // heure UTC
  while (time(nullptr) < 1700000000) delay(200);

  mqtt.setServer(BROKER, 1883);
  mqtt.setBufferSize(512);                    // 256 par defaut : trop petit
  message("Pret");
}

void connecter() {
  if (mqtt.connected() || (dernierEssai && millis() - dernierEssai < 5000)) return;
  dernierEssai = millis();
  String id = String("esp32-") + String((uint32_t)esp_random(), HEX);
  if (mqtt.connect(id.c_str())) Serial.println("MQTT OK");
  else Serial.printf("MQTT erreur %d\n", mqtt.state());
}

void afficher(float fill, float temp, float batterie) {
  bool plein = fill >= 80, moyen = fill >= 50;
  digitalWrite(LED_ROUGE, feu || plein);
  digitalWrite(LED_JAUNE, !feu && !plein && moyen);
  digitalWrite(LED_VERTE, !feu && !moyen);
  if (feu) tone(BUZZER, 1000); else noTone(BUZZER);

  oled.clearDisplay();
  oled.setCursor(0, 0);
  oled.setTextSize(1);
  oled.printf("%s  %s\n\n", BIN_ID, mqtt.connected() ? "en ligne" : "hors ligne");
  oled.setTextSize(2);
  if (feu) oled.println("INCENDIE"); else oled.printf("%.0f %%\n", fill);
  oled.setTextSize(1);
  oled.printf("\nTemp : %.1f C\nBatterie : %.2f V", temp, batterie);
  oled.display();
}

void mesurer() {
  digitalWrite(TRIG, LOW);  delayMicroseconds(2);
  digitalWrite(TRIG, HIGH); delayMicroseconds(10);
  digitalWrite(TRIG, LOW);
  long duree = pulseIn(ECHO, HIGH, 30000);
  float temp = dht.readTemperature();
  if (duree == 0 || isnan(temp)) { Serial.println("Capteur muet"); return; }

  float distance = duree * 0.0343 / 2;
  float fill = constrain((HAUTEUR - distance) / (HAUTEUR - ZONE_MORTE) * 100, 0, 100);
  float batterie = 3.0 + analogRead(BATTERIE) / 4095.0 * 1.2;

  unsigned long ms = millis();
  float delta = isnan(tempAvant) ? 0 : (temp - tempAvant) * 60000.0 / (ms - msAvant);
  tempAvant = temp;
  msAvant = ms;
  feu = temp >= 60 && (feu || delta >= 3);
  afficher(fill, temp, batterie);

  char date[25];
  time_t t = time(nullptr);
  strftime(date, sizeof(date), "%Y-%m-%dT%H:%M:%SZ", gmtime(&t));

  JsonDocument doc;
  doc["bin_id"] = BIN_ID;
  doc["timestamp"] = date;
  doc["fill_pct"] = fill;
  doc["distance_cm"] = distance;
  doc["temp_c"] = temp;
  doc["temp_delta_per_min"] = delta;
  doc["battery_v"] = batterie;
  doc["gps"]["lat"] = LAT;
  doc["gps"]["lng"] = LNG;
  doc["simulated"] = true;                    // a retirer sur le vrai bac

  char json[512];
  serializeJson(doc, json);
  String topic = String(PREFIXE) + "/waste/bins/" + BIN_ID + "/telemetry";
  Serial.println(mqtt.publish(topic.c_str(), json) ? json : "Envoi echoue");
}

void loop() {
  connecter();
  mqtt.loop();
  if (millis() - derniereMesure > 5000) {
    derniereMesure = millis();
    mesurer();
  }
}
