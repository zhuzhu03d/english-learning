// 泳道②冒烟入口：语法 + 阅读
import buildSmokeApp from './smoke-app.js';
import grammarRoutes from '../src/routes/grammar.js';
import readingRoutes from '../src/routes/reading.js';

export default buildSmokeApp('lane2', [
  ['/api/grammar', grammarRoutes],
  ['/api/reading', readingRoutes]
]);
