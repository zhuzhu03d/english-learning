# D1 迁移（SQLite 方言）

命名沿用旧栈序号：`0NN_<name>.sql`，由 `wrangler d1 migrations` 管理
（替代旧自研 `server/scripts/migrate.js` 的 MySQL 分词器）。

- 应用本地：`npm run migrate:local`
- 应用远程：`npm run migrate:remote`（Block 14 起使用）

## 方言映射速查（自 server/migrations 改写时对照）

| MySQL | SQLite/D1 |
|---|---|
| `AUTO_INCREMENT` | `INTEGER PRIMARY KEY AUTOINCREMENT` |
| `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4` | 删除 |
| `INSERT IGNORE` | `INSERT OR IGNORE` |
| `ON DUPLICATE KEY UPDATE col=x` | `ON CONFLICT(...) DO UPDATE SET col=excluded.col` |
| `NOW()` | `datetime('now')` |
| `DATE_SUB(NOW(), INTERVAL 7 DAY)` | `datetime('now', '-7 days')` |
| `TINYINT/BIGINT/...` | `INTEGER` |
| `VARCHAR(n)` | `TEXT`（SQLite 不限长，长度校验在应用层） |

并发泳道号段预分配（防撞号，PLAN §并发拓扑）：
- 001-011 用户/会话/统计/错题本/计划/排行/social/admin（Block 2）
- 012-013 词汇+游戏（Wave1-①）
- 014-016 grammar+reading（Wave1-②）
- 017 通知等（Wave1-④）
- 018-019 listening+writing（Wave1-③）
- 021+ social 补全/messages/groups（Wave2-⑥）
- 022+ speaking（Wave2-⑦）
- 023+ upload R2 元数据（Wave2-⑧）
