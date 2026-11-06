// 泳道④冒烟入口：搜索 + 通知 + 成就 + 错题本
import buildSmokeApp from './smoke-app.js';
import searchRoutes from '../src/routes/search.js';
import notificationsRoutes from '../src/routes/notifications.js';
import achievementsRoutes from '../src/routes/achievements.js';
import notebookRoutes from '../src/routes/notebook.js';

export default buildSmokeApp('lane4', [
  ['/api/search', searchRoutes],
  ['/api/notifications', notificationsRoutes],
  ['/api/achievements', achievementsRoutes],
  ['/api/notebook', notebookRoutes]
]);
