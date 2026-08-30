// 清理环境变量，避免测试机残留密钥影响断言
// Clear environment variables so leftover keys cannot affect assertions
process.env.OPENAI_API_KEY = '';
process.env.GEMINI_API_KEY = '';
process.env.ANTHROPIC_API_KEY = '';
process.env.DEEPSEEK_API_KEY = '';

const aiService = require('../src/services/aiService');

describe('AIService', () => {
  // 屏蔽日志副作用，避免测试期间写入文件与控制台
  // Suppress log side effects to avoid file and console writes during tests
  beforeEach(() => {
    jest.spyOn(aiService, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('未配置任何密钥时返回空模型列表', () => {
    expect(aiService.getAvailableModels()).toEqual([]);
  });

  test('refineNovel 对未知模型抛出错误', async () => {
    await expect(aiService.refineNovel('这是一段测试文本', 5, 'unknown')).rejects.toThrow('Unsupported model');
  });

  test('refineNovel 缺少 OpenAI 密钥时抛出错误', async () => {
    await expect(aiService.refineNovel('这是一段较长的测试文本内容', 3, 'openai')).rejects.toThrow('OpenAI API key not configured');
  });

  test('analyzeText 在无可用服务时返回失败', async () => {
    const result = await aiService.analyzeText('一些文本');
    expect(result).toEqual({ success: false, error: 'All AI services are unavailable' });
  });
});
