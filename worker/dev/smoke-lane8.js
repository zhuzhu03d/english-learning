// 泳道⑧冒烟入口：邮件桩 + R2 上传 + 管理 + 日志
import buildSmokeApp from './smoke-app.js';
import emailRoutes from '../src/routes/email.js';
import uploadRoutes from '../src/routes/upload.js';
import adminRoutes from '../src/routes/admin.js';
import logsRoutes from '../src/routes/logs.js';

export default buildSmokeApp('lane8', [
  ['/api/email', emailRoutes],
  ['/api/upload', uploadRoutes],
  ['/api/admin', adminRoutes],
  ['/api/logs', logsRoutes]
]);
