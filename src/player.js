import {
  invertOrders,
  leftPoitingArms,
  rightPointingArms,
  runningLegs,
  runningThorax,
  stayLegs,
  stayThorax,
  swapOrders,
} from "./player-orders.js";
import { control } from "./control.js";
import { degreeToRadian, calcRadian } from "./utils.js";
import { Container, Graphics } from "pixi.js";
import gsap from "gsap";

const PLAYER_FACTOR = 40;

export class Player {
  #nodesManager;

  constructor(imageSource) {
    this.#nodesManager = new ControllerManager(imageSource);
  }

  get container() {
    return this.#nodesManager.container;
  }

  update(time) {
    this.#nodesManager.update(time);
  }
}

class ControllerManager {
  container;
  #controllers;
  #skull;
  #direction;
  #speed;
  #stateOrders = {
    rightStay: {
      ...rightPointingArms,
      ...stayThorax,
      ...stayLegs,
    },
    leftStay: {
      ...leftPoitingArms,
      ...invertOrders(stayThorax),
      ...invertOrders(
        swapOrders(
          stayLegs,
          ["leftHip", "rightHip"],
          ["leftKnee", "rightKnee"],
          ["leftAnkle", "rightAnkle"],
        ),
      ),
    },
    rightRunning: {
      ...leftPoitingArms,
      ...runningThorax,
      ...runningLegs,
    },
    leftRunning: {
      ...rightPointingArms,
      ...invertOrders(runningThorax),
      ...invertOrders(runningLegs),
    },
  };

  constructor(imageSource) {
    this.container = new Container();
    this.#skull = this.#createSkull();
    this.#controllers = this.#createControllers();
    this.#direction = "right";
    this.#speed = 0;

    this.container.position.set(300, 200);
    for (let node of Object.values(this.#controllers))
      this.container.addChild(node.sprite);

    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    control.onkeyup(this.handleKeyUp);
    control.onkeydown(this.handleKeyDown);

    this.useState("leftStay");
  }

  update(time) {
    this.#updateMovement(time);
    for (let k in this.#controllers) this.#controllers[k].update(time);
    for (let k in this.#controllers) this.#controllers[k].draw(time);
  }

  #updateMovement(time) {
    const ASC = 0.7;

    let key = control.lastPressed("left", "right");

    if (key && key !== this.#direction) {
      this.#changeDirection(key);
      this.#speed = -this.#speed;
    }

    if (key === "left")
      this.#speed = Math.max(this.#speed - ASC * time.deltaTime, -10);
    else if (key === "right")
      this.#speed = Math.min(this.#speed + ASC * time.deltaTime, 10);
    else {
      let sign = Math.sign(this.#speed);

      if (sign === 1)
        this.#speed = Math.max(this.#speed - ASC * time.deltaTime, 0);
      else if (sign === -1)
        this.#speed = Math.min(this.#speed + ASC * time.deltaTime, 0);
    }

    this.container.position.x += this.#speed * time.deltaTime;
  }

  #changeDirection(direction) {
    this.#direction = direction;
  }

  handleKeyDown() {
    let key = control.lastPressed("left", "right");

    if (key === "left") this.useState("leftRunning");
    else if (key === "right") this.useState("rightRunning");
  }

  handleKeyUp() {
    let key = control.lastPressed("left", "right");

    if (key === "left") this.useState("leftRunning");
    else if (key === "right") this.useState("rightRunning");
    else if (this.#direction === "left") this.useState("leftStay");
    else this.useState("rightStay");
  }

  useState(state) {
    if (!this.#stateOrders.hasOwnProperty(state))
      throw new Error(`Estado "${state}" invalido`);

    for (let k in this.#stateOrders[state])
      this.#controllers[k].setOrder(this.#stateOrders[state][k]);
  }

  #createSkull() {
    let skull = new Skull(),
      propsBones = [
        {
          name: "bellyButton",
          distance: 0,
          degree: 270,
        },
        {
          name: "neck",
          distance: 1,
          degree: 270,
          reference: "bellyButton",
        },
        {
          name: "leftShoulder",
          distance: 1,
          degree: 10,
          reference: "neck",
        },
        {
          name: "leftElbow",
          distance: 1.3,
          degree: 0,
          reference: "leftShoulder",
        },
        {
          name: "leftWrist",
          distance: 1.1,
          degree: 0,
          reference: "leftElbow",
        },
        {
          name: "rightShoulder",
          distance: 1,
          degree: 170,
          reference: "neck",
        },
        {
          name: "rightElbow",
          distance: 1.3,
          degree: 180,
          reference: "rightShoulder",
        },
        {
          name: "rightWrist",
          distance: 1.1,
          degree: 180,
          reference: "rightElbow",
        },
        {
          name: "head",
          distance: 1,
          degree: 270,
          reference: "neck",
        },
        {
          name: "butt",
          distance: 1.2,
          degree: 90,
          reference: "bellyButton",
        },
        {
          name: "rightHip",
          distance: 0.5,
          degree: 180,
          reference: "butt",
        },
        {
          name: "rightKnee",
          distance: 2,
          degree: 90,
          reference: "rightHip",
        },
        {
          name: "rightAnkle",
          distance: 1.5,
          degree: 90,
          reference: "rightKnee",
        },
        {
          name: "leftHip",
          distance: 0.5,
          degree: 0,
          reference: "butt",
        },
        {
          name: "leftKnee",
          distance: 2,
          degree: 90,
          reference: "leftHip",
        },
        {
          name: "leftAnkle",
          distance: 1.5,
          degree: 90,
          reference: "leftKnee",
        },
      ];

    propsBones.forEach(({ name, distance, degree, reference: refName }) => {
      let bone = skull.createBone(
          name,
          distance * PLAYER_FACTOR,
          degreeToRadian(degree),
        ),
        reference = refName ? skull.getBone(refName) : skull.origin;

      bone.connect(reference);
    });

    return skull;
  }

  #createControllers() {
    let controllers = {},
      bonesNames = [
        "head",
        "bellyButton",
        "neck",
        "leftShoulder",
        "leftElbow",
        "leftWrist",
        "rightShoulder",
        "rightElbow",
        "rightWrist",
        "butt",
        "leftHip",
        "leftKnee",
        "leftAnkle",
        "rightHip",
        "rightKnee",
        "rightAnkle",
      ];

    bonesNames.forEach((name) => {
      controllers[name] = new NodeController({
        bone: this.#skull.getBone(name),
        manager: this,
        color: name === "leftKnee" ? "red" : "royalblue",
        draw() {
          this.sprite.position.set(this.bone.x, this.bone.y);
        },
      });
    });

    return controllers;
  }
}

class NodeController {
  #manager;
  #state;
  #originalBone;
  bone;
  sprite;
  draw;

  constructor({ imageSource, bone, draw, manager, color }) {
    this.sprite = new Graphics();
    this.bone = bone;
    this.draw = draw;
    this.#originalBone = bone;
    this.#manager = manager;
    this.#state = new NothingState();

    this.sprite.circle(0, 0, 5).fill(color ?? "royalblue");
    this.sprite.position.set(this.bone.x, this.bone.y);
  }

  setOrder(order) {
    let states = {
      animate: AnimateState,
      mirror: MirrorState,
      set: SetState,
      followingMouse: FollowingMouseState,
      copyRadian: CopyRadianState,
      nothing: NothingState,
    };

    if (!states.hasOwnProperty(order.type))
      throw new Error(`Estado "${order.type}" desconocido.`);

    this.#state.clean?.();
    this.#state = new states[order.type](this.#originalBone, order);
  }

  update(time) {
    this.#state.update(time);
  }

  addDecorator(decorator) {
    this.bone = Object.setPrototypeOf(decorator, this.bone);
  }

  cleanDecorators() {
    this.bone = this.#originalBone;
  }
}

class AnimateState {
  #time;
  #tween;

  constructor(bone, order) {
    this.#time = 0;
    this.#tween = gsap.to(bone, {
      startAt: order.startAt ?? {},
      keyframes: this.#parseKeyframes(order.keyframes),
      paused: true,
      duration: order.duration,
      repeat: Infinity,
    });
  }

  #parseKeyframes(keyframes) {
    let parsedKeyframes = {};

    for (let [key, value] of Object.entries(keyframes)) {
      let kf = Object.assign({}, value);

      if (kf.hasOwnProperty("degree")) {
        kf.radian = degreeToRadian(value.degree);
        delete kf.degree;
      }

      if (kf.hasOwnProperty("distance")) kf.distance *= PLAYER_FACTOR;
      parsedKeyframes[key] = kf;
    }

    return parsedKeyframes;
  }

  update(time) {
    this.#time += time.deltaMS / 1000;
    this.#tween.seek(this.#time);
  }

  clean() {
    this.#tween.kill();
  }
}

class MirrorState {
  #bone;
  #reference;

  constructor(bone, order) {
    this.#reference = bone.skull.getBone(order.boneReference);
    this.#bone = bone;
  }

  update() {
    this.#bone.distance = this.#reference.distance;
    this.#bone.radian = this.#reference.radian + Math.PI;
  }
}

class SetState {
  constructor(bone, order) {
    if (order.hasOwnProperty("degree"))
      bone.radian = degreeToRadian(order.degree);
    if (order.hasOwnProperty("distance"))
      bone.distance = order.distance * PLAYER_FACTOR;
  }

  update() {}
}

class FollowingMouseState {
  #bone;

  constructor(bone) {
    this.#bone = bone;
  }

  update() {
    let x = this.#bone.absX + control.mouse.x * 0.75,
      y = this.#bone.absY + control.mouse.y * 0.75,
      rad = calcRadian(y, x);

    this.#bone.radian = rad;
  }
}

class CopyRadianState {
  #bone;
  #reference;
  #offset;

  constructor(bone, order) {
    this.#bone = bone;
    this.#reference = bone.skull.getBone(order.boneReference);
    this.#offset = order.offset;
  }

  update() {
    this.#bone.radian = this.#reference.radian + this.#offset;
  }
}

class NothingState {
  update() {}
}

class Skull {
  origin;
  bones;

  constructor() {
    this.origin = new BoneOrigin();
    this.bones = {};
  }

  createBone(name, distance = 0, radian = 0) {
    if (this.bones.hasOwnProperty(name))
      throw new Error(`Nombre de hueso ${name} repetido, debe ser unico`);

    this.bones[name] = new Bone({
      skull: this,
      origin: this.origin,
      distance,
      radian,
    });

    return this.bones[name];
  }

  getBone(name) {
    return this.bones[name];
  }
}

class Bone {
  skull;
  reference;
  origin;
  distance;
  radian;

  constructor({ skull, origin, distance, radian }) {
    this.skull = skull;
    this.origin = origin;
    this.reference = origin;
    this.distance = distance;
    this.radian = radian;
  }

  get x() {
    return (
      this.reference.x +
      this.distance * Math.cos(this.origin.radian + this.radian)
    );
  }

  get y() {
    return (
      this.reference.y +
      this.distance * Math.sin(this.origin.radian + this.radian)
    );
  }

  get absX() {
    return this.distance * Math.cos(this.radian);
  }

  get absY() {
    return this.distance * Math.sin(this.radian);
  }

  connect(bone) {
    this.reference = bone;
  }
}

class BoneOrigin {
  x = 0;
  y = 0;
  distance = 0;
  radian = 0;
}
