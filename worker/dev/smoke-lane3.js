// 泳道③冒烟入口：听力 + 写作
import buildSmokeApp from './smoke-app.js';
import listeningRoutes from '../src/routes/listening.js';
import writingRoutes from '../src/routes/writing.js';

export default buildSmokeApp('lane3', [
  ['/api/listening', listeningRoutes],
  ['/api/writing', writingRoutes]
]);
