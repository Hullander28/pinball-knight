import { Game } from "./game";

const canvas = document.querySelector<HTMLCanvasElement>("#game");
const touch = document.querySelector<HTMLElement>("#touch");
if (!canvas || !touch) throw new Error("Missing game root");
new Game(canvas, touch);
