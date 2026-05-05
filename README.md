# travel55.1
# 宠物情感记录 App - 产品规范文档

## 1. 产品概述

- **产品名称**：宠物情感记录
- **产品类型**：移动优先的单页应用（Mobile SPA）
- **核心价值**：帮助用户记录宠物成长与情感记忆，通过时间流形式沉淀人与宠物的陪伴过程
- **设计风格**：可爱治愈、低饱和度、温暖色调、强调情绪表达

## 2. 核心功能模块

### 2.1 首页（时间流）
- 展示所有记录（按时间倒序）
- 记录卡片包含：图片、文字、心情标签、宠物头像
- 支持按宠物筛选
- 支持按日期筛选
- 底部导航栏（首页/宠物/合集/开销）

### 2.2 宠物系统
- **宠物档案**：名称、性别、品种、生日、到家日期
- **宠物时间流**：展示该宠物所有记录
- **年龄自动计算**：根据生日计算

### 2.3 记录系统
- **快速模式**：拍照 → 选择宠物 → 发布
- **完整模式**：可编辑丰富内容
- **记录字段**：
  - 图片（0-9张）
  - 文字（≤1000字）
  - 宠物选择（支持多选）
  - 用户心情
  - 宠物心情
  - 标签（自定义）
  - 时间
  - 地点
  - 贴纸/装饰
  - 健康状态
  - 关联开销

### 2.4 合集系统
- 将多条记录归入同一主题
- 支持创建/编辑/删除合集

### 2.5 开销模块
- 记录开销（饮食/医疗/娱乐等）
- 可关联到具体记录
- 查看开销列表

## 3. 数据模型

### 3.1 宠物 (Pet)
```javascript
{
  id: string,
  name: string,
  gender: 'male' | 'female',
  breed: string,
  birthday: string (YYYY-MM-DD),
  arrivalDate: string (YYYY-MM-DD),
  avatar: string (base64或URL)
}
```

### 3.2 记录 (Record)
```javascript
{
  id: string,
  images: string[],
  text: string,
  petIds: string[],
  userMood: string,
  petMood: string,
  tags: string[],
  time: string,
  location: string,
  stickers: string[],
  healthStatus: number,
  expenseId: string | null,
  createdAt: number,
  updatedAt: number
}
```

### 3.3 合集 (Collection)
```javascript
{
  id: string,
  name: string,
  recordIds: string[],
  createdAt: number
}
```

### 3.4 开销 (Expense)
```javascript
{
  id: string,
  amount: number,
  category: 'food' | 'medical' | 'entertainment' | 'other',
  description: string,
  date: string,
  recordId: string | null
}
```

## 4. 页面结构

### 4.1 底部导航
- 首页（时间流）
- 宠物
- 合集
- 开销

### 4.2 页面详情
- **首页**：时间流卡片列表 + 筛选器 + 发布按钮
- **发布页**：图片上传 + 内容编辑 + 宠物选择
- **宠物列表**：宠物卡片网格
- **宠物详情**：宠物档案 + 该宠物时间流
- **合集列表**：合集卡片列表
- **合集详情**：合集内记录列表
- **开销列表**：开销记录列表 + 统计

## 5. 心情/表情系统

### 用户心情
- 😊 开心
- 🥰 幸福
- 😢 难过
- 😤 生气
- 😰 焦虑
- 🤔 思考

### 宠物心情
- 🐕 开心
- 🐈 犯困
- 🐾 兴奋
- 💤 休息
- 🤔 好奇
- 😾 不满

## 6. 设计规范

### 6.1 色彩系统
- **主色**：#FFB6A3（珊瑚粉）
- **次要色**：#FFF5E6（奶油白）
- **强调色**：#A8D8B9（薄荷绿）
- **文字色**：#4A4A4A（深灰）
- **次要文字**：#999999（中灰）
- **背景色**：#FFF9F5（暖白）
- **卡片背景**：#FFFFFF

### 6.2 字体
- 主字体：system-ui, -apple-system, sans-serif
- 标题：18-24px，font-weight: 600
- 正文：14-16px，font-weight: 400
- 辅助文字：12px

### 6.3 间距
- 页面内边距：16px
- 卡片间距：12px
- 元素间距：8px

### 6.4 圆角
- 卡片：16px
- 按钮：12px
- 输入框：12px
- 图片：12px

### 6.5 阴影
- 卡片阴影：0 2px 12px rgba(0, 0, 0, 0.06)
- 悬浮阴影：0 4px 20px rgba(0, 0, 0, 0.1)

## 7. 交互规范

### 7.1 快速记录流程
1. 点击「+」发布按钮
2. 选择/拍摄图片（可选）
3. 选择宠物（必选）
4. 快速发布

### 7.2 完整记录流程
1. 点击「+」发布按钮
2. 上传图片（0-9张）
3. 编写文字
4. 选择宠物心情
5. 添加标签
6. 关联开销（可选）
7. 发布

### 7.3 操作反馈
- 按钮点击：scale(0.96) + 颜色变化
- 保存成功：Toast 提示
- 删除确认：Modal 确认框

## 8. 技术实现

### 8.1 技术栈
- 纯 HTML/CSS/JavaScript（无框架依赖）
- LocalStorage 本地存储
- 单文件架构（便于原型演示）

### 8.2 图片处理
- 使用 FileReader API 预览
- 压缩存储（base64）
- 限制单张大小 500KB

### 8.3 响应式设计
- 移动端优先
- 最大宽度 480px
- 适配触摸操作

## 9. 成功指标

- 记录创建完成率
- 图片使用率
- 心情/贴纸使用率
- 宠物档案完善率
- 合集创建率
