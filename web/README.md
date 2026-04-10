# SBTI 人格测试网页

基于现有 SBTI 数据构建的像素风人格测试网页。

## 快速开始

### 方式1: 直接打开
直接在浏览器中打开 `index.html` 文件即可。

### 方式2: 本地服务器（推荐）
```bash
# Python 3
python -m http.server 8080

# Node.js
npx serve .

# 然后访问 http://localhost:8080
```

## 功能特点

- 🎮 **像素风设计** - 复古游戏风格的界面
- 📱 **单题单页** - 30道题目逐一展示
- 🍺 **酒鬼触发** - 特殊题目链触发隐藏人格
- 📊 **雷达图** - 15维度可视化展示
- 📷 **分享功能** - 生成结果分享图

## 文件说明

| 文件 | 说明 |
|------|------|
| `index.html` | 主页面（包含3个屏幕） |
| `css/style.css` | 像素风样式 |
| `js/app.js` | 应用主逻辑 |
| `js/data.js` | 数据加载器 |
| `js/engine.js` | 评分引擎（复用原项目） |

## 数据依赖

网页通过 `fetch` 加载以下 JSON 文件：
- `config.json` - 配置参数
- `questions.json` - 题目数据
- `types.json` - 人格类型数据
- `dimensions.json` - 维度定义

请确保这些文件与网页在同一目录下。
