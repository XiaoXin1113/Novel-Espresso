// 小说控制器：处理精炼、分析、模型列表与字数统计请求
// Novel controller: handles refine, analyze, model list and word count requests
const aiService = require('../services/aiService');
const fileService = require('../services/fileService');
const textService = require('../services/textService');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

class NovelController {
  // 精炼小说：校验输入后调用迭代精炼，并保存结果
  // Refine novel: validate input, run iterative refinement and save the result
  refineNovel = asyncHandler(async (req, res) => {
    const { text, targetWordCount = 10000, model = 'openai' } = req.body;

    if (!text || text.trim().length === 0) {
      throw new AppError(400, 'No text provided');
    }

    const target = Number(targetWordCount);
    if (!Number.isInteger(target) || target <= 0) {
      throw new AppError(400, 'targetWordCount must be a positive integer');
    }

    const originalWordCount = textService.getWordCount(text);
    if (originalWordCount <= target) {
      throw new AppError(400, `Original text (${originalWordCount} words) is already shorter than target (${target} words)`);
    }

    const result = await aiService.refineNovel(text, target, model);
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
        logs: result.logs,
      },
    });
  });

  // 分析小说：调用 AI 分析并返回结构化结果
  // Analyze novel: call AI analysis and return a structured result
  analyzeNovel = asyncHandler(async (req, res) => {
    const { text } = req.body;

    if (!text || text.trim().length === 0) {
      throw new AppError(400, 'No text provided');
    }

    const analysis = await aiService.analyzeText(text);
    if (!analysis.success) {
      throw new AppError(502, analysis.error || 'Analysis failed');
    }

    const wordCount = textService.getWordCount(text);

    res.json({
      success: true,
      data: {
        analysis: analysis.data,
        wordCount,
      },
    });
  });

  // 返回当前已配置可用的模型列表
  // Return the list of models currently configured and available
  getAvailableModels = asyncHandler(async (req, res) => {
    res.json({ success: true, data: aiService.getAvailableModels() });
  });

  // 统计字数与字符数
  // Count words and characters
  countWords = asyncHandler(async (req, res) => {
    const { text = '' } = req.body;
    res.json({
      success: true,
      data: {
        wordCount: textService.getWordCount(text),
        charCount: textService.getCharacterCount(text),
      },
    });
  });
}

module.exports = new NovelController();
