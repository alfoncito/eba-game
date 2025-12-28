export const degreeToRadian = (degree) => (degree * Math.PI) / 180;

export const calcRadian = (y, x) => {
  let rad = Math.atan2(y, x);

  if (rad < 0) rad = Math.PI * 2 + rad;
  return rad;
};

export const calcAcos = (cos, upSide = false) => {
  let rad = Math.acos(cos);

  if (upSide) rad = Math.PI * 2 - rad;
  return rad;
};

export const calcCosTheoreme = (sideA, sideB, sideC) => {
  let cos = (sideB ** 2 + sideC ** 2 - sideA ** 2) / (2 * sideB * sideC);

  return calcAcos(cos);
};

export const distance = (x1, y1, x2, y2) => {
  return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
};

export const circleInterception = (p1, p2) => {
  let d = distance(p1.x, p1.y, p2.x, p2.y),
    a = (p1.radius ** 2 - p2.radius ** 2 + d ** 2) / (2 * d),
    h = Math.sqrt(p1.radius ** 2 - a ** 2);

  return {
    x: (a / d) * (p2.x - p1.x) + p1.x + (h / d) * (p2.y - p1.y),
    y: (a / d) * (p2.y - p1.y) + p1.y + (h / d) * (p2.x - p1.x),
  };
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
