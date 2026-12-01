import jsQR from "jsqr";
import { BarcodeFormat, BinaryBitmap, DecodeHintType, HybridBinarizer, MultiFormatOneDReader, RGBLuminanceSource } from "@zxing/library";

export const arduinoPartSerial = "BRM-ARD-R4W-2605-001";
export const arduinoPartQr = `BORAMAE:PART/${arduinoPartSerial}`;
export const isArduinoPartCode = (value) => value === arduinoPartQr || value === arduinoPartSerial;

const barcodeHints = new Map([[DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A, BarcodeFormat.UPC_E, BarcodeFormat.ITF]]]);
const barcodeReader = new MultiFormatOneDReader(barcodeHints);

/** Decode camera RGBA pixels without requesting or retaining camera access. */
export function decodePartCode(rgba, width, height, format = "qr") {
  if (format === "qr") return jsQR(rgba, width, height, { inversionAttempts: "attemptBoth" })?.data ?? null;
  const luminance = new Uint8ClampedArray(width * height);
  for (let i = 0; i < luminance.length; i++) {
    const pixel = i * 4;
    luminance[i] = (rgba[pixel] + 2 * rgba[pixel + 1] + rgba[pixel + 2]) / 4;
  }
  try {
    return barcodeReader.decode(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(luminance, width, height))), barcodeHints).getText();
  } catch {
    return null;
  }
}
