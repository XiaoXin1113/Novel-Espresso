// AI 服务：封装多家模型提供商与迭代精炼算法
// AI service: wraps multiple model providers and the iterative refinement algorithm
const { OpenAI } = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const textService = require('./textService');

class AIService {
  constructor() {
    // 仅在配置了对应密钥时才实例化客户端
    // Instantiate clients only when the corresponding key is configured
    this.openai = config.openaiApiKey ? new OpenAI({ apiKey: config.openaiApiKey }) : null;

    this.gemini = config.geminiApiKey ? new GoogleGenerativeAI(config.geminiApiKey) : null;

    this.anthropicApiKey = config.anthropicApiKey || null;

    this.deepseek = config.deepseekApiKey ? new OpenAI({
      apiKey: config.deepseekApiKey,
      baseURL: 'https://api.deepseek.com/v1',
    }) : null;

    this.logs = [];
  }

  // 记录日志：同时写入内存、控制台与日志文件
  // Log a message to memory, console and a daily log file
  log(message, level = 'info') {
    const timestamp = new Date().toISOString();
    this.logs.push({ timestamp, level, message });

    console.log(`[${timestamp}] [${level.toUpperCase()}] ${message}`);

    const logDir = path.join(__dirname, '../../logs');
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    const logFile = path.join(logDir, `refine_${new Date().toISOString().split('T')[0]}.log`);
    fs.appendFileSync(logFile, `[${timestamp}] [${level.toUpperCase()}] ${message}\n`);
  }

  getLogs() {
    return this.logs;
  }

  // 精炼小说入口：校验输入并驱动迭代精炼
  // Refinement entry point: validate input and drive the iterative refinement
  async refineNovel(text, targetWordCount = 10000, model = 'openai') {
    if (!text || text.trim().length === 0) {
      throw new Error('No text provided');
    }
    // 目标字数必须为正整数
    // Target word count must be a positive integer
    if (!Number.isInteger(targetWordCount) || targetWordCount <= 0) {
      throw new Error('Target word count must be a positive integer');
    }

    const originalWordCount = textService.getWordCount(text);
    if (targetWordCount > originalWordCount) {
      throw new Error(`Target word count (${targetWordCount}) cannot exceed original word count (${originalWordCount})`);
    }

    this.log('=== 开始小说精炼任务 ===');
    this.log(`原文字数: ${originalWordCount.toLocaleString()}字`);
    this.log(`目标字数: ${targetWordCount.toLocaleString()}字`);
    this.log(`目标模型: ${model}`);

    const compressionRatio = ((1 - targetWordCount / originalWordCount) * 100).toFixed(1);
    this.log(`压缩比例: ${compressionRatio}%`);

    const result = await this.iterativeRefine(text, targetWordCount, model);

    this.log('=== 精炼任务完成 ===');
    this.log(`最终字数: ${result.wordCount.toLocaleString()}字`);
    this.log(`目标字数: ${targetWordCount.toLocaleString()}字`);
    this.log(`误差: ${result.error}字`);
    this.log(`迭代次数: ${result.iterations}次`);

    return {
      text: result.text,
      wordCount: result.wordCount,
      iterations: result.iterations,
      logs: this.logs,
      originalWordCount,
    };
  }

  // 迭代精炼核心算法：多轮压缩直到满足误差或达到上限
  // Core iterative refinement: repeatedly compress until within tolerance or max iterations
  async iterativeRefine(text, targetWordCount, model, maxIterations = 5, tolerance = 1000) {
    let currentText = text;
    let currentWordCount = textService.getWordCount(text);
    let iteration = 0;
    const iterationLogs = [];

    this.log('===== 开始迭代精炼 =====');
    this.log(`原始字数: ${currentWordCount.toLocaleString()}字`);
    this.log(`目标字数: ${targetWordCount.toLocaleString()}字`);
    this.log(`允许误差: ±${tolerance}字`);
    this.log(`最大迭代: ${maxIterations}次`);
    this.log(`使用模型: ${model}`);

    while (iteration < maxIterations) {
      iteration++;

      const startWordCount = currentWordCount;

      this.log(`\n--- 第 ${iteration} 次迭代开始 ---`);
      this.log(`[迭代前] 当前字数: ${startWordCount.toLocaleString()}字`);
      this.log(`[迭代前] 与目标差距: ${(startWordCount - targetWordCount > 0 ? '+' : '')}${startWordCount - targetWordCount}字`);

      const prompt = this.buildRefinePrompt(currentText, targetWordCount, iteration, iterationLogs);
      const promptAdjustment = this.getAdjustmentDescription(iteration, iterationLogs);
      this.log(`[调整策略] ${promptAdjustment}`);

      this.log(`[AI调用] 开始调用${model}模型...`);
      const startTime = Date.now();

      let refinedText;
      try {
        switch (model.toLowerCase()) {
          case 'openai':
            refinedText = await this.callOpenAI(prompt);
            break;
          case 'gemini':
            refinedText = await this.callGemini(prompt);
            break;
          case 'anthropic':
            refinedText = await this.callAnthropic(prompt);
            break;
          case 'deepseek':
            refinedText = await this.callDeepSeek(prompt);
            break;
          default:
            throw new Error('Unsupported model');
        }
      } catch (error) {
        this.log(`[错误] AI调用失败: ${error.message}`, 'error');
        throw error;
      }

      const elapsed = (Date.now() - startTime) / 1000;
      this.log(`[AI调用] 完成，耗时: ${elapsed.toFixed(2)}秒`);

      const actualWordCount = textService.getWordCount(refinedText);
      const wordChange = actualWordCount - startWordCount;
      const wordChangePercent = startWordCount > 0 ? ((wordChange / startWordCount) * 100).toFixed(1) : 'N/A';

      this.log(`[AI输出] 字数: ${actualWordCount.toLocaleString()}字`);
      this.log(`[字数变化] ${wordChange > 0 ? '增加' : '减少'} ${Math.abs(wordChange).toLocaleString()}字 (${wordChangePercent}%)`);

      const error = actualWordCount - targetWordCount;
      const absError = Math.abs(error);
      const errorPercent = ((absError / targetWordCount) * 100).toFixed(1);

      this.log(`[当前误差] ${error > 0 ? '+' : ''}${error}字 (${errorPercent}%)`);

      const iterationLog = {
        iteration,
        startTime: new Date().toISOString(),
        beforeWordCount: startWordCount,
        afterWordCount: actualWordCount,
        wordChange,
        wordChangePercent: parseFloat(wordChangePercent),
        error,
        errorPercent: parseFloat(errorPercent),
        duration: elapsed,
        adjustment: promptAdjustment,
        status: 'processing',
      };

      iterationLogs.push(iterationLog);

      if (absError <= tolerance) {
        iterationLog.status = 'success';
        this.log(`[结果] 误差 ${absError}字 ≤ ${tolerance}字，符合要求`);
        this.log(`[结果] 迭代完成，共迭代 ${iteration} 次`);
        this.log('===== 迭代精炼结束 =====');

        return { text: refinedText, wordCount: actualWordCount, error, iterations: iteration, logs: iterationLogs };
      }

      if (iteration >= maxIterations) {
        iterationLog.status = 'max_iterations';
        this.log(`[结果] 达到最大迭代次数(${maxIterations}次)`);
        this.log(`[结果] 最终误差: ${absError}字`);
        this.log('===== 迭代精炼结束 =====');

        return { text: refinedText, wordCount: actualWordCount, error, iterations: iteration, logs: iterationLogs };
      }

      iterationLog.status = 'continuing';

      currentText = refinedText;
      currentWordCount = actualWordCount;

      const nextAction = error > 0 ? '继续删减' : '继续扩充';
      const nextActionDetail = error > 0
        ? `需要减少 ${error}字，下次迭代将更严格地精简内容`
        : `需要增加 ${absError}字，下次迭代将适当增加细节`;

      this.log(`[下一步] ${nextAction}`);
      this.log(`[下一步] ${nextActionDetail}`);
    }

    // 理论上循环内总会返回，此兜底仅为类型安全
    // The loop always returns above; this fallback exists only for safety
    return {
      text: currentText,
      wordCount: currentWordCount,
      error: currentWordCount - targetWordCount,
      iterations: iteration,
      logs: iterationLogs,
    };
  }

  // 根据上一轮结果描述本轮调整策略
  // Describe this round's adjustment strategy based on the previous round
  getAdjustmentDescription(iteration, previousLogs) {
    if (iteration === 1) {
      return '首次迭代：初步精炼，提取核心内容';
    }
    if (!previousLogs || previousLogs.length === 0) {
      return '正常精炼';
    }
    const lastLog = previousLogs[previousLogs.length - 1];
    // 上轮字数变化量（正=增加，负=减少）
    // Word change of the last round (positive = increased, negative = decreased)
    const change = lastLog.afterWordCount - lastLog.beforeWordCount;
    if (change > 0) {
      return `上轮增加 ${change}字，本次将加强精简力度`;
    }
    if (change < 0) {
      return `上轮减少 ${Math.abs(change)}字，本次将调整精简程度`;
    }
    return '保持当前精炼策略';
  }

  // 构建精炼提示词：首次迭代用严格压缩，后续按误差动态调整
  // Build the refinement prompt: strict compression first, then adjust by error
  buildRefinePrompt(text, targetWordCount, iteration, previousLogs) {
    // 第一次迭代：使用严格的压缩提示
    // First iteration: use a strict compression prompt
    if (iteration === 1) {
      return `你是无情的小说压缩AI。你唯一的工作是将文本压缩到正好 ${targetWordCount} 个字。

关键规则：
1. 输出必须正好是 ${targetWordCount} 个字（允许5%误差）
2. 输出前必须先数清楚字数
3. 如果超过 ${targetWordCount} 字，你就是失败的
4. 删除任何非必要的内容
5. 只保留：主线情节、主要人物、一个核心冲突、结局
6. 删除所有：详细描写、情感描写、对话细节（除非关键）

原文（${targetWordCount}字目标）：
${text}

请输出压缩后的文本。`;
    }

    // 后续迭代：根据上次结果进行调整
    // Subsequent iterations: adjust based on the previous result
    const lastLog = previousLogs[previousLogs.length - 1];
    const error = lastLog.afterWordCount - targetWordCount;
    const excess = Math.abs(error);
    const percentOver = ((excess / targetWordCount) * 100).toFixed(1);

    // 上次输出过多，需要删减
    // Previous output was too long, needs trimming
    if (error > 0) {
      return `紧急：上一次输出 ${lastLog.afterWordCount} 字，超出目标 ${targetWordCount} 字 ${excess} 字（${percentOver}%）。

你必须再减少 ${excess} 字。

严格限制：
- 主线情节：最多使用目标字数的60%
- 只保留1-2个主要人物
- 每个场景最多3-5句话
- 删除所有冗余描述
- 输出必须小于等于 ${targetWordCount} 字

你的文本（${lastLog.afterWordCount}字）：
${text}`;
    }

    // 上次输出过少，需要扩充
    // Previous output was too short, needs expansion
    return `紧急：上一次输出 ${lastLog.afterWordCount} 字，少于目标 ${targetWordCount} 字 ${excess} 字。

你必须再增加 ${excess} 字。

增加更多关键场景的细节，使输出接近 ${targetWordCount} 字。

你的文本（${lastLog.afterWordCount}字）：
${text}`;
  }

  async callOpenAI(prompt) {
    if (!this.openai) {
      throw new Error('OpenAI API key not configured');
    }
    const response = await this.openai.chat.completions.create({
      model: config.openaiModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 40000,
    });
    return response.choices[0].message.content.trim();
  }

  async callGemini(prompt) {
    if (!this.gemini) {
      throw new Error('Gemini API key not configured');
    }
    const model = this.gemini.getGenerativeModel({ model: config.geminiModel });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text().trim();
  }

  async callAnthropic(prompt) {
    if (!this.anthropicApiKey) {
      throw new Error('Anthropic API key not configured');
    }
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: config.anthropicModel,
        max_tokens: 40000,
        messages: [{ role: 'user', content: prompt }],
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.anthropicApiKey,
          'anthropic-version': '2023-06-01',
        },
      },
    );
    return response.data.content[0].text.trim();
  }

  async callDeepSeek(prompt) {
    if (!this.deepseek) {
      throw new Error('DeepSeek API key not configured');
    }
    const response = await this.deepseek.chat.completions.create({
      model: config.deepseekModel,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
      max_tokens: 15000,
    });
    return response.choices[0].message.content.trim();
  }

  // 分析文本：依次尝试各提供商，返回统一结构
  // Analyze text: try each provider in order, return a consistent structure
  async analyzeText(text) {
    const prompt = `请分析以下文本，并输出：
1. 字数
2. 主要主题
3. 关键人物
4. 情节摘要（3-5句话）

文本：
${text.substring(0, 5000)}${text.length > 5000 ? '...' : ''}`;

    // 按顺序尝试各提供商，失败则尝试下一个
    // Try each provider in order, moving to the next on failure
    const providers = [
      () => this.callOpenAI(prompt),
      () => this.callGemini(prompt),
      () => this.callAnthropic(prompt),
      () => this.callDeepSeek(prompt),
    ];

    for (const call of providers) {
      try {
        const data = await call();
        return { success: true, data };
      } catch {
        // 单个提供商失败则继续尝试下一个
        // Continue to the next provider when this one fails
        continue;
      }
    }

    return { success: false, error: 'All AI services are unavailable' };
  }

  getAvailableModels() {
    const models = [];
    if (this.openai) models.push('openai');
    if (this.gemini) models.push('gemini');
    if (this.anthropicApiKey) models.push('anthropic');
    if (this.deepseek) models.push('deepseek');
    return models;
  }
}

module.exports = new AIService();
