// --- Constants & Config ---
const canvas = document.getElementById('diving-canvas');
const ctx = canvas.getContext('2d');

canvas.width = 1280;
canvas.height = 720;
const LEVEL_WIDTH = 2000;
const LEVEL_DEPTH = 3000;

// --- Assets Loading ---
const bgImage = new Image();
let bgLoaded = false;
bgImage.onload = () => { bgLoaded = true; };

// Tutorial ALWAYS uses diving_bg.png
const selectedBg = `${STATIC_PREFIX}assets/diving_bg.png`;
bgImage.src = selectedBg;

const playerImage = new Image();
let playerLoaded = false;
playerImage.onload = () => { playerLoaded = true; };
playerImage.src = `${STATIC_PREFIX}assets/潜水员.png`;

const boatImage = new Image();
let boatLoaded = false;
boatImage.onload = () => { boatLoaded = true; };
boatImage.src = `${STATIC_PREFIX}assets/bot.png`;

// Fish Assets
const fishImages = {};
let fishLoadedCount = 0;

function initAssets() {
    fishCatalog.forEach(f => {
        const img = new Image();
        img.src = `${STATIC_PREFIX}assets/fish/${f.asset}.png`;
        img.onload = () => {
            fishLoadedCount++;
            fishImages[f.asset] = img;
        };
    });
}

// --- Game State Initialization ---
let player = null;

const fishes = [];
const treasures = [];

// Tutorial State
let tutorialStep = 0; // 0: Move, 1: Oxygen Warning, 2: Sprint, 3: Shoot, 4: Refill/Return
let tutorialTimer = 0;
let oxygenExplained = false;

function initPlayer() {
    player = {
        x: LEVEL_WIDTH / 2,    // Center X
        y: 80,                 // Just below surface
        width: 40,
        height: 60,
        speed: 200,
        oxygen: 100 + (gameState.equipment.oxygenLevel || 0) * 20,
        maxOxygen: 100 + (gameState.equipment.oxygenLevel || 0) * 20,
        angle: 0,
        harpoon: {
            active: false,
            x: 0, y: 0, dx: 0, dy: 0,
            speed: 800,
            type: 'spear',
            maxRange: 0,
            traveledDistance: 0
        },
        charging: false,
        chargeStart: 0,
        invincibleTimer: 0,
        sprintBonus: 1.0,
        isReturning: false
    };
}

function spawnInitialFish() {
    // Initial Spawns for Tutorial (Only Clownfish)
    for (let i = 0; i < 10; i++) {
        fishes.push({
            x: Math.random() * LEVEL_WIDTH,
            y: 200 + Math.random() * 400, // Shallow
            name: fishCatalog[0].name,
            asset: fishCatalog[0].asset,
            width: fishCatalog[0].width,
            height: fishCatalog[0].height,
            speed: 60,
            score: fishCatalog[0].score,
            aggressive: false,
            direction: Math.random() > 0.5 ? 1 : -1
        });
    }
}

function getBackpackLimit() {
    return 4 + (gameState.equipment.backpackLevel || 0) * 2;
}

// Session State
let sessionCatch = {};
let sessionTotalCount = 0;
let sessionMoney = 0;
let gameOver = false;

// No random spawns in tutorial to keep it focused
function spawnFish() {
    // Only spawn clownfish if needed
    fishes.push({
        x: Math.random() * LEVEL_WIDTH,
        y: 300 + Math.random() * 500,
        name: fishCatalog[0].name,
        asset: fishCatalog[0].asset,
        width: fishCatalog[0].width,
        height: fishCatalog[0].height,
        speed: 60,
        score: fishCatalog[0].score,
        aggressive: false,
        direction: Math.random() > 0.5 ? 1 : -1
    });
}

// Input Handling
const keys = {};
const mouse = { x: 0, y: 0, down: false };
let cameraX = 0;
let cameraY = 0;

window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);

canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    mouse.x = ((e.clientX - rect.left) * scaleX) + cameraX;
    mouse.y = ((e.clientY - rect.top) * scaleY) + cameraY;
});

canvas.addEventListener('mousedown', () => {
    if (!player) return;
    mouse.down = true;
    if (!player.harpoon.active) {
        player.charging = true;
        player.chargeStart = Date.now();
    }
});

canvas.addEventListener('mouseup', () => {
    if (!player) return;
    mouse.down = false;
    if (player.charging) {
        player.charging = false;
        shoot('spear');
    }
});

function shoot(type) {
    if (player.harpoon.active) return;
    player.harpoon.active = true;
    player.harpoon.type = type;
    player.harpoon.x = player.x + player.width / 2;
    player.harpoon.y = player.y + player.height / 2;
    player.harpoon.traveledDistance = 0;
    const dx = mouse.x - player.harpoon.x;
    const dy = mouse.y - player.harpoon.y;
    const mag = Math.sqrt(dx * dx + dy * dy);
    player.harpoon.dx = dx / mag;
    player.harpoon.dy = dy / mag;
    const chargeTime = Math.min(Date.now() - player.chargeStart, 2000);
    const chargeRatio = chargeTime / 2000;
    player.harpoon.power = chargeRatio * 1.5 + 0.5;
    player.harpoon.maxRange = 100 + chargeRatio * 400;
}

// Tutorial Instruction Logic
function handleTutorial(dt) {
    const el = document.getElementById('tutorial-msg');
    if (!el) return;
    el.style.display = 'block';

    if (tutorialStep === 0) {
        el.innerText = "新手指导: 使用 [W A S D] 控制移动，尝试向下潜行 (观察左上角深度计)";
        if (player.y > 200) { // Lowered requirement for faster flow
            tutorialTimer += dt;
            if (tutorialTimer > 0.5) { tutorialStep++; tutorialTimer = 0; }
        }
    } else if (tutorialStep === 1) {
        el.innerText = "【核心机制】: 底部的蓝色条是【氧气瓶】，潜水会持续消耗，耗尽则任务失败！";
        // Use the new CSS class for prominent highlighting
        document.getElementById('oxygen-bar-container').classList.add('oxygen-highlight');
        tutorialTimer += dt;
        if (tutorialTimer > 5) {
            tutorialStep++; tutorialTimer = 0;
            document.getElementById('oxygen-bar-container').classList.remove('oxygen-highlight');
        }
    } else if (tutorialStep === 2) {
        el.innerText = "进阶技能: 按住 [Shift] 可极速游动，但【氧气消耗】会变为平时的 4 倍！";
        if (keys['shift'] && (keys['w'] || keys['a'] || keys['s'] || keys['d'])) {
            tutorialTimer += dt;
            if (tutorialTimer > 2) { tutorialStep++; tutorialTimer = 0; }
        }
    } else if (tutorialStep === 3) {
        el.innerText = "捕猎: 按住 [鼠标左键] 瞄准并蓄力，松开发射鱼叉";
        if (player.harpoon.active) {
            tutorialTimer += dt;
            if (tutorialTimer > 1) { tutorialStep++; tutorialTimer = 0; }
        }
    } else if (tutorialStep === 4) {
        if (sessionTotalCount > 0) {
            el.innerText = "成功捕获！氧气不足时，向上游回【睡眠船只】附近可回复氧气";
            el.style.color = '#2ecc71';
            if (player.y < 120) {
                el.innerText = "氧气正在回复... 准备好后在船只正下方按 [空格键] 结束第一次探险";
            }
        } else {
            el.innerText = "捕获一条鱼后再试着返回吧！";
        }
    }
}

// Logic
function update(dt) {
    if (!player) return;
    handleTutorial(dt);

    if (gameOver) return;
    if (player.oxygen <= 0) return;

    let currentSpeed = player.speed;
    let oxygenBurn = 1; // Lower burn for tutorial
    let sprintBonus = 1.0;

    if (keys['shift']) {
        currentSpeed *= 1.8;
        oxygenBurn = 4;
        sprintBonus = 1.5;
    }

    if (player.charging) {
        currentSpeed *= 0.3;
    }

    if (keys['w']) player.y -= currentSpeed * dt;
    if (keys['s']) player.y += currentSpeed * dt;
    if (keys['a']) player.x -= currentSpeed * dt;
    if (keys['d']) player.x += currentSpeed * dt;

    player.sprintBonus = sprintBonus;
    player.x = Math.max(0, Math.min(LEVEL_WIDTH - player.width, player.x));
    player.y = Math.max(0, Math.min(LEVEL_DEPTH - player.height, player.y));
    player.oxygen -= oxygenBurn * dt;

    if (player.oxygen <= 0) {
        player.oxygen = 0;
        gameOver = true;
        window.location.href = '/hub/'; // Direct exit in tutorial
        return;
    }

    if (player.y < 100) {
        player.oxygen += 15 * dt;
        if (player.oxygen > player.maxOxygen) player.oxygen = player.maxOxygen;
    }

    const boatX = LEVEL_WIDTH / 2;
    let atBoat = (player.y < 80 && player.x > boatX - 60 && player.x < boatX + 60);

    if (atBoat && keys[' '] && !player.isReturning) {
        player.isReturning = true;
        for (let key in sessionCatch) {
            gameState.inventory[key] = (gameState.inventory[key] || 0) + sessionCatch[key];
            if (!gameState.collection.includes(key)) gameState.collection.push(key);
        }
        gameState.money += sessionMoney;
        gameState.hasSeenIntro = true; // IMPORTANT: Tutorial Finished
        saveGame().then(() => {
            setTimeout(() => window.location.href = '/hub/', 1000);
        });
        return;
    }

    document.getElementById('oxygen-bar').style.width = (player.oxygen / player.maxOxygen * 100) + '%';
    document.getElementById('depth-display').innerText = Math.floor(player.y / 10);
    document.getElementById('oxygen-text').innerText = `${Math.floor(player.oxygen)} / ${player.maxOxygen}`;
    document.getElementById('backpack-display').innerText = `🎒 ${sessionTotalCount} / ${getBackpackLimit()}`;

    const returnPrompt = document.getElementById('return-prompt');
    if (returnPrompt) returnPrompt.style.display = atBoat ? 'block' : 'none';

    if (player.harpoon.active) {
        const speed = 600;
        player.harpoon.x += player.harpoon.dx * speed * dt;
        player.harpoon.y += player.harpoon.dy * speed * dt;
        player.harpoon.traveledDistance += speed * dt;

        if (player.harpoon.traveledDistance >= player.harpoon.maxRange) {
            player.harpoon.active = false;
        }

        for (let i = fishes.length - 1; i >= 0; i--) {
            const f = fishes[i];
            if (player.harpoon.x > f.x && player.harpoon.x < f.x + f.width &&
                player.harpoon.y > f.y && player.harpoon.y < f.y + f.height) {
                if (sessionTotalCount < getBackpackLimit()) {
                    sessionCatch[f.name] = (sessionCatch[f.name] || 0) + 1;
                    sessionTotalCount++;
                    fishes.splice(i, 1);
                    showFloatingText(f.x, f.y, "CATCH!", "#2ecc71");
                    spawnFish();
                }
                player.harpoon.active = false;
                break;
            }
        }
    }

    fishes.forEach(f => {
        f.x += f.speed * f.direction * dt;
        if (f.x > LEVEL_WIDTH || f.x < 0) f.direction *= -1;
    });
}

function showFloatingText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 1.0 });
}

const floatingTexts = [];
function drawFish(ctx, f) {
    const img = fishImages[f.asset];
    if (!img) return;
    ctx.save();
    ctx.translate(f.x + f.width / 2, f.y + f.height / 2);
    if (f.direction < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -f.width / 2, -f.height / 2, f.width, f.height);
    ctx.restore();
}

function draw() {
    if (!player) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    cameraX = Math.max(0, Math.min(player.x - canvas.width / 2, LEVEL_WIDTH - canvas.width));
    cameraY = Math.max(0, Math.min(player.y - canvas.height / 2, LEVEL_DEPTH - canvas.height));

    ctx.save();
    ctx.translate(-cameraX, -cameraY);

    if (bgLoaded) {
        ctx.drawImage(bgImage, 0, 0, LEVEL_WIDTH, LEVEL_DEPTH);
    }

    const boatX = LEVEL_WIDTH / 2;
    if (boatLoaded) {
        ctx.drawImage(boatImage, boatX - 70, 0, 140, 90);
    }

    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.fillText("安全区 (按空格上岸)", boatX, 110);

    fishes.forEach(f => drawFish(ctx, f));

    // Player Draw
    ctx.save();
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);

    // 1. Sprint Effect (Bubbles)
    if (player.sprintBonus > 1.0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
        for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            ctx.arc(-20 - Math.random() * 20, Math.random() * 40 - 20, 2 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    if (mouse.x < player.x + player.width / 2) ctx.scale(-1, 1);

    if (playerLoaded) {
        ctx.drawImage(playerImage, -player.width / 2, -player.height / 2, player.width, player.height);
    }

    // 2. Charging Bar & Range Indicator
    if (player.charging) {
        const ratio = Math.min(Date.now() - player.chargeStart, 2000) / 2000;

        // Progress Bar
        ctx.fillStyle = 'yellow';
        ctx.fillRect(-player.width / 2, -player.height / 2 - 10, player.width * ratio, 5);

        // Dash Circle (Range)
        ctx.restore(); ctx.save(); // Temporary exit to world space
        const maxRange = 100 + ratio * 400; // Match tutorial shoot formula
        ctx.strokeStyle = `rgba(255, ${255 * (1 - ratio)}, 0, 0.5)`;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.beginPath();
        ctx.arc(player.x + player.width / 2, player.y + player.height / 2, maxRange, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    }
    ctx.restore();

    // 3. Polished Harpoon & Rope
    if (player.harpoon.active) {
        const startX = player.x + player.width / 2;
        const startY = player.y + player.height / 2;

        // Rope
        ctx.strokeStyle = 'rgba(0,0,0,0.4)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(player.harpoon.x, player.harpoon.y); ctx.stroke();

        ctx.strokeStyle = '#ecf0f1';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(startX, startY); ctx.lineTo(player.harpoon.x, player.harpoon.y); ctx.stroke();

        // Spear Head
        ctx.save();
        ctx.translate(player.harpoon.x, player.harpoon.y);
        ctx.rotate(Math.atan2(player.harpoon.dy, player.harpoon.dx));
        ctx.fillStyle = '#95a5a6';
        ctx.fillRect(-15, -2, 15, 4);
        ctx.fillStyle = '#bdc3c7';
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(12, 0); ctx.lineTo(0, 6); ctx.lineTo(3, 0);
        ctx.fill();
        ctx.restore();
    }

    floatingTexts.forEach((ft, i) => {
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ft.y -= 1; ft.life -= 0.02;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
    });

    ctx.restore();
}

function initTutorial() {
    initAssets();
    initPlayer();
    spawnInitialFish();
    const loop = new GameLoop(update, draw);
    // Store loop globally so we can start it from the modal
    window.tutorialLoop = loop;
}

function startTutorialFromModal() {
    const modal = document.getElementById('start-tutorial-modal');
    if (modal) modal.style.display = 'none';

    if (window.tutorialLoop) {
        window.tutorialLoop.start();
        // Visual feedback
        screenShake = 10;
    }
}

// Wait for data
if (window.gameDataLoaded) {
    initTutorial();
} else {
    window.addEventListener('gameDataReady', initTutorial);
}
