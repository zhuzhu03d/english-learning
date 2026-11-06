-- 0021_leaderboard_deps：Wave1 集成补漏
-- 泳道①冒烟暴露：/api/games/leaderboard 依赖 user_profiles.anonymous_leaderboard
-- （源自 server/migrations/009_add_leaderboard.sql，该迁移属 Wave 2 leaderboard
-- 泳道段）。先行补列解锁 games 排行榜；Wave 2 移植 009 时不再重复。
ALTER TABLE user_profiles ADD COLUMN anonymous_leaderboard INTEGER NOT NULL DEFAULT 0;
