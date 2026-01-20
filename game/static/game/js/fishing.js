const canvas = document.getElementById('fishing-canvas');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- Game Logic Constants ---
const DRIFT_MESSAGES = [
    "‘致亲爱的索菲：我还在南海航行，今晚的月亮很圆，就像你做的苹果派。’",
    "‘救命！我被困在了一个无人岛上，坐标是...（字迹模糊不清）’",
    "‘今天的风儿甚是喧嚣，鱼儿也不咬钩，真是无趣的一天。’",
    "‘如果你捡到这个瓶子，请记得按时吃饭，照顾好自己。’",
    "‘藏宝图的碎片就在珊瑚礁的缝隙里，只有最勇敢的潜水员才能找到。’",
    "‘我希望能成为一名伟大的航海家，但这瓶酒真的太好喝了...’",
    "‘传说这片海域曾有一座沉没的城市，名为“阿特兰”。虽然听起来像个童话，但在深潜时，我确实看见了发光的断壁残垣。’",
    "‘【老渔夫的笔记】：在特制闪光饵中加入一点点磷虾油，会让那些大家伙疯狂。当然，这只是我的直觉。’",
    "‘第42天一个人在灯塔：昨天我看见一只巨大的海龟游过，它的壳上长满了珊瑚，看起来比我都老。这个世界真的很奇妙。’",
    "‘如果有人捡到这个：这里的蓝气泡鱼（小丑鱼）最喜欢躲在海葵里，它们虽然个头小，但肉质出奇的鲜美。’",
    "‘【警告】：海沟深处的压力不是开玩笑的。如果你没有升级你的氧气瓶 and 推进器，千万不要试图挑战 2000 米以下的黑暗。’",
    "‘我把求婚戒指弄丢在码头附近了。如果你能钓到它...请帮我把它丢回深海，那是它该去的地方。’",
    "‘这片大陆的历史被海水掩埋了。人们总是在追求金币，却没意识到最珍贵的财富是关于过去的真相。’",
    "‘如果你觉得收杆慢了，试着按住节奏，不要乱点。鱼是有呼吸的，你要在它喷气的时候用力。’"
];

const FISH_TABLE = {
    '普通蚯蚓': [
        { name: '沙丁鱼', chance: 0.2 },
        { name: '小野鱼', chance: 0.2 },
        { name: '生锈的易拉罐', chance: 0.2 },
        { name: '破旧的靴子', chance: 0.1 },
        { name: '神秘漂流瓶', chance: 0.4 }
    ],
    '鲜活小虾': [
        { name: '鲈鱼', chance: 0.3 },
        { name: '蓝唐王鱼', chance: 0.2 },
        { name: '珍珠项链', chance: 0.15 },
        { name: '神秘漂流瓶', chance: 0.3 },
        { name: '湿透的报纸', chance: 0.2 }
    ],
    '特制闪光饵': [
        { name: '金枪鱼', chance: 0.2 },
        { name: '大马林鱼', chance: 0.2 },
        { name: '古代金币', chance: 0.2 },
        { name: '沉没的古董钟', chance: 0.1 },
        { name: '传说中的龙鱼', chance: 0.1 },
        { name: '神秘漂流瓶', chance: 0.2 }
    ]
};

// --- Fishing State ---
let gameStateFishing = 'idle';
let castPower = 0;
let castDirection = 1;
let selectedBait = null;
let currentFish = null;
let hookTime = 0;

// Reeling Mechanics
let reelingProgress = 0;
let lineTension = 0;
let fishResistance = 0;
let tensionRate = 0;
let reelingUI, progressFill, progressVal, tensionFill, tensionVal, gameContainer;

// --- Visual Elements ---
let waves = Array(3).fill(0).map((_, i) => ({
    y: canvas.height * 0.6 + i * 40,
    speed: 0.02 + i * 0.01
}));

const playerImg = new Image();
playerImg.onload = () => {
    console.log("Fishing character image loaded successfully!", playerImg.width, "x", playerImg.height);
};
playerImg.onerror = (e) => {
    console.error("Failed to load fishing character image at: " + playerImg.src, e);
};
// Add a unique timestamp to force bypass any potential stale cache
playerImg.src = '/static/game/assets/people.png?t=' + new Date().getTime();

let rodTip = { x: 180, y: canvas.height * 0.45 };

function drawEnvironment() {
    const w = canvas.width;
    const h = canvas.height;

    // Background Gradient (Sunset/Dawn feel)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.6);
    skyGrad.addColorStop(0, "#1a2a6c");
    skyGrad.addColorStop(0.5, "#b21f1f");
    skyGrad.addColorStop(1, "#fdbb2d");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h * 0.6);

    // Stars
    ctx.fillStyle = "rgba(255,255,255,0.3)";
    for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        ctx.arc((i * 137) % w, (i * 233) % (h * 0.4), 1, 0, Math.PI * 2);
        ctx.fill();
    }

    // Water/Waves
    waves.forEach((wave, i) => {
        ctx.fillStyle = `rgba(41, 128, 185, ${0.4 + i * 0.15})`;
        ctx.beginPath();
        ctx.moveTo(0, wave.y);
        for (let x = 0; x <= w; x += 30) {
            const dy = Math.sin(x * 0.01 + Date.now() * wave.speed) * 12;
            ctx.lineTo(x, wave.y + dy);
        }
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.fill();
    });

    // Dock
    ctx.fillStyle = "#2c1e14";
    ctx.fillRect(0, h * 0.53, 300, 30); // Deck
    ctx.fillRect(40, h * 0.55, 20, h * 0.45); // Pillar 1
    ctx.fillRect(180, h * 0.55, 20, h * 0.45); // Pillar 2

    // Character & Rod
    const standX = 140;
    const standY = h * 0.55;

    if (playerImg.complete && playerImg.naturalWidth !== 0) {
        const pScale = 0.1;
        const pW = playerImg.width * pScale;
        const pH = playerImg.height * pScale;

        ctx.save();
        let characterLean = 0;
        let characterBounce = 0;
        let rodBend = 0;

        if (gameStateFishing === 'reeling') {
            characterLean = -0.05 + Math.sin(Date.now() * 0.05) * 0.02;
            characterBounce = Math.sin(Date.now() * 0.04) * 3;
            rodBend = 40 + (lineTension / 100) * 60;
        } else if (gameStateFishing === 'hooked') {
            characterLean = -0.1;
            characterBounce = Math.sin(Date.now() * 0.1) * 2;
            rodBend = 30;
        } else if (gameStateFishing === 'waiting') {
            characterBounce = Math.sin(Date.now() * 0.002) * 2;
            rodBend = 5 + Math.sin(Date.now() * 0.001) * 5;
        } else if (gameStateFishing === 'charging') {
            characterLean = 0.05;
            characterBounce = Math.sin(Date.now() * 0.01) * 1;
        } else {
            characterBounce = Math.sin(Date.now() * 0.001) * 2;
        }

        ctx.translate(standX, standY);
        ctx.rotate(characterLean);

        ctx.drawImage(playerImg, -pW / 2, -pH + characterBounce, pW, pH);

        // Fishing Rod
        const handX = 1;
        const handY = -pH * 0.31 + characterBounce;
        const targetTipX = 320 - standX;
        const targetTipY = h * 0.35 - standY;

        ctx.beginPath();
        ctx.strokeStyle = "#5d4037";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.moveTo(handX, handY);
        ctx.quadraticCurveTo(
            handX + (targetTipX - handX) * 0.5,
            handY + (targetTipY - handY) * 0.5 + rodBend,
            targetTipX,
            targetTipY
        );
        ctx.stroke();

        // Update global rod tip position
        const cos = Math.cos(characterLean);
        const sin = Math.sin(characterLean);
        rodTip.x = standX + (targetTipX * cos - targetTipY * sin);
        rodTip.y = standY + (targetTipX * sin + targetTipY * cos);

        ctx.restore();
    }
}

function updateBaitSelector() {
    const selector = document.getElementById('bait-selector');
    if (!selector) return;
    selector.innerHTML = '';

    const options = [
        { name: '普通蚯蚓', display: '普通蚯蚓', icon: '🪱' },
        { name: '鲜活小虾', display: '鲜活小虾', icon: '🦐' },
        { name: '特制闪光饵', display: '特制闪光饵', icon: '✨' }
    ];

    options.forEach(opt => {
        const count = gameState.inventory[opt.name] || 0;
        const div = document.createElement('div');
        div.className = `bait-option ${selectedBait === opt.name ? 'active' : ''}`;
        if (count === 0) div.style.opacity = '0.3';

        div.innerHTML = `
            <div class="bait-icon">${opt.icon}</div>
            <div class="bait-name">${opt.display}</div>
            <div class="bait-count">× ${count}</div>
        `;

        div.onclick = (e) => {
            e.stopPropagation();
            if (gameStateFishing !== 'idle') return;
            if (count === 0) {
                showResultPopup("鱼饵已耗尽!", "#e67e22");
                return;
            }
            selectedBait = opt.name;
            updateBaitSelector();
        };
        selector.appendChild(div);
    });
}

let castBtn, powerBar, powerFill, hookedMsg, reelBtn;

async function handleCastClick() {
    if (gameStateFishing === 'idle') {
        if (!selectedBait) {
            showResultPopup("请先选择鱼饵!", "#e67e22");
            return;
        }

        const count = gameState.inventory[selectedBait] || 0;
        if (count <= 0) {
            showResultPopup("所选鱼饵已耗尽!", "#e67e22");
            selectedBait = null;
            updateBaitSelector();
            return;
        }

        gameStateFishing = 'charging';
        castPower = 0;
        castDirection = 1;
        if (powerBar) powerBar.style.display = 'block';
        castBtn.innerText = '确认力度';
    }
    else if (gameStateFishing === 'charging') {
        gameStateFishing = 'waiting';
        if (powerBar) powerBar.style.display = 'none';
        castBtn.innerText = '等待中...';
        castBtn.disabled = true;

        // 播放抛竿音效
        if (window.audioManager) {
            window.audioManager.playCastRod();
        }

        gameState.inventory[selectedBait]--;
        await saveGame();
        updateBaitSelector();

        const waitTime = 2000 + Math.random() * 4000;
        setTimeout(hookFish, waitTime);
    }
    else if (gameStateFishing === 'hooked') {
        startReeling();
    }
}

function handleReelClick(e) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }
    if (gameStateFishing === 'reeling') {
        reelingProgress += 6;
        lineTension += (2.5 + fishResistance * 6);
        updateReelingUI();

        // 播放收杆音效
        if (window.audioManager) {
            window.audioManager.playReeling();
        }

        reelBtn.style.transform = 'translateY(-50%) scale(0.9)';
        setTimeout(() => reelBtn.style.transform = 'translateY(-50%) scale(1)', 50);

        if (reelingProgress >= 100) {
            catchSuccess();
        }
    } else if (gameStateFishing === 'hooked') {
        startReeling();
    }
}

function hookFish() {
    if (gameStateFishing !== 'waiting') return;
    gameStateFishing = 'hooked';
    hookTime = Date.now();

    // 播放鱼上钩音效
    if (window.audioManager) {
        window.audioManager.playFishHooked();
    }

    if (gameContainer) gameContainer.classList.add('reeling-shake');
    if (hookedMsg) hookedMsg.style.display = 'block';

    // Show Reel button on right, hide Cast hub
    if (reelBtn) {
        reelBtn.style.display = 'flex';
        reelBtn.innerText = '点我开始收杆!';
    }
    if (castBtn) castBtn.style.display = 'none';

    setTimeout(() => {
        if (gameStateFishing === 'hooked') fishEscape();
    }, 2000);
}

function startReeling() {
    gameStateFishing = 'reeling';
    // User wants "GOT" to stay until end of fight
    if (reelingUI) reelingUI.style.display = 'block';
    gameContainer.classList.add('reeling-shake');

    reelingProgress = 10;
    lineTension = 20;
    fishResistance = 0.5;

    if (reelBtn) {
        reelBtn.style.display = 'flex';
        reelBtn.innerHTML = '<div style="font-size: 40px;">🔥</div><div>快速点击<br>收杆!!!</div>';
    }
    document.getElementById('fishing-hint').innerText = '🔥 快速点击右侧按钮搏斗！';
    updateReelingUI();
}

function updateReelingLogic(dt) {
    if (gameStateFishing !== 'reeling') return;

    fishResistance = (Math.sin(Date.now() * 0.003) + 1) / 2;
    const baseTensionDir = (fishResistance > 0.75) ? 12 : -12;
    lineTension += baseTensionDir * dt;
    reelingProgress -= 2.5 * dt;

    reelingProgress = Math.max(0, reelingProgress);
    lineTension = Math.max(0, lineTension);

    updateReelingUI();

    if (lineTension >= 100) {
        lineBreak();
    }
}

function updateReelingUI() {
    if (progressFill) progressFill.style.width = reelingProgress + '%';
    if (progressVal) progressVal.innerText = Math.floor(reelingProgress) + '%';
    if (tensionFill) tensionFill.style.width = lineTension + '%';
    if (tensionVal) tensionVal.innerText = Math.floor(lineTension) + '%';

    if (lineTension > 80) {
        tensionFill.style.background = '#ff0000';
    } else if (lineTension > 50) {
        tensionFill.style.background = '#f39c12';
    } else {
        tensionFill.style.background = '#e74c3c';
    }
}

function lineBreak() {
    stopReelingFX();
    gameStateFishing = 'idle';
    showResultPopup("切线了!! 张力过大", "#e74c3c");
    castBtn.innerText = '唉... 准备抛竿';
    castBtn.style.background = '';
    castBtn.style.color = '';

    // 播放脱钩失败音效
    if (window.audioManager) {
        window.audioManager.playLineBreak();
    }
}

function stopReelingFX() {
    if (reelingUI) reelingUI.style.display = 'none';
    if (hookedMsg) hookedMsg.style.display = 'none';
    if (reelBtn) reelBtn.style.display = 'none';
    if (castBtn) {
        castBtn.style.display = 'block';
        castBtn.disabled = false; // Re-enable the button
        castBtn.style.background = ''; // Reset styles
        castBtn.style.color = '';
        castBtn.innerText = '准备抛竿';
    }
    gameContainer.classList.remove('reeling-shake');
}

async function catchSuccess() {
    if (gameStateFishing !== 'reeling' && gameStateFishing !== 'hooked') return;

    stopReelingFX();
    gameStateFishing = 'idle';
    if (hookedMsg) hookedMsg.style.display = 'none';
    castBtn.style.background = '';
    castBtn.style.color = '';

    const table = FISH_TABLE[selectedBait] || [];
    if (table.length === 0) return;

    const rand = Math.random();
    let cumulative = 0;
    let caughtItemName = table[0].name;

    for (const f of table) {
        cumulative += f.chance;
        if (rand <= cumulative) {
            caughtItemName = f.name;
            break;
        }
    }

    gameState.inventory[caughtItemName] = (gameState.inventory[caughtItemName] || 0) + 1;
    await saveGame();

    // 播放钓鱼成功音效
    if (window.audioManager) {
        window.audioManager.playFishingSuccess();
    }

    if (caughtItemName === '神秘漂流瓶') {
        const msg = DRIFT_MESSAGES[Math.floor(Math.random() * DRIFT_MESSAGES.length)];
        if (!gameState.collection) gameState.collection = [];
        gameState.collection.push({
            type: 'drift_bottle',
            message: msg,
            date: new Date().toLocaleDateString()
        });

        showResultPopup(`你钓到了一个漂流瓶!`, '#8e44ad');
        await saveGame();
        setTimeout(() => showDriftBottle(msg), 1000);
    } else {
        const dbItem = ITEM_DATABASE[caughtItemName];
        let color = '#2ecc71';
        if (dbItem?.type === 'trash') color = '#95a5a6';
        if (dbItem?.type === 'treasure') color = '#f1c40f';

        showResultPopup(`你钓到了 [${caughtItemName}]`, color);
    }

    castBtn.innerText = '丰收! 准备抛竿';
    document.getElementById('fishing-hint').innerText = '✨ 享受海风，继续你的垂钓之旅吧。';
}

function showDriftBottle(specificMsg) {
    const msg = specificMsg || DRIFT_MESSAGES[Math.floor(Math.random() * DRIFT_MESSAGES.length)];
    const modal = document.createElement('div');
    modal.className = 'letter-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0; left: 0; width: 100%; height: 100%;
        background: rgba(0,0,0,0.85);
        display: flex; justify-content: center; align-items: center;
        z-index: 3000;
        backdrop-filter: blur(10px);
    `;
    modal.innerHTML = `
        <div style="background: #f4ecd8; padding: 50px; border-radius: 4px; max-width: 450px; position: relative; border: 1px solid #d4c4a8; box-shadow: 0 30px 60px rgba(0,0,0,0.8); font-family: 'STKaiti', 'KaiTi', serif; background-image: radial-gradient(#ffffff22 1px, transparent 0); background-size: 20px 20px;">
            <div style="position: absolute; top: 10px; right: 20px; font-size: 40px; opacity: 0.1; transform: rotate(15deg);">✉️</div>
            <div style="font-size: 24px; color: #4a3728; line-height: 1.8; border-bottom: 2px solid rgba(74, 55, 40, 0.1); padding-bottom: 20px; font-weight: 500;">${msg}</div>
            <div style="margin-top: 20px; text-align: right; color: #8d735b; font-size: 16px; font-style: italic;">—— 来自海边的回响</div>
            <button onclick="this.parentElement.parentElement.remove()" style="margin-top: 40px; width: 100%; padding: 15px; background: #4a3728; color: #f4ecd8; border: none; border-radius: 8px; cursor: pointer; font-family: 'Outfit', sans-serif; font-size: 18px; font-weight: 700; transition: all 0.2s;">收起信件</button>
        </div>
    `;
    document.body.appendChild(modal);
}

function fishEscape() {
    stopReelingFX();
    gameStateFishing = 'idle';
    if (hookedMsg) hookedMsg.style.display = 'none';
    castBtn.disabled = false;
    castBtn.style.background = '';
    castBtn.style.color = '';
    castBtn.innerText = '跑掉了... 准备抛竿';
    showResultPopup(`鱼游走了...`, '#e74c3c');
    document.getElementById('fishing-hint').innerText = '✨ 别灰心，下一竿一定会更好！';

    // 播放失败音效
    if (window.audioManager) {
        window.audioManager.playLineBreak();
    }
}

function showResultPopup(text, color) {
    const msg = document.createElement('div');
    msg.innerText = text;
    msg.style.cssText = `
        position: fixed;
        top: 25%; left: 50%;
        transform: translate(-50%, -50%);
        padding: 15px 40px;
        background: ${color};
        color: white;
        border-radius: 30px;
        font-size: 24px;
        z-index: 2000;
        box-shadow: 0 10px 30px rgba(0,0,0,0.5);
        animation: floatUp 2s forwards;
    `;
    document.body.appendChild(msg);
    setTimeout(() => msg.remove(), 2000);
}

function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawEnvironment();

    const dt = 1 / 60;
    updateReelingLogic(dt);

    if (gameStateFishing === 'charging') {
        castPower += castDirection * 2.5;
        if (castPower > 100 || castPower < 0) castDirection *= -1;
        if (powerFill) powerFill.style.width = castPower + '%';
    }

    if (gameStateFishing === 'waiting' || gameStateFishing === 'hooked' || gameStateFishing === 'reeling') {
        const bobX = canvas.width * 0.4 + castPower * 4;
        let bobYOffset = 0;
        if (gameStateFishing === 'hooked') {
            bobYOffset = Math.sin(Date.now() * 0.05) * 15;
        } else if (gameStateFishing === 'reeling') {
            bobYOffset = Math.sin(Date.now() * 0.08) * (10 + lineTension * 0.3);
        } else {
            bobYOffset = Math.sin(Date.now() * 0.005) * 6;
        }

        const bobY = canvas.height * 0.7 + bobYOffset;

        ctx.strokeStyle = "rgba(255,255,255,0.4)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rodTip.x, rodTip.y);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = "#ff4757";
        ctx.beginPath();
        ctx.arc(bobX, bobY, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "white";
        ctx.stroke();

        if (gameStateFishing === 'hooked' || gameStateFishing === 'reeling') {
            ctx.strokeStyle = "rgba(255,255,255,0.6)";
            ctx.beginPath();
            ctx.arc(bobX, bobY, 15 + Math.random() * 10, 0, Math.PI * 2);
            ctx.stroke();
        }
    }
    requestAnimationFrame(animate);
}

function initFishing() {
    castBtn = document.getElementById('cast-btn');
    powerBar = document.getElementById('power-bar');
    powerFill = document.getElementById('power-fill');
    hookedMsg = document.getElementById('fishing-msg');

    reelingUI = document.getElementById('reeling-ui');
    progressFill = document.getElementById('progress-fill');
    progressVal = document.getElementById('progress-val');
    tensionFill = document.getElementById('tension-fill');
    tensionVal = document.getElementById('tension-val');
    gameContainer = document.getElementById('game-container');
    reelBtn = document.getElementById('reel-btn');

    if (castBtn) {
        castBtn.addEventListener('click', handleCastClick);
    }
    if (reelBtn) {
        reelBtn.addEventListener('click', handleReelClick);
    }

    // 播放钓鱼场景背景音乐
    if (window.audioManager) {
        window.audioManager.playBGM('fishing');
    }

    updateHUD();
    updateBaitSelector();
    animate();
}

if (window.gameDataLoaded) {
    initFishing();
} else {
    window.addEventListener('gameDataReady', initFishing);
}
