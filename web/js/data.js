/**
 * SBTI 数据加载模块
 */

const DataLoader = {
    config: null,
    questions: null,
    types: null,
    dimensions: null,

    async loadAll() {
        try {
            const [configRes, questionsRes, typesRes, dimensionsRes] = await Promise.all([
                fetch('config.json'),
                fetch('questions.json'),
                fetch('types.json'),
                fetch('dimensions.json')
            ]);

            this.config = await configRes.json();
            this.questions = await questionsRes.json();
            this.types = await typesRes.json();
            this.dimensions = await dimensionsRes.json();

            return true;
        } catch (error) {
            console.error('Failed to load data:', error);
            return false;
        }
    },

    getMainQuestions() {
        return this.questions.main;
    },

    getSpecialQuestions() {
        return this.questions.special;
    },

    getDrinkGateQ1() {
        return this.questions.special.find(q => q.id === 'drink_gate_q1');
    },

    getDrinkGateQ2() {
        return this.questions.special.find(q => q.id === 'drink_gate_q2');
    },

    getStandardTypes() {
        return this.types.standard;
    },

    getSpecialTypes() {
        return this.types.special;
    },

    getDimensionOrder() {
        return this.dimensions.order;
    },

    getDimensionDefinitions() {
        return this.dimensions.definitions;
    },

    getScoringConfig() {
        return this.config.scoring;
    },

    getDisplayConfig() {
        return this.config.display;
    },

    getDrinkGateConfig() {
        return this.config.drinkGate;
    }
};

window.DataLoader = DataLoader;
