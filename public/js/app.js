document.addEventListener('DOMContentLoaded', () => {
  const novelText = document.getElementById('novelText');
  const targetWordCount = document.getElementById('targetWordCount');
  const targetSlider = document.getElementById('targetSlider');
  const aiModel = document.getElementById('aiModel');
  const wordCountDisplay = document.getElementById('wordCount');
  const charCountDisplay = document.getElementById('charCount');
  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const analyzeBtn = document.getElementById('analyzeBtn');
  const refineBtn = document.getElementById('refineBtn');
  const clearBtn = document.getElementById('clearBtn');
  const copyBtn = document.getElementById('copyBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const loadingIndicator = document.getElementById('loadingIndicator');
  const loadingFill = document.getElementById('loadingFill');
  const loadingPercent = document.getElementById('loadingPercent');
  const analysisResult = document.getElementById('analysisResult');
  const refineResult = document.getElementById('refineResult');
  const analysisContent = document.getElementById('analysisContent');
  const refinedText = document.getElementById('refinedText');
  const originalCount = document.getElementById('originalCount');
  const refinedCount = document.getElementById('refinedCount');
  const compressionRatio = document.getElementById('compressionRatio');
  const closeAnalysis = document.getElementById('closeAnalysis');
  const closeRefine = document.getElementById('closeRefine');
  const modelInfo = document.getElementById('modelInfo');
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toastMessage');
  const toastIcon = document.getElementById('toastIcon');
  const historyList = document.getElementById('historyList');
  const historyCount = document.getElementById('historyCount');

  // 模型说明文案，用于下拉框切换时展示
  // Model descriptions shown when the dropdown selection changes
  const modelDescriptions = {
    openai: 'GPT-4o-mini - 高效快速，适合日常精炼',
    gemini: 'Google Gemini - 创意丰富，多模态能力强',
    anthropic: 'Anthropic Claude - 长文本处理能力出色',
    deepseek: 'DeepSeek - 中文理解优秀，性价比高'
  };

  let loadingInterval;

  novelText.addEventListener('input', () => {
    const text = novelText.value;
    const words = countWords(text);
    const chars = text.length;
    
    wordCountDisplay.textContent = formatNumber(words);
    charCountDisplay.textContent = formatNumber(chars);
    
    const maxWords = 100000;
    const progress = Math.min((words / maxWords) * 100, 100);
    progressFill.style.width = progress + '%';
    progressText.textContent = Math.round(progress) + '%';
  });

  targetSlider.addEventListener('input', () => {
    targetWordCount.value = targetSlider.value;
    updatePresetButtons(targetSlider.value);
  });

  targetWordCount.addEventListener('input', () => {
    targetSlider.value = targetWordCount.value;
    updatePresetButtons(targetWordCount.value);
  });

  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const value = parseInt(btn.dataset.value);
      targetWordCount.value = value;
      targetSlider.value = value;
      updatePresetButtons(value.toString());
    });
  });

  aiModel.addEventListener('change', () => {
    const selected = aiModel.value;
    const desc = modelDescriptions[selected];
    modelInfo.innerHTML = `<span>${desc}</span>`;
  });

  uploadArea.addEventListener('click', () => {
    fileInput.click();
  });

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('dragover');
  });

  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'text/plain') {
      readFile(files[0]);
    } else {
      showToast('请上传txt文件', 'error');
    }
  });

  fileInput.addEventListener('change', (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      readFile(files[0]);
    }
  });

  analyzeBtn.addEventListener('click', async () => {
    const text = novelText.value.trim();
    
    if (!text) {
      showToast('请先输入小说文本', 'error');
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
        analysisContent.textContent = result.data.analysis;
        analysisResult.classList.remove('hidden');
        showToast('文本分析完成', 'success');
      } else {
        showToast('分析失败: ' + result.error, 'error');
      }
    } catch (error) {
      showToast('网络错误: ' + error.message, 'error');
    } finally {
      showLoading(false);
    }
  });

  refineBtn.addEventListener('click', async () => {
    const text = novelText.value.trim();
    const target = parseInt(targetWordCount.value);
    const model = aiModel.value;

    if (!text) {
      showToast('请先输入小说文本', 'error');
      return;
    }

    if (text.length < 1000) {
      showToast('文本至少需要1000字', 'error');
      return;
    }

    if (isNaN(target) || target < 1000) {
      showToast('目标字数至少为1000', 'error');
      return;
    }

    showLoading(true);
    hideResults();

    let progress = 0;
    loadingInterval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 90) progress = 90;
      loadingFill.style.width = progress + '%';
      loadingPercent.textContent = Math.round(progress) + '%';
    }, 500);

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
        originalCount.textContent = formatNumber(result.data.originalWordCount);
        refinedCount.textContent = formatNumber(result.data.refinedWordCount);
        compressionRatio.textContent = result.data.compressionRatio + '%';
        refineResult.classList.remove('hidden');
        
        saveToHistory({
          originalWordCount: result.data.originalWordCount,
          refinedWordCount: result.data.refinedWordCount,
          compressionRatio: result.data.compressionRatio,
          timestamp: new Date().toISOString()
        });
        
        showToast('精炼完成', 'success');
      } else {
        showToast('精炼失败: ' + result.error, 'error');
      }
    } catch (error) {
      showToast('网络错误: ' + error.message, 'error');
    } finally {
      clearInterval(loadingInterval);
      loadingFill.style.width = '100%';
      loadingPercent.textContent = '100%';
      setTimeout(() => {
        showLoading(false);
      }, 300);
    }
  });

  clearBtn.addEventListener('click', () => {
    novelText.value = '';
    wordCountDisplay.textContent = '0';
    charCountDisplay.textContent = '0';
    progressFill.style.width = '0%';
    progressText.textContent = '0%';
    hideResults();
    showToast('已清空', 'success');
  });

  copyBtn.addEventListener('click', async () => {
    const text = refinedText.value;
    
    if (!text) {
      showToast('没有可复制的内容', 'error');
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      showToast('已复制到剪贴板', 'success');
    } catch (error) {
      showToast('复制失败', 'error');
    }
  });

  downloadBtn.addEventListener('click', () => {
    const text = refinedText.value;
    
    if (!text) {
      showToast('没有可下载的内容', 'error');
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
    showToast('下载成功', 'success');
  });

  closeAnalysis.addEventListener('click', () => {
    analysisResult.classList.add('hidden');
  });

  closeRefine.addEventListener('click', () => {
    refineResult.classList.add('hidden');
  });

  // 统计字数：中文按单字计，英文与数字按连续串计，与后端 textService 保持一致
  // Count words: CJK per character, latin/digit runs as one word, matching the backend textService
  function countWords(text) {
    const cjkChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    const latinRuns = (text.replace(/[\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+/g) || []).length;
    return cjkChars + latinRuns;
  }

  function formatNumber(num) {
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + '万';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  function updatePresetButtons(activeValue) {
    document.querySelectorAll('.preset-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.value === activeValue);
    });
  }

  function readFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      novelText.value = e.target.result;
      novelText.dispatchEvent(new Event('input'));
      showToast('文件导入成功', 'success');
    };
    reader.onerror = () => {
      showToast('文件读取失败', 'error');
    };
    reader.readAsText(file, 'utf-8');
  }

  function showLoading(show) {
    loadingIndicator.classList.toggle('hidden', !show);
    analyzeBtn.disabled = show;
    refineBtn.disabled = show;
    clearBtn.disabled = show;
    novelText.disabled = show;
  }

  function hideResults() {
    analysisResult.classList.add('hidden');
    refineResult.classList.add('hidden');
  }

  function showToast(message, type = 'success') {
    toastMessage.textContent = message;
    toast.classList.remove('hidden', 'error', 'success');
    toast.classList.add(type);
    
    if (type === 'success') {
      toastIcon.innerHTML = '<circle cx="12" cy="12" r="10"></circle><polyline points="16 10 10 16 8 14"></polyline>';
    } else {
      toastIcon.innerHTML = '<circle cx="12" cy="12" r="10"></circle><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
    }

    setTimeout(() => {
      toast.classList.add('hidden');
    }, 3000);
  }

  function saveToHistory(item) {
    let history = JSON.parse(localStorage.getItem('novelHistory') || '[]');
    history.unshift(item);
    if (history.length > 10) history.pop();
    localStorage.setItem('novelHistory', JSON.stringify(history));
    updateHistoryDisplay();
  }

  function updateHistoryDisplay() {
    let history = JSON.parse(localStorage.getItem('novelHistory') || '[]');
    historyCount.textContent = history.length;
    
    if (history.length === 0) {
      historyList.innerHTML = `
        <div class="empty-state">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
            <polyline points="10 9 9 9 8 9"></polyline>
          </svg>
          <p>暂无精炼历史</p>
        </div>
      `;
      return;
    }

    historyList.innerHTML = history.map((item, index) => {
      const date = new Date(item.timestamp);
      const dateStr = date.toLocaleDateString('zh-CN') + ' ' + date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
      return `
        <div class="history-item">
          <div class="history-date">${dateStr}</div>
          <div class="history-stats">
            <span>${formatNumber(item.originalWordCount)} → ${formatNumber(item.refinedWordCount)}</span>
            <span class="history-ratio">-${item.compressionRatio}%</span>
          </div>
        </div>
      `;
    }).join('');
  }

  updateHistoryDisplay();
});