export const degreeToRadian = (degree) => (degree * Math.PI) / 180;

export const calcRadian = (y, x) => {
  let rad = Math.atan2(y, x);

  if (rad < 0) rad = Math.PI * 2 + rad;

  return rad;
};

export const deepCopy = (obj) => {
  let copy = {};

  if (!Object.prototype.isPrototypeOf(obj)) return obj;

  for (let [key, value] of Object.entries(obj)) {
    if (Array.isArray(value)) copy[key] = value.map((v) => deepCopy(v));
    else if (Object.prototype.isPrototypeOf(value)) copy[key] = deepCopy(value);
    else copy[key] = value;
  }

  return copy;
};
