// 泳道⑤冒烟入口：排行榜 + 学习计划 + 会话 + 统计
import buildSmokeApp from './smoke-app.js';
import leaderboardRoutes from '../src/routes/leaderboard.js';
import plansRoutes from '../src/routes/plans.js';
import sessionsRoutes from '../src/routes/sessions.js';
import statsRoutes from '../src/routes/stats.js';

export default buildSmokeApp('lane5', [
  ['/api/leaderboard', leaderboardRoutes],
  ['/api/plans', plansRoutes],
  ['/api/sessions', sessionsRoutes],
  ['/api/stats', statsRoutes]
]);
