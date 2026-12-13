// A 3D kiosk cabinet: the printed ticket slides out of the slot. Visual only, it changes no data.
// Shows the 2D animation instead when WebGL is not available.
import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useLanguage } from "../../context/LanguageContext";
import { useScreenFocus } from "../useScreenFocus";
import Printing from "./Printing";

const SLIDE_MS = 4000;
const HOLD_MS = 800;
const SLOT_Y = -0.7;
const TICKET_W = 1.5;
const TICKET_H = 1.7;

function ticketTexture(booking) {
  const canvas = document.createElement("canvas");
  canvas.width = 300;
  canvas.height = 340;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff";
  c.fillRect(0, 0, 300, 340);
  c.fillStyle = "#dc2626";
  c.fillRect(0, 0, 300, 52);
  c.textAlign = "center";
  const line = (text, y, size, color = "#000") => {
    c.fillStyle = color;
    c.font = `bold ${size}px sans-serif`;
    c.fillText(String(text ?? ""), 150, y, 270);
  };
  line("LOTUS CINEMA", 35, 24, "#fff");
  line(booking.movieTitle, 105, 28);
  line(`${booking.date ?? ""}  ${booking.showtime ?? ""}`, 150, 20);
  line(booking.hall, 185, 20);
  line(booking.seats?.join(", "), 240, 36);
  line(booking.reference, 305, 22, "#555");
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Draws into `host`. Returns a function that frees everything. Throws without WebGL.
function startScene(host, booking) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  const width = host.clientWidth || 360;
  const height = host.clientHeight || 440;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.localClippingEnabled = true;
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 50);
  camera.position.set(2.4, 0.8, 9);
  camera.lookAt(0, 0, 0);
  scene.add(new THREE.AmbientLight(0xffffff, 1.4));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(3, 4, 6);
  scene.add(sun);

  const owned = []; // geometries, materials and textures to dispose
  const box = (w, h, d, x, y, z, color, extra) => {
    const geometry = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...extra });
    owned.push(geometry, material);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    scene.add(mesh);
  };
  box(2.6, 4.6, 1.2, 0, 0, 0, 0x2b2b2b); // cabinet
  box(2.7, 0.45, 1.3, 0, 2.3, 0, 0xdc2626); // header
  box(2.1, 1.7, 0.08, 0, 0.9, 0.62, 0x0b0b0b); // screen frame
  box(1.85, 1.45, 0.04, 0, 0.9, 0.67, 0x3f0d0d, { emissive: 0x7f1d1d, emissiveIntensity: 0.7 }); // screen
  box(1.8, 0.14, 0.12, 0, SLOT_Y, 0.62, 0x000000); // printer slot
  box(3, 0.2, 1.6, 0, -2.4, 0, 0x111111); // base

  const texture = ticketTexture(booking);
  const geometry = new THREE.PlaneGeometry(TICKET_W, TICKET_H);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    clippingPlanes: [new THREE.Plane(new THREE.Vector3(0, -1, 0), SLOT_Y)], // hidden above the slot
  });
  owned.push(texture, geometry, material);
  const ticket = new THREE.Mesh(geometry, material);
  ticket.position.z = 0.71;
  scene.add(ticket);

  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const started = performance.now();
  let frame;
  const draw = (now) => {
    const p = still ? 1 : Math.min(1, Math.max(0, (now - started) / SLIDE_MS));
    ticket.position.y = SLOT_Y + TICKET_H / 2 - TICKET_H * p;
    renderer.render(scene, camera);
    if (p < 1) frame = requestAnimationFrame(draw);
  };
  draw(started);

  return () => {
    cancelAnimationFrame(frame);
    owned.forEach((item) => item.dispose());
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  };
}

export default function Kiosk3D({ booking, onDone }) {
  const { t } = useLanguage();
  const headingRef = useScreenFocus();
  const hostRef = useRef(null);
  const [noWebGL, setNoWebGL] = useState(false);

  useEffect(() => {
    try {
      return startScene(hostRef.current, booking);
    } catch {
      setNoWebGL(true);
      return undefined;
    }
  }, [booking]);

  // A timer, not the animation frames, ends the screen: frames stop in a hidden window.
  useEffect(() => {
    if (noWebGL) return undefined; // the 2D animation calls onDone itself
    const done = setTimeout(onDone, SLIDE_MS + HOLD_MS);
    return () => clearTimeout(done);
  }, [noWebGL, onDone]);

  if (noWebGL) return <Printing real booking={booking} onDone={onDone} />;

  return (
    <section className="flex flex-1 flex-col items-center justify-center px-4 sm:px-8 py-8 text-center">
      <h1 ref={headingRef} tabIndex={-1} className="text-3xl sm:text-5xl font-extrabold outline-none">
        {t("Printing your tickets", "កំពុងបោះពុម្ពសំបុត្ររបស់អ្នក")}
      </h1>
      <p className="mt-3 text-lg text-gray-400" role="status">{t("Please wait a moment.", "សូមរង់ចាំបន្តិច។")}</p>
      <div ref={hostRef} className="mt-4 h-[440px] w-full max-w-[400px]" aria-hidden="true" />
    </section>
  );
}
