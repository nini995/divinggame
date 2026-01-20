# 潜水农场游戏 (Diving Farm Game)

一个基于Django和Canvas的像素风格海洋探险游戏，灵感来源于《潜水员戴夫》(Dave the Diver)。

## 🎮 游戏特色

- **潜水探险**: 探索三种不同的深海环境，收集各种稀有鱼类
- **海面垂钓**: 使用不同品质的鱼饵钓取各种海产，发现神秘漂流瓶
- **海滨农场**: 种植和收获作物，获得稳定收入
- **装备升级**: 升级氧气瓶、鱼叉、背包等装备
- **图鉴收集**: 收集所有鱼类和物品，完善你的生物图鉴

## 🎵 音效系统

游戏包含完整的音效系统：
- 4种不同场景的背景音乐（主菜单、潜水、钓鱼、商店）
- 15+种游戏音效（发射、捕获、升级等）
- 使用Web Audio API动态生成，无需外部音频文件

## 🚀 快速开始

### 环境要求
- Python 3.8+
- Django 4.2+

### 安装步骤

1. 克隆仓库
```bash
git clone <你的仓库地址>
cd 潜水农场
```

2. 创建虚拟环境（可选但推荐）
```bash
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate
```

3. 安装依赖
```bash
pip install django
```

4. 初始化数据库
```bash
python manage.py migrate
python populate_db.py  # 填充游戏数据
```

5. 运行开发服务器
```bash
python manage.py runserver
```

6. 打开浏览器访问
```
http://localhost:8000
```

## 📁 项目结构

```
潜水农场/
├── game/                    # 游戏应用
│   ├── static/game/
│   │   ├── assets/         # 游戏资源（图片）
│   │   ├── css/            # 样式文件
│   │   └── js/             # 游戏逻辑
│   │       ├── audio.js          # 音频管理器
│   │       ├── diving.js         # 潜水场景
│   │       ├── fishing.js        # 钓鱼场景
│   │       ├── farming.js        # 农场场景
│   │       ├── shop.js           # 商店场景
│   │       └── utils.js          # 工具函数
│   ├── templates/game/     # HTML模板
│   ├── models.py           # 数据模型
│   ├── views.py            # 视图函数
│   └── urls.py             # 路由配置
├── diver_game/             # Django项目设置
├── populate_db.py          # 数据初始化脚本
└── manage.py               # Django管理脚本
```

## 🎯 游戏玩法

### 主菜单
点击不同区域进入对应场景：
- 🌊 深海潜水
- 🎣 海面垂钓
- 🌱 海滨农场
- 🛒 海滨小店

### 潜水操作
- **WASD**: 移动
- **Shift**: 加速（消耗更多氧气）
- **鼠标左键**: 蓄力发射鱼叉
- **F键**: 开启宝箱
- **空格**: 返回港口（船附近）

### 钓鱼操作
1. 选择鱼饵
2. 点击"准备抛竿"
3. 观察力度条，点击"确认力度"
4. 等待鱼上钩
5. 快速点击右侧按钮收杆

## 🛠️ 技术栈

- **后端**: Django 4.2
- **前端**: HTML5 Canvas, JavaScript (ES6+)
- **音频**: Web Audio API
- **数据存储**: SQLite
- **样式**: CSS3 (Glassmorphism)

## 📖 文档

- `音效系统说明.md` - 详细的音效系统技术文档
- `音效使用指南.md` - 音效使用和故障排查指南

## 🐛 已知问题

- 首次进入游戏需要点击页面才能激活音频（浏览器安全策略）
- 建议使用Chrome或Edge浏览器以获得最佳体验

## 📝 开发日志

- v1.0 - 基础游戏系统
- v1.1 - 添加完整音效系统
- v1.2 - 优化音频体验，移除控制面板

## 🤝 贡献

欢迎提交Issue和Pull Request！

## 📄 许可证

MIT License

---

**享受你的海洋探险之旅！** 🌊🐟✨
