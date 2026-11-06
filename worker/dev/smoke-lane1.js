// 泳道①冒烟入口：词汇 + 游戏（+srs）
import buildSmokeApp from './smoke-app.js';
import vocabularyRoutes from '../src/routes/vocabulary.js';
import gamesRoutes from '../src/routes/games.js';

export default buildSmokeApp('lane1', [
  ['/api/vocabulary', vocabularyRoutes],
  ['/api/games', gamesRoutes]
]);
