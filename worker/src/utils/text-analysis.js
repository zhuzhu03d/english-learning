/**
 * Text Analysis Utilities
 * Word count, readability metrics, vocabulary diversity analysis.
 */

var TextAnalysis = {

  /**
   * Perform comprehensive text analysis.
   * @param {string} text - Input text to analyze
   * @returns {Object} Analysis results
   */
  analyze: function(text) {
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      return this._emptyResult();
    }

    var words = text.trim().split(/\s+/).filter(function(w) { return w.length > 0; });
    var sentences = text.split(/[.!?]+/).filter(function(s) { return s.trim().length > 0; });
    var paragraphs = text.split(/\n\s*\n/).filter(function(p) { return p.trim().length > 0; });
    var characters = text.replace(/\s/g, '').length;

    var wordCount = words.length;
    var sentenceCount = sentences.length;
    var paragraphCount = paragraphs.length > 0 ? paragraphs.length : 1;
    var charCount = characters;

    // Average calculations
    var avgWordLength = wordCount > 0 ? Math.round((words.reduce(function(sum, w) { return sum + w.length; }, 0) / wordCount) * 10) / 10 : 0;
    var avgSentenceLength = sentenceCount > 0 ? Math.round((wordCount / sentenceCount) * 10) / 10 : 0;
    var avgParagraphLength = paragraphCount > 0 ? Math.round((wordCount / paragraphCount) * 10) / 10 : 0;

    // Readability scores
    var fleschKincaid = this._fleschKincaid(avgSentenceLength, avgWordLength);
    var colemanLiau = this._colemanLiau(wordCount, sentenceCount, charCount);
    var ari = this._automatedReadabilityIndex(avgSentenceLength, avgWordLength);

    // Vocabulary diversity
    var uniqueWords = this._uniqueWordCount(words);
    var typeTokenRatio = wordCount > 0 ? Math.round((uniqueWords / wordCount) * 10000) / 100 : 0;
    var lexicalDiversity = this._lexicalDiversity(words);

    // CEFR level estimation
    var cefrLevel = this._estimateCEFR(avgSentenceLength, avgWordLength, typeTokenRatio);

    return {
      wordCount: wordCount,
      characterCount: charCount,
      sentenceCount: sentenceCount,
      paragraphCount: paragraphCount,
      avgWordLength: avgWordLength,
      avgSentenceLength: avgSentenceLength,
      avgParagraphLength: avgParagraphLength,
      uniqueWords: uniqueWords,
      typeTokenRatio: typeTokenRatio,
      lexicalDiversity: lexicalDiversity,
      readingTimeMinutes: Math.ceil(wordCount / 200), // ~200 wpm average
      speakingTimeMinutes: Math.ceil(wordCount / 150), // ~150 wpm speaking
      fleschKincaidGrade: fleschKincaid.grade,
      fleschKincaidEase: fleschKincaid.ease,
      colemanLiauIndex: colemanLiau,
      automatedReadabilityIndex: ari,
      estimatedCEFR: cefrLevel.level,
      cefrScore: cefrLevel.score,
      complexity: this._getComplexityLabel(fleschKincaid.grade)
    };
  },

  /**
   * Count words in text (simple version).
   */
  countWords: function(text) {
    if (!text) return 0;
    return text.trim().split(/\s+/).filter(function(w) { return w.length > 0; }).length;
  },

  /**
   * Count sentences in text.
   */
  countSentences: function(text) {
    if (!text) return 0;
    return text.split(/[.!?]+/).filter(function(s) { return s.trim().length > 0; }).length;
  },

  /**
   * Extract vocabulary from text (unique words, sorted by frequency).
   */
  extractVocabulary: function(text, options) {
    options = options || {};
    var minFrequency = options.minFrequency || 1;
    var maxResults = options.maxResults || 50;

    var words = text.toLowerCase()
      .replace(/[^a-z\s]/g, '')
      .split(/\s+/)
      .filter(function(w) { return w.length > 1; });

    var freqMap = {};
    for (var i = 0; i < words.length; i++) {
      freqMap[words[i]] = (freqMap[words[i]] || 0) + 1;
    }

    var sorted = Object.keys(freqMap)
      .map(function(word) { return { word: word, frequency: freqMap[word] }; })
      .sort(function(a, b) { return b.frequency - a.frequency; });

    return sorted.slice(0, maxResults).filter(function(item) { return item.frequency >= minFrequency; });
  },

  /**
   * Check if text contains potentially complex grammar structures.
   */
  detectComplexityMarkers: function(text) {
    var markers = {
      passiveVoice: /\b(is|are|was|were|been|being)\s+\w+ed\b/gi.test(text),
      conditionals: /\b(if|unless|whether|provided|in case)\b/gi.test(text),
      relativeClauses: /\b(which|who|whom|whose|that|where|when)\b.*\b(is|are|was|were|have|has|had)\b/i.test(text),
      subjunctive: /\b(were|had|should|could|would)\s+(be|have|do)\b/gi.test(text),
      compoundSentences: ((text.match(/[;,]/g) || []).length > 2),
      gerunds: /\b\w+ing\b/g.test(text) && /\b(to|for|of|with|by|in|on|at)\s+\w+ing\b/gi.test(text),
      infinitives: /\b(to\s+\w+)\b/gi.test(text),
      conjunctions: ((text.match(/\b(because|although|however|moreover|furthermore|nevertheless|therefore|meanwhile)\b/gi) || []).length > 0)
    };

    var complexityScore = 0;
    for (var key in markers) {
      if (markers[key]) complexityScore++;
    }
    markers.score = complexityScore;
    markers.level = complexityScore <= 2 ? 'simple' : complexityScore <= 4 ? 'moderate' : 'complex';

    return markers;
  },

  // ---- Private helper methods ----

  _emptyResult: function() {
    return {
      wordCount: 0, characterCount: 0, sentenceCount: 0, paragraphCount: 0,
      avgWordLength: 0, avgSentenceLength: 0, avgParagraphLength: 0,
      uniqueWords: 0, typeTokenRatio: 0, lexicalDiversity: 0,
      readingTimeMinutes: 0, speakingTimeMinutes: 0,
      fleschKincaidGrade: 12, fleschKincaidEase: 50,
      colemanLiauIndex: 0, automatedReadabilityIndex: 0,
      estimatedCEFR: 'A1', cefrScore: 0, complexity: 'Unknown'
    };
  },

  _uniqueWordCount: function(words) {
    var seen = {};
    var count = 0;
    for (var i = 0; i < words.length; i++) {
      var lower = words[i].toLowerCase();
      if (!seen[lower]) { seen[lower] = true; count++; }
    }
    return count;
  },

  _lexicalDiversity: function(words) {
    if (words.length === 0) return 0;
    var unique = this._uniqueWordCount(words);
    // TTR (Type-Token Ratio) adjusted for text length
    var ttr = unique / words.length;
    // Normalize to 0-100 scale using standard formula approximation
    return Math.round(ttr * 100);
  },

  _fleschKincaid: function(avgSL, avgWL) {
    // FKGL = 0.39*(avgSL) + 11.8*(avgWL) - 15.59
    var fk = 0.39 * avgSL + 11.8 * avgWL - 15.59;
    var grade = Math.max(0, Math.round(fk));
    var ease = Math.max(0, Math.min(100, Math.round(206.835 - 1.015 * fk)));
    return { grade: grade, ease: ease };
  },

  _colemanLiau: function(wordCount, sentCount, charCount) {
    // CLI = 5.89*(L/S) - 30*(C/L) - 15.8 where L=letters, S=sentences, C=characters
    if (sentCount === 0) return 0;
    var L = charCount;
    var S = sentCount;
    var C = wordCount;
    var cli = (5.89 * (L / S)) - (30 * (C / L)) - 15.8;
    return Math.round(cli);
  },

  _automatedReadabilityIndex: function(avgSL, avgWL) {
    // ARI = 4.71*(avgSL/avgWL) + 0.5*(avgWL) - 21.43
    if (avgWL === 0) return 14;
    var ari = 4.71 * (avgSL / avgWL) + 0.5 * avgWL - 21.43;
    return Math.round(Math.max(0, ari));
  },

  _estimateCEFR: function(avgSL, avgWL, ttr) {
    var score = (avgSL * 2) + avgWL + (ttr > 70 ? 20 : ttr > 50 ? 10 : 0);
    if (score < 25) return { level: 'A1', score: score };
    if (score < 40) return { level: 'A2', score: score };
    if (score < 60) return { level: 'B1', score: score };
    if (score < 80) return { level: 'B2', score: score };
    if (score < 100) return { level: 'C1', score: score };
    return { level: 'C2', score: score };
  },

  _getComplexityLabel: function(grade) {
    if (grade <= 6) return 'Very Easy';
    if (grade <= 8) return 'Easy';
    if (grade <= 10) return 'Moderate';
    if (grade <= 12) return 'Fairly Difficult';
    if (grade <= 14) return 'Difficult';
    return 'Very Difficult';
  }
};

module.exports = TextAnalysis;
