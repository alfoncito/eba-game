import { Container } from "pixi.js";
import { Ticker, autoDetectRenderer } from "pixi.js";
import { Player } from "./player.js";
import { cleanControl } from "./control.js";
import "./test.test.js";

const main = async () => {
  let renderer = await autoDetectRenderer({ preference: "webgpu" }),
    player = new Player(),
    ticker = new Ticker(),
    container = new Container();

  document.getElementById("pixi-container").appendChild(renderer.canvas);
  renderer.resize(window.innerWidth, window.innerHeight);

  container.addChild(player.container);

  ticker.add((time) => {
    player.update(time);
    renderer.clear();
    renderer.render(container);
  });
  ticker.add(cleanControl);
  ticker.start();
};

document.addEventListener("DOMContentLoaded", main);
