/**
 * seed-games.js — 灌入 game_types + achievements 字典数据（P1 games 上线）
 * 用法: node scripts/seed-games.js
 */
'use strict';
require('dotenv').config();
var pool = require('../config/database');

async function seed() {
  try {
    // game_types
    var gameTypes = [
      [1, 'matching', '词汇配对', '将单词与释义配对', '🃏', 'vocabulary', '1-5', 1.0],
      [2, 'scramble', '字母重组', '把打乱的字母重新排列成单词', '🔤', 'vocabulary', '1-5', 1.0],
      [3, 'hangman', '猜词游戏', '根据提示猜出单词', '🎯', 'vocabulary', '1-5', 1.2],
      [4, 'quiz_battle', '知识问答', '选择题答题对战', '⚔️', 'mixed', '1-5', 1.5]
    ];
    for (var i = 0; i < gameTypes.length; i++) {
      await pool.execute(
        'INSERT INTO game_types (id, name, name_cn, description, icon, category, difficulty_range, points_multiplier) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name_cn=VALUES(name_cn), description=VALUES(description)',
        gameTypes[i]
      );
    }
    console.log('[seed] game_types: ' + gameTypes.length + ' types');

    // achievements
    var achievements = [
      ['first_game', '初次游戏', '完成第一局游戏', '🎮', 'games'],
      ['perfect_game', '满分通关', '一局游戏全部答对', '💯', 'games'],
      ['games_10', '游戏达人', '累计完成 10 局游戏', '🏅', 'games'],
      ['games_50', '游戏大师', '累计完成 50 局游戏', '🏆', 'games']
    ];
    for (var j = 0; j < achievements.length; j++) {
      await pool.execute(
        'INSERT INTO achievements (code, name, description, icon, category) VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description)',
        achievements[j]
      );
    }
    console.log('[seed] achievements: ' + achievements.length + ' items');
    console.log('[seed] done');
    process.exit(0);
  } catch (err) {
    console.error('[seed] error:', err.message);
    process.exit(1);
  }
}

seed();
