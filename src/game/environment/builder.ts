/**
 * Static-geometry builder: every box/cylinder is baked into one vertex-coloured
 * BufferGeometry, so the whole office costs a couple of draw calls.
 */
import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, IcosahedronGeometry, Float32BufferAttribute, Matrix4, Euler, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];

export class Builder {
  private parts: BufferGeometry[] = [];

  private add(geo: BufferGeometry, color: string, pos: V3, rot: V3 = [0, 0, 0]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    g.applyMatrix4(new Matrix4().compose(new Vector3(...pos), new Quaternion().setFromEuler(new Euler(...rot)), new Vector3(1, 1, 1)));
    const c = new Color(color);
    const n = g.getAttribute('position').count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    this.parts.push(g);
  }

  box(color: string, size: V3, pos: V3, rot?: V3) { this.add(new BoxGeometry(...size), color, pos, rot); }
  cyl(color: string, rTop: number, rBot: number, h: number, pos: V3, seg = 10, rot?: V3) {
    this.add(new CylinderGeometry(rTop, rBot, h, seg), color, pos, rot);
  }
  blob(color: string, r: number, pos: V3) { this.add(new IcosahedronGeometry(r, 0), color, pos); }

  build(): BufferGeometry { return mergeGeometries(this.parts)!; }
}
