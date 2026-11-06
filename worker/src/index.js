// Workers 入口（ESM）：wrangler 以 default export 识别 fetch handler。
// 业务应用本体在 ./app.js（CommonJS，便于从 server/ 拷贝移植），
// 经 esbuild 的 ESM↔CJS interop 衔接。
import app from './app.js';

export default app;
