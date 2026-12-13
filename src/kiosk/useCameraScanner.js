// Camera + QR decoding for the kiosk scanner (jsQR does the decoding).
//  - The camera is requested only when start() is called (a button tap).
//  - Every camera track is stopped on stop(), after a result, and on unmount.
//  - onResult fires at most once per start(): the loop ends before it is called.
import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { CAMERA_DENIED, CAMERA_UNAVAILABLE, SCAN_TIMEOUT } from "./errorContent";

const SCAN_TIMEOUT_MS = 75_000; // scanning without a QR for this long -> SCAN_TIMEOUT error screen
const DECODE_EVERY_MS = 120;
const MAX_WIDTH = 640;

export function useCameraScanner({ onResult, onError }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const busyRef = useRef(false); // start() in progress or scanning
  const doneRef = useRef(false); // a result was delivered / scanning stopped
  const aliveRef = useRef(true);
  const unlistenEndedRef = useRef(null); // removes the track 'ended' listener
  const scanTimerRef = useRef(0); // the scan timeout, running only while scanning
  const callbacks = useRef({ onResult, onError });
  const [status, setStatus] = useState("idle"); // idle | starting | scanning

  useEffect(() => {
    callbacks.current = { onResult, onError };
  });

  const release = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
    clearTimeout(scanTimerRef.current); // a result, stop() and unmount all end up here
    scanTimerRef.current = 0;
    unlistenEndedRef.current?.();
    unlistenEndedRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    busyRef.current = false;
  }, []);

  const stop = useCallback(() => {
    doneRef.current = true;
    release();
    setStatus("idle");
  }, [release]);

  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      doneRef.current = true;
      release();
    };
  }, [release]);

  const start = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    doneRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      busyRef.current = false;
      callbacks.current.onError(CAMERA_UNAVAILABLE);
      return;
    }
    setStatus("starting");

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
    } catch (e) {
      busyRef.current = false;
      if (!aliveRef.current) return;
      setStatus("idle");
      const denied = e && ["NotAllowedError", "SecurityError", "PermissionDeniedError"].includes(e.name);
      callbacks.current.onError(denied ? CAMERA_DENIED : CAMERA_UNAVAILABLE);
      return;
    }
    // The screen was left (or Stop was pressed) while the browser asked for permission.
    if (!aliveRef.current || doneRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      busyRef.current = false;
      return;
    }

    streamRef.current = stream;
    // Camera unplugged or taken away mid-scan: stop and report it.
    const track = stream.getVideoTracks()[0];
    if (track) {
      const onEnded = () => {
        stop();
        callbacks.current.onError(CAMERA_UNAVAILABLE);
      };
      track.addEventListener("ended", onEnded);
      unlistenEndedRef.current = () => track.removeEventListener("ended", onEnded);
    }
    const video = videoRef.current;
    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      /* autoplay can be interrupted when the screen changes; the loop handles it */
    }
    if (!aliveRef.current || doneRef.current) return;
    setStatus("scanning");
    scanTimerRef.current = setTimeout(() => {
      stop(); // same release path as the Stop button
      callbacks.current.onError(SCAN_TIMEOUT);
    }, SCAN_TIMEOUT_MS);

    let last = 0;
    const tick = (now) => {
      if (doneRef.current) return;
      const v = videoRef.current;
      if (v && v.readyState >= 2 && v.videoWidth && now - last >= DECODE_EVERY_MS) {
        last = now;
        const scale = Math.min(1, MAX_WIDTH / v.videoWidth);
        const w = Math.round(v.videoWidth * scale);
        const h = Math.round(v.videoHeight * scale);
        const canvas = (canvasRef.current ||= document.createElement("canvas"));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(v, 0, 0, w, h);
        const found = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
        if (found?.data) {
          doneRef.current = true; // no second callback, even if frames keep arriving
          release();
          setStatus("idle");
          callbacks.current.onResult(found.data);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [release, stop]);

  return { videoRef, status, start, stop };
}
