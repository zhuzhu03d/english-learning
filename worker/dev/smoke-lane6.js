// 泳道⑥冒烟入口：社交（补全）+ 私信 + 群组（reports 去留在道内决策，挂载则改此文件）
import buildSmokeApp from './smoke-app.js';
import socialRoutes from '../src/routes/social.js';
import messagesRoutes from '../src/routes/messages.js';
import groupsRoutes from '../src/routes/groups.js';

export default buildSmokeApp('lane6', [
  ['/api/social', socialRoutes],
  ['/api/messages', messagesRoutes],
  ['/api/groups', groupsRoutes]
]);
