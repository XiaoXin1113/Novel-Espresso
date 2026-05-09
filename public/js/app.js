document.addEventListener('DOMContentLoaded', () => {
  const novelText = document.getElementById('novelText');
  const targetWordCount = document.getElementById('targetWordCount');
  const aiModel = document.getElementById('aiModel');
  const wordCountDisplay = document.getElementById('wordCount');
  const charCountDisplay = document.getElementById('charCount');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const refineBtn = document.getElementById('refineBtn');
  const clearBtn = document.getElementById('clearBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const loadingIndicator = document.getElementById('loadingIndicator');
  const analysisResult = document.getElementById('analysisResult');
  const refineResult = document.getElementById('refineResult');
  const analysisContent = document.getElementById('analysisContent');
  const refinedText = document.getElementById('refinedText');
  const originalCount = document.getElementById('originalCount');
  const refinedCount = document.getElementById('refinedCount');
  const compressionRatio = document.getElementById('compressionRatio');

  novelText.addEventListener('input', () => {
    const text = novelText.value;
    const words = countWords(text);
    const chars = text.length;
    
    wordCountDisplay.textContent = words;
    charCountDisplay.textContent = chars;
  });

  analyzeBtn.addEventListener('click', async () => {
    const text = novelText.value.trim();
    
    if (!text) {
      alert('请先输入小说文本');
      return;
    }

    showLoading(true);
    hideResults();

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text })
      });

      const result = await response.json();

      if (result.success) {
        analysisContent.textContent = result.data;
        analysisResult.classList.remove('hidden');
      } else {
        alert('分析失败: ' + result.error);
      }
    } catch (error) {
      alert('网络错误: ' + error.message);
    } finally {
      showLoading(false);
    }
  });

  refineBtn.addEventListener('click', async () => {
    const text = novelText.value.trim();
    const target = parseInt(targetWordCount.value);
    const model = aiModel.value;

    if (!text) {
      alert('请先输入小说文本');
      return;
    }

    if (isNaN(target) || target < 1000) {
      alert('目标字数至少为1000');
      return;
    }

    showLoading(true);
    hideResults();

    try {
      const response = await fetch('/api/refine', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ text, targetWordCount: target, model })
      });

      const result = await response.json();

      if (result.success) {
        refinedText.value = result.data.refinedText;
        originalCount.textContent = result.data.originalWordCount;
        refinedCount.textContent = result.data.refinedWordCount;
        compressionRatio.textContent = result.data.compressionRatio + '%';
        refineResult.classList.remove('hidden');
      } else {
        alert('精炼失败: ' + result.error);
      }
    } catch (error) {
      alert('网络错误: ' + error.message);
    } finally {
      showLoading(false);
    }
  });

  clearBtn.addEventListener('click', () => {
    novelText.value = '';
    wordCountDisplay.textContent = '0';
    charCountDisplay.textContent = '0';
    hideResults();
  });

  downloadBtn.addEventListener('click', () => {
    const text = refinedText.value;
    
    if (!text) {
      alert('没有可下载的内容');
      return;
    }

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `novel_refined_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  });

  function countWords(text) {
    const chineseChars = (text.match(/[\u4e00-\u9fa5]/g) || []).length;
    const englishWords = text.replace(/[\u4e00-\u9fa5]/g, ' ').split(/\s+/).filter(word => word.length > 0).length;
    return chineseChars + englishWords;
  }

  function showLoading(show) {
    loadingIndicator.classList.toggle('hidden', !show);
    analyzeBtn.disabled = show;
    refineBtn.disabled = show;
    clearBtn.disabled = show;
  }

  function hideResults() {
    analysisResult.classList.add('hidden');
    refineResult.classList.add('hidden');
  }
});