export const invertDecorator = () => {
  return {
    get radian() {
      return Math.PI - super.radian;
    },
  };
};
