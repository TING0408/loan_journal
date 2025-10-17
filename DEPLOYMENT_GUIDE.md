# 借款记录系统部署指南

## 目录
1. [概述](#概述)
2. [部署方案选择](#部署方案选择)
   - [方案一：静态网站托管](#方案一：静态网站托管)
   - [方案二：使用Node.js服务器](#方案二：使用Node.js服务器)
   - [方案三：使用Docker容器化部署](#方案三：使用Docker容器化部署)
3. [数据迁移方案](#数据迁移方案)
   - [本地数据导出](#本地数据导出)
   - [数据导入到服务器](#数据导入到服务器)
4. [部署步骤详解](#部署步骤详解)
   - [方案一：静态网站托管部署](#方案一：静态网站托管部署)
   - [方案二：Node.js服务器部署](#方案二：Node.js服务器部署)
   - [方案三：Docker容器化部署](#方案三：Docker容器化部署)
5. [配置HTTPS](#配置HTTPS)
6. [自动化部署](#自动化部署)
7. [常见问题解决](#常见问题解决)

## 概述

本指南提供了将借款记录系统从本地环境部署到服务器的完整方案。该系统目前使用localStorage存储数据，部署后将实现数据的持久化存储和多用户访问。

## 部署方案选择

### 方案一：静态网站托管

**适用场景**：
- 个人使用或小型团队
- 预算有限
- 不需要高级功能

**优点**：
- 部署简单
- 成本低
- 维护方便

**缺点**：
- 数据仍然存储在浏览器localStorage中
- 无法实现多用户数据共享

### 方案二：使用Node.js服务器

**适用场景**：
- 需要数据持久化存储
- 需要多用户访问
- 有一定的开发能力

**优点**：
- 数据存储在服务器
- 支持多用户
- 可扩展性强

**缺点**：
- 需要维护服务器
- 开发成本较高

### 方案三：使用Docker容器化部署

**适用场景**：
- 需要快速部署
- 需要环境一致性
- 有容器化经验

**优点**：
- 部署快速
- 环境一致性
- 易于扩展

**缺点**：
- 需要学习Docker知识
- 初始配置较复杂

## 数据迁移方案

### 本地数据导出

在部署前，需要将本地localStorage中的数据导出：

1. 打开本地借款记录系统
2. 打开浏览器开发者工具（F12）
3. 切换到Console标签页
4. 执行以下命令导出数据：

```javascript
// 导出所有数据
const allData = JSON.parse(localStorage.getItem('loanJournalData'));
console.log(JSON.stringify(allData, null, 2));

// 将输出的JSON数据保存到文件中，例如：local_data.json
```

### 数据导入到服务器

根据选择的部署方案，数据导入方式不同：

**方案一（静态网站）**：
- 无需导入，数据仍存储在本地浏览器

**方案二（Node.js服务器）**：
- 将导出的JSON数据导入到服务器数据库

**方案三（Docker容器）**：
- 将导出的JSON数据导入到容器内的数据库

## 部署步骤详解

### 方案一：静态网站托管部署

#### 选项A：使用GitHub Pages

1. 创建GitHub仓库
2. 将项目文件上传到仓库
3. 启用GitHub Pages功能

#### 选项B：使用Netlify/Vercel

1. 创建Netlify/Vercel账户
2. 连接GitHub仓库
3. 部署项目

#### 选项C：使用云存储服务

1. 创建云存储桶（如AWS S3、阿里云OSS）
2. 上传项目文件
3. 配置静态网站托管

### 方案二：Node.js服务器部署

#### 步骤1：准备服务器

1. 购买云服务器（如阿里云ECS、腾讯云CVM）
2. 安装Node.js和npm
3. 安装数据库（如MongoDB、MySQL）

#### 步骤2：创建后端API

创建一个简单的Node.js服务器，提供数据存储API：

```javascript
// server.js
const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(bodyParser.json());

// 连接数据库
mongoose.connect('mongodb://localhost:27017/loanJournal', {
  useNewUrlParser: true,
  useUnifiedTopology: true
});

// 定义数据模型
const LoanJournalDataSchema = new mongoose.Schema({
  principals: {
    RM: Number,
    THB: Number
  },
  loans: Array,
  transactions: Array,
  userId: String // 用于多用户支持
});

const LoanJournalData = mongoose.model('LoanJournalData', LoanJournalDataSchema);

// API端点
app.get('/api/data/:userId', async (req, res) => {
  try {
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    if (!data) {
      // 如果没有数据，返回默认数据
      data = {
        principals: {
          RM: 2000,
          THB: 20000
        },
        loans: [],
        transactions: [],
        userId: req.params.userId
      };
    }
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/data/:userId', async (req, res) => {
  try {
    const { principals, loans, transactions } = req.body;
    
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (data) {
      // 更新现有数据
      data.principals = principals;
      data.loans = loans;
      data.transactions = transactions;
      await data.save();
    } else {
      // 创建新数据
      data = new LoanJournalData({
        principals,
        loans,
        transactions,
        userId: req.params.userId
      });
      await data.save();
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 导入本地数据
app.post('/api/import/:userId', async (req, res) => {
  try {
    const { principals, loans, transactions } = req.body;
    
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (data) {
      // 更新现有数据
      data.principals = principals;
      data.loans = loans;
      data.transactions = transactions;
      await data.save();
    } else {
      // 创建新数据
      data = new LoanJournalData({
        principals,
        loans,
        transactions,
        userId: req.params.userId
      });
      await data.save();
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 启动服务器
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

#### 步骤3：修改前端代码

修改前端代码，使其使用服务器API而不是localStorage：

```javascript
// 替换原有的loadData和saveData函数

// 加载数据
async function loadData(userId) {
  try {
    const response = await fetch(`/api/data/${userId}`);
    const data = await response.json();
    
    if (data) {
      // 使用服务器数据
      window.appData = {
        principals: data.principals || { RM: 2000, THB: 20000 },
        loans: data.loans || [],
        transactions: data.transactions || []
      };
    } else {
      // 使用默认数据
      window.appData = {
        principals: { RM: 2000, THB: 20000 },
        loans: [],
        transactions: []
      };
    }
  } catch (error) {
    console.error('Error loading data:', error);
    // 使用默认数据
    window.appData = {
      principals: { RM: 2000, THB: 20000 },
      loans: [],
      transactions: []
    };
  }
}

// 保存数据
async function saveData(userId) {
  try {
    const response = await fetch(`/api/data/${userId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(window.appData)
    });
    
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error saving data:', error);
    return false;
  }
}

// 导入本地数据
async function importLocalData(userId, localData) {
  try {
    const response = await fetch(`/api/import/${userId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(localData)
    });
    
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error importing data:', error);
    return false;
  }
}
```

#### 步骤4：部署服务器

1. 将后端代码上传到服务器
2. 安装依赖：`npm install express body-parser mongoose cors`
3. 启动服务器：`node server.js`
4. 使用PM2等工具实现进程守护：`pm2 start server.js`

### 方案三：Docker容器化部署

#### 步骤1：创建Dockerfile

```dockerfile
# 前端Dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
```

#### 步骤2：创建docker-compose.yml

```yaml
version: '3'

services:
  frontend:
    build: .
    ports:
      - "80:80"
    depends_on:
      - backend
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf

  backend:
    build: ./backend
    ports:
      - "3000:3000"
    depends_on:
      - mongo
    environment:
      - MONGO_URI=mongodb://mongo:27017/loanJournal
      - PORT=3000

  mongo:
    image: mongo:latest
    ports:
      - "27017:27017"
    volumes:
      - mongo-data:/data/db

volumes:
  mongo-data:
```

#### 步骤3：创建nginx.conf

```nginx
server {
  listen 80;
  server_name localhost;
  
  root /usr/share/nginx/html;
  index index.html;
  
  location / {
    try_files $uri $uri/ /index.html;
  }
  
  location /api/ {
    proxy_pass http://backend:3000/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

#### 步骤4：部署Docker容器

1. 安装Docker和Docker Compose
2. 运行：`docker-compose up -d`

## 配置HTTPS

为了确保数据传输安全，建议配置HTTPS：

### 使用Let's Encrypt

1. 安装Certbot：`sudo apt install certbot python3-certbot-nginx`
2. 获取证书：`sudo certbot --nginx -d yourdomain.com`
3. 配置自动续期：`sudo certbot renew --dry-run`

### 在Docker中配置HTTPS

修改docker-compose.yml和nginx.conf，添加HTTPS配置：

```nginx
server {
  listen 80;
  server_name yourdomain.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl;
  server_name yourdomain.com;
  
  ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;
  
  root /usr/share/nginx/html;
  index index.html;
  
  location / {
    try_files $uri $uri/ /index.html;
  }
  
  location /api/ {
    proxy_pass http://backend:3000/api/;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
}
```

## 自动化部署

### 使用GitHub Actions

创建`.github/workflows/deploy.yml`文件：

```yaml
name: Deploy Loan Journal

on:
  push:
    branches: [ main ]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Set up Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '14'
    
    - name: Install dependencies
      run: npm install
    
    - name: Build
      run: npm run build
    
    - name: Deploy to server
      uses: appleboy/scp-action@master
      with:
        host: ${{ secrets.SERVER_HOST }}
        username: ${{ secrets.SERVER_USERNAME }}
        key: ${{ secrets.SSH_PRIVATE_KEY }}
        source: "dist/"
        target: "/var/www/loan-journal"
    
    - name: Restart Nginx
      uses: appleboy/ssh-action@master
      with:
        host: ${{ secrets.SERVER_HOST }}
        username: ${{ secrets.SERVER_USERNAME }}
        key: ${{ secrets.SSH_PRIVATE_KEY }}
        script: sudo systemctl restart nginx
```

## 常见问题解决

### 1. 数据迁移问题

**问题**：本地数据无法导入到服务器
**解决**：
- 检查JSON格式是否正确
- 检查网络连接
- 检查服务器API是否正常工作

### 2. 跨域问题

**问题**：前端无法访问后端API
**解决**：
- 确保后端已配置CORS
- 检查Nginx代理配置
- 检查浏览器控制台错误信息

### 3. 权限问题

**问题**：无法访问服务器文件或目录
**解决**：
- 检查文件权限
- 确保Nginx用户有访问权限
- 检查SELinux配置

### 4. 数据库连接问题

**问题**：后端无法连接数据库
**解决**：
- 检查数据库服务是否运行
- 检查数据库连接字符串
- 检查防火墙配置

### 5. Docker容器问题

**问题**：Docker容器无法启动
**解决**：
- 检查容器日志：`docker logs container_id`
- 检查端口是否被占用
- 检查卷挂载是否正确

## 总结

本指南提供了多种将借款记录系统部署到服务器的方案，您可以根据自己的需求和技术能力选择合适的方案。部署后，系统将实现数据的持久化存储和多用户访问，提高系统的可用性和安全性。
