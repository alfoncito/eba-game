import { runningLegs, runningThorax } from "./playes-orders.js";
import { degreeToRadian } from "./utils.js";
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
  #stateOrders = {
    running: {
      ...runningThorax,
      ...runningLegs,
    },
  };

  constructor(imageSource) {
    this.container = new Container();
    this.#skull = this.#createSkull();
    this.#controllers = this.#createControllers();

    this.container.position.set(300, 200);
    for (let node of Object.values(this.#controllers))
      this.container.addChild(node.sprite);
    this.useState("running");
  }

  update(time) {
    for (let k in this.#controllers) this.#controllers[k].update(time);
    for (let k in this.#controllers) this.#controllers[k].draw(time);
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
          distance: 1.5,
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
          distance: 0.7,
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
  bone;
  #manager;
  #state;
  sprite;
  draw;

  constructor({ imageSource, bone, draw, manager, color }) {
    this.sprite = new Graphics();
    this.bone = bone;
    this.draw = draw;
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
      nothing: NothingState,
    };

    if (!states.hasOwnProperty(order.type))
      throw new Error(`Estado "${order.type}" desconocido.`);

    this.#state.clean?.();
    this.#state = new states[order.type](this.bone, order);
  }

  update(time) {
    this.#state.update(time);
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
    if (order.hasOwnProperty("distance")) bone.distance = order.distance;
  }

  update() {}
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
    return this.#calcX();
  }

  get y() {
    return this.#calcY();
  }

  connect(bone) {
    this.reference = bone;
  }

  #calcX() {
    return (
      this.reference.x +
      this.distance * Math.cos(this.origin.radian + this.radian)
    );
  }

  #calcY() {
    return (
      this.reference.y +
      this.distance * Math.sin(this.origin.radian + this.radian)
    );
  }
}

class BoneOrigin {
  x = 0;
  y = 0;
  distance = 0;
  radian = 0;
}
