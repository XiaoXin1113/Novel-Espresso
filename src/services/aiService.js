const { OpenAI } = require('openai');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

class AIService {
  constructor() {
    this.openai = process.env.OPENAI_API_KEY ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY
    }) : null;
    
    this.gemini = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(
      process.env.GEMINI_API_KEY
    ) : null;
    
    this.anthropicApiKey = process.env.ANTHROPIC_API_KEY || null;
  }

  async refineNovel(text, targetWordCount = 10000, model = 'openai') {
    if (!text || text.trim().length === 0) {
      throw new Error('No text provided');
    }

    const prompt = `
      You are a professional novel editor. Your task is to refine and summarize the following novel while preserving the core plot, characters, and emotional impact.
      
      Original Text:
      ${text}
      
      Requirements:
      1. Reduce the text to approximately ${targetWordCount} words
      2. Keep all key plot points and character developments
      3. Maintain the original tone and style
      4. Ensure the story flows naturally
      5. Remove redundant descriptions and subplots that don't affect the main story
      
      Please provide only the refined novel text without any additional explanations.
    `.trim();

    switch (model.toLowerCase()) {
      case 'openai':
        return await this.callOpenAI(prompt);
      case 'gemini':
        return await this.callGemini(prompt);
      case 'anthropic':
        return await this.callAnthropic(prompt);
      default:
        throw new Error('Unsupported model');
    }
  }

  async callOpenAI(prompt) {
    if (!this.openai) {
      throw new Error('OpenAI API key not configured');
    }

    const response = await this.openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 15000
    });

    return response.choices[0].message.content.trim();
  }

  async callGemini(prompt) {
    if (!this.gemini) {
      throw new Error('Gemini API key not configured');
    }

    const model = this.gemini.getGenerativeModel({ model: 'gemini-1.5-flash' });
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
        model: 'claude-3-sonnet-20240229',
        max_tokens: 15000,
        messages: [{ role: 'user', content: prompt }]
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.anthropicApiKey,
          'anthropic-version': '2023-06-01'
        }
      }
    );

    return response.data.content[0].text.trim();
  }

  async analyzeText(text) {
    const prompt = `
      Analyze the following text and provide:
      1. Word count
      2. Main themes
      3. Key characters
      4. Plot summary (3-5 sentences)
      
      Text:
      ${text.substring(0, 5000)}${text.length > 5000 ? '...' : ''}
    `.trim();

    try {
      const response = await this.callOpenAI(prompt);
      return { success: true, data: response };
    } catch {
      try {
        const response = await this.callGemini(prompt);
        return { success: true, data: response };
      } catch {
        return { success: false, error: 'All AI services are unavailable' };
      }
    }
  }

  getAvailableModels() {
    const models = [];
    if (this.openai) models.push('openai');
    if (this.gemini) models.push('gemini');
    if (this.anthropicApiKey) models.push('anthropic');
    return models;
  }
}

module.exports = new AIService();