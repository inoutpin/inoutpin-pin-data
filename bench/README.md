# Bench sketches

Sketches for measurements on real boards. **None of them has been run yet**: they are written, not tested. Results will be published next to the matching article on [inoutpin.com](https://inoutpin.com) with the board, core version and date.

| Sketch | Measures |
|---|---|
| `T1_boot_pin_activity.ino` | Activity on GPIO5, 14, 15 during boot (ESP32) |
| `T3_adc2_wifi.ino` | ADC2 reads with Wi-Fi on and off (ESP32) |
| `T4_pico_wire1.ino` | Second I2C bus and ADC on a Raspberry Pi Pico |
| `T5_relay_boot.ino` | Relay input state through reset (ESP32) |

Set your own Wi-Fi name and password in `T3_adc2_wifi.ino`. Never connect mains voltage for the relay test.
