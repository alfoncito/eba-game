import {
  playerBonesProps,
  runningLegs,
  runningRightThorax,
  runningLeftThorax,
  stayLeftThorax,
  stayLegs,
  stayRightThorax,
  jumpingLegs,
  fallingLegs,
  crouchingLegs,
  getupLegs,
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
  direction;
  #state;
  #suscriptors;
  speed;

  constructor(imageSource) {
    this.container = new Container();
    this.#skull = this.#createSkull();
    this.direction = "right";
    this.#state = null;
    this.speed = { x: 0, y: 0 };
    this.#suscriptors = {};
    this.#controllers = this.#createControllers(imageSource);

    this.container.position.set(300, 200);
    for (let ctr of Object.values(this.#controllers))
      this.container.addChild(ctr.container);

    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    control.onkeyup(this.handleKeyUp);
    control.onkeydown(this.handleKeyDown);

    this.useState("standing", { direction: this.direction });
  }

  update(time) {
    this.#state.update(time);
    for (let k in this.#controllers) this.#controllers[k].update(time);
    for (let k in this.#controllers) this.#controllers[k].draw(time);
  }

  changeDirection(direction) {
    this.direction = direction;
    for (let ctr of Object.values(this.#controllers))
      ctr.changeDirection(this.direction);
  }

  listenMessage(message, cb) {
    if (!this.#suscriptors[message]) this.#suscriptors[message] = [];

    this.#suscriptors[message].push(cb);
  }

  sendMessage(message, data) {
    if (!this.#suscriptors[message])
      throw new Error(`Mensaje "${message}" inavildo.`);

    this.#suscriptors[message].forEach((cb) => cb(data));
  }

  handleKeyDown() {}

  handleKeyUp() {}

  useState(state, data = {}) {
    let states = {
      standing: StandingPlayerState,
      running: RunningPlayerState,
      jumping: JumpingPlayerState,
      crouch: CrouchPlayerState,
      getup: GetUpPlayerState,
    };

    if (!states.hasOwnProperty(state)) throw new Error();
    data = Object.assign({ direction: this.direction }, data);

    this.#state = new states[state](this, data);
    for (let ctr of Object.values(this.#controllers)) ctr.useState(state, data);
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

class BasePlayerState {
  _player;
  X_ASCELERATION = 0.7;
  Y_ASCELERATION = 0.5;

  constructor(player) {
    this._player = player;
  }

  _xMovement(time) {
    let direction = control.lastPressed("left", "right"),
      dt = time.deltaTime;

    if (direction && direction !== this._player.direction) {
      this._player.changeDirection(direction);
      this._player.speed.x *= -1;
    }

    if (direction === "left")
      this._player.speed.x = Math.max(
        this._player.speed.x - this.X_ASCELERATION * dt,
        -10,
      );
    else if (direction === "right")
      this._player.speed.x = Math.min(
        this._player.speed.x + this.X_ASCELERATION * dt,
        10,
      );
    else {
      let sign = Math.sign(this._player.speed.x);

      if (sign === 1)
        this._player.speed.x = Math.max(
          this._player.speed.x - this.X_ASCELERATION * dt,
          0,
        );
      else if (sign === -1)
        this._player.speed.x = Math.min(
          this._player.speed.x + this.X_ASCELERATION * dt,
          0,
        );
    }

    this._player.container.position.x += this._player.speed.x * dt;
  }

  _shooting() {
    if (control.shoot) console.log("piuuu!!!");
  }

  _createAnimation(target, opts) {
    return {
      tween: gsap.to(target, opts),
      _time: 0,
      update(time) {
        this._time += time.deltaMS / 1000;
        this.tween.seek(this._time, false);
      },
    };
  }
}

class StandingPlayerState extends BasePlayerState {
  constructor(player) {
    super(player);
  }

  update() {
    this._shooting();
    if (control.jump) this._player.useState("jumping");
    else if (control.left || control.right) this._player.useState("running");
    else if (control.down) this._player.useState("crouch");
  }
}

class RunningPlayerState extends BasePlayerState {
  constructor(player) {
    super(player);
  }

  update(time) {
    this._shooting();
    this._xMovement(time);

    if (control.jump) this._player.useState("jumping");
    else if (this._player.speed.x === 0) this._player.useState("standing");
    else if (control.down && !(control.left || control.right))
      this._player.useState("crouch");
  }
}

class JumpingPlayerState extends BasePlayerState {
  #FLOOR = 200;
  #falling;

  constructor(player) {
    super(player);
    this._player.speed.y = 15;
    this.#falling = false;
  }

  update(time) {
    if (!control.jump) this._player.speed.y = Math.min(this._player.speed.y, 3);

    this._shooting();
    this._xMovement(time);
    this._player.speed.y -= this.Y_ASCELERATION * time.deltaTime;
    this._player.container.position.y -= this._player.speed.y * time.deltaTime;

    if (!this.#falling && this._player.speed.y <= -2) {
      this.#falling = true;
      this._player.sendMessage("falling");
    }

    if (this._player.container.y >= this.#FLOOR) {
      this._player.container.position.y = this.#FLOOR;
      this._player.speed.x === 0
        ? this._player.useState("standing")
        : this._player.useState("running");
    }
  }
}

class CrouchPlayerState extends BasePlayerState {
  #anim;
  #originY;
  #originX;

  constructor(player, { direction }) {
    super(player);

    this._player.speed.x = 0;
    this.#originY = this._player.container.position.y;
    this.#originX = this._player.container.position.x;
    this.#anim = this._createAnimation(this._player.container.position, {
      y: `+=${2.45 * PLAYER_FACTOR}`,
      x: `${direction === "right" ? "-" : "+"}=${0.7 * PLAYER_FACTOR}`,
      duration: 0.1,
      repeat: 0,
      paused: true,
      ease: "none",
    });
  }

  update(time) {
    this.#anim.update(time);

    if (
      control.left ||
      control.right ||
      (control.up && !control.down) ||
      control.jump
    ) {
      let progress = this.#anim.tween.progress();

      this.#anim.tween.kill();
      this._player.useState("getup", {
        originX: this.#originX,
        originY: this.#originY,
        progress,
      });
    }
  }
}

class GetUpPlayerState extends BasePlayerState {
  #anim;

  constructor(player, { originY, originX, progress }) {
    super(player);
    this.#anim = this._createAnimation(this._player.container.position, {
      y: originY,
      x: originX,
      duration: 0.1 * progress,
      repeat: 0,
      paused: true,
      onComplete: this.#handleComplete,
      callbackScope: this,
    });
  }

  update(time) {
    this.#anim.update(time);
  }

  #handleComplete() {
    this._player.useState("standing");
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

  useState(state, data) {
    if (!this._states.hasOwnProperty(state))
      throw new Error(`Estado "${state}" desconocido.`);

    this._state.clean?.();
    this._state = this._states[state](data);
    this.#stateName = state;
    this.changeDirection(data.direction);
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
      jumping: this.#createHeadState.bind(this),
      crouch: this.#createHeadState.bind(this),
      getup: this.#createHeadState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#changeDirectionSet.bind(this),
      running: this.#changeDirectionSet.bind(this),
      jumping: this.#changeDirectionSet.bind(this),
      crouch: this.#changeDirectionSet.bind(this),
      getup: this.#changeDirectionSet.bind(this),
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
      jumping: this.#createPointingState.bind(this),
      crouch: this.#createPointingState.bind(this),
      getup: this.#createPointingState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#pointingDirectionChange.bind(this),
      running: this.#pointingDirectionChange.bind(this),
      jumping: this.#pointingDirectionChange.bind(this),
      crouch: this.#pointingDirectionChange.bind(this),
      getup: this.#pointingDirectionChange.bind(this),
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
      jumping: this.#createStandingState.bind(this),
      crouch: this.#createStandingState.bind(this),
      getup: this.#createStandingState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#handleStandingDirectionChange.bind(this),
      running: this.#handleRunningDirectionChange.bind(this),
      jumping: this.#handleStandingDirectionChange.bind(this),
      crouch: this.#handleStandingDirectionChange.bind(this),
      getup: this.#handleStandingDirectionChange.bind(this),
    };
  }

  #createStandingState() {
    return new SetState({
      bones: this._bones,
      positions: stayRightThorax,
    });
  }

  #createRunningState() {
    return new AnimateState({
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
      jumping: this.#createJumpingState.bind(this),
      crouch: this.#createCrouchingState.bind(this),
      getup: this.#createGetupState.bind(this),
    };
    this._stateHandlers = {
      standing: this.#legsChangeDirection.bind(this),
      running: this.#legsChangeDirection.bind(this),
      jumping: this.#legsChangeDirection.bind(this),
      crouch: this.#legsChangeDirection.bind(this),
      getup: this.#legsChangeDirection.bind(this),
    };

    this._manager.listenMessage("falling", this.#handleFalling.bind(this));
  }

  #handleFalling() {
    this._state.setAnimation(fallingLegs);
  }

  #createStandingState() {
    return new AnimateState({
      animations: stayLegs,
      bones: this._bones,
      duration: 0.1,
      repeat: 0,
    });
  }

  #createRunningState() {
    return new AnimateState({
      animations: runningLegs,
      bones: this._bones,
      duration: 1,
    });
  }

  #createJumpingState() {
    return new AnimateState({
      animations: jumpingLegs,
      bones: this._bones,
      duration: 0.5,
      repeat: 0,
    });
  }

  #createCrouchingState() {
    return new AnimateState({
      animations: crouchingLegs,
      bones: this._bones,
      duration: 0.1,
      repeat: 0,
    });
  }

  #createGetupState({ progress }) {
    return new AnimateState({
      animations: getupLegs,
      bones: this._bones,
      duration: 0.1 * progress,
      repeat: 0,
    });
  }

  #legsChangeDirection(direction) {
    this.container.scale.x = direction === "right" ? 1 : -1;
  }
}

class AnimateState {
  #time;
  #timeline;
  #duration;
  #bones;
  #repeat;
  #cbEnd;

  constructor({ duration, bones, animations, repeat, cbEnd }) {
    this.#duration = duration;
    this.#bones = bones;
    this.#repeat = repeat ?? Infinity;
    this.#cbEnd = cbEnd;
    this.setAnimation(animations);
  }

  setAnimation(animations) {
    this.#timeline?.kill();
    this.#time = 0;
    this.#timeline = gsap.timeline({
      paused: true,
      repeat: this.#repeat,
      onComplete: () => {
        this.clean();
        this.#cbEnd?.();
      },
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
      if (Object.prototype.isPrototypeOf(value))
        parsedKeyframes[key] = this.#parseKeyframes(value);
      else if (key === "degree") parsedKeyframes.radian = degreeToRadian(value);
      else if (key === "distance")
        parsedKeyframes.distance = value * PLAYER_FACTOR;
      else parsedKeyframes[key] = value;
    }

    return parsedKeyframes;
  }

  update(time) {
    this.#time += time.deltaMS / 1000;
    this.#timeline?.seek(this.#time);
  }

  clean() {
    this.#timeline.kill();
    this.#timeline = null;
    this.#time = 0;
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
