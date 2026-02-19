import { calcRadian } from "./utils";

let keydownEvents = new Set(),
  keyupEvents = new Set();

let control = {
  up: false,
  down: false,
  left: false,
  right: false,
  jump: false,
  mouse: { x: 0, y: 0 },
  mouseRadian: 0,
  shoot: false,
  stack: [],
  lastPressed(...keys) {
    for (let i = this.stack.length - 1; i >= 0; i--) {
      let k = this.stack[i];

      if (keys.includes(k)) return k;
    }

    return null;
  },
  onkeydown(funct) {
    keydownEvents.add(funct);
  },
  onkeyup(funct) {
    keyupEvents.add(funct);
  },
  offKeydown(funct) {
    keydownEvents.delete(funct);
  },
  offKeyup(funct) {
    keyupEvents.delete(funct);
  },
};

const KEY_TABLE = {
  KeyW: "up",
  KeyS: "down",
  KeyA: "left",
  KeyD: "right",
  Space: "jump",
};

const cleanControl = () => {
  control.mouse.x = 0;
  control.mouse.y = 0;
};

document.addEventListener("keydown", (e) => {
  let k = KEY_TABLE[e.code];

  if (k) {
    control[k] = true;
    if (!control.stack.includes(k)) {
      control.stack.push(k);
      keydownEvents.forEach((cb) => cb());
    }
  }
});

document.addEventListener("keyup", (e) => {
  let k = KEY_TABLE[e.code];

  if (k) {
    control[k] = false;
    control.stack = control.stack.filter((m) => m !== k);
    keyupEvents.forEach((cb) => cb());
  }
});

let prevX = 0,
  prevY = 0;

document.addEventListener("mousemove", (e) => {
  let deltaX = e.clientX - prevX,
    deltaY = e.clientY - prevY,
    h = 10,
    x = Math.cos(control.mouseRadian) * h + deltaX * 0.5,
    y = Math.sin(control.mouseRadian) * h + deltaY * 0.5;

  control.mouse.x = deltaX;
  control.mouse.y = deltaY;
  control.mouseRadian = calcRadian(y, x);

  prevX = e.clientX;
  prevY = e.clientY;
});

document.addEventListener("mousedown", (e) => {
  e.preventDefault();
  control.shoot = true;
});

document.addEventListener("mouseup", (e) => {
  e.preventDefault();
  control.shoot = false;
});

const lockMouse = () => {
  document.body.requestPointerLock();
};

export { control, cleanControl, lockMouse };
