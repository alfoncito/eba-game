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

export const circleInterception = (cir1, cir2, sum = true) => {
  let d = distance(cir1.x, cir1.y, cir2.x, cir2.y),
    a = (cir1.radius ** 2 - cir2.radius ** 2 + d ** 2) / (2 * d),
    h = Math.sqrt(cir1.radius ** 2 - a ** 2),
    f = sum ? 1 : -1;

  return {
    x: (a / d) * (cir2.x - cir1.x) + cir1.x + (h / d) * (cir2.y - cir1.y) * f,
    y: (a / d) * (cir2.y - cir1.y) + cir1.y + (h / d) * (cir2.x - cir1.x) * f,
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
