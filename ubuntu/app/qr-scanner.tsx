"use client";

import { useEffect, useRef, useState } from "react";
import { decodePartCode, isArduinoPartCode } from "./part-scan.mjs";

export default function QrScanner({ onScan, registered }: { onScan: () => void; registered: boolean }) {
  const video = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  onScanRef.current = onScan;
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const [format, setFormat] = useState("qr");

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let stream: MediaStream | undefined;
    let frame = 0;
    let previousRead = 0;
    const stop = () => stream?.getTracks().forEach((track) => track.stop());
    const start = async () => {
      try {
        if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
          throw new Error("이 브라우저에서 카메라를 사용할 수 없습니다. HTTPS 또는 localhost에서 열어 주세요.");
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false });
        if (cancelled) { stop(); return; }
        const element = video.current;
        if (!element) { stop(); return; }
        element.srcObject = stream;
        await element.play();
        if (cancelled) { stop(); return; }
        setReady(true);
        setMessage(`단일 부품 포장의 ${format === "qr" ? "QR 코드" : "바코드"}를 사각형 안에 맞춰 주세요.`);
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("스캔 영상 분석을 시작할 수 없습니다.");
        const read = (now: number) => {
          if (cancelled) return;
          if (element.readyState >= 2 && element.videoWidth && now - previousRead >= 250) {
            previousRead = now;
            canvas.width = Math.min(element.videoWidth, 640);
            canvas.height = Math.round(element.videoHeight * canvas.width / element.videoWidth);
            context.drawImage(element, 0, 0, canvas.width, canvas.height);
            const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
            const code = decodePartCode(pixels.data, pixels.width, pixels.height, format);
            if (code && isArduinoPartCode(code)) {
              stop();
              onScanRef.current();
              setMessage("인식 완료 · 아두이노 UNO R4 WiFi 1개가 등록되었습니다.");
              setReady(false);
              setActive(false);
              return;
            }
            if (code) setMessage("등록된 부품 코드가 아닙니다. 아두이노 UNO R4 WiFi의 전용 QR 또는 일련번호 바코드를 읽어 주세요.");
          }
          frame = requestAnimationFrame(read);
        };
        frame = requestAnimationFrame(read);
      } catch (error) {
        stop();
        if (cancelled) return;
        const name = error instanceof Error ? error.name : "";
        setMessage(name === "NotAllowedError" ? "카메라 권한이 거부되었습니다. 브라우저의 사이트 설정에서 카메라를 허용한 뒤 다시 시작해 주세요." : name === "NotFoundError" ? "연결된 카메라가 없습니다. 카메라를 연결한 뒤 다시 시작해 주세요." : name === "NotReadableError" ? "카메라를 사용할 수 없습니다. 다른 앱에서 사용 중인지 확인해 주세요." : error instanceof Error ? error.message : "카메라 연결에 실패했습니다. 다시 시도해 주세요.");
        setReady(false);
        setActive(false);
      }
    };
    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      stop();
      if (video.current) video.current.srcObject = null;
    };
  }, [active, format]);

  const stopScanning = () => { setActive(false); setReady(false); setMessage("스캔을 종료했습니다. 카메라가 꺼졌습니다."); };
  return <div className="qr-scanner">
    <label className="scan-format">스캔 형식<select aria-label="스캔 형식" value={format} disabled={active} onChange={(event) => { setFormat(event.target.value); setMessage(""); }}><option value="qr">QR 코드</option><option value="barcode">바코드</option></select></label>
    <div className={`camera-preview ${active ? "camera-active" : ""}`}>
      {active ? <><video ref={video} autoPlay muted playsInline aria-label="QR 스캔 카메라 영상" /><div className="camera-guide" aria-hidden="true" />{!ready && <span className="camera-loading">카메라 연결 중…</span>}</> : <div className="camera-idle"><svg viewBox="0 0 48 48" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M7 16h9l4-6h9l4 6h8v23H7z" /><circle cx="24" cy="27" r="8" /></svg><b>{registered ? "부품 QR 등록 완료" : "카메라가 꺼져 있어요"}</b><small>{registered ? "아래 목록을 확인하고 정비 내용 확인으로 이동하세요." : "시작 버튼을 누르고 카메라 사용을 허용해 주세요."}</small></div>}
      <span className={`scanner-status ${ready ? "ready" : "off"}`}><i />{active ? ready ? "스캔 중" : "연결 중" : "카메라 꺼짐"}</span>
    </div>
    <div className="scanner-controls single-control"><button type="button" className={active ? "secondary" : "primary"} disabled={!active && registered} onClick={() => { if (active) stopScanning(); else { setMessage(""); setActive(true); } }}>{active ? "스캔 종료" : format === "qr" ? "QR 스캔 시작" : "바코드 스캔 시작"}</button></div>
    <p className="camera-message" role="status" aria-live="polite">{message || "부품 인식 후 카메라는 자동으로 꺼집니다."}</p>
    {format === "barcode" && <div className="scanner-tip">Code 128 · Code 39 · EAN · UPC · ITF 바코드를 읽을 수 있습니다. 등록된 부품 일련번호와 일치하면 목록에 추가됩니다.</div>}
  </div>;
}
