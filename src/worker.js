import { generate } from "./core/field.js";
self.onmessage = ({ data: { id, p, res } }) => {
  try {
    const result = generate(p, res);
    self.postMessage(
      { id, result },
      Object.values(result)
        .filter(ArrayBuffer.isView)
        .map((v) => v.buffer),
    );
  } catch (e) {
    self.postMessage({ id, error: e.message });
  }
};
