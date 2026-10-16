/**
 * EssayEvaluator — writing 本地规则评估器（纯函数）。
 *
 * 契约唯一准绳：docs/plans/PLAN_20261015_writing-slice.md §6。
 * 既定决策：AI 评估降级为本地规则实现，不依赖 AIService（在册缺陷④）；
 * 评估为启发式打分而非 AI 语义批改（与 speaking 切片的本地兜底同款，记为已知限制）。
 * 纯函数、无 DB、无随机、无时间 —— 同输入必同输出（可单测钉死）。
 */

var TextAnalysis = require('./text-analysis');

var DIMENSION_ORDER = ['grammar', 'vocabulary', 'content', 'structure'];
var DIMENSION_LABELS = { grammar: '语法', vocabulary: '词汇', content: '内容', structure: '结构' };

// 结构维度连接词固定清单（§6，命中数 ×4，至多 +20）
var CONNECTIVES = [
  'first', 'second', 'third', 'finally', 'however', 'therefore', 'moreover',
  'furthermore', 'in addition', 'for example', 'for instance', 'in conclusion',
  'on the other hand', 'because', 'although'
];

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// 相邻重复词计数（如 "the the"），每个 −8（grammar 维度至多 −24）
function countAdjacentDuplicates(text) {
  var matches = text.match(/\b(\w+)\s+\1\b/gi);
  return matches ? matches.length : 0;
}

function splitSentences(text) {
  return String(text).trim().split(/[.!?]+/).filter(function (s) { return s.trim().length > 0; });
}

function containsPhrase(text, phrase) {
  var escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('\\b' + escaped + '\\b', 'i').test(text);
}

// options 数值缺省解析（minWords=50 / maxWords=200，§5.4 standalone 缺省口径）
function resolveLimit(value, fallback) {
  var n = parseInt(value, 10);
  return isNaN(n) ? fallback : n;
}

// content：篇幅 + 段落数 + 平均句长，按 min/max 词数区间分段计分，钳 0..100
function scoreContent(analysis, minWords, maxWords) {
  var words = analysis.wordCount;
  var v;
  if (words < Math.ceil(minWords / 2)) {
    v = minWords > 0 ? Math.round((words / minWords) * 100) : 0;
  } else if (words < minWords) {
    v = 50 + Math.round(((words - minWords / 2) / (minWords / 2)) * 30);
  } else if (words <= maxWords) {
    v = 85 + (analysis.paragraphCount >= 2 ? 8 : 0) +
      (analysis.avgSentenceLength >= 8 && analysis.avgSentenceLength <= 25 ? 7 : 0);
  } else {
    v = Math.max(60, 95 - Math.round(((words - maxWords) / maxWords) * 40));
  }
  return clamp(v, 0, 100);
}

// grammar：base 75；相邻重复词 / 句末标点缺失占比 / 小写句首 / 复杂句式标记 / 超长句，钳 30..100
function scoreGrammar(text, analysis) {
  var v = 75;

  var dupCount = countAdjacentDuplicates(text);
  if (dupCount > 0) {
    v -= Math.min(24, dupCount * 8);
  }

  // 句末标点缺失占比：按 [.!?] 切句后，末段非空且全文不以句末标点收尾 → 1 句缺标点
  var sentences = splitSentences(text);
  if (sentences.length > 0 && !/[.!?]["')\]]?\s*$/.test(String(text).trim())) {
    v -= Math.round((1 / sentences.length) * 20);
  }

  for (var i = 0; i < sentences.length; i++) {
    if (/^[a-z]/.test(sentences[i].trim())) {
      v -= 5;
      break;
    }
  }

  var complexityScore = TextAnalysis.detectComplexityMarkers(text).score;
  if (complexityScore >= 5) {
    v += 12;
  } else if (complexityScore >= 3) {
    v += 8;
  }

  if (analysis.avgSentenceLength > 35) {
    v -= 8;
  }

  return clamp(v, 30, 100);
}

// vocabulary：typeTokenRatio（0-100）分档 base + 独词量 + 平均词长 − 高频词过度使用，钳 30..100
function scoreVocabulary(text, analysis) {
  var ttr = analysis.typeTokenRatio;
  var v;
  if (ttr >= 65) {
    v = 92;
  } else if (ttr >= 55) {
    v = 85;
  } else if (ttr >= 45) {
    v = 75;
  } else if (ttr >= 35) {
    v = 65;
  } else {
    v = 55;
  }

  if (analysis.uniqueWords >= 80) {
    v += 5;
  }
  if (analysis.avgWordLength >= 5) {
    v += 3;
  }

  var topVocabulary = TextAnalysis.extractVocabulary(text, { maxResults: 1 });
  if (topVocabulary.length > 0 && analysis.wordCount > 0 &&
    (topVocabulary[0].frequency / analysis.wordCount) > 0.15) {
    v -= 5;
  }

  return clamp(v, 30, 100);
}

// structure：base 55；段落 ≥3 +20 / ≥2 +15（取大）+ 连接词命中 ×4（至多 +20），钳 30..100
function scoreStructure(text, analysis) {
  var v = 55;
  if (analysis.paragraphCount >= 3) {
    v += 20;
  } else if (analysis.paragraphCount >= 2) {
    v += 15;
  }

  var hits = 0;
  for (var i = 0; i < CONNECTIVES.length; i++) {
    if (containsPhrase(text, CONNECTIVES[i])) {
      hits++;
    }
  }
  v += Math.min(20, hits * 4);

  return clamp(v, 30, 100);
}

// 最强/最弱维度（平分时按 grammar→vocabulary→content→structure 固定顺序取先者，保证确定性）
function pickStrongestWeakest(dimensions) {
  var strongest = DIMENSION_ORDER[0];
  var weakest = DIMENSION_ORDER[0];
  for (var i = 1; i < DIMENSION_ORDER.length; i++) {
    var key = DIMENSION_ORDER[i];
    if (dimensions[key] > dimensions[strongest]) {
      strongest = key;
    }
    if (dimensions[key] < dimensions[weakest]) {
      weakest = key;
    }
  }
  return { strongest: strongest, weakest: weakest };
}

function buildFeedbackSummary(score, dimensions, words, minWords, maxWords) {
  var pick = pickStrongestWeakest(dimensions);
  var summary = '作文已评分：' + score + '/100。亮点在' + DIMENSION_LABELS[pick.strongest] +
    '；建议加强' + DIMENSION_LABELS[pick.weakest] + '。';
  if (words < minWords) {
    summary += '当前 ' + words + ' 词，未达到建议下限 ' + minWords + ' 词。';
  } else if (words > maxWords) {
    summary += '当前 ' + words + ' 词，超出建议上限 ' + maxWords + ' 词。';
  } else {
    summary += '字数 ' + words + ' 词符合要求（' + minWords + '-' + maxWords + '）。';
  }
  return summary;
}

// 按维度阈值生成中文条目（≥85 进 strengths，<60 进 weaknesses + suggestions 各一条）
function buildDetailedFeedback(dimensions, estimatedCEFR) {
  var strengths = [];
  var weaknesses = [];
  var suggestions = [];

  if (dimensions.grammar >= 85) {
    strengths.push('句式与语法运用较为规范');
  } else if (dimensions.grammar < 60) {
    weaknesses.push('存在重复用词或句末标点缺失等语法问题');
    suggestions.push('检查主谓一致与时态，并为每个句子补全句末标点。');
  }

  if (dimensions.vocabulary >= 85) {
    strengths.push('词汇较为丰富多样');
  } else if (dimensions.vocabulary < 60) {
    weaknesses.push('词汇多样性不足，用词较为重复');
    suggestions.push('尝试同义替换与话题相关词汇，提升表达层次。');
  }

  if (dimensions.content >= 85) {
    strengths.push('内容充实，篇幅与要点覆盖良好');
  } else if (dimensions.content < 60) {
    weaknesses.push('内容篇幅或展开深度不足');
    suggestions.push('围绕主题补充细节与例子，使论述更充分。');
  }

  if (dimensions.structure >= 85) {
    strengths.push('段落组织清晰，衔接自然');
  } else if (dimensions.structure < 60) {
    weaknesses.push('段落划分或衔接词使用不足');
    suggestions.push('使用 first、however、in conclusion 等衔接词组织段落结构。');
  }

  return {
    strengths: strengths,
    weaknesses: weaknesses,
    suggestions: suggestions,
    estimatedCEFR: estimatedCEFR
  };
}

/**
 * evaluateEssay(content, analysis, options) — 纯函数
 * @param {string} content
 * @param {Object} analysis - TextAnalysis.analyze(content) 的结果（调用方已算好，避免重复计算）
 * @param {Object} options - { minWords=50, maxWords=200 }（来自 topic，standalone 时缺省）
 * @returns {Object} {
 *   score,               // 0-100 整数
 *   dimensions,          // { grammar, vocabulary, content, structure } 各 0-100 整数
 *   feedbackSummary,     // 中文一句话
 *   detailedFeedback,    // { strengths:[], weaknesses:[], suggestions:[], estimatedCEFR }
 *   estimatedCEFR        // analysis.estimatedCEFR 透传
 * }
 */
function evaluateEssay(content, analysis, options) {
  options = options || {};
  var minWords = resolveLimit(options.minWords, 50);
  var maxWords = resolveLimit(options.maxWords, 200);
  var text = String(content || '');
  var a = analysis || TextAnalysis.analyze(text);

  var dimensions = {
    grammar: scoreGrammar(text, a),
    vocabulary: scoreVocabulary(text, a),
    content: scoreContent(a, minWords, maxWords),
    structure: scoreStructure(text, a)
  };

  // 权重：grammar 0.30 / vocabulary 0.25 / content 0.25 / structure 0.20（§6）
  var score = clamp(Math.round(
    dimensions.grammar * 0.30 + dimensions.vocabulary * 0.25 +
    dimensions.content * 0.25 + dimensions.structure * 0.20
  ), 0, 100);

  return {
    score: score,
    dimensions: dimensions,
    feedbackSummary: buildFeedbackSummary(score, dimensions, a.wordCount, minWords, maxWords),
    detailedFeedback: buildDetailedFeedback(dimensions, a.estimatedCEFR),
    estimatedCEFR: a.estimatedCEFR
  };
}

module.exports = { evaluateEssay: evaluateEssay };
