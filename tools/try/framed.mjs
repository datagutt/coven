// Native messaging: 4 bytes with the length, then the text.
export const ID = "hgponjegpidaiaimogmndfbobfmlfmec";
export function framed(text) {
  const body = Buffer.from(text);
  const size = Buffer.alloc(4);
  size.writeUInt32LE(body.length);
  return Buffer.concat([size, body]);
}
