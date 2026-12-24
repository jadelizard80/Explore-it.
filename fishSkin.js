// The two mirrored skins must meet before the texture cuts away the
// background. Flatten the corners of every cell crossed by the silhouette.
export function sealSkin(geometry, pixels, width, height) {
  const { widthSegments: cols, heightSegments: rows } = geometry.parameters;
  const p = geometry.attributes.position;
  const stride = cols + 1;
  const edge = new Uint8Array(p.count);
  for (let y = 0; y < height; y++) {
    const row = Math.floor((y * rows) / height) * stride;
    for (let x = 0; x < width; x++) {
      if (pixels[4 * (y * width + x) + 3] >= 160) continue;
      const i = row + Math.floor((x * cols) / width);
      edge[i] = edge[i + 1] = edge[i + stride] = edge[i + stride + 1] = 1;
    }
  }
  for (let i = 0; i < p.count; i++) {
    const x = i % stride,
      y = Math.floor(i / stride);
    if (!x || !y || x === cols || y === rows || edge[i]) p.setZ(i, 0);
    else if (edge[i - 1] || edge[i + 1] || edge[i - stride] || edge[i + stride])
      p.setZ(i, p.getZ(i) * 0.68);
  }
  p.needsUpdate = true;
  geometry.computeVertexNormals();
}

// Fit a rounded cross-section from the snout to the cheeks, using the
// silhouette of each row so pointed and blunt species keep distinct profiles.
export function roundHead(geometry, pixels, width, height) {
  const { widthSegments: cols, heightSegments: rows } = geometry.parameters;
  const { position: p, uv, normal } = geometry.attributes;
  const stride = cols + 1,
    cheek = Math.round(cols * 0.34);
  const limit = cheek / cols;
  const nose = [];
  for (let y = 0; y <= rows; y++) {
    const row = Math.min(height - 1, Math.floor((y * height) / rows));
    const alpha = (x) => pixels[(row * width + x) * 4 + 3];
    // Trace from the cheek forward so a detached whisker or tooth can't
    // pull the whole face out of shape.
    let start = Math.floor(width * limit);
    while (start > 0 && alpha(start - 1) > 130) start--;
    nose.push(
      start < width * (limit - 0.04) && p.getZ(y * stride + cheek) > 0
        ? (start + 0.85) / width
        : null,
    );
  }
  const seams = [];
  for (let y = 1; y < rows; y++) {
    const offset = y * stride;
    if (nose[y] == null) continue;
    const left = nose[y - 1] ?? nose[y],
      right = nose[y + 1] ?? nose[y];
    const front = Math.max(
      nose[y] - 0.003,
      Math.min(nose[y] + 0.01, (left + 2 * nose[y] + right) / 4),
    );
    const depth = p.getZ(offset + cheek);
    const tip = nose[y - 1] == null || nose[y + 1] == null;
    const taper = Math.min(1, (depth / (limit - front)) * 3.5);
    const fullness = Math.min(1, Math.sqrt((limit - front) / 0.24)) * taper;
    for (let x = 0; x < cheek; x++) {
      const i = offset + x;
      const theta = (x / cheek) * Math.PI * 0.5;
      const u = limit - (limit - front) * Math.cos(theta);
      const z =
        depth * Math.sin(theta) * (fullness + (1 - fullness) * Math.sin(theta));
      p.setX(i, u - 0.5);
      p.setZ(i, tip ? z * (x / cheek) ** 3 : z);
      uv.setX(i, Math.max(nose[y] + 0.003, u));
    }
    seams.push(offset);
  }
  p.needsUpdate = uv.needsUpdate = true;
  geometry.computeVertexNormals();
  // At the centreline the two mirrored normals must agree.
  for (const i of seams) {
    const above = nose[i / stride - 1] === null ? i : i - stride;
    const below = nose[i / stride + 1] === null ? i : i + stride;
    const dx = p.getX(below) - p.getX(above),
      dy = p.getY(below) - p.getY(above);
    const length = Math.hypot(dx, dy);
    if (length) normal.setXYZ(i, dy / length, -dx / length, 0);
  }
}
