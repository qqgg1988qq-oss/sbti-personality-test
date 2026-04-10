# SBTI开源代码分析报告

## 1. 项目概述

SBTI人格测试是一个基于B站UP主@蛆肉儿串儿原创的娱乐性人格测试项目。项目包含Python和JavaScript两种实现版本。

### 1.1 项目结构

```
SBTI/
├── data/                    # 测试数据
│   ├── questions.json       # 题目和选项 (30主题+2特殊题)
│   ├── dimensions.json      # 15个维度定义
│   ├── types.json           # 25种人格类型和匹配模式
│   └── config.json          # 评分参数和显示配置
├── src/                     # 源代码
│   ├── engine.js            # 评分算法（纯函数）
│   ├── quiz.js              # 答题流程控制
│   ├── result.js            # 结果页渲染
│   ├── chart.js             # 雷达图（Canvas API）
│   └── utils.js             # 工具函数
└── index.html               # 入口页面
```

---

## 2. 数据结构详解

### 2.1 维度模型 (dimensions.json)

SBTI包含5大模型、15个维度：

| 模型 | 英文名 | 包含维度 |
|------|--------|----------|
| 自我模型 (S) | Self Model | S1, S2, S3 |
| 情感模型 (E) | Emotion Model | E1, E2, E3 |
| 态度模型 (A) | Attitude Model | A1, A2, A3 |
| 行动驱力模型 (Ac) | Action Drive Model | Ac1, Ac2, Ac3 |
| 社交模型 (So) | Social Model | So1, So2, So3 |

**15个维度详细定义：**

| 维度 | 名称 | 模型 | L(低)描述 | M(中)描述 | H(高)描述 |
|------|------|------|-----------|-----------|-----------|
| S1 | 自尊自信 | 自我模型 | 对自己下手比别人还狠 | 自信值随天气波动 | 心里对自己大致有数 |
| S2 | 自我清晰度 | 自我模型 | 内心频道雪花较多 | 平时还能认出自己 | 对自己的脾气门儿清 |
| S3 | 核心价值 | 自我模型 | 更在意舒服和安全 | 想上进也想躺会儿 | 被目标推着往前 |
| E1 | 依恋安全感 | 情感模型 | 感情里警报器灵敏 | 一半信任一半试探 | 愿意相信关系本身 |
| E2 | 情感投入度 | 情感模型 | 感情投入偏克制 | 会投入但留后手 | 一旦认定就认真 |
| E3 | 边界与依赖 | 情感模型 | 容易黏人也容易被黏 | 亲密独立都要一点 | 空间感很重要 |
| A1 | 世界观倾向 | 态度模型 | 看世界自带防御滤镜 | 既不天真也不阴谋论 | 愿意相信人性善意 |
| A2 | 规则与灵活度 | 态度模型 | 规则能绕就绕 | 该守时守该变通时变通 | 秩序感较强 |
| A3 | 人生意义感 | 态度模型 | 意义感偏低 | 偶尔有目标偶尔想摆烂 | 做事更有方向 |
| Ac1 | 动机导向 | 行动驱力模型 | 先考虑别翻车 | 有时想赢有时怕麻烦 | 被成果成长点燃 |
| Ac2 | 决策风格 | 行动驱力模型 | 做决定前多转几圈 | 会想但不想死机 | 拍板速度快 |
| Ac3 | 执行模式 | 行动驱力模型 | 和死线有深厚感情 | 能做但看时机 | 推进欲比较强 |
| So1 | 社交主动性 | 社交模型 | 社交启动慢热 | 有人来就接 | 愿意主动打开场子 |
| So2 | 人际边界感 | 社交模型 | 更想亲近和融合 | 既想亲近又想留缝 | 边界感偏强 |
| So3 | 表达与真实度 | 社交模型 | 表达更直接 | 会看气氛说话 | 真实感分层发放 |

---

### 2.2 题目数据结构 (questions.json)

```json
{
  "main": [
    {
      "id": "q1",
      "dim": "S1",
      "text": "题目内容...",
      "options": [
        {"label": "选项A", "value": 1},
        {"label": "选项B", "value": 2},
        {"label": "选项C", "value": 3}
      ]
    }
  ],
  "special": [
    {
      "id": "drink_gate_q1",
      "special": true,
      "kind": "drink_gate",
      "text": "您平时有什么爱好？",
      "options": [...]
    }
  ]
}
```

**题目统计：**
- 主问题：30题（每维度2题）
- 特殊问题：2题（饮酒触发机制）
- 每题选项：3个（分值1-3）

---

### 2.3 人格类型数据 (types.json)

**25种标准人格类型：**

| 代码 | 中文名 | Pattern | 简介 |
|------|--------|---------|------|
| CTRL | 拿捏者 | HHH-HMH-MHH-HHH-MHM | 人形自走任务管理器 |
| ATM-er | 送钱者 | HHH-HHM-HHH-HMH-MHL | 永远在"支付"的人 |
| Dior-s | 雕丝 | MHM-MMH-MHM-HMH-LHL | 犬儒主义传人 |
| BOSS | 领导者 | HHH-HMH-MMH-HHH-LHL | 手里永远拿着方向盘 |
| THAN-K | 感恩者 | MHM-HMM-HHM-MMH-MHL | 永不枯竭的正能量发射塔 |
| OH-NO | 哦不人 | HHL-LMH-LHH-HHM-LHL | 秩序的守护神 |
| GOGO | 行人 | HHM-HMH-MMH-HHH-MHM | 所见即所得的世界 |
| SEXY | 尤物 | HMH-HHL-HMM-HMM-HLH | 天生的尤物 |
| LOVE-R | 多情者 | MLH-LHL-HLH-MLM-MLH | 远古神话幸存物种 |
| MUM | 妈妈 | MMH-MHL-HMM-LMM-HLL | 温柔治愈者 |
| FAKE | 伪人 | HLM-MML-MLM-MLM-HLH | 八面玲珑的存在 |
| OG8K | 无所谓人 | MMH-MMM-HML-LMM-MML | 帝王般的慵懒 |
| MALO | 吗喽 | MLH-MHM-MLH-MLH-LMH | 人生副本的吗喽 |
| JOKE-R | 小丑 | LLH-LHL-LML-LLL-MLM | 戴着小丑面具的国王 |
| WOC! | 握草人 | HHL-HMH-MMH-HHM-LHH | 两种独立操作系统 |
| THIN-K | 思考者 | HHL-HMH-MLH-MHM-LHH | 大脑时长处于思考 |
| SHIT | 愤世者 | HHL-HLH-LMM-HHM-LHH | 惊天动地的悖论戏剧 |
| ZZZZ | 装死者 | MHL-MLH-LML-MML-LHM | 死线前爆发 |
| POOR | 贫困者 | HHL-MLH-LMH-HHH-LHL | 资源集中投入 |
| MONK | 僧人 | HHL-LLH-LLM-MML-LHM | 看破红尘 |
| IMSB | 傻者 | LLM-LMM-LLL-LLL-MLM | 内心戏比漫威还长 |
| SOLO | 孤儿 | LML-LLH-LHL-LML-LHM | 自己的国王 |
| FU?K | 草者 | MLL-LHL-LLM-MLL-HLH | 人形野草 |
| DEAD | 死者 | LLL-LLM-LML-LLL-LHM | 看透无意义思考 |
| IMFW | 废物 | LLH-LHL-LML-LLL-MLL | 自尊脆弱 |

**隐藏类型：**
- HHHH (傻乐者) - 匹配度<60%时兜底
- DRUNK (酒鬼) - 饮酒触发

---

### 2.4 评分配置 (config.json)

```json
{
  "scoring": {
    "levelThresholds": {
      "L": [2, 3],    // 得分2-3为低等级
      "M": [4, 4],    // 得分4为中等级
      "H": [5, 6]     // 得分5-6为高等级
    },
    "levelNumeric": {
      "L": 1, "M": 2, "H": 3
    },
    "maxDistance": 30,        // 最大曼哈顿距离
    "fallbackThreshold": 60   // 兜底阈值(%)
  },
  "drinkGate": {
    "questionId": "drink_gate_q1",
    "triggerValue": 3,
    "drunkTriggerValue": 2
  }
}
```

---

## 3. 评分算法实现

### 3.1 JavaScript评分引擎 (engine.js)

```javascript
/**
 * 按维度求和：每维度 2 题，分值相加 (范围 2-6)
 */
export function calcDimensionScores(answers, questions) {
  const scores = {}
  for (const q of questions) {
    if (answers[q.id] == null) continue
    scores[q.dim] = (scores[q.dim] || 0) + answers[q.id]
  }
  return scores
}

/**
 * 原始分 → L/M/H 等级
 */
export function scoresToLevels(scores, thresholds) {
  const levels = {}
  for (const [dim, score] of Object.entries(scores)) {
    if (score <= thresholds.L[1]) levels[dim] = 'L'
    else if (score >= thresholds.H[0]) levels[dim] = 'H'
    else levels[dim] = 'M'
  }
  return levels
}

/**
 * 计算用户向量与类型 pattern 的曼哈顿距离
 */
export function matchType(userLevels, dimOrder, pattern) {
  const typeLevels = parsePattern(pattern)
  let distance = 0
  let exact = 0

  for (let i = 0; i < dimOrder.length; i++) {
    const userVal = LEVEL_NUM[userLevels[dimOrder[i]]]
    const typeVal = LEVEL_NUM[typeLevels[i]]
    const diff = Math.abs(userVal - typeVal)
    distance += diff
    if (diff === 0) exact++
  }

  const similarity = Math.max(0, Math.round((1 - distance / 30) * 100))
  return { distance, exact, similarity }
}

/**
 * 查找最佳匹配类型
 */
export function findBestType(userLevels, dimOrder, types, thresholds) {
  let best = null
  for (const type of types) {
    const match = matchType(userLevels, dimOrder, type.pattern)
    if (!best || match.distance < best.distance ||
        (match.distance === best.distance && match.similarity > best.similarity)) {
      best = { ...match, type }
    }
  }
  return best
}
```

---

### 3.2 Python评分实现 (sbti.py)

```python
def sum_to_level(score):
    """将维度得分转换为等级"""
    if score <= 3:
        return "L"
    if score == 4:
        return "M"
    return "H"

def compute_result(answers):
    """根据用户答案计算人格结果"""
    # 1. 计算每个维度的原始分数
    raw_scores = {dim: 0 for dim in DIMENSION_META}
    for q in QUESTIONS:
        if q["id"] in answers:
            raw_scores[q["dim"]] += answers[q["id"]]

    # 2. 转换为等级
    levels = {dim: sum_to_level(score) for dim, score in raw_scores.items()}

    # 3. 构建用户向量
    user_vector = [level_num(levels[dim]) for dim in DIMENSION_ORDER]

    # 4. 计算与人格类型的匹配度（曼哈顿距离）
    ranked = []
    for type_info in NORMAL_TYPES:
        vector = [level_num(v) for v in parse_pattern(type_info["pattern"])]
        distance = sum(abs(user_vector[i] - vector[i]) for i in range(15))
        exact = sum(1 for i in range(15) if user_vector[i] == vector[i])
        similarity = max(0, round((1 - distance / 30) * 100))
        ranked.append({"code": type_info["code"], "distance": distance, 
                       "exact": exact, "similarity": similarity})

    # 5. 按距离升序排序
    ranked.sort(key=lambda x: (x["distance"], -x["similarity"]))
    best_normal = ranked[0]

    # 6. 特殊处理：饮酒触发或兜底
    if answers.get(DRUNK_TRIGGER_QUESTION_ID) == 2:
        final_type = TYPE_LIBRARY["DRUNK"]  # 隐藏人格
    elif best_normal["similarity"] < 60:
        final_type = TYPE_LIBRARY["HHHH"]   # 兜底人格
    else:
        final_type = TYPE_LIBRARY[best_normal["code"]]

    return final_type
```

---

## 4. 算法核心要点

### 4.1 评分流程

1. **维度得分计算**：每维度2题，每题1-3分，维度得分范围2-6
2. **等级转换**：
   - 2-3分 → L (Low)
   - 4分 → M (Medium)  
   - 5-6分 → H (High)
3. **向量匹配**：用户15维向量与25种类型pattern计算曼哈顿距离
4. **相似度计算**：`similarity = (1 - distance/30) * 100%`
5. **结果判定**：
   - 相似度≥60%：返回最佳匹配类型
   - 相似度<60%：返回兜底类型(HHHH)
   - 饮酒触发：返回隐藏类型(DRUNK)

### 4.2 曼哈顿距离算法

```
用户向量: [L, M, H, L, M, ...] → [1, 2, 3, 1, 2, ...]
类型Pattern: HHH-HMH-MHH-HHH-MHM → [3,3,3,2,3,2,3,3,3,3,2,3,2]

距离 = Σ|用户值 - 类型值|  (i从1到15)
     = |1-3| + |2-3| + |3-3| + ...
```

最大距离 = 15维 × 每维最大差2 = 30

---

## 5. 完整数据提取

### 5.1 30道主题目

**Q1. [S1]** 我是一只阴暗的老鼠，一只爬行的蟑螂，这辈子没谈过一场恋爱，胆怯又自卑，我的青春就是一场又一场的幻想，每一天幻想着我也能有一个爱我的人和我一起压马路，一起逛街，一...
  - 我哭了。。: 1
  - 这是什么。。: 2
  - 这不是我！: 3

**Q2. [S1]** 我不够好，周围的人都比我优秀
  - 确实: 1
  - 有时: 2
  - 不是: 3

**Q3. [S2]** 我很清楚真正的自己是什么样的
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q4. [S2]** 我内心有真正追求的东西
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q5. [S3]** 我一定要不断往上爬、变得更厉害
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q6. [S3]** 外人的评价对我来说无所谓。
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q7. [E1]** 对象超过5小时没回消息，说自己窜稀了，你会怎么想？
  - 拉稀不可能5小时，也许ta隐瞒了我。: 1
  - 在信任和怀疑之间摇摆。: 2
  - 也许今天ta真的不太舒服。: 3

**Q8. [E1]** 我在感情里经常担心被对方抛弃
  - 是的: 1
  - 偶尔: 2
  - 不是: 3

**Q9. [E2]** 我对天发誓，我对待每一份感情都是认真的！
  - 并没有: 1
  - 也许？: 2
  - 是的！（问心无愧骄傲脸）: 3

**Q10. [E2]** 你的恋爱对象是一个尊老爱幼，温柔敦厚，洁身自好，光明磊落，大义凛然，能言善辩，口才流利，观察入微，见多识广，博学多才，诲人不倦，和蔼可亲，平易近人，心地善良，慈...
  - 就算ta再优秀我也不会陷入太深。: 1
  - 会介于A和C之间。: 2
  - 会非常珍惜ta，也许会变成恋爱脑。: 3

**Q11. [E3]** 恋爱后，对象非常黏人，你作何感想？
  - 那很爽了: 1
  - 都行无所谓: 2
  - 我更喜欢保留独立空间: 3

**Q12. [E3]** 我在任何关系里都很重视个人空间
  - 我更喜欢依赖与被依赖: 1
  - 看情况: 2
  - 是的！（斩钉截铁地说道）: 3

**Q13. [A1]** 大多数人是善良的
  - 其实邪恶的人心比世界上的痔疮更多。: 1
  - 也许吧。: 2
  - 是的，我愿相信好人更多。: 3

**Q14. [A1]** 你走在街上，一位萌萌的小女孩蹦蹦跳跳地朝你走来（正脸、侧脸看都萌，用vivo、苹果、华为、OPPO手机看都萌，实在是非常萌的那种），她递给你一根棒棒糖，此时你作...
  - 呜呜她真好真可爱！居然给我棒棒糖！: 3
  - 一脸懵逼，作挠头状: 2
  - 这也许是一种新型诈骗？还是走开为好。: 1

**Q15. [A2]** 快考试了，学校规定必须上晚自习，请假会扣分，但今晚你约了女/男神一起玩《绝地求生：刺激战场》（一款刺激的游戏），你怎么办？
  - 翘了！反正就一次！: 1
  - 干脆请个假吧。: 2
  - 都快考试了还去啥。: 3

**Q16. [A2]** 我喜欢打破常规，不喜欢被束缚
  - 认同: 1
  - 保持中立: 2
  - 不认同: 3

**Q17. [A3]** 我做事通常有目标。
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q18. [A3]** 突然某一天，我发现人生哪有什么真正的意义，某种程度，人不过是和动物一样被各种欲望支配着，被激素控制着，饿了就吃，困了就睡，只是一种无聊又低级的生物罢了，本质跟猫...
  - 是这样的。: 1
  - 也许是，也许不是。: 2
  - 这简直是胡扯: 3

**Q19. [Ac1]** 我做事主要为了取得成果和进步，而不是避免麻烦和风险。
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q20. [Ac1]** 你因便秘坐在马桶上（已长达30分钟），拉不出很难受。此时你更像
  - 再坐三十分钟看看，说不定就有了。: 1
  - 用力拍打自己的屁股并说：“死屁股，快拉啊！”: 2
  - 使用开塞露，快点拉出来才好。: 3

**Q21. [Ac2]** 我做决定比较果断，不喜欢犹豫
  - 不认同: 1
  - 中立: 2
  - 认同: 3

**Q22. [Ac2]** 此题没有题目，请盲选
  - 反复思考后感觉应该选A？: 1
  - 啊，要不选B？: 2
  - 不会就选C？: 3

**Q23. [Ac3]** 别人说你“执行力强”，你内心更接近哪句？
  - 我被逼到最后确实执行力超强。。。: 1
  - 啊，有时候吧。: 2
  - 是的，事情本来就该被推进: 3

**Q24. [Ac3]** 我做事常常有计划，____
  - 然而计划不如变化快。: 1
  - 有时能完成，有时不能。: 2
  - 我讨厌被打破计划。: 3

**Q25. [So1]** 你因玩《第五人格》（一款刺激的游戏）而结识许多网友，并被邀请线下见面，你的想法是？
  - 网上口嗨下就算了，真见面还是有点忐忑。: 1
  - 见网友也挺好，反正谁来聊我就聊两句。: 2
  - 我会打扮一番并热情聊天，万一呢，我是说万一呢？: 3

**Q26. [So1]** 朋友带了ta的朋友一起来玩，你最可能的状态是
  - 对“朋友的朋友”天然有点距离感，怕影响二人关系: 1
  - 看对方，能玩就玩。: 2
  - 朋友的朋友应该也算我的朋友！要热情聊天: 3

**Q27. [So2]** 我和人相处主打一个电子围栏，靠太近会自动报警。
  - 认同: 3
  - 中立: 2
  - 不认同: 1

**Q28. [So2]** 我渴望和我信任的人关系密切，熟得像失散多年的亲戚。
  - 认同: 1
  - 中立: 2
  - 不认同: 3

**Q29. [So3]** 有时候你明明对一件事有不同的、负面的看法，但最后没说出来。多数情况下原因是：
  - 这种情况较少。: 1
  - 可能碍于情面或者关系。: 2
  - 不想让别人知道自己是个阴暗的人。: 3

**Q30. [So3]** 我在不同人面前会表现出不一样的自己
  - 不认同: 1
  - 中立: 2
  - 认同: 3

### 5.2 特殊题目（饮酒触发）

**drink_gate_q1** [drink_gate] 您平时有什么爱好？
  - 吃喝拉撒: 1
  - 艺术爱好: 2
  - 饮酒: 3
  - 健身: 4

**drink_gate_q2** [drink_trigger] 您对饮酒的态度是？
  - 小酌怡情，喝不了太多。: 1
  - 我习惯将白酒灌在保温杯，当白开水喝，酒精令我信服。: 2

### 5.3 25种人格类型完整列表

| 序号 | 代码 | 中文名 | Pattern |
|------|------|--------|---------|
| 1 | CTRL | 拿捏者 | HHH-HMH-MHH-HHH-MHM |
| 2 | ATM-er | 送钱者 | HHH-HHM-HHH-HMH-MHL |
| 3 | Dior-s | 雕丝 | MHM-MMH-MHM-HMH-LHL |
| 4 | BOSS | 领导者 | HHH-HMH-MMH-HHH-LHL |
| 5 | THAN-K | 感恩者 | MHM-HMM-HHM-MMH-MHL |
| 6 | OH-NO | 哦不人 | HHL-LMH-LHH-HHM-LHL |
| 7 | GOGO | 行人 | HHM-HMH-MMH-HHH-MHM |
| 8 | SEXY | 尤物 | HMH-HHL-HMM-HMM-HLH |
| 9 | LOVE-R | 多情者 | MLH-LHL-HLH-MLM-MLH |
| 10 | MUM | 妈妈 | MMH-MHL-HMM-LMM-HLL |
| 11 | FAKE | 伪人 | HLM-MML-MLM-MLM-HLH |
| 12 | OG8K | 无所谓人 | MMH-MMM-HML-LMM-MML |
| 13 | MALO | 吗喽 | MLH-MHM-MLH-MLH-LMH |
| 14 | JOKE-R | 小丑 | LLH-LHL-LML-LLL-MLM |
| 15 | WOC! | 握草人 | HHL-HMH-MMH-HHM-LHH |
| 16 | THIN-K | 思考者 | HHL-HMH-MLH-MHM-LHH |
| 17 | SHIT | 愤世者 | HHL-HLH-LMM-HHM-LHH |
| 18 | ZZZZ | 装死者 | MHL-MLH-LML-MML-LHM |
| 19 | POOR | 贫困者 | HHL-MLH-LMH-HHH-LHL |
| 20 | MONK | 僧人 | HHL-LLH-LLM-MML-LHM |
| 21 | IMSB | 傻者 | LLM-LMM-LLL-LLL-MLM |
| 22 | SOLO | 孤儿 | LML-LLH-LHL-LML-LHM |
| 23 | FU?K | 草者 | MLL-LHL-LLM-MLL-HLH |
| 24 | DEAD | 死者 | LLL-LLM-LML-LLL-LHM |
| 25 | IMFW | 废物 | LLH-LHL-LML-LLL-MLL |


---

## 6. 技术要点总结

### 6.1 核心算法

| 算法 | 用途 | 复杂度 |
|------|------|--------|
| 维度求和 | 计算15维原始得分 | O(n) |
| 等级映射 | 得分→L/M/H | O(1) |
| 曼哈顿距离 | 向量相似度计算 | O(15) |
| 排序匹配 | 找出最佳类型 | O(25×15) |

### 6.2 数据特点

- **维度设计**：5大模型×3维度 = 15维评估体系
- **题目数量**：30主题+2特殊题 = 32题
- **人格类型**：25标准+2隐藏 = 27种
- **评分范围**：每维度2-6分，3等级划分

### 6.3 扩展性

- 修改`questions.json`可定制题目
- 修改`types.json`可添加新类型
- 修改`config.json`可调整评分阈值
- `engine.js`纯函数设计，易于测试和复用

---

## 7. 文件清单

| 文件 | 路径 | 说明 |
|------|------|------|
| questions.json | /mnt/okcomputer/output/questions.json | 题目数据 |
| types.json | /mnt/okcomputer/output/types.json | 人格类型 |
| dimensions.json | /mnt/okcomputer/output/dimensions.json | 维度定义 |
| config.json | /mnt/okcomputer/output/config.json | 评分配置 |
| engine.js | /mnt/okcomputer/output/engine.js | JS评分引擎 |
| sbti.py | GitHub sing1ee/sbti-skill | Python实现 |

---

*报告生成时间：2025年*
*数据来源：GitHub - pingfanfan/SBTI & sing1ee/sbti-skill*
