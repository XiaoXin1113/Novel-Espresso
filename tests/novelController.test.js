// 模拟外部服务，隔离网络与文件系统副作用
// Mock external services to isolate network and filesystem side effects
jest.mock('../src/services/aiService', () => ({
  refineNovel: jest.fn(),
  analyzeText: jest.fn(),
  getAvailableModels: jest.fn(),
}));
jest.mock('../src/services/fileService', () => ({
  saveRefinedNovel: jest.fn(),
}));

const novelController = require('../src/controllers/novelController');
const aiService = require('../src/services/aiService');
const fileService = require('../src/services/fileService');

// 构造最小 res 模拟对象
// Build a minimal res mock object
function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe('NovelController', () => {
  afterEach(() => jest.clearAllMocks());

  test('refineNovel 对空文本返回 400 错误', async () => {
    const res = mockRes();
    const next = jest.fn();
    await novelController.refineNovel({ body: { text: '   ' } }, res, next);
    expect(next).toHaveBeenCalled();
    expect(next.mock.calls[0][0].statusCode).toBe(400);
    expect(res.json).not.toHaveBeenCalled();
  });

  test('refineNovel 对非法目标字数返回 400 错误', async () => {
    const res = mockRes();
    const next = jest.fn();
    await novelController.refineNovel({ body: { text: '一些文本内容', targetWordCount: -5 } }, res, next);
    expect(next).toHaveBeenCalled();
    expect(next.mock.calls[0][0].statusCode).toBe(400);
  });

  test('analyzeNovel 在 AI 不可用时返回 502 错误', async () => {
    aiService.analyzeText.mockResolvedValue({ success: false, error: 'All AI services are unavailable' });
    const res = mockRes();
    const next = jest.fn();
    await novelController.analyzeNovel({ body: { text: '你好世界' } }, res, next);
    expect(next).toHaveBeenCalled();
    expect(next.mock.calls[0][0].statusCode).toBe(502);
    expect(next.mock.calls[0][0].message).toBe('All AI services are unavailable');
  });

  test('countWords 返回字数与字符数', async () => {
    const res = mockRes();
    await novelController.countWords({ body: { text: '你好 world' } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { wordCount: 3, charCount: 8 },
    });
  });

  test('refineNovel 成功时返回精炼结果', async () => {
    aiService.refineNovel.mockResolvedValue({
      text: '精炼后的文本',
      wordCount: 50,
      originalWordCount: 200,
      iterations: 2,
      error: 0,
      logs: [],
    });
    fileService.saveRefinedNovel.mockResolvedValue({ success: true });
    const res = mockRes();
    const next = jest.fn();
    const text = '这是'.repeat(100);
    await novelController.refineNovel({ body: { text, targetWordCount: 50, model: 'openai' } }, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalled();
    const payload = res.json.mock.calls[0][0];
    expect(payload.success).toBe(true);
    expect(payload.data.refinedText).toBe('精炼后的文本');
    expect(payload.data.compressionRatio).toBe('75.00');
  });
});
