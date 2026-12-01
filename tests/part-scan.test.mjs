import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PNG } from "pngjs";
import QRCode from "qrcode";
import { arduinoPartQr, arduinoPartSerial, decodePartCode, isArduinoPartCode } from "../app/part-scan.mjs";

test("the distributed Arduino QR image decodes to the registered part", async () => {
  const png = PNG.sync.read(await readFile(new URL("../public/qr/arduino-uno-r4-wifi.png", import.meta.url)));
  const value = decodePartCode(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.equal(value, arduinoPartQr);
  assert.equal(isArduinoPartCode(value), true);
  assert.equal(isArduinoPartCode(arduinoPartSerial), true);
  assert.match(await readFile(new URL("../public/qr/arduino-uno-r4-wifi.svg", import.meta.url), "utf8"), /<svg/);
});

test("an unrelated real QR can be decoded but cannot register the Arduino part", async () => {
  const png = PNG.sync.read(await QRCode.toBuffer("UNREGISTERED-PART-001"));
  const value = decodePartCode(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.equal(value, "UNREGISTERED-PART-001");
  assert.equal(isArduinoPartCode(value), false);
  assert.equal(isArduinoPartCode(""), false);
});

test("barcode mode decodes EAN-13 camera pixels", () => {
  const left = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
  const odd = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
  const parity = "LGGLLG";
  const value = "5901234123457";
  const bars = "101" + [...value.slice(1, 7)].map((digit, i) => (parity[i] === "L" ? left : odd)[Number(digit)]).join("") + "01010" + [...value.slice(7)].map((digit) => [...left[Number(digit)]].map((bit) => bit === "0" ? "1" : "0").join("")).join("") + "101";
  const width = (bars.length + 24) * 3;
  const height = 120;
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255);
  for (let x = 0; x < bars.length * 3; x++) {
    if (bars[Math.floor(x / 3)] !== "1") continue;
    for (let y = 10; y < height - 10; y++) {
      const offset = (y * width + x + 36) * 4;
      pixels[offset] = pixels[offset + 1] = pixels[offset + 2] = 0;
    }
  }
  assert.equal(decodePartCode(pixels, width, height, "barcode"), value);
  assert.equal(isArduinoPartCode(value), false);
});

test("an empty camera frame does not register a part in either mode", () => {
  const white = new Uint8ClampedArray(100 * 100 * 4).fill(255);
  assert.equal(decodePartCode(white, 100, 100), null);
  assert.equal(decodePartCode(white, 100, 100, "barcode"), null);
});
