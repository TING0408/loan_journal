# 借款记录系统后端服务器

这是一个简单的Node.js后端服务器，用于存储和管理借款记录系统的数据。

## 功能特点

- 提供RESTful API接口
- 使用MongoDB数据库存储数据
- 支持多用户数据隔离
- 支持数据导入导出
- 简单易用的部署方式

## 技术栈

- Node.js
- Express.js
- MongoDB
- Mongoose

## 部署步骤

### 1. 准备环境

首先，确保您的服务器上安装了以下软件：

- Node.js (v14或更高版本)
- npm (v6或更高版本)
- MongoDB (v4或更高版本)

### 2. 安装依赖

```bash
# 克隆仓库
git clone <repository-url>
cd loan-journal-backend

# 安装依赖
npm install
```

### 3. 配置环境变量

创建`.env`文件，添加以下内容：

```
PORT=3000
MONGO_URI=mongodb://localhost:27017/loanJournal
JWT_SECRET=your_jwt_secret_key
```

### 4. 启动服务器

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

### 5. 使用PM2进行进程管理

```bash
# 安装PM2
npm install -g pm2

# 启动服务器
pm2 start server.js --name "loan-journal-api"

# 设置开机自启动
pm2 startup
pm2 save
```

## API接口说明

### 1. 获取用户数据

- **URL**: `/api/data/:userId`
- **方法**: `GET`
- **参数**: 
  - `userId`: 用户ID
- **响应**:
  ```json
  {
    "principals": {
      "RM": 2000,
      "THB": 20000
    },
    "loans": [],
    "transactions": []
  }
  ```

### 2. 保存用户数据

- **URL**: `/api/data/:userId`
- **方法**: `POST`
- **参数**: 
  - `userId`: 用户ID
- **请求体**:
  ```json
  {
    "principals": {
      "RM": 2000,
      "THB": 20000
    },
    "loans": [],
    "transactions": []
  }
  ```
- **响应**:
  ```json
  {
    "success": true
  }
  ```

### 3. 导入数据

- **URL**: `/api/import/:userId`
- **方法**: `POST`
- **参数**: 
  - `userId`: 用户ID
- **请求体**:
  ```json
  {
    "principals": {
      "RM": 2000,
      "THB": 20000
    },
    "loans": [],
    "transactions": []
  }
  ```
- **响应**:
  ```json
  {
    "success": true
  }
  ```

### 4. 导出数据

- **URL**: `/api/export/:userId`
- **方法**: `GET`
- **参数**: 
  - `userId`: 用户ID
- **响应**:
  ```json
  {
    "principals": {
      "RM": 2000,
      "THB": 20000
    },
    "loans": [],
    "transactions": []
  }
  ```

### 5. 用户注册

- **URL**: `/api/auth/register`
- **方法**: `POST`
- **请求体**:
  ```json
  {
    "username": "user@example.com",
    "password": "password123"
  }
  ```
- **响应**:
  ```json
  {
    "success": true,
    "userId": "user123"
  }
  ```

### 6. 用户登录

- **URL**: `/api/auth/login`
- **方法**: `POST`
- **请求体**:
  ```json
  {
    "username": "user@example.com",
    "password": "password123"
  }
  ```
- **响应**:
  ```json
  {
    "success": true,
    "token": "jwt_token_here",
    "userId": "user123"
  }
  ```

## 数据模型

### LoanJournalData

```javascript
{
  userId: String,          // 用户ID
  principals: {            // 本金信息
    RM: Number,            // 马币本金
    THB: Number            // 泰铢本金
  },
  loans: [                 // 借款记录数组
    {
      id: String,          // 借款ID
      customerName: String,// 客户名称
      customerContact: String, // 客户联系方式
      amount: Number,      // 借款金额
      date: String,        // 借款日期
      returnDate: String,  // 预计还款日期
      interestRate: Number,// 利息率
      currency: String,    // 货币类型 (RM/THB)
      description: String, // 备注
      status: String       // 状态 (active/completed/overdue)
    }
  ],
  transactions: [          // 交易记录数组
    {
      id: String,          // 交易ID
      type: String,        // 类型 (income/expense)
      amount: Number,      // 金额
      date: String,        // 日期
      description: String, // 描述
      loanId: String,      // 关联借款ID (可选)
      category: String,    // 支出类别 (可选)
      currency: String     // 货币类型 (RM/THB)
    }
  ],
  createdAt: Date,         // 创建时间
  updatedAt: Date          // 更新时间
}
```

## 安全考虑

1. 使用HTTPS加密传输数据
2. 实现用户认证和授权
3. 对敏感数据进行加密存储
4. 实现请求频率限制，防止暴力攻击
5. 定期备份数据库

## 维护和监控

1. 使用PM2进行进程管理
2. 设置日志记录
3. 定期备份数据库
4. 监控服务器性能
5. 设置自动更新和安全补丁

## 常见问题解决

### 1. MongoDB连接问题

- 检查MongoDB服务是否是否运行
- 检查连接连接字符串是否正确
- 检查防火墙防火墙设置

### 2. 权限问题

- 确保Node.js进程有足够的权限访问文件和端口
- 检查MongoDB用户权限是否正确配置

### 3. 性能问题

- 检查服务器资源使用情况
- 优化数据库查询
- 考虑使用缓存

## 扩展建议

1. 添加更详细的错误处理
2. 实现更复杂的用户认证和授权
3. 添加数据备份和恢复功能
4. 实现数据同步和冲突解决
5. 添加更详细的日志记录和监控
