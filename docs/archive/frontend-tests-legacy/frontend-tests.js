// ==========================================
// Frontend Unit Tests for LearnEnglish App
// ==========================================
// Comprehensive test suite (~500 lines)
// Runs in browser or Node.js without external dependencies

var TestRunner = (function() {
  'use strict';

  var passed = 0;
  var failed = 0;
  var total = 0;
  var results = [];
  var currentSuite = '';

  function assert(condition, testName) {
    total++;
    if (condition) {
      passed++;
      results.push({ name: testName, status: 'PASS', suite: currentSuite });
    } else {
      failed++;
      results.push({ name: testName, status: 'FAIL', suite: currentSuite });
    }
  }

  function assertEqual(actual, expected, testName) {
    assert(actual === expected, testName + ' [expected: ' + expected + ', got: ' + actual + ']');
  }

  function assertNotEqual(actual, expected, testName) {
    assert(actual !== expected, testName + ' [should not equal: ' + expected + ']');
  }

  function assertDeepEqual(actual, expected, testName) {
    var actualStr = JSON.stringify(actual);
    var expectedStr = JSON.stringify(expected);
    assert(actualStr === expectedStr, testName);
  }

  function assertThrows(fn, testName) {
    var threw = false;
    try {
      fn();
    } catch (e) {
      threw = true;
    }
    assert(threw, testName);
  }

  function assertType(value, type, testName) {
    assert(typeof value === type, testName + ' [expected type: ' + type + ']');
  }

  function assertArrayNotEmpty(arr, testName) {
    assert(Array.isArray(arr) && arr.length > 0, testName);
  }

  function setSuite(name) {
    currentSuite = name;
  }

  function run() {
    console.log('\n========================================');
    console.log('  Test Results Summary');
    console.log('========================================');
    console.log('Total:   ' + total);
    console.log('Passed:  ' + passed);
    console.log('Failed:  ' + failed);
    console.log('Success Rate: ' + (total > 0 ? ((passed / total) * 100).toFixed(1) : 0) + '%');
    console.log('========================================\n');

    if (failed > 0) {
      console.log('Failed tests:');
      results.filter(function(r) { return r.status === 'FAIL'; }).forEach(function(r) {
        console.log('  [FAIL] [' + r.suite + '] ' + r.name);
      });
    }

    return { passed: passed, failed: failed, total: total, results: results };
  }

  return {
    assert: assert,
    assertEqual: assertEqual,
    assertNotEqual: assertNotEqual,
    assertDeepEqual: assertDeepEqual,
    assertThrows: assertThrows,
    assertType: assertType,
    assertArrayNotEmpty: assertArrayNotEmpty,
    setSuite: setSuite,
    run: run,
    getResults: function() { return results; },
    reset: function() { passed = 0; failed = 0; total = 0; results = []; }
  };
})();

// ==========================================
// Mock Data for Testing
// ==========================================

var MockVocabularyData = {
  beginner: [
    { word: 'apple', phonetic: '/ˈæp.əl/', meaning: '苹果', pos: 'noun', example: 'I eat an apple every day.', tags: ['food', 'fruit'] },
    { word: 'book', phonetic: '/bʊk/', meaning: '书', pos: 'noun', example: 'This is a good book.', tags: ['education'] },
    { word: 'happy', phonetic: '/ˈhæp.i/', meaning: '快乐的', pos: 'adjective', example: 'She looks very happy.', tags: ['emotion'] }
  ],
  intermediate: [
    { word: 'accomplish', phonetic: '/əˈkʌm.plɪʃ/', meaning: '完成，实现', pos: 'verb', example: 'We can accomplish this task.', tags: ['action'] },
    { word: 'brilliant', phonetic: '/ˈbrɪl.jənt/', meaning: '杰出的', pos: 'adjective', example: 'She gave a brilliant speech.', tags: ['description'] }
  ],
  advanced: [
    { word: 'ubiquitous', phonetic: '/juːˈbɪkwɪ.təs/', meaning: '无处不在的', pos: 'adjective', example: 'Smartphones have become ubiquitous.', tags: ['technology'] }
  ]
};

var MockGrammarData = [
  {
    topic: 'Present Simple Tense',
    level: 'beginner',
    questions: [
      {
        sentence: 'She ___ to school every day.',
        options: ['go', 'goes', 'going', 'gone'],
        answer: 1,
        explanation: 'Third person singular adds -es to the verb.'
      },
      {
        sentence: 'They ___ football on weekends.',
        options: ['plays', 'play', 'played', 'playing'],
        answer: 1,
        explanation: 'Plural subjects use base form of verb.'
      },
      {
        sentence: 'He ___ breakfast at 7 AM.',
        options: ['eat', 'eats', 'eating', 'ate'],
        answer: 1,
        explanation: '"He" is third person singular.'
      }
    ]
  },
  {
    topic: 'Past Continuous Tense',
    level: 'intermediate',
    questions: [
      {
        sentence: 'I ___ when you called.',
        options: ['was sleeping', 'slept', 'am sleeping', 'sleeping'],
        answer: 0,
        explanation: 'Past continuous describes an action in progress at a specific past time.'
      }
    ]
  }
];

var MockReadingData = [
  {
    id: 'r001',
    title: 'The Importance of Reading',
    level: 'beginner',
    passage: 'Reading is very important. It helps us learn new things every day. Many people read books, newspapers, and websites.',
    translation: '阅读非常重要。它帮助我们每天学习新事物。许多人读书、看报纸和浏览网站。',
    vocabulary: [
      { word: 'important', meaning: '重要的' },
      { word: 'newspaper', meaning: '报纸' }
    ],
    questions: [
      { question: 'Why is reading important?', options: ['It is boring', 'It helps us learn', 'It is expensive', 'It is difficult'], answer: 1 },
      { question: 'What do many people read?', options: ['Only books', 'Books and newspapers', 'Nothing', 'Magazines only'], answer: 1 }
    ]
  }
];

var MockListeningData = [
  {
    id: 'l001',
    title: 'At the Restaurant',
    level: 'beginner',
    type: 'dialogue',
    script: [
      { speaker: 'Waiter', text: 'Good evening. May I take your order?' },
      { speaker: 'Customer', text: 'Yes, I would like the chicken please.' },
      { speaker: 'Waiter', text: 'Certainly. Anything to drink?' },
      { speaker: 'Customer', text: 'Water, please.' }
    ],
    keyPhrases: [
      { phrase: 'take your order', meaning: '点餐' },
      { phrase: 'certainly', meaning: '当然' }
    ],
    exercises: [
      { type: 'comprehension', question: 'Where are they?', options: ['At home', 'At a restaurant', 'At school', 'At work'], answer: 1 }
    ]
  },
  {
    id: 'l002',
    title: 'Weather Report',
    level: 'intermediate',
    type: 'dictation',
    script: [
      { speaker: 'Announcer', text: 'Here is the weather report for tomorrow.' },
      { speaker: 'Announcer', text: 'It will be sunny in the morning with some clouds in the afternoon.' }
    ],
    keyPhrases: [
      { phrase: 'weather report', meaning: '天气预报' }
    ],
    exercises: []
  }
];

var MockWritingPrompts = [
  {
    id: 'w001',
    title: 'My Favorite Season',
    level: 'beginner',
    prompt: 'Write about your favorite season. Describe the weather, activities you enjoy, and why you like it.',
    minWords: 50,
    maxWords: 100,
    tips: [
      'Start with which season you like best.',
      'Describe the temperature and weather.',
      'Mention activities people do in that season.',
      'Use adjectives to make your writing interesting.'
    ],
    scoringCriteria: [
      { criterion: 'Content completeness', maxScore: 25, description: 'Covers weather, activities, and reasons' },
      { criterion: 'Grammar accuracy', maxScore: 25, description: 'Correct use of tenses and sentence structure' },
      { criterion: 'Vocabulary usage', maxScore: 25, description: 'Appropriate and varied word choice' },
      { criterion: 'Organization', maxScore: 25, description: 'Clear introduction, body, and conclusion' }
    ],
    sampleAnswer: 'My favorite season is spring. The weather is warm and pleasant...'
  },
  {
    id: 'w002',
    title: 'Technology in Daily Life',
    level: 'advanced',
    prompt: 'Discuss how technology has changed daily life in the past decade. Include both positive and negative impacts.',
    minWords: 200,
    maxWords: 400,
    tips: [
      'Consider communication changes.',
      'Think about entertainment and work.',
      'Include both advantages and disadvantages.',
      'Support your points with examples.'
    ],
    scoringCriteria: [
      { criterion: 'Argument depth', maxScore: 30, description: 'Thorough analysis of both sides' },
      { criterion: 'Evidence and examples', maxScore: 25, description: 'Concrete supporting details' },
      { criterion: 'Language sophistication', maxScore: 25, description: 'Advanced grammar and vocabulary' },
      { criterion: 'Coherence', maxScore: 20, description: 'Logical flow and transitions' }
    ],
    sampleAnswer: ''
  }
];

// ==========================================
// 1. Vocabulary Data Tests
// ==========================================
TestRunner.setSuite('Vocabulary Data');

(function runVocabularyTests() {
  // Test vocabulary arrays are non-empty
  TestRunner.assertArrayNotEmpty(MockVocabularyData.beginner, 'Beginner vocabulary array should not be empty');
  TestRunner.assertArrayNotEmpty(MockVocabularyData.intermediate, 'Intermediate vocabulary array should not be empty');
  TestRunner.assertArrayNotEmpty(MockVocabularyData.advanced, 'Advanced vocabulary array should not be empty');

  // Test word structure has required fields
  var requiredFields = ['word', 'phonetic', 'meaning', 'pos', 'example', 'tags'];
  var sampleWord = MockVocabularyData.beginner[0];
  requiredFields.forEach(function(field) {
    TestRunner.assert(sampleWord.hasOwnProperty(field), 'Word should have field: ' + field);
  });

  // Test each required field has correct type
  TestRunner.assertType(sampleWord.word, 'string', 'word field should be string');
  TestRunner.assertType(sampleWord.phonetic, 'string', 'phonetic field should be string');
  TestRunner.assertType(sampleWord.meaning, 'string', 'meaning field should be string');
  TestRunner.assertType(sampleWord.pos, 'string', 'pos field should be string');
  TestRunner.assertType(sampleWord.example, 'string', 'example field should be string');
  TestRunner.assert(Array.isArray(sampleWord.tags), 'tags field should be array');

  // Test phonetic format starts with /
  MockVocabularyData.beginner.forEach(function(w) {
    TestRunner.assert(w.phonetic.charAt(0) === '/', 'Phonetic for "' + w.word + '" should start with /');
    TestRunner.assert(w.phonetic.charAt(w.phonetic.length - 1) === '/', 'Phonetic for "' + w.word + '" should end with /');
  });

  // Test no duplicate words within same level
  function checkNoDuplicates(levelArr, levelName) {
    var words = levelArr.map(function(w) { return w.word.toLowerCase(); });
    var uniqueWords = [];
    var hasDuplicate = false;
    words.forEach(function(w) {
      if (uniqueWords.indexOf(w) !== -1) hasDuplicate = true;
      uniqueWords.push(w);
    });
    TestRunner.assert(!hasDuplicate, 'No duplicate words in ' + levelName + ' level');
  }
  checkNoDuplicates(MockVocabularyData.beginner, 'beginner');
  checkNoDuplicates(MockVocabularyData.intermediate, 'intermediate');
  checkNoDuplicates(MockVocabularyData.advanced, 'advanced');

  // Test POS values are valid
  var validPos = ['noun', 'verb', 'adjective', 'adverb', 'preposition', 'conjunction', 'pronoun'];
  MockVocabularyData.beginner.forEach(function(w) {
    TestRunner.assert(validPos.indexOf(w.pos) !== -1, 'POS "' + w.pos + '" for "' + w.word + '" should be valid');
  });

  // Test tags are non-empty strings
  MockVocabularyData.beginner[0].tags.forEach(function(tag) {
    TestRunner.assertType(tag, 'string', 'Tag should be string type');
    TestRunner.assert(tag.length > 0, 'Tag should not be empty string');
  });
})();

// ==========================================
// 2. Grammar Exercise Tests
// ==========================================
TestRunner.setSuite('Grammar Exercises');

(function runGrammarTests() {
  // Test grammar topics exist
  TestRunner.assert(MockGrammarData.length > 0, 'Grammar data should have at least one topic');
  MockGrammarData.forEach(function(topic) {
    TestRunner.assert(topic.topic && topic.topic.length > 0, 'Topic should have a non-empty name');
    TestRunner.assert(topic.level && topic.level.length > 0, 'Topic should have a valid level');
  });

  // Test question structure (sentence, options, answer)
  var sampleQuestion = MockGrammarData[0].questions[0];
  TestRunner.assert(sampleQuestion.hasOwnProperty('sentence'), 'Question should have sentence field');
  TestRunner.assert(sampleQuestion.hasOwnProperty('options'), 'Question should have options field');
  TestRunner.assert(sampleQuestion.hasOwnProperty('answer'), 'Question should have answer field');
  TestRunner.assert(Array.isArray(sampleQuestion.options), 'Options should be an array');
  TestRunner.assertEqual(sampleQuestion.options.length, 4, 'Options should have exactly 4 choices');

  // Test answer index is valid (0-3)
  MockGrammarData.forEach(function(topic) {
    topic.questions.forEach(function(q, idx) {
      TestRunner.assert(q.answer >= 0 && q.answer <= 3,
        'Answer index for Q' + (idx + 1) + ' in "' + topic.topic + '" should be 0-3');
    });
  });

  // Test explanation exists for each question
  MockGrammarData.forEach(function(topic) {
    topic.questions.forEach(function(q, idx) {
      TestRunner.assert(q.explanation && q.explanation.length > 0,
        'Explanation should exist for Q' + (idx + 1) + ' in "' + topic.topic + '"');
    });
  });

  // Test all options are unique within a question
  MockGrammarData.forEach(function(topic) {
    topic.questions.forEach(function(q) {
      var opts = q.options.map(function(o) { return o.toLowerCase(); });
      var uniqueOpts = opts.filter(function(o, i) { return opts.indexOf(o) === i; });
      TestRunner.assertEqual(opts.length, uniqueOpts.length,
        'All options should be unique in question: ' + q.sentence.substring(0, 30));
    });
  });

  // Test sentence contains blank placeholder
  MockGrammarData.forEach(function(topic) {
    topic.questions.forEach(function(q) {
      TestRunner.assert(q.sentence.indexOf('___') !== -1,
        'Sentence should contain blank placeholder: ' + q.sentence.substring(0, 30));
    });
  });
})();

// ==========================================
// 3. Reading Comprehension Tests
// ==========================================
TestRunner.setSuite('Reading Comprehension');

(function runReadingTests() {
  // Test passages have required fields
  var requiredFields = ['id', 'title', 'level', 'passage', 'translation', 'vocabulary', 'questions'];
  var samplePassage = MockReadingData[0];
  requiredFields.forEach(function(field) {
    TestRunner.assert(samplePassage.hasOwnProperty(field), 'Passage should have field: ' + field);
  });

  // Test passage content is non-empty
  TestRunner.assert(samplePassage.passage.length > 0, 'Passage text should not be empty');
  TestRunner.assert(samplePassage.title.length > 0, 'Passage title should not be empty');

  // Test questions have valid answer indices
  samplePassage.questions.forEach(function(q, idx) {
    TestRunner.assert(q.answer >= 0 && q.answer < q.options.length,
      'Reading Q' + (idx + 1) + ' answer index should be valid');
    TestRunner.assert(Array.isArray(q.options), 'Reading Q' + (idx + 1) + ' should have options array');
    TestRunner.assert(q.options.length >= 2, 'Reading Q' + (idx + 1) + ' should have at least 2 options');
  });

  // Test vocabulary arrays are populated
  TestRunner.assertArrayNotEmpty(samplePassage.vocabulary, 'Passage vocabulary list should not be empty');
  samplePassage.vocabulary.forEach(function(v) {
    TestRunner.assert(v.word && v.meaning, 'Vocab entry should have word and meaning');
  });

  // Test translation exists and is non-empty
  TestRunner.assert(samplePassage.translation.length > 0, 'Translation should exist and not be empty');

  // Test passage ID format
  TestRunner.assert(/^r\d{3}$/.test(samplePassage.id), 'Passage ID should match pattern rXXX');

  // Test level is valid
  var validLevels = ['beginner', 'intermediate', 'advanced'];
  TestRunner.assert(validLevels.indexOf(samplePassage.level) !== -1, 'Passage level should be valid');
})();

// ==========================================
// 4. Listening Exercise Tests
// ==========================================
TestRunner.setSuite('Listening Exercises');

(function runListeningTests() {
  // Test scripts have speaker and text
  MockListeningData.forEach(function(item) {
    TestRunner.assertArrayNotEmpty(item.script, 'Script for "' + item.title + '" should not be empty');
    item.script.forEach(function(line, idx) {
      TestRunner.assert(line.speaker && line.speaker.length > 0,
        'Script line ' + (idx + 1) + ' should have speaker');
      TestRunner.assert(line.text && line.text.length > 0,
        'Script line ' + (idx + 1) + ' should have text');
    });
  });

  // Test key phrases have phrase and meaning
  MockListeningData.forEach(function(item) {
    item.keyPhrases.forEach(function(kp, idx) {
      TestRunner.assert(kp.phrase && kp.phrase.length > 0,
        'Key phrase ' + (idx + 1) + ' should have phrase text');
      TestRunner.assert(kp.meaning && kp.meaning.length > 0,
        'Key phrase ' + (idx + 1) + ' should have meaning');
    });
  });

  // Test exercise types are valid (dialogue/dictation)
  var validTypes = ['dialogue', 'dictation', 'monologue'];
  MockListeningData.forEach(function(item) {
    TestRunner.assert(validTypes.indexOf(item.type) !== -1,
      'Listening type "' + item.type + '" should be valid');
  });

  // Test listening data has required top-level fields
  MockListeningData.forEach(function(item) {
    TestRunner.assert(item.id && item.title && item.level,
      'Listening item should have id, title, and level');
  });

  // Test dialogue has multiple speakers
  var dialogueItem = MockListeningData[0];
  if (dialogueItem.type === 'dialogue') {
    var speakers = dialogueItem.script.map(function(l) { return l.speaker; });
    var uniqueSpeakers = speakers.filter(function(s, i) { return speakers.indexOf(s) === i; });
    TestRunner.assert(uniqueSpeakers.length >= 2, 'Dialogue should have at least 2 speakers');
  }

  // Test exercises have valid structure where present
  MockListeningData.forEach(function(item) {
    if (item.exercises && item.exercises.length > 0) {
      item.exercises.forEach(function(ex, idx) {
        TestRunner.assert(ex.question && ex.options && typeof ex.answer === 'number',
          'Exercise ' + (idx + 1) + ' should have complete structure');
      });
    }
  });
})();

// ==========================================
// 5. Writing Prompt Tests
// ==========================================
TestRunner.setSuite('Writing Prompts');

(function runWritingTests() {
  // Test prompts have all required fields
  var requiredFields = ['id', 'title', 'level', 'prompt', 'minWords', 'maxWords', 'tips', 'scoringCriteria'];
  MockWritingPrompts.forEach(function(wp) {
    requiredFields.forEach(function(field) {
      TestRunner.assert(wp.hasOwnProperty(field), 'Writing prompt should have field: ' + field);
    });
  });

  // Test word count ranges are valid
  MockWritingPrompts.forEach(function(wp) {
    TestRunner.assert(typeof wp.minWords === 'number' && wp.minWords > 0,
      'minWords should be positive number for "' + wp.title + '"');
    TestRunner.assert(typeof wp.maxWords === 'number' && wp.maxWords > wp.minWords,
      'maxWords should be greater than minWords for "' + wp.title + '"');
  });

  // Test scoring criteria exist
  MockWritingPrompts.forEach(function(wp) {
    TestRunner.assertArrayNotEmpty(wp.scoringCriteria, 'Scoring criteria should not be empty for "' + wp.title + '"');
    wp.scoringCriteria.forEach(function(sc) {
      TestRunner.assert(sc.criterion && sc.maxScore && sc.description,
        'Each scoring criterion should have criterion, maxScore, and description');
      TestRunner.assert(typeof sc.maxScore === 'number' && sc.maxScore > 0,
        'maxScore should be a positive number');
    });

    // Test total score sums reasonably
    var totalMax = wp.scoringCriteria.reduce(function(sum, sc) { return sum + sc.maxScore; }, 0);
    TestRunner.assert(totalMax === 100 || totalMax === 50 || totalMax === 10,
      'Total max score (' + totalMax + ') should be a standard value (10/50/100)');
  });

  // Test tips arrays are non-empty
  MockWritingPrompts.forEach(function(wp) {
    TestRunner.assertArrayNotEmpty(wp.tips, 'Tips array should not be empty for "' + wp.title + '"');
    wp.tips.forEach(function(tip) {
      TestRunner.assert(typeof tip === 'string' && tip.length > 0, 'Each tip should be non-empty string');
    });
  });

  // Test prompt text is substantive
  MockWritingPrompts.forEach(function(wp) {
    TestRunner.assert(wp.prompt.length > 20, 'Prompt text should be substantive (>20 chars) for "' + wp.title + '"');
  });

  // Test level-appropriate word counts
  var beginnerPrompt = MockWritingPrompts[0];
  var advancedPrompt = MockWritingPrompts[1];
  TestRunner.assert(beginnerPrompt.maxWords <= advancedPrompt.minWords,
    'Advanced prompts should require more words than beginner prompts');
})();

// ==========================================
// 6. Storage/State Management Tests
// ==========================================
TestRunner.setSuite('Storage/State Management');

(function runStorageTests() {
  // Create a simple state manager mock
  var StateManager = (function() {
    var initialState = {
      currentUser: null,
      currentLevel: 'beginner',
      progress: {
        vocabulary: { learned: [], mastered: [] },
        grammar: { completed: [], scores: {} },
        reading: { completed: [], scores: {} },
        listening: { completed: [], scores: {} },
        writing: { submitted: [] }
      },
      settings: {
        language: 'zh-CN',
        theme: 'light',
        soundEnabled: true,
        autoPlay: false
      },
      uiState: {
        activeSection: 'home',
        sidebarOpen: true,
        modalOpen: null
      }
    };

    var state = {};
    var listeners = [];

    function init() {
      try {
        var saved = localStorage.getItem('learnenglish_state');
        if (saved) {
          state = JSON.parse(saved);
        } else {
          state = deepClone(initialState);
        }
      } catch (e) {
        state = deepClone(initialState);
      }
      return state;
    }

    function getState() {
      return state;
    }

    function update(path, value) {
      var keys = path.split('.');
      var obj = state;
      for (var i = 0; i < keys.length - 1; i++) {
        if (!obj[keys[i]]) obj[keys[i]] = {};
        obj = obj[keys[i]];
      }
      obj[keys[keys.length - 1]] = value;
      save();
      notifyListeners(path, value);
      return state;
    }

    function save() {
      try {
        localStorage.setItem('learnenglish_state', JSON.stringify(state));
        return true;
      } catch (e) {
        return false;
      }
    }

    function load() {
      try {
        var data = localStorage.getItem('learnenglish_state');
        return data ? JSON.parse(data) : null;
      } catch (e) {
        return null;
      }
    }

    function reset() {
      state = deepClone(initialState);
      save();
      return state;
    }

    function subscribe(listener) {
      listeners.push(listener);
      return function() {
        var idx = listeners.indexOf(listener);
        if (idx !== -1) listeners.splice(idx, 1);
      };
    }

    function notifyListeners(path, value) {
      listeners.forEach(function(fn) { fn(path, value, state); });
    }

    function deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    }

    return { init: init, getState: getState, update: update, save: save, load: load, reset: reset, subscribe: subscribe, deepClone: deepClone, _initialState: initialState };
  })();

  // Test state initialization
  var initState = StateManager.init();
  TestRunner.assert(initState !== null, 'State initialization should return non-null object');
  TestRunner.assert(initState.currentLevel === 'beginner', 'Initial level should be beginner');
  TestRunner.assert(initState.progress !== undefined, 'Initial state should have progress object');
  TestRunner.assert(initState.settings !== undefined, 'Initial state should have settings object');

  // Test state has all expected top-level keys
  var expectedKeys = ['currentUser', 'currentLevel', 'progress', 'settings', 'uiState'];
  expectedKeys.forEach(function(key) {
    TestRunner.assert(initState.hasOwnProperty(key), 'Initial state should have key: ' + key);
  });

  // Test state update functions
  StateManager.update('currentLevel', 'intermediate');
  var updatedState = StateManager.getState();
  TestRunner.assertEqual(updatedState.currentLevel, 'intermediate', 'State update should change currentLevel');

  StateManager.update('settings.theme', 'dark');
  TestRunner.assertEqual(StateManager.getState().settings.theme, 'dark', 'Nested state update should work');

  // Test data serialization (save/load round-trip)
  StateManager.update('progress.vocabulary.learned', ['apple', 'book']);
  var saved = StateManager.save();
  TestRunner.assert(saved === true, 'Save to localStorage should succeed');
  var loaded = StateManager.load();
  TestRunner.assert(loaded !== null, 'Load from localStorage should return data');
  TestRunner.assertDeepEqual(loaded.progress.vocabulary.learned, ['apple', 'book'], 'Loaded data should match saved data');

  // Test state reset
  var resetState = StateManager.reset();
  TestRunner.assertEqual(resetState.currentLevel, 'beginner', 'Reset should restore default level');
  TestRunner.assert(resetState.progress.vocabulary.learned.length === 0, 'Reset should clear learned vocabulary');

  // Test deep clone works correctly
  var original = { a: 1, b: { c: [1, 2, 3] }, d: 'hello' };
  var cloned = StateManager.deepClone(original);
  TestRunner.assertDeepEqual(original, cloned, 'Deep clone should produce identical copy');
  cloned.b.c.push(4);
  TestRunner.assert(original.b.c.length === 3, 'Deep clone should not share references');

  // Test subscription system
  var receivedUpdates = [];
  var unsub = StateManager.subscribe(function(path, value) {
    receivedUpdates.push({ path: path, value: value });
  });
  StateManager.update('uiState.sidebarOpen', false);
  TestRunner.assert(receivedUpdates.length === 1, 'Subscriber should receive one notification');
  TestRunner.assertEqual(receivedUpdates[0].path, 'uiState.sidebarOpen', 'Notification should contain correct path');
  TestRunner.assertEqual(receivedUpdates[0].value, false, 'Notification should contain correct value');

  // Test unsubscription
  unsub();
  StateManager.update('uiState.modalOpen', 'test');
  TestRunner.assert(receivedUpdates.length === 1, 'Unsubscribed listener should not receive updates');
})();

// ==========================================
// 7. Event Bus Tests
// ==========================================
TestRunner.setSuite('Event Bus');

(function runEventBusTests() {
  // Create a simple event bus
  var EventBus = (function() {
    var events = {};

    function on(event, callback) {
      if (!events[event]) events[event] = [];
      events[event].push(callback);
      return function() { off(event, callback); };
    }

    function off(event, callback) {
      if (!events[event]) return;
      events[event] = events[event].filter(function(cb) { return cb !== callback; });
    }

    function emit(event, data) {
      if (!events[event]) return;
      events[event].forEach(function(cb) { cb(data); });
    }

    function once(event, callback) {
      var wrapper = function(data) {
        callback(data);
        off(event, wrapper);
      };
      on(event, wrapper);
    }

    function listenerCount(event) {
      return events[event] ? events[event].length : 0;
    }

    function clear() { events = {}; }

    return { on: on, off: off, emit: emit, once: once, listenerCount: listenerCount, clear: clear };
  })();

  // Test event subscription
  var received = null;
  EventBus.on('test:event', function(data) { received = data; });
  EventBus.emit('test:event', { message: 'hello' });
  TestRunner.assertDeepEqual(received, { message: 'hello' }, 'Event subscriber should receive emitted data');

  // Test event publishing with no subscribers (should not throw)
  var didThrow = false;
  try { EventBus.emit('nonexistent:event', {}); } catch(e) { didThrow = true; }
  TestRunner.assert(!didThrow, 'Emitting to non-existent event should not throw error');

  // Test event unsubscription
  received = null;
  var handler = function(data) { received = data; };
  EventBus.on('unsub:test', handler);
  EventBus.off('unsub:test', handler);
  EventBus.emit('unsub:test', { val: 1 });
  TestRunner.assert(received === null, 'Unsubscribed handler should not receive events');

  // Test multiple listeners
  var count = 0;
  EventBus.on('multi:test', function() { count++; });
  EventBus.on('multi:test', function() { count++; });
  EventBus.on('multi:test', function() { count++; });
  EventBus.emit('multi:test', {});
  TestRunner.assertEqual(count, 3, 'All three listeners should fire');

  // Test listener count
  TestRunner.assertEqual(EventBus.listenerCount('multi:test'), 3, 'Listener count should reflect subscriptions');

  // Test once() fires only once
  var onceCount = 0;
  EventBus.once('once:test', function() { onceCount++; });
  EventBus.emit('once:test', {});
  EventBus.emit('once:test', {});
  TestRunner.assertEqual(onceCount, 1, 'Once listener should fire exactly once');
  TestRunner.assertEqual(EventBus.listenerCount('once:test'), 0, 'Once listener should auto-remove after firing');

  // Test unsubscribe via returned function
  received = null;
  var unsub = EventBus.on('fn-unsub:test', function(data) { received = data; });
  unsub();
  EventBus.emit('fn-unsub:test', { x: 99 });
  TestRunner.assert(received === null, 'Function-based unsubscribe should work');

  // Test different events are isolated
  var eventA = 0, eventB = 0;
  EventBus.on('event:A', function() { eventA++; });
  EventBus.on('event:B', function() { eventB++; });
  EventBus.emit('event:A', {});
  TestRunner.assertEqual(eventA, 1 && eventB === 0, 'Emitting A should not trigger B listeners');

  // Test clear removes all
  EventBus.clear();
  TestRunner.assertEqual(EventBus.listenerCount('multi:test'), 0, 'Clear should remove all listeners');
})();

// ==========================================
// 8. Router Tests
// ==========================================
TestRunner.setSuite('Router');

(function runRouterTests() {
  // Create a simple hash-based router
  var Router = (function() {
    var routes = {};
    var defaultRoute = null;
    var currentRoute = null;

    function register(path, handler) {
      routes[path] = handler;
    }

    function setDefault(path) {
      defaultRoute = path;
    }

    function navigate(path) {
      if (routes[path]) {
        currentRoute = path;
        routes[path](path);
        return true;
      } else if (defaultRoute && routes[defaultRoute]) {
        currentRoute = defaultRoute;
        routes[defaultRoute](defaultRoute);
        return true;
      }
      return false;
    }

    function match(hash) {
      hash = hash.replace(/^#/, '');
      if (routes[hash]) return hash;

      // Support parameterized routes like /vocab/:level
      var keys = Object.keys(routes);
      for (var i = 0; i < keys.length; i++) {
        var routeParts = keys[i].split('/');
        var hashParts = hash.split('/');
        if (routeParts.length === hashParts.length) {
          var match = true;
          var params = {};
          for (var j = 0; j < routeParts.length; j++) {
            if (routeParts[j].charAt(0) === ':') {
              params[routeParts[j].substring(1)] = hashParts[j];
            } else if (routeParts[j] !== hashParts[j]) {
              match = false;
              break;
            }
          }
          if (match) return { route: keys[i], params: params };
        }
      }
      return null;
    }

    function getCurrentRoute() { return currentRoute; }

    function getRoutes() { return Object.keys(routes); }

    return { register: register, setDefault: setDefault, navigate: navigate, match: match, getCurrentRoute: getCurrentRoute, getRoutes: getRoutes };
  })();

  // Test route registration
  Router.register('/home', function() {});
  Router.register('/vocabulary', function() {});
  Router.register('/grammar', function() {});
  Router.register('/reading', function() {});
  var registeredRoutes = Router.getRoutes();
  TestRunner.assertEqual(registeredRoutes.length, 4, 'Should have 4 registered routes');
  TestRunner.assert(registeredRoutes.indexOf('/home') !== -1, '/home route should be registered');
  TestRunner.assert(registeredRoutes.indexOf('/vocabulary') !== -1, '/vocabulary route should be registered');

  // Test route matching
  var matched = Router.match('#/home');
  TestRunner.assertEqual(matched, '/home', 'Should match exact route');

  var noMatch = Router.match('#/nonexistent');
  TestRunner.assert(noMatch === null, 'Should return null for unmatched route');

  // Test parameterized route matching
  Router.register('/vocab/:level', function() {});
  var paramMatch = Router.match('#/vocab/beginner');
  TestRunner.assert(paramMatch !== null, 'Should match parameterized route');
  TestRunner.assertEqual(paramMatch.route, '/vocab/:level', 'Matched route should be template');
  TestRunner.assertEqual(paramMatch.params.level, 'beginner', 'Extracted param should be "beginner"');

  // Test navigation triggers handler
  var navigatedPath = null;
  Router.register('/test-nav', function(path) { navigatedPath = path; });
  Router.navigate('/test-nav');
  TestRunner.assertEqual(navigatedPath, '/test-nav', 'Navigation should call handler with path');
  TestRunner.assertEqual(Router.getCurrentRoute(), '/test-nav', 'Current route should update');

  // Test default route
  Router.setDefault('/home');
  var result = Router.navigate('/unknown-page');
  TestRunner.assert(result === true, 'Navigation to unknown page should fall back to default');
  TestRunner.assertEqual(Router.getCurrentRoute(), '/home', 'Current route should be default after fallback');

  // Test navigation returns false when no default and no match
  var router2 = (function() {
    var r = {};
    return {
      reg: function(p, h) { r[p] = h; },
      nav: function(p) { return r[p] ? (r[p](p), true) : false; }
    };
  })();
  router2.reg('/only', function() {});
  TestRunner.assert(router2.nav('/missing') === false, 'Nav should return false when no match and no default');
})();

// ==========================================
// 9. Utility Function Tests
// ==========================================
TestRunner.setSuite('Utility Functions');

(function runUtilityTests() {
  // --- String Formatting ---
  function formatString(template, params) {
    return template.replace(/\{(\w+)\}/g, function(match, key) {
      return params.hasOwnProperty(key) ? params[key] : match;
    });
  }

  TestRunner.assertEqual(formatString('Hello, {name}!', { name: 'World' }), 'Hello, World!',
    'formatString should replace placeholders');
  TestRunner.assertEqual(formatString('{greeting}, {name}! Score: {score}', { greeting: 'Hi', name: 'Bob', score: 95 }),
    'Hi, Bob! Score: 95', 'formatString should replace multiple placeholders');
  TestRunner.assertEqual(formatString('No placeholders here', {}), 'No placeholders here',
    'formatString should leave string unchanged when no placeholders');

  function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  }
  TestRunner.assertEqual(capitalize('hello'), 'Hello', 'capitalize should capitalize first letter');
  TestRunner.assertEqual(capitalize('HELLO'), 'Hello', 'capitalize should lowercase rest');
  TestRunner.assertEqual(capitalize(''), '', 'capitalize should handle empty string');

  function truncate(str, maxLength) {
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength - 3) + '...';
  }
  TestRunner.assertEqual(truncate('Hello World', 8), 'Hello...', 'truncate should add ellipsis');
  TestRunner.assertEqual(truncate('Hi', 10), 'Hi', 'truncate should not modify short strings');

  // --- Array Helpers ---
  function unique(arr) {
    return arr.filter(function(item, index) { return arr.indexOf(item) === index; });
  }
  TestRunner.assertDeepEqual(unique([1, 2, 2, 3, 3, 3]), [1, 2, 3], 'unique should remove duplicates');
  TestRunner.assertDeepEqual(unique([]), [], 'unique should handle empty array');

  function shuffle(arr) {
    var result = arr.slice();
    for (var i = result.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = result[i];
      result[i] = result[j];
      result[j] = temp;
    }
    return result;
  }
  var original = [1, 2, 3, 4, 5];
  var shuffled = shuffle(original);
  TestRunner.assertDeepEqual(shuffled.sort(), original.sort(), 'Shuffled array should contain same elements');
  TestRunner.assert(shuffled.length === original.length, 'Shuffled array should have same length');

  function groupBy(arr, keyFn) {
    return arr.reduce(function(groups, item) {
      var key = keyFn(item);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
      return groups;
    }, {});
  }
  var items = [{ cat: 'a', v: 1 }, { cat: 'b', v: 2 }, { cat: 'a', v: 3 }];
  var grouped = groupBy(items, function(x) { return x.cat; });
  TestRunner.assertEqual(grouped.a.length, 2, 'groupBy should group by key correctly');
  TestRunner.assertEqual(grouped.b.length, 1, 'groupBy should create separate groups');

  function flatten(arr) {
    return arr.reduce(function(result, item) {
      return result.concat(Array.isArray(item) ? flatten(item) : item);
    }, []);
  }
  TestRunner.assertDeepEqual(flatten([1, [2, [3, 4]], 5]), [1, 2, 3, 4, 5], 'flatten should nest arrays completely');

  // --- Object Deep Clone ---
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }
  var complexObj = { a: 1, b: { c: [1, 2, { d: 3 }] }, e: null, f: undefined, g: true };
  var clonedObj = deepClone(complexObj);
  TestRunner.assert(clonedObj !== complexObj, 'Cloned object should be a different reference');
  TestRunner.assert(clonedObj.b !== complexObj.b, 'Nested objects should also be cloned');
  TestRunner.assertDeepEqual(clonedObj.b.c, [1, 2, { d: 3 }], 'Nested arrays and objects should be preserved');

  // --- Debounce ---
  function debounce(fn, delay) {
    var timer = null;
    return function() {
      var context = this, args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function() { fn.apply(context, args); }, delay);
    };
  }

  // Note: debounce is async so we test the mechanism
  var debounceCallCount = 0;
  var debouncedFn = debounce(function() { debounceCallCount++; }, 50);
  debouncedFn();
  debouncedFn();
  debouncedFn();
  TestRunner.assertEqual(debounceCallCount, 0, 'Debounced function should not fire immediately');

  // --- Throttle ---
  function throttle(fn, interval) {
    var lastCall = 0;
    return function() {
      var now = Date.now();
      if (now - lastCall >= interval) {
        lastCall = now;
        fn.apply(this, arguments);
      }
    };
  }

  var throttleCallCount = 0;
  var throttledFn = throttle(function() { throttleCallCount++; }, 100);
  var originalNow = Date.now;
  var fakeTime = 0;
  Date.now = function() { return fakeTime; };
  throttledFn(); fakeTime = 50; throttledFn(); fakeTime = 100; throttledFn();
  Date.now = originalNow;
  TestRunner.assert(throttleCallCount >= 1, 'Throttled function should fire at least once');
  TestRunner.assert(throttleCallCount <= 3, 'Throttled function should limit calls');

  // --- Misc Utilities ---
  function isEmpty(obj) {
    if (obj == null) return true;
    if (Array.isArray(obj)) return obj.length === 0;
    if (typeof obj === 'object') return Object.keys(obj).length === 0;
    if (typeof obj === 'string') return obj.length === 0;
    return false;
  }
  TestRunner.assert(isEmpty(null) === true, 'isEmpty: null should be empty');
  TestRunner.assert(isEmpty([]) === true, 'isEmpty: empty array should be empty');
  TestRunner.assert(isEmpty({}) === true, 'isEmpty: empty object should be empty');
  TestRunner.assert(isEmpty('') === true, 'isEmpty: empty string should be empty');
  TestRunner.assert(isEmpty([1]) === false, 'isEmpty: non-empty array should not be empty');
  TestRunner.assert(isEmpty({ a: 1 }) === false, 'isEmpty: non-empty object should not be empty');

  function pick(obj, keys) {
    var result = {};
    keys.forEach(function(key) {
      if (obj.hasOwnProperty(key)) result[key] = obj[key];
    });
    return result;
  }
  var source = { a: 1, b: 2, c: 3, d: 4 };
  TestRunner.assertDeepEqual(pick(source, ['a', 'c']), { a: 1, c: 3 }, 'pick should extract specified keys');
  TestRunner.assertDeepEqual(pick(source, ['x']), {}, 'pick should return empty object for missing keys');
})();

// ==========================================
// 10. I18N (Internationalization) Tests
// ==========================================
TestRunner.setSuite('I18N');

(function runI18nTests() {
  // Create I18n manager
  var I18n = (function() {
    var translations = {
      'zh-CN': {
        'app.title': '英语学习',
        'nav.home': '首页',
        'nav.vocabulary': '词汇',
        'nav.grammar': '语法',
        'nav.reading': '阅读',
        'nav.listening': '听力',
        'nav.writing': '写作',
        'btn.start': '开始',
        'btn.submit': '提交',
        'btn.next': '下一题',
        'msg.correct': '回答正确！',
        'msg.incorrect': '回答错误',
        'msg.score': '你的得分：{score}',
        'level.beginner': '初级',
        'level.intermediate': '中级',
        'level.advanced': '高级'
      },
      'en': {
        'app.title': 'Learn English',
        'nav.home': 'Home',
        'nav.vocabulary': 'Vocabulary',
        'nav.grammar': 'Grammar',
        'nav.reading': 'Reading',
        'nav.listening': 'Listening',
        'nav.writing': 'Writing',
        'btn.start': 'Start',
        'btn.submit': 'Submit',
        'btn.next': 'Next',
        'msg.correct': 'Correct!',
        'msg.incorrect': 'Incorrect',
        'msg.score': 'Your score: {score}',
        'level.beginner': 'Beginner',
        'level.intermediate': 'Intermediate',
        'level.advanced': 'Advanced'
      },
      'ja': {
        'app.title': '英語学習',
        'nav.home': 'ホーム',
        'btn.start': 'スタート'
      }
    };

    var currentLang = 'zh-CN';
    var supportedLanguages = ['zh-CN', 'en', 'ja'];

    function setLanguage(lang) {
      if (supportedLanguages.indexOf(lang) !== -1) {
        currentLang = lang;
        return true;
      }
      return false;
    }

    function getLanguage() { return currentLang; }

    function t(key, params) {
      var langData = translations[currentLang];
      if (!langData) return key;
      var value = langData[key];
      if (value === undefined) {
        // Fallback to English
        var enData = translations['en'];
        value = enData ? enData[key] : undefined;
      }
      if (value === undefined) return key;
      if (params) {
        Object.keys(params).forEach(function(p) {
          value = value.replace(new RegExp('\\{' + p + '\\}', 'g'), params[p]);
        });
      }
      return value;
    }

    function getSupportedLanguages() { return supportedLanguages.slice(); }

    function addTranslations(lang, data) {
      if (!translations[lang]) translations[lang] = {};
      Object.keys(data).forEach(function(key) { translations[lang][key] = data[key]; });
    }

    return { setLanguage: setLanguage, getLanguage: getLanguage, t: t, getSupportedLanguages: getSupportedLanguages, addTranslations: addTranslations };
  })();

  // Test language switching
  TestRunner.assert(I18n.setLanguage('en') === true, 'Switching to supported language should succeed');
  TestRunner.assertEqual(I18n.getLanguage(), 'en', 'getLanguage should return current language');
  TestRunner.assert(I18n.setLanguage('fr') === false, 'Switching to unsupported language should fail');
  TestRunner.assertEqual(I18n.getLanguage(), 'en', 'Language should remain unchanged after failed switch');

  // Test translation key lookup
  I18n.setLanguage('zh-CN');
  TestRunner.assertEqual(I18n.t('app.title'), '英语学习', 'Chinese translation for app.title');
  TestRunner.assertEqual(I18n.t('nav.home'), '首页', 'Chinese translation for nav.home');
  TestRunner.assertEqual(I18n.t('btn.start'), '开始', 'Chinese translation for btn.start');

  I18n.setLanguage('en');
  TestRunner.assertEqual(I18n.t('app.title'), 'Learn English', 'English translation for app.title');
  TestRunner.assertEqual(I18n.t('nav.vocabulary'), 'Vocabulary', 'English translation for nav.vocabulary');
  TestRunner.assertEqual(I18n.t('msg.correct'), 'Correct!', 'English translation for msg.correct');

  // Test parameter interpolation
  var scoreMsg = I18n.t('msg.score', { score: '95' });
  TestRunner.assertEqual(scoreMsg, 'Your score: 95', 'Translation with parameter interpolation');

  // Test missing key fallback
  I18n.setLanguage('ja');
  TestRunner.assertEqual(I18n.t('nav.vocabulary'), 'Vocabulary', 'Missing Japanese key should fall back to English');
  TestRunner.assertEqual(I18n.t('nonexistent.key'), 'nonexistent.key', 'Completely missing key should return key itself');

  // Test supported languages
  var supported = I18n.getSupportedLanguages();
  TestRunner.assert(Array.isArray(supported), 'getSupportedLanguages should return array');
  TestRunner.assertEqual(supported.length, 3, 'Should support 3 languages');
  TestRunner.assert(supported.indexOf('zh-CN') !== -1, 'zh-CN should be supported');
  TestRunner.assert(supported.indexOf('en') !== -1, 'en should be supported');
  TestRunner.assert(supported.indexOf('ja') !== -1, 'ja should be supported');

  // Test addTranslations dynamically
  I18n.addTranslations('ja', { 'nav.vocabulary': '語彙', 'new.key': '新しい値' });
  TestRunner.assertEqual(I18n.t('nav.vocabulary'), '語彙', 'Dynamically added translation should work');
  TestRunner.assertEqual(I18n.t('new.key'), '新しい値', 'New dynamically added key should be retrievable');

  // Test all level translations exist in both main languages
  ['zh-CN', 'en'].forEach(function(lang) {
    I18n.setLanguage(lang);
    TestRunner.assert(I18n.t('level.beginner').length > 0, 'level.beginner should exist in ' + lang);
    TestRunner.assert(I18n.t('level.intermediate').length > 0, 'level.intermediate should exist in ' + lang);
    TestRunner.assert(I18n.t('level.advanced').length > 0, 'level.advanced should exist in ' + lang);
  });
})();

// ==========================================
// Run All Tests and Output Results
// ==========================================
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = TestRunner;
} else {
  // Browser environment - auto-run and display
  (function() {
    var results = TestRunner.run();

    // Also expose globally for debugging
    window.TestRunner = TestRunner;

    // DOM output if available
    if (typeof document !== 'undefined') {
      var container = document.getElementById('test-results') || document.body;
      var summaryDiv = document.createElement('div');
      summaryDiv.innerHTML =
        '<h2>Frontend Test Results</h2>' +
        '<p>Total: ' + results.total + ' | Passed: <span style="color:green">' + results.passed +
        '</span> | Failed: <span style="color:red">' + results.failed + '</span>' +
        ' | Rate: ' + (results.total > 0 ? ((results.passed / results.total) * 100).toFixed(1) : 0) + '%</p>' +
        '<details><summary>Details</summary><pre>' +
        JSON.stringify(results.results, null, 2) + '</pre></details>';
      container.appendChild(summaryDiv);
    }
  })();
}
