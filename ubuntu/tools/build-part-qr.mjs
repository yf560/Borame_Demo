import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { arduinoPartQr } from "../app/part-scan.mjs";

const directory = new URL("../public/qr/", import.meta.url);
await mkdir(directory, { recursive: true });
for (const type of ["svg", "png"]) {
  await QRCode.toFile(fileURLToPath(new URL(`arduino-uno-r4-wifi.${type}`, directory)), arduinoPartQr, { type, width: 768, margin: 4, errorCorrectionLevel: "M" });
}
console.log("Created Arduino UNO R4 WiFi SVG and PNG part labels.");
