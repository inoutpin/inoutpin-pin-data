// T1 - ESP32: no pin is touched by the sketch. LED + 330 ohm to GND on the pin under test.
// Film the LED in slow motion (240 fps) while pressing EN, 10 times per pin: GPIO14, then 5, then 15.
// The sketch only waits, so anything seen on the LED before setup() comes from the ROM or the bootloader.
void setup() {
  Serial.begin(115200);
  Serial.println("T1: sketch started, no GPIO configured. Core: " ESP_ARDUINO_VERSION_STR);
}
void loop() { delay(1000); }
