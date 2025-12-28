import {
  playerBonesProps,
  runningLegs,
  runningRightThorax,
  runningLeftThorax,
  stayLeftThorax,
  stayLegs,
  stayRightThorax,
} from "./player-orders.js";
import { control } from "./control.js";
import {
  degreeToRadian,
  calcRadian,
  distance,
  circleInterception,
} from "./utils.js";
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
  #state;
  #suscriptors;

  constructor(imageSource) {
    this.container = new Container();
    this.#skull = this.#createSkull();
    this.#controllers = this.#createControllers(imageSource);
    this.#direction = "right";
    this.#state = "standing";
    this.#speed = 0;

    this.container.position.set(300, 200);
    for (let ctr of Object.values(this.#controllers))
      this.container.addChild(ctr.container);

    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    control.onkeyup(this.handleKeyUp);
    control.onkeydown(this.handleKeyDown);

    this.useState("standing", this.#direction);
  }

  update(time) {
    this.#updateMovement(time);
    for (let k in this.#controllers) this.#controllers[k].update(time);
    for (let k in this.#controllers) this.#controllers[k].draw(time);
  }

  #updateMovement(time) {
    const ASC = 0.7;

    let direction = control.lastPressed("left", "right");

    if (direction && direction !== this.#direction) {
      this.#changeDirection(direction);
      this.#speed = -this.#speed;
    }

    if (direction === "left")
      this.#speed = Math.max(this.#speed - ASC * time.deltaTime, -10);
    else if (direction === "right")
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
    for (let ctr of Object.values(this.#controllers))
      ctr.changeDirection(this.#direction);
  }

  listenMessage(message, cb) {
    if (!this.#suscriptors[message]) this.#suscriptors[message] = [];

    this.#suscriptors[message].push(cb);
  }

  sendMessage(message, data) {
    if (!this.#suscriptors[message])
      throw new Error(`Mensaje "${message}" inavildo.`);

    this.#suscriptors.forEach((cb) => cb(data));
  }

  handleKeyDown() {
    let direction = control.lastPressed("left", "right");

    if (direction && this.#state === "standing")
      this.useState("running", this.#direction);
    else if (direction) {
      this.#speed =
        Math.abs(this.#speed) * (this.#direction === "right" ? 1 : -1);
      this.#changeDirection(direction);
    }
  }

  handleKeyUp() {
    let direction = control.lastPressed("left", "right");

    if (direction) {
      this.#speed *= -1;
      this.#changeDirection(direction);
    } else this.useState("standing");
  }

  useState(state) {
    this.#state = state;
    for (let ctr of Object.values(this.#controllers))
      ctr.useState(state, this.#direction);
  }

  #createSkull() {
    let skull = new Skull();

    playerBonesProps.forEach(
      ({ name, distance, degree, reference: refName }) => {
        let bone = skull.createBone(
            name,
            distance * PLAYER_FACTOR,
            degreeToRadian(degree),
          ),
          reference = refName ? skull.getBone(refName) : skull.origin;

        bone.connect(reference);
      },
    );

    return skull;
  }

  #createControllers(imageSource) {
    return {
      head: new HeadController({
        imageSource,
        manager: this,
        bones: this.#skull.getBones("head"),
      }),
      arms: new ArmsController({
        imageSource,
        manager: this,
        bones: this.#skull.getBones(
          "leftShoulder",
          "leftElbow",
          "leftWrist",
          "rightShoulder",
          "rightElbow",
          "rightWrist",
        ),
      }),
      thorax: new ThoraxController({
        imageSource,
        manager: this,
        bones: this.#skull.getBones("neck", "bellyButton", "butt"),
      }),
      legs: new LegsController({
        imageSource,
        manager: this,
        bones: this.#skull.getBones(
          "leftHip",
          "leftKnee",
          "leftAnkle",
          "rightHip",
          "rightKnee",
          "rightAnkle",
        ),
      }),
    };
  }
}

class BaseController {
  _manager;
  _state;
  #stateName;
  _sprites;
  _bones;
  _imageSource;
  container;

  constructor({ imageSource, bones, manager }) {
    this.container = new Container();
    this._manager = manager;
    this._bones = bones;
    this._imageSource = imageSource;
    this._sprites = this.#createSprites();
    this._state = new NothingState();
  }

  update(time) {
    this._state.update(time);
  }

  draw() {
    for (let name in this._bones) {
      let sprite = this._sprites[name],
        bone = this._bones[name];

      sprite.position.set(bone.x, bone.y);
    }
  }

  useState(state, direction) {
    if (!this._states.hasOwnProperty(state))
      throw new Error(`Estado "${state}" desconocido.`);

    this._state.clean?.();
    this._state = this._states[state]();
    this.#stateName = state;
    this.changeDirection(direction);
  }

  changeDirection(direction) {
    this._stateHandlers?.[this.#stateName]?.(direction);
  }

  #createSprites() {
    let sprites = {};

    for (let [name, bone] of Object.entries(this._bones)) {
      let sprite = new Graphics();

      sprite.circle(0, 0, 5).fill("royalblue").position.set(bone.x, bone.y);
      sprites[name] = sprite;
      this.container.addChild(sprite);
    }

    return sprites;
  }
}

class HeadController extends BaseController {
  _states;
  _stateHandlers;

  constructor({ imageSource, bones, manager }) {
    super({ imageSource, bones, manager });
    this._states = {
      standing: this.#createHeadState.bind(this),
      running: this.#createHeadState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#changeDirectionSet.bind(this),
      running: this.#changeDirectionSet.bind(this),
    };
  }

  #createHeadState() {
    return new SetState({
      bones: this._bones,
      positions: {
        head: { degree: 280 },
      },
    });
  }

  #changeDirectionSet(direction) {
    this.container.scale.x = direction === "right" ? 1 : -1;
  }
}

class ArmsController extends BaseController {
  _states;
  _stateHandlers;

  constructor({ imageSource, bones, manager }) {
    super({ imageSource, bones, manager });
    this._states = {
      standing: this.#createPointingState.bind(this),
      running: this.#createPointingState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#pointingDirectionChange.bind(this),
      running: this.#pointingDirectionChange.bind(this),
    };
  }

  #createPointingState() {
    return new PointingArmsState({
      bones: this._bones,
      manager: this._manager,
    });
  }

  #pointingDirectionChange(direction) {
    this._state.changeDirection(direction);
  }
}

class ThoraxController extends BaseController {
  _states;
  _stateHandlers;

  constructor({ imageSource, bones, manager }) {
    super({ imageSource, bones, manager });
    this._states = {
      standing: this.#createStandingState.bind(this),
      running: this.#createRunningState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#handleStandingDirectionChange.bind(this),
      running: this.#handleRunningDirectionChange.bind(this),
    };
  }

  #createStandingState() {
    return new SetState({
      bones: this._bones,
      positions: stayRightThorax,
    });
  }

  #createRunningState() {
    return new LoopState({
      animations: runningRightThorax,
      bones: this._bones,
      duration: 0.5,
    });
  }

  #handleRunningDirectionChange(direction) {
    this._state.setAnimation(
      direction === "right" ? runningRightThorax : runningLeftThorax,
    );
  }

  #handleStandingDirectionChange(direction) {
    this._state.setPositions(
      direction === "right" ? stayRightThorax : stayLeftThorax,
    );
  }
}

class LegsController extends BaseController {
  _states;
  _stateHandlers;

  constructor({ imageSource, bones, manager }) {
    super({ imageSource, bones, manager });
    this._states = {
      standing: this.#createStandingState.bind(this),
      running: this.#createRunningState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#legsChangeDirection.bind(this),
      running: this.#legsChangeDirection.bind(this),
    };
  }

  #createStandingState() {
    return new SetState({
      bones: this._bones,
      positions: stayLegs,
    });
  }

  #createRunningState() {
    return new LoopState({
      animations: runningLegs,
      bones: this._bones,
      duration: 1,
    });
  }

  #legsChangeDirection(direction) {
    this.container.scale.x = direction === "right" ? 1 : -1;
  }
}

class LoopState {
  #time;
  #timeline;
  #duration;
  #bones;

  constructor({ duration, bones, animations }) {
    this.#duration = duration;
    this.#bones = bones;
    this.setAnimation(animations);
  }

  setAnimation(animations) {
    this.#timeline?.kill();
    this.#time = 0;
    this.#timeline = gsap.timeline({
      paused: true,
      repeat: Infinity,
    });

    for (let [name, keyframes] of Object.entries(animations)) {
      let bone = this.#bones[name];

      this.#timeline.to(
        bone,
        {
          keyframes: this.#parseKeyframes(keyframes),
          duration: this.#duration,
        },
        0,
      );
    }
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
    this.#timeline.seek(this.#time);
  }

  clean() {
    this.#timeline.kill();
  }
}

class SetState {
  #bones;

  constructor({ bones, positions }) {
    this.#bones = bones;
    this.setPositions(positions);
  }

  setPositions(positions) {
    for (let [name, { degree, distance }] of Object.entries(positions)) {
      let bone = this.#bones[name];

      if (degree || degree === 0) bone.radian = degreeToRadian(degree);
      if (distance || distance === 0) bone.distance = distance * PLAYER_FACTOR;
    }
  }

  update() {}
}

class PointingArmsState {
  offsetStrategy;
  #bones;
  #direction;
  #view;
  #manager;

  constructor({ bones, manager }) {
    this.#bones = bones;
    this.#manager = manager;
    this.#direction = "right";
    this.#view = "left";
  }

  update(time) {
    this.#rightArm(time);
    this.#leftArm(time);
  }

  changeDirection(direction) {
    this.#direction = direction;
    this.#adjustShoulders();
  }

  #rightArm(time) {
    let { rightElbow, rightWrist } = this.#bones,
      x = rightWrist.absX + control.mouse.x * 0.75 * time.deltaTime,
      y = rightWrist.absY + control.mouse.y * 0.75 * time.deltaTime,
      rad = calcRadian(y, x),
      currView;

    rightWrist.radian = rad;
    rightElbow.radian = rad;

    currView = rad > Math.PI * 0.5 && rad < Math.PI * 1.5 ? "left" : "right";

    if (currView !== this.#view) {
      this.#view = currView;
      this.#adjustShoulders();
    }
  }

  #adjustShoulders() {
    let isFront = this.#direction === this.#view,
      { leftShoulder, rightShoulder } = this.#bones;

    if (isFront) {
      leftShoulder.distance = 0.1 * PLAYER_FACTOR;
      rightShoulder.distance = 0.1 * PLAYER_FACTOR;
      leftShoulder.radian = degreeToRadian(90);
      rightShoulder.radian = degreeToRadian(90);
    } else {
      leftShoulder.distance = 1 * PLAYER_FACTOR;
      rightShoulder.distance = 1 * PLAYER_FACTOR;

      if (this.#direction === "right") {
        leftShoulder.radian = degreeToRadian(10);
        rightShoulder.radian = degreeToRadian(170);
      } else {
        leftShoulder.radian = degreeToRadian(170);
        rightShoulder.radian = degreeToRadian(10);
      }
    }
  }

  #leftArm() {
    let { leftShoulder, leftElbow, leftWrist } = this.#bones,
      target = this.#getWristTarget(),
      { x, y } = circleInterception(
        {
          x: leftShoulder.x,
          y: leftShoulder.y,
          radius: 1.3 * PLAYER_FACTOR,
        },
        {
          x: target.x,
          y: target.y,
          radius: 1.1 * PLAYER_FACTOR,
        },
      );

    leftElbow.setPosition(x, y);
    leftWrist.setPosition(target.x, target.y);
  }

  #getWristTarget() {
    let { rightShoulder, rightElbow, rightWrist } = this.#bones,
      isFront = this.#direction === this.#view;

    if (isFront)
      return {
        x: rightElbow.x + rightWrist.absX * 0.5,
        y: rightElbow.y + rightWrist.absY * 0.5,
      };
    else
      return {
        x: rightShoulder.x + rightElbow.absX * 0.3,
        y: rightShoulder.y + rightElbow.absY * 0.3,
      };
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

  getBones(...names) {
    let bones = {};

    names.forEach((name) => {
      bones[name] = this.bones[name];
    });

    return bones;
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

  setPosition(x, y) {
    let dist = distance(x, y, this.reference.x, this.reference.y),
      rad = calcRadian(y - this.reference.y, x - this.reference.x);

    this.distance = dist;
    this.radian = rad;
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
