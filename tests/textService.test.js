// 文本统计服务的单元测试
// Unit tests for the text statistics service
const textService = require('../src/services/textService');

describe('TextService', () => {
  test('中文按单字计数', () => {
    expect(textService.getWordCount('你好世界')).toBe(4);
  });

  test('英文按单词计数', () => {
    expect(textService.getWordCount('hello world foo')).toBe(3);
  });

  test('中英混合计数', () => {
    expect(textService.getWordCount('你好 world')).toBe(3);
  });

  test('数字按连续串计数', () => {
    expect(textService.getWordCount('版本 1.2 更新')).toBe(6);
  });

  test('空文本返回 0', () => {
    expect(textService.getWordCount('')).toBe(0);
    expect(textService.getWordCount(null)).toBe(0);
  });

  test('统计字符数含标点', () => {
    expect(textService.getCharacterCount('a b!')).toBe(4);
  });

  test('截断超长文本', () => {
    expect(textService.truncateText('1234567890', 5)).toBe('12345...');
  });

  test('不截断短文本', () => {
    expect(textService.truncateText('abc', 5)).toBe('abc');
  });
});
