/**
 * Unit tests for utils/escape-like.js（审计 🟡-3 防回归）。
 *
 * escapeLike 转义 LIKE 模式通配符 \ % _，配合 SQL 端 ESCAPE '\\'（单反斜杠转义符）
 * 使用——组合行为已对本机 MySQL 实测（'a%b' 输入命中字面 'a%b' 而非通配匹配）。
 */

var escapeLike = require('../utils/escape-like').escapeLike;

describe('escapeLike', function () {
  it('普通词原样返回（无转义副作用）', function () {
    expect(escapeLike('apple')).toBe('apple');
    expect(escapeLike('你好 world-2026')).toBe('你好 world-2026');
  });

  it('转义百分号 %', function () {
    expect(escapeLike('50%')).toBe('50\\%');
    expect(escapeLike('%')).toBe('\\%');
  });

  it('转义下划线 _', function () {
    expect(escapeLike('a_b')).toBe('a\\_b');
    expect(escapeLike('__')).toBe('\\_\\_');
  });

  it('转义反斜杠 \\（自身先转义，防逃逸成转义符）', function () {
    expect(escapeLike('a\\b')).toBe('a\\\\b');
    expect(escapeLike('\\%')).toBe('\\\\\\%'); // \ + % 各自转义
  });

  it('混合通配符全部转义', function () {
    expect(escapeLike('100%_off\\x')).toBe('100\\%\\_off\\\\x');
  });

  it('非字符串输入先 String 化再转义（数字等）', function () {
    expect(escapeLike(123)).toBe('123');
  });

  it('与 %...% 包裹的组合形态（业务侧实际用法）', function () {
    expect('%' + escapeLike('a%b') + '%').toBe('%a\\%b%');
    expect(escapeLike('app') + '%').toBe('app%'); // 前缀匹配形态
  });
});
