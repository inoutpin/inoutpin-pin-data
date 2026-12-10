// T5 - ESP32-WROOM-32: relay module input on GPIO4, then GPIO13, then GPIO26 (change RELAY_PIN).
// Variant A: the sketch does not touch the pin before 3 s (watch for a click at power-up and at each EN reset).
// Variant B: digitalWrite(HIGH) then pinMode(OUTPUT) at the top of setup().
// Count clicks over 10 resets per pin, with and without a 10 k pull-up to 3.3 V on the input. No mains voltage.
#define RELAY_PIN 4
#define VARIANT_B 0
void setup() {
  Serial.begin(115200);
#if VARIANT_B
  digitalWrite(RELAY_PIN, HIGH);   // active-LOW module: HIGH = off
  pinMode(RELAY_PIN, OUTPUT);
#endif
  Serial.println("T5 started");
  delay(3000);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);
}
void loop() {}
