const fs = require('fs');
const path = require('path');

class FileService {
  async readFile(filePath) {
    try {
      const absolutePath = path.resolve(filePath);
      const content = await fs.promises.readFile(absolutePath, 'utf-8');
      return { success: true, content };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async writeFile(filePath, content) {
    try {
      const absolutePath = path.resolve(filePath);
      const directory = path.dirname(absolutePath);
      
      if (!fs.existsSync(directory)) {
        await fs.promises.mkdir(directory, { recursive: true });
      }
      
      await fs.promises.writeFile(absolutePath, content, 'utf-8');
      return { success: true, filePath: absolutePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async saveRefinedNovel(content, originalFileName = 'novel') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${originalFileName}_refined_${timestamp}.txt`;
    const filePath = path.join('output', fileName);
    
    return await this.writeFile(filePath, content);
  }

  getWordCount(text) {
    if (!text) return 0;
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = text.replace(/[\u4e00-\u9fa5]/g, ' ').split(/\s+/).filter(word => word.length > 0).length;
    return chineseChars + englishWords;
  }

  getCharacterCount(text) {
    if (!text) return 0;
    return text.length;
  }

  truncateText(text, maxLength = 1000) {
    if (!text || text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }
}

module.exports = new FileService();