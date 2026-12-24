import { loadAssets } from "./assets";
import { Game } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
const touch = document.querySelector<HTMLElement>("#touch");
if (!canvas || !touch) throw new Error("Missing game root");

function registerServiceWorker(): void {
  if (!("serviceWorker" in navigator)) return;
  const local = location.hostname === "localhost";
  if (location.protocol !== "https:" && !local) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch((err: unknown) => {
      console.error(err);
    });
  });
}

registerServiceWorker();

function paintLoader(message: string, progress = 0): void {
  const ctx = canvas!.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas!.width = Math.floor(w * dpr);
  canvas!.height = Math.floor(h * dpr);
  canvas!.style.width = `${w}px`;
  canvas!.style.height = `${h}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#120c08";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f0c040";
  ctx.font = '900 28px "Trebuchet MS", sans-serif';
  ctx.textAlign = "center";
  ctx.fillText("PINBALL KNIGHT", w / 2, h * 0.42);
  ctx.fillStyle = "#fff8e8";
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  ctx.fillText(message, w / 2, h * 0.5);
  ctx.fillStyle = "#1a120c";
  ctx.fillRect(w * 0.25, h * 0.56, w * 0.5, 14);
  ctx.fillStyle = "#3ef0ff";
  ctx.fillRect(w * 0.25, h * 0.56, w * 0.5 * progress, 14);
}

paintLoader("Loading castle art…", 0);

loadAssets((loaded, total) => {
  paintLoader(`Loading castle art… ${loaded}/${total}`, loaded / total);
})
  .then(() => {
    new Game(canvas, touch);
  })
  .catch((err: unknown) => {
    const message = err instanceof Error ? err.message : "Asset load failed";
    paintLoader(message, 0);
    console.error(err);
  });
