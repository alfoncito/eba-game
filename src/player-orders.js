import { deepCopy } from "./utils";

export const playerBonesProps = [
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

export const stayLegs = {
  leftHip: { distance: 0.5, degree: 0 },
  leftKnee: { degree: 55 },
  leftAnkle: { degree: 95 },
  rightHip: { distance: 0.5, degree: 180 },
  rightKnee: { degree: 100 },
  rightAnkle: { degree: 135 },
};

export const stayRightThorax = {
  butt: { degree: 80 },
  neck: { degree: 280 },
};

export const stayLeftThorax = {
  butt: { degree: 100 },
  neck: { degree: 260 },
};

export const runningRightThorax = {
  neck: {
    "0%": { degree: 290 },
    "50%": { degree: 270, ease: "power2.inOut" },
    "100%": { degree: 290, ease: "power2.inOut" },
  },
  butt: {
    "0%": { degree: 100 },
    "50%": { degree: 90, ease: "power2.inOut" },
    "100%": { degree: 100, ease: "power2.inOut" },
  },
};

export const runningLeftThorax = {
  neck: {
    "0%": { degree: 250 },
    "50%": { degree: 270, ease: "power2.inOut" },
    "100%": { degree: 250, ease: "power2.inOut" },
  },
  butt: {
    "0%": { degree: 80 },
    "50%": { degree: 90, ease: "power2.inOut" },
    "100%": { degree: 80, ease: "power2.inOut" },
  },
};

export const runningLegs = {
  leftHip: {
    "0%": { distance: 0.3 },
    "50%": { distance: -0.3, ease: "power2.inOut" },
    "100%": { distance: 0.3, ease: "power2.inOut" },
  },
  leftKnee: {
    "0%": { degree: 20 },
    "15%": { degree: 45, ease: "power3.inOut" },
    "50%": { degree: 135, ease: "none" },
    "65%": { degree: 120, ease: "power3.inOut" },
    "100%": { degree: 20, ease: "none" },
  },
  leftAnkle: {
    "0%": { degree: 115 },
    "15%": { degree: 55, ease: "power3.inOut" },
    "50%": { degree: 145, ease: "power1.in" },
    "65%": { degree: 190, ease: "none" },
    "80%": { degree: 210, ease: "none" },
    "100%": { degree: 115, ease: "power3.out" },
  },
  rightHip: {
    "0%": { distance: -0.3 },
    "50%": { distance: 0.3, ease: "power2.inOut" },
    "100%": { distance: -0.3, ease: "power2.inOut" },
  },
  rightKnee: {
    "0%": { degree: 135 },
    "15%": { degree: 120, ease: "power3.inOut" },
    "50%": { degree: 20, ease: "none" },
    "65%": { degree: 45, ease: "power3.inOut" },
    "100%": { degree: 135, ease: "none" },
  },
  rightAnkle: {
    "0%": { degree: 145 },
    "15%": { degree: 190, ease: "none" },
    "30%": { degree: 210, ease: "none" },
    "50%": { degree: 115, ease: "power3.out" },
    "65%": { degree: 55, ease: "power3.inOut" },
    "100%": { degree: 145, ease: "power1.in" },
  },
};
