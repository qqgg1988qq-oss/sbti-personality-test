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

    switchScreen('result');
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
        // 使用 html2canvas 捕获结果卡片
        const canvas = await html2canvas(DOM.result.card, {
            backgroundColor: '#3d3d3d',
            scale: 2,
            useCORS: true
        });

        // 显示预览
        DOM.modal.preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.alt = 'SBTI 人格测试结果';
        DOM.modal.preview.appendChild(img);

        // 保存 canvas 引用供下载使用
        DOM.modal.preview.dataset.canvas = canvas.toDataURL('image/png');
    } catch (error) {
        console.error('生成分享图失败:', error);
        DOM.modal.preview.innerHTML = '<p style="color: #ff6b6b;">生成图片失败，请重试</p>';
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
