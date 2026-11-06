// 泳道⑦冒烟入口：口语（新建上线）
import buildSmokeApp from './smoke-app.js';
import speakingRoutes from '../src/routes/speaking.js';

export default buildSmokeApp('lane7', [
  ['/api/speaking', speakingRoutes]
]);
