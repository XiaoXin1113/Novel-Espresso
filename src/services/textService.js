// 文本统计服务：统一字数与字符数统计逻辑
// Text statistics service: single source of truth for word and character counting
class TextService {
  // 统计字数：中文按单字计，英文与数字按连续串计
  // Count words: each CJK character counts, each latin/digit run counts as one word
  getWordCount(text) {
    if (!text) return 0;
    // 统计中日韩统一表意文字数量
    // Count CJK unified ideographs
    const cjkChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    // 统计英文字母与数字的连续串数量
    // Count consecutive latin/digit runs
    const latinRuns = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return cjkChars + latinRuns;
  }

  // 统计字符总数（含标点与空白）
  // Count total characters including punctuation and whitespace
  getCharacterCount(text) {
    if (!text) return 0;
    return text.length;
  }

  // 截断文本到指定长度
  // Truncate text to a maximum length
  truncateText(text, maxLength = 1000) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }
}

module.exports = new TextService();
