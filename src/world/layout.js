export const L = {
  chamber: { x0: -32, x1: 32, z0: -32, z1: 32, h: 40, wallT: 1.4 },
  hall: { x0: 32, x1: 92, z0: -28, z1: 28, h: 48, wallT: 1.4 },
  stair: { cx: 66, cz: 0, half: 10, spineX: 66 },
  balcony: { x0: 82, x1: 92, z0: -18, z1: 18, y: 8 },
  gravity: { x0: -90, x1: -32, z0: -20, z1: 20, h: 26, wallT: 1.4 },
  corridor: { halfW: 6, z0: -152, z1: -32, h: 13, wallT: 1.0, mirrorZ: -152 },
  vestibule: { x0: -8, x1: 8, z0: 32, z1: 56, h: 16, wallT: 1.0 },
  openings: {
    east: { x: 32, z: 0, width: 14, spring: 17 }, // apex 24
    west: { x: -32, z: 0, width: 12, spring: 14 }, // apex 20
    north: { x: 0, z: -32, width: 10, spring: 6 }, // apex 11
    south: { x: 0, z: 32, width: 10, spring: 9 }, // apex 14
  },
  start: { x: 0, y: 9.4, z: 22.5, yaw: 0, pitch: 0.1 },
  zones: {
    staircase: { name: 'THE INFINITE STAIRCASE', x0: 36, x1: 91, y0: 0.2, y1: 47, z0: -27, z1: 27 },
    gravity: { name: 'THE GRAVITY CHAMBER', x0: -89, x1: -36, y0: 0.2, y1: 25.5, z0: -19, z1: 19 },
    corridor: { name: 'THE ENDLESS CORRIDOR', x0: -5.5, x1: 5.5, y0: 0.2, y1: 12.5, z0: -151, z1: -40 },
  },
};
