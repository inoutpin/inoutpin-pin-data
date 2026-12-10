// T4 - Raspberry Pi Pico (arduino-pico core): Wire1 default pins and the ADC.
// Use a Pico; note whether it is a Pico or a Pico W. I2C sensor on GP26 (SDA) and GP27 (SCL), potentiometer on GP28.
#include <Wire.h>
void scan(TwoWire& w, const char* name) {
  Serial.printf("scan %s\n", name);
  for (uint8_t a = 0x08; a <= 0x77; a++) {
    w.beginTransmission(a);
    if (w.endTransmission() == 0) Serial.printf("  found 0x%02X\n", a);
  }
}
void setup() {
  Serial.begin(115200); delay(2000);
  Wire1.begin();                    // no setSDA/setSCL: default pins of the core
  scan(Wire1, "Wire1 (default pins)");
  Serial.printf("analogRead(28)=%d\n", analogRead(28));
  Serial.printf("analogRead(26)=%d (while Wire1 is active)\n", analogRead(26));
}
void loop() {}
