/** Stores a trained model as a small file: every setting as a 16-bit whole number. */
export function pack(weights: ArrayLike<number>): Uint8Array {
  let max = 0;
  for (let i = 0; i < weights.length; i++) max = Math.max(max, Math.abs(weights[i]!));
  const out = new DataView(new ArrayBuffer(4 + weights.length * 2));
  out.setFloat32(0, max, true);
  for (let i = 0; i < weights.length; i++) out.setInt16(4 + i * 2, Math.round((weights[i]! / max) * 32767), true);
  return new Uint8Array(out.buffer);
}

export function unpackInto(data: ArrayBuffer, weights: Float32Array | Float64Array): void {
  const view = new DataView(data);
  if (data.byteLength !== 4 + weights.length * 2) {
    throw new Error('The trained model file does not match the books. Run "npm run pretrain".');
  }
  const max = view.getFloat32(0, true);
  for (let i = 0; i < weights.length; i++) weights[i] = (view.getInt16(4 + i * 2, true) / 32767) * max;
}
