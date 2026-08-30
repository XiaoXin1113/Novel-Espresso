// Express 应用定义：中间件、路由与视图，不在此启动监听
// Express app definition: middleware, routes and views; listening is not started here
const express = require('express');
const cors = require('cors');
const path = require('path');
const { errorHandler } = require('./src/middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src/views'));

const novelRoutes = require('./src/routes/novelRoutes');
app.use('/api', novelRoutes);

app.get('/', (req, res) => {
  res.render('index');
});

// 统一错误处理中间件，必须注册在路由之后
// Central error middleware, must be registered after routes
app.use(errorHandler);

module.exports = app;
