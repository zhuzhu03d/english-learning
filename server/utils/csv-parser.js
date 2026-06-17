/**
 * CSV Parser & Generator Utility
 * Handles CSV import/export for vocabulary lists, study data, etc.
 */

var CsvParser = {

  /**
   * Parse CSV string into array of objects.
   * @param {string} csvString - Raw CSV content
   * @param {Object} options - Parsing options
   * @returns {{ headers: string[], rows: Object[], errors: string[] }}
   */
  parse: function(csvString, options) {
    options = options || {};
    var delimiter = options.delimiter || ',';
    var hasHeader = options.hasHeader !== false; // Default: assume header row

    var lines = csvString.split(/\r?\n/).filter(function(line) { return line.trim().length > 0; });
    if (lines.length === 0) {
      return { headers: [], rows: [], errors: ['Empty CSV file'] };
    }

    var errors = [];
    var headers = [];
    var rows = [];
    var startRow = hasHeader ? 1 : 0;

    // Parse header row
    if (hasHeader) {
      headers = this._parseLine(lines[0], delimiter);
      headers = headers.map(function(h) { return h.trim(); });
    } else {
      // Auto-generate headers: col1, col2, ...
      var colCount = this._parseLine(lines[0], delimiter).length;
      for (var h = 0; h < colCount; h++) {
        headers.push('column_' + (h + 1));
      }
    }

    // Parse data rows
    for (var i = startRow; i < lines.length; i++) {
      var values = this._parseLine(lines[i], delimiter);
      var row = {};

      for (var j = 0; j < headers.length; j++) {
        var val = j < values.length ? values[j].trim() : '';
        row[headers[j]] = val;
      }

      // Validate row length
      if (values.length !== headers.length && values.length > 0) {
        errors.push('Row ' + (i + 1) + ': column count mismatch (got ' + values.length + ', expected ' + headers.length + ')');
      }

      rows.push(row);
    }

    return { headers: headers, rows: rows, errors: errors, rowCount: rows.length };
  },

  /**
   * Convert array of objects to CSV string.
   * @param {Array<Object>} data - Data to export
   * @param {Array<string>} columns - Column names/order
   * @returns {string} CSV formatted string
   */
  generate: function(data, columns) {
    if (!data || data.length === 0) return '';

    cols = columns || (data.length > 0 ? Object.keys(data[0]) : []);

    var lines = [];

    // Header row
    lines.push(cols.join(','));

    // Data rows
    for (var i = 0; i < data.length; i++) {
      var vals = [];
      for (var j = 0; j < cols.length; j++) {
        var val = data[i][cols[j]];
        if (val === undefined || val === null) {
          vals.push('');
        } else if (typeof val === 'object') {
          vals.push('"' + JSON.stringify(val).replace(/"/g, '""') + '"');
        } else if (String(val).indexOf(',') !== -1 || String(val).indexOf('"') !== -1 || String(val).indexOf('\n') !== -1) {
          vals.push('"' + String(val).replace(/"/g, '""') + '"');
        } else {
          vals.push(String(val));
        }
      }
      lines.push(vals.join(','));
    }

    return lines.join('\n') + '\n';
  },

  /**
   * Export vocabulary list to CSV format.
   */
  exportVocabularyList: function(vocabularyList) {
    if (!vocabularyList || vocabularyList.length === 0) return '';

    var columns = ['word', 'phonetic', 'part_of_speech', 'definition', 'translation', 'level', 'category', 'example_sentence'];
    return this.generate(vocabularyList, columns);
  },

  /**
   * Export study statistics to CSV format.
   */
  exportStudyStats: function(statsData) {
    if (!statsData || statsData.length === 0) return '';

    var columns = ['date', 'exercises_completed', 'correct_count', 'accuracy_percent', 'time_spent_min', 'xp_earned', 'words_reviewed'];
    return this.generate(statsData, columns);
  },

  /**
   * Parse vocabulary import CSV into structured data.
   * Expects columns: word, definition, translation[, part_of_speech, level, category]
   */
  parseVocabularyImport: function(csvContent) {
    var parsed = this.parse(csvContent, { hasHeader: true });
    var validWords = [];
    var invalidRows = [];

    for (var i = 0; i < parsed.rows.length; i++) {
      var row = parsed.rows[i];

      // Validate required fields
      if (!row.word || row.word.length === 0) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Missing word', data: row });
        continue;
      }
      if (!row.definition || row.definition.length === 0) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Missing definition', data: row });
        continue;
      }

      // Clean up and validate
      var word = {
        word: row.word.trim(),
        definition: (row.definition || '').trim(),
        translation: (row.translation || '').trim(),
        partOfSpeech: (row.part_of_speech || row.partOfSpeech || '').trim() || 'noun',
        level: (row.level || '').trim().toUpperCase() || 'A2',
        category: (row.category || '').trim() || 'general'
      };

      // Validate word format
      if (!/^[a-zA-Z\s\-']+$/.test(word.word)) {
        invalidRows.push({ rowIndex: i + 1, reason: 'Invalid word characters', data: row });
        continue;
      }

      validWords.push(word);
    }

    return {
      success: invalidRows.length === 0,
      validWords: validWords,
      invalidRows: invalidRows,
      totalParsed: parsed.rowCount,
      validCount: validWords.length,
      invalidCount: invalidRows.length
    };
  },

  /**
   * Validate CSV structure before processing.
   */
  validateStructure: function(csvContent, requiredColumns) {
    var firstLine = csvContent.split(/\r?\n/)[0];
    if (!firstLine) return { valid: false, error: 'Empty file' };

    var headers = this._parseLine(firstLine, ',').map(function(h) { return h.trim().toLowerCase(); });
    var missing = [];

    for (var i = 0; i < requiredColumns.length; i++) {
      if (headers.indexOf(requiredColumns[i].toLowerCase()) === -1) {
        missing.push(requiredColumns[i]);
      }
    }

    return {
      valid: missing.length === 0,
      headers: headers,
      missingColumns: missing,
      columnCount: headers.length
    };
  },

  // ---- Private helpers ----

  _parseLine: function(line, delimiter) {
    var result = [];
    var current = '';
    var inQuotes = false;

    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"' && !inQuotes) { inQuotes = true; continue; }
      if (ch === '"' && inQuotes) { inQuotes = false; continue; }
      if (ch === delimiter && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  }
};

module.exports = CsvParser;
