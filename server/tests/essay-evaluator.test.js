/**
 * Unit tests for utils/essay-evaluator.js（writing 本地规则评估器，P1 切片 3）
 *
 * 纯函数无 mock：TextAnalysis 走真身，评估器无 DB、无随机、无时间（计划 §6 钉死）。
 * Focus areas（docs/plans/PLAN_20261015_writing-slice.md §8.2，用例 15-21）：
 *   - 值域：score 与 grammar/vocabulary/content/structure 四维度均为 0-100 整数
 *   - content 单调性：达标词数作文 > 过短作文
 *   - 重复词惩罚：含 "the the" 的作文 grammar 分 < 干净同文
 *   - 连接词增益：含 however/therefore/in conclusion 的作文 structure 分 > 裸文
 *   - 反馈形态：feedbackSummary 非空含中文；detailedFeedback 三字段为数组
 *   - 确定性：同输入两次调用 toEqual 全等
 *   - 缺省 options：不传 options 不抛错，按 minWords=50/maxWords=200 计算
 *
 * 对照文本口径：CLEAN_TEXT 四句各 10 词、句末有标点、句首大写、单段、不含连接词清单
 * 内任何词——重复词/连接词两用例的对照文本仅差目标词，其余记分输入完全一致。
 */

var EssayEvaluator = require('../utils/essay-evaluator');
var TextAnalysis = require('../utils/text-analysis');

var OPTS = { minWords: 50, maxWords: 200 };

/** Build n-word content (≥20 chars for n ≥ 4) with a deterministic word count. */
function contentWithWords(n) {
  var words = [];
  for (var i = 0; i < n; i++) {
    words.push('word' + (i % 10));
  }
  return words.join(' ') + '.';
}

/** 无连接词、无重复词、无标点缺失的干净对照文（40 词 / 4 句 / 单段）。 */
var CLEAN_TEXT = 'Learning English is useful for many people around the world. ' +
  'It helps people find better jobs and make new friends. ' +
  'Reading books in English can improve vocabulary over time. ' +
  'Many students practice every day to build strong skills.';

function evaluate(content, options) {
  return EssayEvaluator.evaluateEssay(content, TextAnalysis.analyze(content), options);
}

describe('EssayEvaluator.evaluateEssay（纯函数）', function () {
  it('用例15 值域：score 与四个维度均为 0-100 整数', function () {
    var result = evaluate(contentWithWords(80), OPTS);

    expect(Number.isInteger(result.score)).toBe(true);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);

    expect(Object.keys(result.dimensions).sort())
      .toEqual(['content', 'grammar', 'structure', 'vocabulary']);
    ['grammar', 'vocabulary', 'content', 'structure'].forEach(function (key) {
      expect(Number.isInteger(result.dimensions[key])).toBe(true);
      expect(result.dimensions[key]).toBeGreaterThanOrEqual(0);
      expect(result.dimensions[key]).toBeLessThanOrEqual(100);
    });
  });

  it('用例16 content 单调性：达标词数作文的 content 分高于过短作文', function () {
    var rich = evaluate(contentWithWords(80), OPTS); // min ≤ 80 ≤ max → 85+ 档
    var short = evaluate(contentWithWords(10), OPTS); // 10 < ⌈50/2⌉ → round(10/50*100)=20

    expect(rich.dimensions.content).toBeGreaterThan(short.dimensions.content);
  });

  it('用例17 重复词惩罚：含 "the the" 的作文 grammar 分低于干净同文', function () {
    var dupText = CLEAN_TEXT.replace('make new friends', 'make the the new friends');

    var clean = evaluate(CLEAN_TEXT, OPTS);
    var dup = evaluate(dupText, OPTS);

    expect(dup.dimensions.grammar).toBeLessThan(clean.dimensions.grammar);
  });

  it('用例18 连接词增益：含 however/therefore/in conclusion 的作文 structure 分高于裸文', function () {
    var connectedText = CLEAN_TEXT
      .replace('It helps', 'However, it helps')
      .replace('Reading books', 'Therefore, reading books')
      .replace('Many students', 'In conclusion, many students');

    var bare = evaluate(CLEAN_TEXT, OPTS);
    var connected = evaluate(connectedText, OPTS);

    expect(connected.dimensions.structure).toBeGreaterThan(bare.dimensions.structure);
  });

  it('用例19 反馈形态：feedbackSummary 非空且含中文，detailedFeedback 三字段为数组', function () {
    var result = evaluate(contentWithWords(80), OPTS);

    expect(typeof result.feedbackSummary).toBe('string');
    expect(result.feedbackSummary.length).toBeGreaterThan(0);
    expect(result.feedbackSummary).toMatch(/[\u4e00-\u9fa5]/);
    expect(Array.isArray(result.detailedFeedback.strengths)).toBe(true);
    expect(Array.isArray(result.detailedFeedback.weaknesses)).toBe(true);
    expect(Array.isArray(result.detailedFeedback.suggestions)).toBe(true);
  });

  it('用例20 确定性：同输入两次调用结果 toEqual 全等（无随机无时间）', function () {
    var analysis = TextAnalysis.analyze(CLEAN_TEXT);

    var first = EssayEvaluator.evaluateEssay(CLEAN_TEXT, analysis, OPTS);
    var second = EssayEvaluator.evaluateEssay(CLEAN_TEXT, analysis, OPTS);

    expect(second).toEqual(first);
  });

  it('用例21 缺省 options：不传 options 不抛错，按 minWords=50/maxWords=200 计算', function () {
    var longContent = contentWithWords(60); // 50 ≤ 60 ≤ 200 → 字数达标
    var shortContent = contentWithWords(30); // 30 < 50 → 未达下限
    var longAnalysis = TextAnalysis.analyze(longContent);

    var byDefault = EssayEvaluator.evaluateEssay(longContent, longAnalysis);
    var explicit = EssayEvaluator.evaluateEssay(longContent, longAnalysis, { minWords: 50, maxWords: 200 });

    expect(byDefault).toEqual(explicit); // 缺省即 { minWords: 50, maxWords: 200 }
    expect(byDefault.feedbackSummary).toContain('50-200');

    var shortResult = evaluate(shortContent); // options 整体缺省也不抛错
    expect(shortResult.feedbackSummary).toContain('未达到建议下限 50 词');
  });
});
