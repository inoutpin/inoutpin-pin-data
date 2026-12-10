// T3 - ESP32-WROOM-32: potentiometer on GPIO25 (ADC2) and GPIO32 (ADC1) read side by side.
// 30 s without Wi-Fi, 30 s with Wi-Fi connected, then during an HTTP download.
#include <WiFi.h>
#include <HTTPClient.h>
const char* SSID = "YOUR_SSID";
const char* PASS = "YOUR_PASSWORD";

void readBoth(const char* phase) {
  for (int i = 0; i < 60; i++) {
    int a2 = analogRead(25), a1 = analogRead(32);
    int mv2 = analogReadMilliVolts(25), mv1 = analogReadMilliVolts(32);
    Serial.printf("%s,%d,%d,%d,%d\n", phase, a2, mv2, a1, mv1);
    delay(500);
  }
}
void setup() {
  Serial.begin(115200);
  Serial.println("phase,adc2_raw,adc2_mV,adc1_raw,adc1_mV");
  readBoth("no_wifi");
  WiFi.begin(SSID, PASS);
  while (WiFi.status() != WL_CONNECTED) delay(200);
  readBoth("wifi_idle");
  HTTPClient http; http.begin("http://example.com/");
  http.GET();                       // transfer in progress while reading
  readBoth("wifi_http");
}
void loop() {}
