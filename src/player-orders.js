import { deepCopy } from "./utils";

export const stayLegs = {
  leftHip: {
    type: "set",
    distance: 0.5,
    degree: 0,
  },
  leftKnee: {
    type: "set",
    degree: 55,
  },
  leftAnkle: {
    type: "set",
    degree: 95,
  },
  rightHip: {
    type: "set",
    distance: 0.5,
    degree: 180,
  },
  rightKnee: {
    type: "set",
    degree: 100,
  },
  rightAnkle: {
    type: "set",
    degree: 135,
  },
};

export const stayThorax = {
  butt: {
    type: "set",
    degree: 80,
  },
  neck: {
    type: "set",
    degree: 280,
  },
};

export const rightPointingArms = {
  rightWrist: {
    type: "followingMouse",
  },
  rightElbow: {
    type: "copyRadian",
    boneReference: "rightWrist",
    offset: 0.25,
  },
};

export const leftPoitingArms = {
  rightWrist: {
    type: "followingMouse",
  },
  rightElbow: {
    type: "copyRadian",
    boneReference: "rightWrist",
    offset: -0.25,
  },
};

export const runningThorax = {
  neck: {
    type: "animate",
    keyframes: {
      "0%": { degree: 280 },
      "50%": { degree: 270, ease: "power2.inOut" },
      "100%": { degree: 280, ease: "power2.inOut" },
    },
    duration: 0.5,
  },
  butt: {
    type: "animate",
    keyframes: {
      "0%": { degree: 100 },
      "50%": { degree: 90, ease: "power2.inOut" },
      "100%": { degree: 100, ease: "power2.inOut" },
    },
    duration: 0.5,
  },
};

export const runningLegs = {
  leftHip: {
    type: "animate",
    keyframes: {
      "0%": { distance: 0.3 },
      "50%": { distance: -0.3, ease: "power2.inOut" },
      "100%": { distance: 0.3, ease: "power2.inOut" },
    },
    duration: 1,
  },
  leftKnee: {
    type: "animate",
    keyframes: {
      "0%": { degree: 20 },
      "15%": { degree: 45, ease: "power3.inOut" },
      "50%": { degree: 135, ease: "none" },
      "65%": { degree: 120, ease: "power3.inOut" },
      "100%": { degree: 20, ease: "none" },
    },
    duration: 1,
  },
  leftAnkle: {
    type: "animate",
    keyframes: {
      "0%": { degree: 115 },
      "15%": { degree: 55, ease: "power3.inOut" },
      "50%": { degree: 145, ease: "power1.in" },
      "65%": { degree: 190, ease: "none" },
      "80%": { degree: 210, ease: "none" },
      "100%": { degree: 115, ease: "power3.out" },
    },
    duration: 1,
  },
  rightHip: {
    type: "mirror",
    boneReference: "leftHip",
  },
  rightKnee: {
    type: "animate",
    keyframes: {
      "0%": { degree: 135 },
      "15%": { degree: 120, ease: "power3.inOut" },
      "50%": { degree: 20, ease: "none" },
      "65%": { degree: 45, ease: "power3.inOut" },
      "100%": { degree: 135, ease: "none" },
    },
    duration: 1,
  },
  rightAnkle: {
    type: "animate",
    keyframes: {
      "0%": { degree: 145 },
      "15%": { degree: 190, ease: "none" },
      "30%": { degree: 210, ease: "none" },
      "50%": { degree: 115, ease: "power3.out" },
      "65%": { degree: 55, ease: "power3.inOut" },
      "100%": { degree: 145, ease: "power1.in" },
    },
    duration: 1,
  },
};

export const invertOrders = (orders) => {
  let invertedOrders = deepCopy(orders);

  for (let order of Object.values(invertedOrders)) {
    if (order.type === "animate") {
      for (let frame of Object.values(order.keyframes))
        if (frame.hasOwnProperty("degree")) frame.degree = 180 - frame.degree;
    } else if (order.type === "set") {
      if (order.hasOwnProperty("degree")) order.degree = 180 - order.degree;
    }
  }

  return invertedOrders;
};

export const swapOrders = (orders, ...swops) => {
  let copy = deepCopy(orders);

  swops.forEach(([order1, order2]) => {
    let aux = copy[order1];

    copy[order1] = copy[order2];
    copy[order2] = aux;
  });

  return copy;
};
