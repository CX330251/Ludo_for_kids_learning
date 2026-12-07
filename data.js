const GAME_DATA_CONFIG = {
    questions: [
        { 题目: "1+1=?", 答案: "2", 类型: "math", 类型2: "normal" },
        { 题目: "1+3=?", 答案: "4", 类型: "math", 类型2: "normal" },
        { 题目: "5X6=?", 答案: "30", 类型: "math", 类型2: "normal" },
        { 题目: "读出这个汉字并组词：“开”", 答案: "开", 类型: "chinese", 类型2: "normal" },
        { 题目: "计算 (5+5) X3=?", 答案: "30", 类型: "math", 类型2: "challenge" },
        { 题目: "计算 (7+5) X2=?", 答案: "24", 类型: "math", 类型2: "challenge" },
        { 题目: "计算 6-3X1=?", 答案: "3", 类型: "math", 类型2: "challenge" },
        { 题目: "给“森林”写拼音", 答案: "sen lin", 类型: "chinese", 类型2: "challenge" }
    ],
    cards: [
        { cardID: "001", 类型: "buff", 作用: "前进两格", 金币价值: 50, 目标类型: "任选" },
        { cardID: "003", 类型: "buff", 作用: "获得50金币", 金币价值: 50, 目标类型: "任选" },
        { cardID: "004", 类型: "debuff", 作用: "倒退两格", 金币价值: 50, 目标类型: "任选" },
        { cardID: "005", 类型: "debuff", 作用: "失去50金币", 金币价值: 50, 目标类型: "任选" }
    ],
    settings: {
        total_cells: 60,
        bot_correct_rate: 0.8,
        challenge_reward: 20
    }
};
