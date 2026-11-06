/**
 * Pronunciation Scoring Algorithm
 * Local pronunciation assessment without external API dependency.
 * Provides basic scoring based on text comparison and phonetic rules.
 */

var Pronunciation = {

  /**
   * Analyze pronunciation accuracy by comparing expected vs recognized text.
   *
   * @param {string} expectedText - Target/correct text
   * @param {string} recognizedText - ASR-recognized speech text
   * @param {Object} [options] - Scoring options
   * @returns {Object} Detailed pronunciation analysis
   */
  analyze: function(expectedText, recognizedText, options) {
    options = options || {};

    if (!expectedText || !recognizedText) {
      return {
        overallScore: 0,
        accuracy: 0,
        completeness: 0,
        fluency: 0,
        details: 'Missing input',
        error: true
      };
    }

    var expected = this._normalize(expectedText);
    var recognized = this._normalize(recognizedText);
    var expectedWords = expected.split(' ').filter(function(w) { return w.length > 0; });
    var recognizedWords = recognized.split(' ').filter(function(w) { return w.length > 0; });

    // Word-level comparison
    var result = this._compareWordSequences(expectedWords, recognizedWords);

    // Calculate component scores
    var accuracy = result.accuracy;
    var completeness = result.completeness;
    var fluency = this._calculateFluency(recognizedWords, expectedWords);

    // Weighted overall score
    var overallScore = Math.round(
      (accuracy * 0.45) +
      (completeness * 0.30) +
      (fluency * 0.25)
    );

    // Phoneme-level analysis (basic)
    var phoneticAnalysis = this._phoneticAnalysis(expectedWords, recognizedWords, result.alignment);

    return {
      overallScore: Math.min(100, Math.max(0, overallScore)),
      accuracy: accuracy,
      completeness: completeness,
      fluency: fluency,
      correctWords: result.correctCount,
      totalExpected: expectedWords.length,
      totalSpoken: recognizedWords.length,
      missedWords: result.missedWords,
      extraWords: result.extraWords,
      mispronounced: result.mispronounced,
      alignment: result.alignment,
      phoneticAnalysis: phoneticAnalysis,
      feedback: this._generateFeedback(overallScore, accuracy, completeness, fluency, result),
      details: 'Local analysis only - for accurate scoring, use external TTS/STT API'
    };
  },

  /**
   * Quick score (simplified version for real-time feedback).
   */
  quickScore: function(expected, spoken) {
    if (!expected || !spoken) return 0;
    var eWords = expected.toLowerCase().trim().split(/\s+/).filter(function(w) { return w.length > 0; });
    var sWords = spoken.toLowerCase().trim().split(/\s+/).filter(function(w) { return w.length > 0; });
    if (eWords.length === 0) return 0;

    var matches = 0;
    var len = Math.min(eWords.length, sWords.length);
    for (var i = 0; i < len; i++) {
      if (eWords[i] === sWords[i]) matches++;
    }
    return Math.round((matches / eWords.length) * 100);
  },

  /**
   * Score individual word pronunciation.
   */
  scoreWord: function(expectedWord, spokenWord) {
    if (!expectedWord || !spokenWord) return { score: 0, match: false };

    var exp = expectedWord.toLowerCase().trim();
    var spk = spokenWord.toLowerCase().trim();

    if (exp === spk) {
      return { score: 100, match: true, exact: true };
    }

    // Levenshtein distance-based similarity
    var distance = this._levenshteinDistance(exp, spk);
    var maxLen = Math.max(exp.length, spk.length);
    var similarity = maxLen > 0 ? Math.round(((maxLen - distance) / maxLen) * 100) : 0;

    return {
      score: similarity,
      match: false,
      levenshteinDistance: distance,
      similarity: similarity
    };
  },

  // ---- Private methods ----

  _normalize: function(text) {
    return String(text).toLowerCase().trim()
      .replace(/[^\w\s']/g, '')  // Keep letters, numbers, spaces, apostrophes
      .replace(/\s+/g, ' ')         // Normalize whitespace
      .trim();
  },

  _compareWordSequences: function(expected, spoken) {
    var correct = 0;
    var missed = [];
    var extra = [];
    var mispronounced = [];
    var alignment = [];

    var maxLen = Math.max(expected.length, spoken.length);

    for (var i = 0; i < maxLen; i++) {
      if (i < expected.length && i < spoken.length) {
        if (expected[i] === spoken[i]) {
          correct++;
          alignment.push({ expected: expected[i], spoken: spoken[i], status: 'correct', index: i });
        } else {
          mispronounced.push({
            expected: expected[i],
            spoken: spoken[i] || '(omitted)',
            index: i
          });
          alignment.push({ expected: expected[i], spoken: spoken[i] || '', status: 'wrong', index: i });
        }
      } else if (i < expected.length) {
        missed.push({ word: expected[i], index: i });
        alignment.push({ expected: expected[i], spoken: '', status: 'missed', index: i });
      } else {
        extra.push({ word: spoken[i], index: i });
        alignment.push({ expected: '', spoken: spoken[i], status: 'extra', index: i });
      }
    }

    var accuracy = expected.length > 0 ? Math.round((correct / expected.length) * 100) : 0;
    var completeness = spoken.length > 0 ? Math.min(100, Math.round((spoken.length / expected.length) * 100)) : 0;

    return {
      correctCount: correct,
      accuracy: accuracy,
      completeness: completeness,
      missedWords: missed,
      extraWords: extra,
      mispronounced: mispronounced,
      alignment: alignment
    };
  },

  _calculateFluency: function(spoken, expected) {
    if (spoken.length === 0) return 0;
    var penalty = 0;

    // Penalty for extra words (stuttering/filler)
    if (spoken.length > expected.length) {
      penalty += (spoken.length - expected.length) * 5;
    }

    // Penalty for very long pauses (extra gaps would show as empty entries)
    var gapCount = 0;
    for (var i = 0; i < spoken.length; i++) {
      if (spoken[i] === '' || spoken[i].length < 2) gapCount++;
    }
    penalty += gapCount * 3;

    return Math.max(0, 100 - penalty);
  },

  _phoneticAnalysis: function(expected, spoken, alignment) {
    var issues = [];
    var commonMispronunciations = {
      'th': ['d', 'z', 'f'],
      'r': ['l', 'w'],
      'l': ['r', 'w'],
      'v': ['b', 'w'],
      'b': ['v', 'p'],
      'p': ['b'],
      'sh': ['s', 'ch'],
      'ch': ['sh', 't'],
      'ng': ['nk', 'n'],
      'ed': ['t', 'd', 'id'],
      's': ['th', 'z']
    };

    for (var i = 0; i < alignment.length; i++) {
      var a = alignment[i];
      if (a.status === 'wrong' && a.expected && a.spoken) {
        var issueType = this._classifyError(a.expected, a.spoken, commonMispronunciations);
        if (issueType) {
          issues.push({
            index: i,
            expected: a.expected,
            heard: a.spoken,
            type: issueType.type,
            suggestion: issueType.suggestion
          });
        }
      }
    }

    return {
      issueCount: issues.length,
      issues: issues.slice(0, 10), // Top 10 issues
      categories: this._categorizeIssues(issues)
    };
  },

  _classifyError: function(expected, spoken, patterns) {
    for (var sound in patterns) {
      if (expected.indexOf(sound) !== -1) {
        var replacements = patterns[sound];
        for (var r = 0; r < replacements.length; r++) {
          if (spoken.indexOf(replacements[r]) !== -1) {
            return { type: sound + '-mispronunciation', suggestion: 'Try pronouncing "' + sound + '" as in "' + expected + '"' };
          }
        }
      }
    }
    return null;
  },

  _categorizeIssues: function(issues) {
    var cats = { consonant: 0, vowel: 0, ending: 0, other: 0 };
    for (var i = 0; i < issues.length; i++) {
      var type = issues[i].type || '';
      if (type.indexOf('-mispronunciation') !== -1) cats.consonant++;
      else if (type.indexOf('ending') !== -1) cats.ending++;
      else cats.other++;
    }
    return cats;
  },

  _generateFeedback: function(score, acc, comp, flu, result) {
    var msgs = [];

    if (score >= 90) msgs.push('Excellent pronunciation! Very clear and accurate.');
    else if (score >= 75) msgs.push('Good job! Most words were pronounced correctly.');
    else if (score >= 60) msgs.push('Not bad! Some words need practice.');
    else if (score >= 40) msgs.push('Keep practicing! Try to speak more clearly.');
    else msgs.push('Don\'t give up! Listen carefully and try again.');

    if (result.missedWords.length > 0) {
      msgs.push('You missed ' + result.missedWords.length + ' word(s): ' +
        result.missedWords.map(function(m) { return m.word; }).join(', '));
    }
    if (result.extraWords.length > 0) {
      msgs.push('You added ' + result.extraWords.length + ' extra word(s).');
    }

    return msgs.join(' ');
  },

  _levenshteinDistance: function(a, b) {
    /* [worker 移植偏离] 旧栈（server/utils/pronunciation.js，从未挂载运行过）
     * 内层循环为 j < b.length，matrix 永远填不到 [a.length][b.length] 列，
     * 函数恒返 undefined → scoreWord 非全等路径 score 恒为 null（冒烟实测）。
     * 最小修复：j <= b.length（标准 Levenshtein 需 b.length+1 列），
     * 其余逻辑逐字保留；server/ 侧冻结不改。 */
    var matrix = [];
    for (var i = 0; i <= a.length; i++) {
      matrix[i] = [i];
      for (var j = 0; j <= b.length; j++) {
        if (i === 0) {
          matrix[i][j] = j;
        } else if (j === 0) {
          matrix[i][j] = i;
        } else if (a[i - 1] === b[j - 1]) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j - 1] + 1
          );
        }
      }
    }
    return matrix[a.length][b.length];
  }
};

module.exports = Pronunciation;
