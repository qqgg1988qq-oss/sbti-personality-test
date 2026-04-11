/**
 * SBTI 人格测试 - 主应用
 */

// 应用状态
const AppState = {
    currentScreen: 'welcome',
    currentQuestionIndex: 0,
    answers: {},
    questionOrder: [],
    drinkGateState: {
        q1Index: -1,
        q1Answer: null,
        q2Shown: false
    },
    result: null,
    radarChart: null
};

// DOM 元素缓存
const DOM = {
    screens: {
        welcome: document.getElementById('welcome-screen'),
        quiz: document.getElementById('quiz-screen'),
        loading: document.getElementById('loading-screen'),
        result: document.getElementById('result-screen')
    },
    welcome: {
        startBtn: document.getElementById('start-btn')
    },
    quiz: {
        progressFill: document.getElementById('progress-fill'),
        currentNum: document.getElementById('current-num'),
        totalNum: document.getElementById('total-num'),
        qNum: document.getElementById('q-num'),
        questionText: document.getElementById('question-text'),
        optionsContainer: document.getElementById('options-container'),
        prevBtn: document.getElementById('prev-btn'),
        nextBtn: document.getElementById('next-btn')
    },
    result: {
        code: document.getElementById('result-code'),
        name: document.getElementById('result-name'),
        intro: document.getElementById('result-intro'),
        desc: document.getElementById('result-desc'),
        mode: document.getElementById('result-mode'),
        radarCanvas: document.getElementById('radar-chart'),
        rankingsList: document.getElementById('rankings-list'),
        shareBtn: document.getElementById('share-btn'),
        restartBtn: document.getElementById('restart-btn'),
        card: document.getElementById('result-card')
    },
    modal: {
        el: document.getElementById('share-modal'),
        closeBtn: document.querySelector('.modal-close'),
        preview: document.getElementById('share-preview'),
        downloadBtn: document.getElementById('download-btn')
    }
};

/**
 * 初始化应用
 */
async function init() {
    const loaded = await DataLoader.loadAll();
    if (!loaded) {
        alert('数据加载失败，请刷新页面重试');
        return;
    }

    // 设置总题数
    const mainQuestions = DataLoader.getMainQuestions();
    DOM.quiz.totalNum.textContent = mainQuestions.length + 1; // +1 for potential drink gate q2

    // 绑定事件
    bindEvents();
}

/**
 * 绑定事件处理
 */
function bindEvents() {
    // 首页
    DOM.welcome.startBtn.addEventListener('click', startQuiz);

    // 测试页导航
    DOM.quiz.prevBtn.addEventListener('click', goToPrevQuestion);
    DOM.quiz.nextBtn.addEventListener('click', goToNextQuestion);

    // 结果页
    DOM.result.shareBtn.addEventListener('click', openShareModal);
    DOM.result.restartBtn.addEventListener('click', restartQuiz);

    // 模态框
    DOM.modal.closeBtn.addEventListener('click', closeShareModal);
    DOM.modal.el.querySelector('.modal-overlay').addEventListener('click', closeShareModal);
    DOM.modal.downloadBtn.addEventListener('click', downloadShareImage);
}

/**
 * 切换屏幕
 */
function switchScreen(screenName) {
    Object.values(DOM.screens).forEach(screen => screen.classList.remove('active'));
    DOM.screens[screenName].classList.add('active');
    AppState.currentScreen = screenName;

    // 滚动到顶部
    window.scrollTo(0, 0);
}

/**
 * 开始测试
 */
function startQuiz() {
    // 重置状态
    AppState.currentQuestionIndex = 0;
    AppState.answers = {};
    AppState.drinkGateState = { q1Index: -1, q1Answer: null, q2Shown: false };

    // 生成随机题目顺序
    const mainQuestions = DataLoader.getMainQuestions();
    const drinkGateQ1 = DataLoader.getDrinkGateQ1();

    // 随机排序主问题
    const shuffled = [...mainQuestions].sort(() => Math.random() - 0.5);

    // 随机插入 drink_gate_q1
    const insertIndex = Math.floor(Math.random() * (shuffled.length + 1));
    shuffled.splice(insertIndex, 0, drinkGateQ1);

    AppState.questionOrder = shuffled;
    AppState.drinkGateState.q1Index = insertIndex;

    // 切换到测试页
    switchScreen('quiz');
    renderQuestion();
}

/**
 * 获取当前题目
 */
function getCurrentQuestion() {
    return AppState.questionOrder[AppState.currentQuestionIndex];
}

/**
 * 渲染当前题目
 */
function renderQuestion() {
    const question = getCurrentQuestion();
    const isAnswered = AppState.answers[question.id] !== undefined;

    // 更新进度
    const progress = ((AppState.currentQuestionIndex + 1) / AppState.questionOrder.length) * 100;
    DOM.quiz.progressFill.style.width = `${progress}%`;
    DOM.quiz.currentNum.textContent = String(AppState.currentQuestionIndex + 1).padStart(2, '0');
    DOM.quiz.qNum.textContent = String(AppState.currentQuestionIndex + 1).padStart(2, '0');

    // 显示题目
    DOM.quiz.questionText.textContent = question.text;

    // 渲染选项
    DOM.quiz.optionsContainer.innerHTML = '';
    question.options.forEach((option, index) => {
        const btn = document.createElement('button');
        btn.className = 'option-btn';
        if (isAnswered && AppState.answers[question.id] === option.value) {
            btn.classList.add('selected');
        }

        btn.innerHTML = `
            <span class="option-indicator">${String.fromCharCode(65 + index)}</span>
            <span class="option-text">${option.label}</span>
        `;

        btn.addEventListener('click', () => selectOption(option.value));
        DOM.quiz.optionsContainer.appendChild(btn);
    });

    // 更新导航按钮
    DOM.quiz.prevBtn.disabled = AppState.currentQuestionIndex === 0;
    DOM.quiz.nextBtn.disabled = !isAnswered;
    DOM.quiz.nextBtn.innerHTML = AppState.currentQuestionIndex === AppState.questionOrder.length - 1
        ? '<span>查看结果</span><span class="nav-arrow">▶</span>'
        : '<span>下一题</span><span class="nav-arrow">▶</span>';
}

/**
 * 选择选项
 */
function selectOption(value) {
    const question = getCurrentQuestion();
    AppState.answers[question.id] = value;

    // 处理 drink gate 逻辑
    if (question.id === 'drink_gate_q1') {
        AppState.drinkGateState.q1Answer = value;
        const drinkGateConfig = DataLoader.getDrinkGateConfig();

        if (value === drinkGateConfig.triggerValue) {
            // 选择饮酒，需要插入 q2
            if (!AppState.drinkGateState.q2Shown) {
                const drinkGateQ2 = DataLoader.getDrinkGateQ2();
                AppState.questionOrder.splice(AppState.currentQuestionIndex + 1, 0, drinkGateQ2);
                AppState.drinkGateState.q2Shown = true;
                DOM.quiz.totalNum.textContent = AppState.questionOrder.length;
            }
        } else {
            // 取消选择饮酒，移除 q2（如果已插入）
            if (AppState.drinkGateState.q2Shown) {
                const q2Index = AppState.questionOrder.findIndex(q => q.id === 'drink_gate_q2');
                if (q2Index > AppState.currentQuestionIndex) {
                    AppState.questionOrder.splice(q2Index, 1);
                    delete AppState.answers['drink_gate_q2'];
                    AppState.drinkGateState.q2Shown = false;
                    DOM.quiz.totalNum.textContent = AppState.questionOrder.length;
                }
            }
        }
    }

    // 重新渲染以更新选中状态
    renderQuestion();

    // 自动进入下一题（延迟一点让用户看到选中效果）
    setTimeout(() => {
        if (AppState.currentQuestionIndex < AppState.questionOrder.length - 1) {
            goToNextQuestion();
        }
    }, 300);
}

/**
 * 上一题
 */
function goToPrevQuestion() {
    if (AppState.currentQuestionIndex > 0) {
        AppState.currentQuestionIndex--;
        renderQuestion();
    }
}

/**
 * 下一题
 */
function goToNextQuestion() {
    const currentQuestion = getCurrentQuestion();
    if (AppState.answers[currentQuestion.id] === undefined) {
        return; // 未选择不能前进
    }

    if (AppState.currentQuestionIndex < AppState.questionOrder.length - 1) {
        AppState.currentQuestionIndex++;
        renderQuestion();
    } else {
        // 最后一题，计算结果
        calculateResult();
    }
}

/**
 * 计算结果
 */
function calculateResult() {
    switchScreen('loading');

    // 模拟计算延迟
    setTimeout(() => {
        const questions = DataLoader.getMainQuestions();
        const drinkGateConfig = DataLoader.getDrinkGateConfig();

        // 检查是否触发酒鬼人格
        const drinkGateQ2Answer = AppState.answers['drink_gate_q2'];
        const isDrunk = drinkGateQ2Answer === drinkGateConfig.drunkTriggerValue;

        // 使用评分引擎
        const scores = calcDimensionScores(AppState.answers, questions);
        const thresholds = DataLoader.getScoringConfig().levelThresholds;
        const userLevels = scoresToLevels(scores, thresholds);
        const dimOrder = DataLoader.getDimensionOrder();
        const standardTypes = DataLoader.getStandardTypes();
        const specialTypes = DataLoader.getSpecialTypes();

        const result = determineResult(userLevels, dimOrder, standardTypes, specialTypes, { isDrunk });

        AppState.result = {
            ...result,
            userLevels,
            scores
        };

        showResult();
    }, 1500);
}

/**
 * 显示结果
 */
function showResult() {
    const { primary, secondary, rankings, mode, userLevels } = AppState.result;

    // 基本信息
    DOM.result.code.textContent = primary.code;
    DOM.result.name.textContent = primary.cn;
    DOM.result.intro.textContent = primary.intro;
    DOM.result.desc.textContent = primary.desc;

    // 加载角色图片
    loadCharacterImage(primary.code);

    // 生成人格标签
    generatePersonalityTags(primary, userLevels);

    // 模式提示
    DOM.result.mode.className = 'result-mode';
    if (mode === 'drunk') {
        DOM.result.mode.classList.add('drunk');
        DOM.result.mode.textContent = '🍺 隐藏人格触发：酒鬼模式';
    } else if (mode === 'fallback') {
        DOM.result.mode.classList.add('fallback');
        DOM.result.mode.textContent = '😄 脑回路过于清奇，傻乐者兜底';
    }

    // 绘制雷达图
    renderRadarChart(userLevels);

    // 相似度排名（显示前3）
    renderRankings(rankings.slice(0, 3));

    // 初始化标签页
    initTabs();

    switchScreen('result');
}

/**
 * 加载角色图片
 * 图片命名格式: CODE-中文名.png
 */
function loadCharacterImage(code) {
    const img = document.getElementById('character-image');
    const placeholder = document.getElementById('character-placeholder');

    // 特殊字符处理 (FU?K -> FU_K)
    const sanitizedCode = code.replace(/\?/g, '_');

    // 获取人格中文名
    const typeNames = {
        'CTRL': '拿捏者', 'ATM-er': '送钱者', 'Dior-s': '雕丝',
        'BOSS': '领导者', 'THAN-K': '感恩者', 'OH-NO': '哦不人',
        'GOGO': '行者', 'SEXY': '尤物', 'LOVE-R': '多情者',
        'MUM': '妈妈', 'FAKE': '伪人', 'OG8K': '无所谓人',
        'MALO': '吗喽', 'JOKE-R': '小丑', 'WOC!': '握草人',
        'THIN-K': '思考者', 'SHIT': '愤世者', 'ZZZZ': '装死者',
        'POOR': '贫困者', 'MONK': '僧人', 'IMSB': '傻者',
        'SOLO': '孤儿', 'FU?K': '草者', 'DEAD': '死者',
        'IMFW': '废物', 'HHHH': '傻乐者', 'DRUNK': '酒鬼',
        'OJBK': '无所谓人'
    };

    const cnName = typeNames[code] || '';
    const imagePath = `assets/characters/${sanitizedCode}-${cnName}.png`;

    // 设置跨域属性，确保 html2canvas 可以捕获
    img.crossOrigin = 'anonymous';

    img.onload = function() {
        img.style.display = 'block';
        placeholder.style.display = 'none';
    };

    img.onerror = function() {
        // 图片不存在时显示占位符
        img.style.display = 'none';
        placeholder.style.display = 'flex';
        placeholder.querySelector('.placeholder-hint').textContent = '暂无形象图';
    };

    img.src = imagePath;
}

/**
 * 生成人格标签
 */
function generatePersonalityTags(primary, userLevels) {
    const tagsContainer = document.getElementById('personality-tags');
    tagsContainer.innerHTML = '';

    // 根据人格代码生成标签
    const tagMap = {
        'CTRL': ['控制欲强', '领导型', '完美主义'],
        'ATM-er': ['付出型', '可靠', '老好人'],
        'Dior-s': ['躺平', '哲学家', '反消费'],
        'BOSS': ['野心家', '高效', '目标导向'],
        'THAN-K': ['感恩', '正能量', '温暖'],
        'OH-NO': ['焦虑', '谨慎', '风险规避'],
        'GOGO': ['行动派', '执行力', '冲动'],
        'SEXY': ['魅力', '自信', '吸引力'],
        'LOVE-R': ['浪漫', '多情', '理想主义'],
        'MUM': ['母性', '照顾者', '温暖'],
        'FAKE': ['社交面具', '适应性强', '复杂'],
        'OG8K': ['佛系', '随和', '无所谓'],
        'MALO': ['猴子', '活泼', '不守规矩'],
        'JOKE-R': ['幽默', '小丑', '开心果'],
        'WOC!': ['震惊体', '围观', '不干涉'],
        'THIN-K': ['思考者', '理性', '分析型'],
        'SHIT': ['愤世', '行动派', '嘴硬心软'],
        'ZZZZ': ['拖延症', '死线战士', '嗜睡'],
        'POOR': ['专注', '极简', '资源集中'],
        'MONK': ['无欲', '独处', '清净'],
        'IMSB': ['自我怀疑', '犹豫', '内心戏'],
        'SOLO': ['孤独', '独立', '自我保护'],
        'FU?K': ['叛逆', '狂野', '生命力'],
        'DEAD': ['虚无', '无欲', '淡定'],
        'IMFW': ['敏感', '需要呵护', '珍宝'],
        'HHHH': ['奇葩', '脑洞大', '不可预测'],
        'DRUNK': ['酒鬼', '放纵', '热情']
    };

    const tags = tagMap[primary.code] || ['独特', '个性'];

    tags.forEach(tagText => {
        const tag = document.createElement('span');
        tag.className = 'tag';
        tag.textContent = tagText;
        tagsContainer.appendChild(tag);
    });
}

/**
 * 初始化标签页
 */
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.dataset.tab;

            // 切换按钮状态
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // 切换内容
            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `tab-${targetTab}`) {
                    content.classList.add('active');
                }
            });

            // 如果切换到雷达图，需要刷新图表
            if (targetTab === 'radar' && AppState.radarChart) {
                AppState.radarChart.resize();
            }
        });
    });

    // 默认激活第一个标签
    tabBtns[0]?.classList.add('active');
    tabContents[0]?.classList.add('active');
}

/**
 * 渲染雷达图
 */
function renderRadarChart(userLevels) {
    const dimOrder = DataLoader.getDimensionOrder();
    const dimDefinitions = DataLoader.getDimensionDefinitions();

    // 准备数据
    const data = dimOrder.map(dim => {
        const level = userLevels[dim] || 'M';
        return level === 'H' ? 3 : level === 'M' ? 2 : 1;
    });

    const labels = dimOrder.map(dim => dimDefinitions[dim]?.name || dim);

    // 销毁旧图表
    if (AppState.radarChart) {
        AppState.radarChart.destroy();
    }

    // 创建新图表
    const ctx = DOM.result.radarCanvas.getContext('2d');
    AppState.radarChart = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: labels,
            datasets: [{
                label: '你的维度分布',
                data: data,
                backgroundColor: 'rgba(255, 107, 107, 0.3)',
                borderColor: '#ff6b6b',
                borderWidth: 3,
                pointBackgroundColor: '#4ecdc4',
                pointBorderColor: '#000',
                pointBorderWidth: 2,
                pointSize: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                r: {
                    beginAtZero: true,
                    min: 0,
                    max: 3,
                    ticks: {
                        stepSize: 1,
                        callback: function(value) {
                            return value === 1 ? 'L' : value === 2 ? 'M' : value === 3 ? 'H' : '';
                        },
                        color: '#a0a0a0',
                        font: { size: 12 }
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.1)'
                    },
                    angleLines: {
                        color: 'rgba(255, 255, 255, 0.2)'
                    },
                    pointLabels: {
                        color: '#f7f7f7',
                        font: {
                            size: 11,
                            family: 'ZCOOL KuaiLe'
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
}

/**
 * 渲染排名
 */
function renderRankings(rankings) {
    DOM.result.rankingsList.innerHTML = '';

    rankings.forEach((type, index) => {
        const item = document.createElement('div');
        item.className = `ranking-item top${index + 1}`;
        item.innerHTML = `
            <span class="ranking-rank">#${index + 1}</span>
            <span class="ranking-code">${type.code}</span>
            <span class="ranking-name">${type.cn}</span>
            <span class="ranking-similarity">${type.similarity}%</span>
        `;
        DOM.result.rankingsList.appendChild(item);
    });
}

/**
 * 打开分享模态框
 */
function openShareModal() {
    DOM.modal.el.classList.add('active');

    // 生成分享图
    generateShareImage();
}

/**
 * 关闭分享模态框
 */
function closeShareModal() {
    DOM.modal.el.classList.remove('active');
}

/**
 * 生成分享图
 */
async function generateShareImage() {
    try {
        // 临时隐藏占位符，确保只捕获实际显示的内容
        const placeholder = document.getElementById('character-placeholder');
        const charImage = document.getElementById('character-image');
        const originalPlaceholderDisplay = placeholder.style.display;

        // 如果图片还没加载好，使用占位符状态
        if (charImage.style.display === 'none') {
            placeholder.style.display = 'flex';
        }

        // 使用 html2canvas 捕获结果区域
        const elementToCapture = document.querySelector('.result-content');
        const canvas = await html2canvas(elementToCapture, {
            backgroundColor: '#2d2d2d',
            scale: 2,
            useCORS: true,
            allowTaint: true,
            logging: false,
            onclone: function(clonedDoc) {
                // 在克隆的文档中确保样式正确
                const clonedImg = clonedDoc.getElementById('character-image');
                if (clonedImg) {
                    clonedImg.crossOrigin = 'anonymous';
                }
            }
        });

        // 恢复占位符状态
        placeholder.style.display = originalPlaceholderDisplay;

        // 显示预览
        DOM.modal.preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.alt = 'SBTI 人格测试结果';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        DOM.modal.preview.appendChild(img);

        // 保存 canvas 引用供下载使用
        DOM.modal.preview.dataset.canvas = canvas.toDataURL('image/png');
    } catch (error) {
        console.error('生成分享图失败:', error);
        DOM.modal.preview.innerHTML = '<p style="color: #ff6b6b;">生成图片失败，请重试<br>错误: ' + error.message + '</p>';
    }
}

/**
 * 下载分享图
 */
function downloadShareImage() {
    const dataUrl = DOM.modal.preview.dataset.canvas;
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.download = `SBTI-${AppState.result.primary.code}-人格测试结果.png`;
    link.href = dataUrl;
    link.click();
}

/**
 * 重新开始测试
 */
function restartQuiz() {
    // 清理图表
    if (AppState.radarChart) {
        AppState.radarChart.destroy();
        AppState.radarChart = null;
    }

    // 回到首页
    switchScreen('welcome');
}

// 启动应用
document.addEventListener('DOMContentLoaded', init);
