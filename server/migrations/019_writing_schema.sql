-- 019_writing_schema.sql — writing 模块上线（P1 切片 3）
-- 表结构由 server/routes/writing.js 的既有 SQL 与前端期望契约反推
-- （docs/plans/PLAN_20261015_writing-slice.md §3/§5/§7）：
--   writing_topics：题目内容表，seed:writing 灌 20 条（源 data/writing/writing-prompts.js，
--     该源文件 :100 有语法错误无法 require，内容经 seed 内联，源文件不动）。
--   writing_essays：用户作文表。评价列内嵌本表（score/grammar_score/vocabulary_score/
--     content_score/structure_score/feedback_summary/detailed_feedback/status/evaluated_at，
--     与 routes/writing.js:115 既有 UPDATE 列完全一致），不再建独立评价表——
--     旧 service 的 essay_evaluations（writing.service.js:130）双评价 schema 是在册缺陷⑥。
-- 表名统一裁决：旧 service 的 essays/writing_topics（writing.service.js:76,29）与旧路由的
--   writing_essays/writing_templates（writing.js:115,53）两套并存，按本切片统一为
--   writing_topics + writing_essays；writing_templates 不建（无内容源，/templates 端点随
--   切片砍除，PLAN_20260919:80 既定；js/utils/constants.js:248 的引用今日同为 404，行为不变）。
-- type 归并：数据源 11 种原始 type 归并为枚举 essay/email/story/summary/opinion
--   （原始值经 seed 存入 tags JSON 保溯源，见 §4）。
-- level 存 CEFR 六档（数据源现仅 A1/A2/B1/B2 各 5 条，C1/C2 无内容源，列先行）；
--   difficulty 由 level 推导 A*=1 B*=2 C*=3（018 listening 同口径）。
-- 上游裁决翻转（supersede）：PLAN_20260919:74-75「以 service 模型为准建表：writing_topics /
--   essays / essay_evaluations」与 :76「:106 改读顶层 essayId」两方向均由本计划推翻——
--   表模型改为 writing_topics + writing_essays 两表（评价列内嵌），契约修复方向改为
--   service 返 {success, data:{essayId}}、路由 201 读 result.data（而非改 service 为顶层
--   essayId）；PROGRESS.md:89 同句「以 service 模型为准」一并作废。以本节 DDL + §5 为准绳。
-- 列宽口径：除 sample_essay（TEXT，范文为 500 字限制唯一豁免列）外，
--   全部字符串内容字段 ≤500 字符（sampleAnswer 实测最长 3205 字符 @write-017，本轮 node 实测）。

CREATE TABLE IF NOT EXISTS writing_topics (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  source_id VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  level VARCHAR(10) NOT NULL,
  difficulty TINYINT UNSIGNED NOT NULL DEFAULT 1,
  type ENUM('essay','email','story','summary','opinion') NOT NULL DEFAULT 'essay',
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  source VARCHAR(100) NOT NULL DEFAULT '自制',
  tags TEXT DEFAULT NULL,
  prompt_text TEXT NOT NULL,
  prompt_cn TEXT DEFAULT NULL,
  word_limit_min SMALLINT UNSIGNED NOT NULL DEFAULT 50,
  word_limit_max SMALLINT UNSIGNED NOT NULL DEFAULT 200,
  tips TEXT DEFAULT NULL,
  sample_essay TEXT DEFAULT NULL,
  vocabulary TEXT DEFAULT NULL,
  scoring_criteria TEXT DEFAULT NULL,
  is_active TINYINT UNSIGNED NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_writing_topics_source_id (source_id),
  INDEX idx_writing_topics_level (level),
  INDEX idx_writing_topics_type (type),
  INDEX idx_writing_topics_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS writing_essays (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  topic_id INT UNSIGNED NOT NULL,
  title VARCHAR(200) NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  word_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  sentence_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  paragraph_count SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  time_spent INT UNSIGNED NOT NULL DEFAULT 0,
  type ENUM('essay','email','story','summary','opinion') NOT NULL DEFAULT 'essay',
  status ENUM('submitted','evaluated') NOT NULL DEFAULT 'submitted',
  score TINYINT UNSIGNED DEFAULT NULL,
  grammar_score TINYINT UNSIGNED DEFAULT NULL,
  vocabulary_score TINYINT UNSIGNED DEFAULT NULL,
  content_score TINYINT UNSIGNED DEFAULT NULL,
  structure_score TINYINT UNSIGNED DEFAULT NULL,
  feedback_summary VARCHAR(1000) DEFAULT NULL,
  detailed_feedback TEXT DEFAULT NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  evaluated_at DATETIME DEFAULT NULL,
  INDEX idx_writing_essays_user_date (user_id, submitted_at),
  INDEX idx_writing_essays_user_status (user_id, status),
  INDEX idx_writing_essays_topic (topic_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (topic_id) REFERENCES writing_topics(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
