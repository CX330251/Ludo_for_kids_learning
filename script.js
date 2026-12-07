const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const COLORS = {
    grass: '#7fb069',
    pathBorder: '#3e2723',
    cellNormal: '#fff',
    cellChallenge: '#ffd54f',
    cellBuff: '#81c784',
    cellDebuff: '#ff8a65',
    text: '#3e2723',
    finish: '#fff'
};

let gameData = {
    cells: [],
    pathPoints: [],
    playerPos: 0,
    botPos: 0,
    coins: 0,
    botCoins: 0,
    inventory: [],
    availableCards: [],
    activeCard: null,
    assets: {
        playerImg: new Image(),
        botImg: new Image()
    },
    currentQuestion: null,
    isAnimating: false,
    isChallengeQuestion: false,
    wrongAttempts: 0
};

function showPanel(id) {
    document.getElementById(id).style.display = 'block';
}

function updateUI() {
    document.getElementById('coin-count').innerText = gameData.coins;
    document.getElementById('bot-coin-count').innerText = gameData.botCoins;
    renderInventory();
}

async function startTurn(isChallenge = false) {
    if (gameData.isAnimating) return;
    gameData.isChallengeQuestion = isChallenge;
    gameData.wrongAttempts = 0;
    const type2 = isChallenge ? 'challenge' : 'normal';
    const filtered = GAME_DATA_CONFIG.questions.filter(q => q.类型2 === type2);
    gameData.currentQuestion = filtered[Math.floor(Math.random() * filtered.length)];
    updateQuestionPanel();
    showPanel('question-panel');
}

function updateQuestionPanel() {
    const chanceText = ` (剩余机会: ${3 - gameData.wrongAttempts})`;
    document.getElementById('q-type').innerText = (gameData.isChallengeQuestion ? "🏆 挑战格难度 - " : "") + (gameData.currentQuestion.类型 === 'math' ? "🧮 数学挑战" : "📖 汉字挑战") + chanceText;
    document.getElementById('q-content').innerText = gameData.currentQuestion.题目;
    document.getElementById('q-input').value = "";
}

function submitAnswer() {
    const userAns = document.getElementById('q-input').value.trim();
    const correctAns = gameData.currentQuestion.答案.toString();
    if (userAns === correctAns) {
        document.getElementById('question-panel').style.display = 'none';
        if (gameData.isChallengeQuestion) {
            gameData.coins += GAME_DATA_CONFIG.settings.challenge_reward; updateUI();
            alert(`挑战成功！获得 ${GAME_DATA_CONFIG.settings.challenge_reward} 金币！`);
            gameData.isChallengeQuestion = false;
            triggerBotTurn();
        } else { processMove(true); }
    } else {
        gameData.wrongAttempts++;
        if (gameData.wrongAttempts >= 3) {
            document.getElementById('question-panel').style.display = 'none';
            showPanel('event-panel');
            document.getElementById('event-title').innerText = "机会用光啦";
            document.getElementById('event-desc').innerText = "连续答错3次！请自觉抄写题目和答案10遍哦。";
            const btn = document.querySelector('#event-panel .btn-wood');
            btn.onclick = () => { closePanel('event-panel'); triggerBotTurn(); btn.onclick = () => closePanel('event-panel'); };
            gameData.isChallengeQuestion = false;
        } else {
            alert(`答错啦！再试一次吧。你还有 ${3 - gameData.wrongAttempts} 次机会。`);
            document.getElementById('q-input').value = "";
            updateQuestionPanel();
        }
    }
}

async function processMove(isCorrect) {
    gameData.isAnimating = true;
    if (isCorrect) {
        let steps = Math.floor(Math.random() * 6) + 1;
        showDice(steps);
        await moveCharacter('player', steps);
    }
    triggerBotTurn();
}

function notifyTurn(who, callback) {
    const title = "📢 回合提醒";
    const desc = who === 'player' ? "🌟 轮到你啦！快去掷骰子吧。" : "🐶 轮到小狗啦！看看它表现如何。";
    document.getElementById('event-title').innerText = title;
    document.getElementById('event-desc').innerText = desc;
    const btn = document.querySelector('#event-panel .btn-wood');
    btn.onclick = () => {
        closePanel('event-panel');
        if (callback) callback();
        btn.onclick = () => closePanel('event-panel'); 
    };
    showPanel('event-panel');
}

async function triggerBotTurn() {
    gameData.isAnimating = true; 
    notifyTurn('bot', () => {
        setTimeout(async () => {
            const botCorrect = Math.random() < GAME_DATA_CONFIG.settings.bot_correct_rate;
            if (botCorrect) {
                let botSteps = Math.floor(Math.random() * 6) + 1;
                await moveCharacter('bot', botSteps);
            }
            gameData.isAnimating = false;
            notifyTurn('player');
        }, 2000);
    });
}

function showDice(num) {
    const diceEl = document.getElementById('dice-result');
    const faces = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣'];
    diceEl.innerText = faces[num-1];
    diceEl.style.display = 'block';
    setTimeout(() => diceEl.style.display = 'none', 2000);
}

async function moveCharacter(who, steps) {
    const key = who === 'player' ? 'playerPos' : 'botPos';
    for (let i = 0; i < steps; i++) {
        if (gameData[key] < 59) {
            gameData[key]++;
            draw();
            await new Promise(r => setTimeout(r, 430));
        }
    }
    await checkCellEffect(who);
}

async function moveBackwards(who, steps) {
    const key = who === 'player' ? 'playerPos' : 'botPos';
    for (let i = 0; i < steps; i++) {
        if (gameData[key] > 0) {
            gameData[key]--;
            draw();
            await new Promise(r => setTimeout(r, 430));
        }
    }
}

async function checkCellEffect(who) {
    const pos = who === 'player' ? gameData.playerPos : gameData.botPos;
    const type = gameData.cells[pos];
    let title = "", desc = "", effectAction = null;
    if (type === "buff格") {
        const effects = [
            { t: "捡到钱包", d: "获得 20 金币！", a: () => { if(who==='player') gameData.coins += 20; else gameData.botCoins += 20; updateUI(); } },
            { t: "顺风车", d: "太棒了，额外前进 2 格！", a: () => moveCharacter(who, 2) }
        ];
        const e = effects[Math.floor(Math.random() * effects.length)];
        title = "🌟 " + e.t; desc = e.d; effectAction = e.a;
    } else if (type === "debuff格") {
        const effects = [
            { t: "踩到西瓜皮", d: "哎呀，滑倒了，后退 2 格！", a: () => moveBackwards(who, 2) },
            { t: "丢了钱包", d: "不小心丢了 10 金币...", a: () => { if(who==='player') gameData.coins = Math.max(0, gameData.coins - 10); else gameData.botCoins = Math.max(0, gameData.botCoins - 10); updateUI(); } }
        ];
        const e = effects[Math.floor(Math.random() * effects.length)];
        title = "⚠️ " + e.t; desc = e.d; effectAction = e.a;
    } else if (type === "挑战格") {
        if (who === 'player') {
            title = "🔥 极限挑战"; desc = "踩到了挑战格！请先完成一道难题挑战！答对奖励金币！";
            const btn = document.querySelector('#event-panel .btn-wood');
            btn.onclick = () => { closePanel('event-panel'); startTurn(true); btn.onclick = () => closePanel('event-panel'); };
        } else { gameData.botCoins += 10; updateUI(); }
    }
    if (title && who === 'player') {
        document.getElementById('event-title').innerText = title;
        document.getElementById('event-desc').innerText = desc;
        showPanel('event-panel');
        if (effectAction) effectAction();
    } else if (title && who === 'bot') {
        if (effectAction) effectAction();
    }
    if (pos >= 59) {
        alert(who === 'player' ? "恭喜你赢了！" : "小狗赢了！");
        location.reload();
    }
}

function openShop() {
    const list = document.getElementById('shop-items');
    list.innerHTML = "";
    gameData.availableCards.forEach(card => {
        const item = document.createElement('div');
        item.className = 'shop-item';
        item.innerHTML = `<span>${card.作用}</span><button class="btn-wood" onclick="buyCard('${card.cardID}')">${card.金币价值}💰</button>`;
        list.appendChild(item);
    });
    showPanel('shop-panel');
}

function buyCard(id) {
    const card = gameData.availableCards.find(c => c.cardID == id);
    if (gameData.coins >= card.金币价值) {
        if (gameData.inventory.length >= 3) { alert("背包满啦！"); return; }
        gameData.coins -= card.金币价值;
        gameData.inventory.push(card);
        updateUI();
    } else { alert("金币不够！"); }
}

function renderInventory() {
    const inv = document.getElementById('inventory');
    inv.innerHTML = "";
    gameData.inventory.forEach((card, idx) => {
        const slot = document.createElement('div');
        slot.className = 'card-slot';
        
        // 方案 C: 根据功能分配图标
        let icon = "🃏";
        let label = card.作用;
        if (card.作用.includes("前进")) icon = "🚀";
        else if (card.作用.includes("倒退")) icon = "🐌";
        else if (card.作用.includes("获得")) icon = "💰";
        else if (card.作用.includes("失去")) icon = "💢";

        slot.innerHTML = `
            <div class="card-icon">${icon}</div>
            <div class="card-label">${label}</div>
        `;
        
        slot.onclick = () => useCard(idx);
        inv.appendChild(slot);
    });
}

async function useCard(idx) {
    if (gameData.isAnimating) return;
    const card = gameData.inventory[idx];
    const targetType = card.目标类型 || card['目标类型'];
    if (targetType === '任选') {
        gameData.activeCard = { card, idx };
        showPanel('target-panel');
    } else {
        gameData.activeCard = { card, idx };
        executeCardEffect('player');
    }
}

async function executeCardEffect(targetWho) {
    const { card, idx } = gameData.activeCard;
    gameData.inventory.splice(idx, 1);
    closePanel('target-panel');
    updateUI();
    gameData.isAnimating = true;
    if (card.作用 === "前进两格") await moveCharacter(targetWho, 2);
    else if (card.作用 === "倒退两格") await moveBackwards(targetWho, 2);
    else if (card.作用 === "获得50金币") { if (targetWho === 'player') gameData.coins += 50; else gameData.botCoins += 50; updateUI(); }
    else if (card.作用 === "失去50金币") { if (targetWho === 'player') gameData.coins = Math.max(0, gameData.coins - 50); else gameData.botCoins = Math.max(0, gameData.botCoins - 50); updateUI(); }
    gameData.isAnimating = false;
    gameData.activeCard = null;
}

function initGame() {
    gameData.assets.playerImg.src = 'assets/characters/player.png';
    gameData.assets.botImg.src = 'assets/characters/bot.png';
    gameData.assets.playerImg.onload = draw;
    gameData.assets.botImg.onload = draw;
    const total = GAME_DATA_CONFIG.settings.total_cells;
    const cells = new Array(total).fill("普通格");
    for (let i = 1; i < total - 1; i++) {
        const r = Math.random();
        if (r < 0.15) cells[i] = "挑战格";
        else if (r < 0.25) cells[i] = "buff格";
        else if (r < 0.35) cells[i] = "debuff格";
    }
    gameData.cells = cells;
    gameData.availableCards = GAME_DATA_CONFIG.cards;
    resize();
    showPanel('rule-panel');
}

function closeRulePanel() {
    closePanel('rule-panel');
    notifyTurn('player');
}

function generatePath(width, height) {
    const points = [];
    const rows = 6, cols = 10, padding = 60;
    const cellW = (width - padding * 2) / cols, cellH = (height - padding * 2) / rows;
    for (let r = 0; r < rows; r++) {
        const y = height - (padding + r * cellH + cellH / 2);
        if (r % 2 === 0) { for (let c = 0; c < cols; c++) points.push({ x: padding + c * cellW + cellW / 2, y, w: cellW, h: cellH }); }
        else { for (let c = cols - 1; c >= 0; c--) points.push({ x: padding + c * cellW + cellW / 2, y, w: cellW, h: cellH }); }
    }
    return points;
}

function resize() {
    canvas.width = canvas.offsetWidth * window.devicePixelRatio;
    canvas.height = canvas.offsetHeight * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    gameData.pathPoints = generatePath(canvas.offsetWidth, canvas.offsetHeight);
    draw();
}

function draw() {
    const w = canvas.offsetWidth, h = canvas.offsetHeight;
    ctx.clearRect(0, 0, w, h);
    gameData.pathPoints.forEach((p, i) => {
        const type = gameData.cells[i] || "普通格";
        let color = COLORS.cellNormal;
        if (type === "挑战格") color = COLORS.cellChallenge;
        else if (type === "buff格") color = COLORS.cellBuff;
        else if (type === "debuff格") color = COLORS.cellDebuff;
        ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(p.x - p.w/2.5 + 4, p.y - p.h/2.5 + 4, p.w/1.25, p.h/1.25);
        ctx.fillStyle = color; ctx.strokeStyle = COLORS.pathBorder; ctx.lineWidth = 2;
        roundRect(ctx, p.x - p.w/2.5, p.y - p.h/2.5, p.w/1.25, p.h/1.25, 10, true, true);
        ctx.fillStyle = COLORS.text; ctx.font = "bold 16px Arial"; ctx.textAlign = "center"; ctx.fillText(i + 1, p.x, p.y + 5);
        if (type !== "普通格") {
            ctx.font = "bold 10px Arial";
            let label = "";
            if (type === "挑战格") label = "挑战";
            else if (type === "buff格") label = "惊喜";
            else if (type === "debuff格") label = "陷阱";
            ctx.fillText(label, p.x, p.y + 22);
        }
        if (i === 59) drawFinishLine(p);
    });
    drawCharacter(gameData.pathPoints[gameData.playerPos], '🐱', -15);
    drawCharacter(gameData.pathPoints[gameData.botPos], '🐶', 15);
}

function drawCharacter(p, emoji, offset) {
    if (!p) return;
    const img = offset < 0 ? gameData.assets.playerImg : gameData.assets.botImg;
    if (img.complete && img.naturalWidth !== 0) {
        const size = 50;
        ctx.drawImage(img, p.x + offset - size/2, p.y - size/2 - 10, size, size);
    } else {
        ctx.font = "30px Arial";
        ctx.fillText(emoji, p.x + offset - 15, p.y + 10);
    }
}

function drawFinishLine(p) {
    ctx.strokeStyle = "#000"; ctx.lineWidth = 2;
    for(let i=0; i<4; i++) { ctx.fillStyle = i % 2 === 0 ? "#fff" : "#000"; ctx.fillRect(p.x + p.w/4, p.y - p.h/2.5 + i*(p.h/5), 10, p.h/5); }
}

function roundRect(ctx, x, y, width, height, radius, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius); ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height); ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius); ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y); ctx.closePath();
    if (fill) ctx.fill(); if (stroke) ctx.stroke();
}

window.addEventListener('resize', resize);
initGame();

window.addEventListener('keydown', (e) => {
    if (e.target.tagName !== 'INPUT' && e.key.toLowerCase() === 'c') {
        const amount = prompt("【测试模式】输入金币数量:", "100");
        if (amount !== null) {
            const num = parseInt(amount);
            if (!isNaN(num)) { gameData.coins += num; updateUI(); }
        }
    }
});

function closePanel(id) { document.getElementById(id).style.display = 'none'; }
