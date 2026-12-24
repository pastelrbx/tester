/* The recorded voice, decoded: lines the samples up with the index.
   MP3 decoders each add a different delay, so the file opens with a click whose place is known
   (index.sync); tools/build_voice.py writes it. Shared by voice.js and tools/test_speech.js. */
export function lineUp(decoded, index) {
  const R = 60, pulse = Float32Array.from({ length: 2 * R + 1 }, (_, i) => Math.exp(-(((i - R) / 14) ** 2)) * Math.cos((2 * Math.PI * (i - R)) / 12));
  let best = -Infinity, at = index.sync;
  for (let c = R; c < index.sync + 5000; c++) {
    let sum = 0;
    for (let i = 0; i <= 2 * R; i++) sum += pulse[i] * (decoded[c - R + i] || 0);
    if (sum > best) { best = sum; at = c; }
  }
  const shift = at - index.sync;
  return { ...index, pcm: shift >= 0 ? decoded.subarray(shift) : Float32Array.from([...new Float32Array(-shift), ...decoded]), shift };
}
