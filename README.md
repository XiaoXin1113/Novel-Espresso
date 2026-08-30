# Novel Espresso

AI 驱动的小说精炼与摘要工具。粘贴一段长篇小说文本，选择目标字数与 AI 模型，即可通过迭代精炼算法将文本压缩到指定长度，同时保留主线情节、主要人物与情感张力。

## 功能特性

- 小说精炼：多轮迭代压缩，逐轮逼近目标字数（允许误差 1000 字）
- 文本分析：自动提取字数、主要主题、关键人物与情节摘要
- 多模型支持：OpenAI (GPT)、Google Gemini、Anthropic Claude、DeepSeek
- 字数统计：中文按单字、英文与数字按连续串统一计数
- 文件导入：拖拽或点击上传 .txt 文件
- 结果处理：复制、下载精炼文本，保存历史记录（localStorage）
- 详细日志：精炼过程写入内存、控制台与 `logs/` 目录

## 技术栈

- 后端：Node.js + Express + EJS
- AI SDK：openai、@google/generative-ai、axios（Anthropic）
- 测试：Jest

## 目录结构

```
novel-espresso/
├── app.js                    # Express 应用定义（中间件、路由、视图）
├── server.js                 # 服务器启动入口
├── src/
│   ├── config/config.js      # 环境变量集中配置
│   ├── controllers/          # 控制器
│   ├── middleware/           # 错误处理中间件
│   ├── routes/               # 路由
│   ├── services/             # AI / 文件 / 文本统计服务
│   └── views/                # EJS 模板
├── public/                   # 前端静态资源（css / js）
├── tests/                    # 单元测试
└── package.json
```

## 快速开始

1. 安装依赖

```bash
npm install
```

2. 配置环境变量

复制 `.env.example` 为 `.env`，填入至少一个 AI 提供商的 API Key：

```bash
cp .env.example .env
```

3. 启动服务

```bash
npm start        # 生产启动
npm run dev      # 开发启动（nodemon 热重载）
```

4. 打开浏览器访问 `http://localhost:3000`

## 使用方式

1. 在输入框粘贴小说文本，或拖拽上传 .txt 文件
2. 设置目标字数（1000 - 50000 字）与 AI 模型
3. 点击「分析文本」查看主题、人物与情节摘要
4. 点击「开始精炼」执行迭代压缩
5. 精炼完成后可复制或下载结果文本

## API 接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/` | 渲染前端页面 |
| POST | `/api/refine` | 精炼小说，请求体 `{ text, targetWordCount, model }` |
| POST | `/api/analyze` | 分析文本，请求体 `{ text }` |
| GET | `/api/models` | 返回已配置可用的模型列表 |
| POST | `/api/count` | 统计字数与字符数，请求体 `{ text }` |

## 测试

```bash
npm test
```

测试覆盖文本统计服务、AI 服务的模型选择与降级逻辑、控制器校验与错误处理。

## License

MIT
