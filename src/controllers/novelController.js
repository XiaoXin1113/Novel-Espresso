const aiService = require('../services/aiService');
const fileService = require('../services/fileService');

class NovelController {
  async refineNovel(req, res) {
    try {
      const { text, targetWordCount = 10000, model = 'openai' } = req.body;
      
      if (!text || text.trim().length === 0) {
        return res.status(400).json({ success: false, error: 'No text provided' });
      }

      const originalWordCount = fileService.getWordCount(text);
      
      if (originalWordCount <= targetWordCount) {
        return res.status(400).json({ 
          success: false, 
          error: `Original text (${originalWordCount} words) is already shorter than target (${targetWordCount} words)` 
        });
      }

      const result = await aiService.refineNovel(text, targetWordCount, model);
      const refinedText = result.text;
      const refinedWordCount = result.wordCount;
      
      const saveResult = await fileService.saveRefinedNovel(refinedText);

      res.json({
        success: true,
        data: {
          refinedText,
          originalWordCount: result.originalWordCount,
          refinedWordCount,
          compressionRatio: ((result.originalWordCount - refinedWordCount) / result.originalWordCount * 100).toFixed(2),
          saved: saveResult.success,
          iterations: result.iterations,
          error: result.error,
          logs: result.logs
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async analyzeNovel(req, res) {
    try {
      const { text } = req.body;
      
      if (!text || text.trim().length === 0) {
        return res.status(400).json({ success: false, error: 'No text provided' });
      }

      const analysis = await aiService.analyzeText(text);
      const wordCount = fileService.getWordCount(text);

      res.json({
        success: true,
        data: {
          ...analysis.data,
          wordCount
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async getAvailableModels(req, res) {
    try {
      const models = aiService.getAvailableModels();
      res.json({ success: true, data: models });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }

  async countWords(req, res) {
    try {
      const { text } = req.body;
      const wordCount = fileService.getWordCount(text);
      const charCount = fileService.getCharacterCount(text);
      
      res.json({
        success: true,
        data: {
          wordCount,
          charCount
        }
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
}

module.exports = new NovelController();
