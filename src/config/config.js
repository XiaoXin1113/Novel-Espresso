// 集中管理环境变量配置，避免在各模块中散落读取 process.env
// Centralize environment configuration to avoid scattered process.env reads across modules
require('dotenv').config();

module.exports = {
  // 服务监听端口
  // Server listening port
  port: process.env.PORT || 3000,
  // OpenAI 配置
  // OpenAI configuration
  openaiApiKey: process.env.OPENAI_API_KEY || null,
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  // Google Gemini 配置
  // Google Gemini configuration
  geminiApiKey: process.env.GEMINI_API_KEY || null,
  geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
  // Anthropic Claude 配置
  // Anthropic Claude configuration
  anthropicApiKey: process.env.ANTHROPIC_API_KEY || null,
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-3-sonnet-20240229',
  // DeepSeek 配置
  // DeepSeek configuration
  deepseekApiKey: process.env.DEEPSEEK_API_KEY || null,
  deepseekModel: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
};
