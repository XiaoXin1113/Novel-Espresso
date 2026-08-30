// 文件读写服务：负责精炼结果的落盘保存
// File I/O service: persists refined results to disk
const fs = require('fs');
const path = require('path');

class FileService {
  // 写入文件，自动创建父目录，失败时返回错误对象而不抛出
  // Write a file creating parent directories as needed, return an error object instead of throwing
  async writeFile(filePath, content) {
    try {
      const absolutePath = path.resolve(filePath);
      const directory = path.dirname(absolutePath);
      // 目录不存在时递归创建
      // Create directories recursively when missing
      if (!fs.existsSync(directory)) {
        await fs.promises.mkdir(directory, { recursive: true });
      }
      await fs.promises.writeFile(absolutePath, content, 'utf-8');
      return { success: true, filePath: absolutePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // 保存精炼后的小说，按时间戳生成文件名
  // Save refined novel with a timestamped file name
  async saveRefinedNovel(content, originalFileName = 'novel') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${originalFileName}_refined_${timestamp}.txt`;
    return await this.writeFile(path.join('output', fileName), content);
  }
}

module.exports = new FileService();
