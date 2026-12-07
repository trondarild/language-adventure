/* Walkability, in source-art pixel coordinates. Shared with the content checker. */
(function (root) {
  function inPolygon(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function free(scene, x, y, npcs = scene.npcs) {
    if (!inPolygon(x, y, scene.walk)) return false;
    if (scene.block.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) return false;
    return !npcs.some(n => Math.abs(n.x - x) < 45 && Math.abs(n.y - y) < 25);
  }

  const REACH = { npc: 120, spot: 80 };    // interaction distance
  const EDGE = 31;                          // distance from a side edge that triggers an exit
  const atEdge = (edge, x, width) => edge === 'right' ? x > width - EDGE : x < EDGE;

  const api = { inPolygon, free, REACH, atEdge };
  if (typeof module !== 'undefined') module.exports = api; else root.Geo = api;
})(this);
