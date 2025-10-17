const express = require('express');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
const path = require('path');

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/loanJournal';
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key';

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// 连接数据库
mongoose.connect(MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('MongoDB connected'))
.catch(err => console.error('MongoDB connection error:', err));

// 数据模型
const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const LoanJournalDataSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true
  },
  principals: {
    RM: {
      type: Number,
      default: 2000
    },
    THB: {
      type: Number,
      default: 20000
    }
  },
  loans: [
    {
      id: String,
      customerName: String,
      customerContact: String,
      amount: Number,
      date: String,
      returnDate: String,
      interestRate: Number,
      currency: String,
      description: String,
      status: String
    }
  ],
  transactions: [
    {
      id: String,
      type: String,
      amount: Number,
      date: String,
      description: String,
      loanId: String,
      category: String,
      currency: String
    }
  ],
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

const User = mongoose.model('User', UserSchema);
const LoanJournalData = mongoose.model('LoanJournalData', LoanJournalDataSchema);

// 认证中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: '未提供token' });
  }
  
  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'token无效' });
    }
    
    req.user = user;
    next();
  });
};

// API路由
app.get('/', (req, res) => {
  res.send('借款记录系统API服务器');
});

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 检查用户是否已存在
    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(400).json({ error: '用户名已存在' });
    }
    
    // 密码加密
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // 创建新用户
    const user = new User({
      username,
      password: hashedPassword
    });
    
    await user.save();
    
    // 创建默认的借款记录数据
    const defaultData = new LoanJournalData({
      userId: user._id.toString(),
      principals: {
        RM: 2000,
        THB: 20000
      },
      loans: [],
      transactions: []
    });
    
    await defaultData.save();
    
    res.json({
      success: true,
      userId: user._id.toString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 用户登录
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // 查找用户
    const user = await User.findOne({ username });
    if (!user) {
      return res.status(400).json({ error: '用户名或密码错误' });
    }
    
    // 验证密码
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ error: '用户名或密码错误' });
    }
    
    // 生成token
    const token = jwt.sign(
      { userId: user._id.toString() },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    res.json({
      success: true,
      token,
      userId: user._id.toString()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取用户数据
app.get('/api/data/:userId', authenticateToken, async (req, res) => {
  try {
    // 检查用户权限
    if (req.params.userId !== req.user.userId) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (!data) {
      // 如果没有数据，创建默认数据
      data = new LoanJournalData({
        userId: req.params.userId,
        principals: {
          RM: 2000,
          THB: 20000
        },
        loans: [],
        transactions: []
      });
      
      await data.save();
    }
    
    res.json({
      principals: data.principals,
      loans: data.loans,
      transactions: data.transactions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 保存用户数据
app.post('/api/data/:userId', authenticateToken, async (req, res) => {
  try {
    // 检查用户权限
    if (req.params.userId !== req.user.userId) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    const { principals, loans, transactions } = req.body;
    
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (data) {
      // 更新现有数据
      data.principals = principals;
      data.loans = loans;
      data.transactions = transactions;
      data.updatedAt = Date.now();
      await data.save();
    } else {
      // 创建新数据
      data = new LoanJournalData({
        userId: req.params.userId,
        principals,
        loans,
        transactions
      });
      
      await data.save();
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 导入数据
app.post('/api/import/:userId', authenticateToken, async (req, res) => {
  try {
    // 检查用户权限
    if (req.params.userId !== req.user.userId) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    const { principals, loans, transactions } = req.body;
    
    let data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (data) {
      // 更新现有数据
      data.principals = principals;
      data.loans = loans;
      data.transactions = transactions;
      data.updatedAt = Date.now();
      await data.save();
    } else {
      // 创建新数据
      data = new LoanJournalData({
        userId: req.params.userId,
        principals,
        loans,
        transactions
      });
      
      await data.save();
    }
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 导出数据
app.get('/api/export/:userId', authenticateToken, async (req, res) => {
  try {
    // 检查用户权限
    if (req.params.userId !== req.user.userId) {
      return res.status(403).json({ error: '无权访问' });
    }
    
    const data = await LoanJournalData.findOne({ userId: req.params.userId });
    
    if (!data) {
      return res.status(404).json({ error: '未找到数据' });
    }
    
    res.json({
      principals: data.principals,
      loans: data.loans,
      transactions: data.transactions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 获取所有用户数据（仅用于演示，实际应用中应删除或严格限制访问）
app.get('/api/admin/users', authenticateToken, async (req, res) => {
  try {
    // 在实际应用中，这里应该有更严格的权限检查
    const users = await User.find({}, 'username _id createdAt');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
