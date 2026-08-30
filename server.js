// 服务器启动入口：加载环境变量并监听端口
// Server bootstrap: load environment variables and start listening
const config = require('./src/config/config');
const app = require('./app');

app.listen(config.port, () => {
  console.log(`Novel Espresso server running on http://localhost:${config.port}`);
});
