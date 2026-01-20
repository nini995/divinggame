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

// Randomize background selection
const bgOptions = [STATIC_PREFIX + 'assets/BGPINGPU.webp', STATIC_PREFIX + 'assets/BGPINGPU1.webp', STATIC_PREFIX + 'assets/BGPINGPU2.webp'];
const selectedBg = bgOptions[Math.floor(Math.random() * bgOptions.length)];
bgImage.src = selectedBg;

const playerImage = new Image();
let playerLoaded = false;
playerImage.onload = () => { playerLoaded = true; };
playerImage.src = STATIC_PREFIX + 'assets/潜水员.png';

const boatImage = new Image();
let boatLoaded = false;
boatImage.onload = () => { boatLoaded = true; };
boatImage.src = STATIC_PREFIX + 'assets/bot.png';

// Fish & Chest Assets (Will be loaded once data is ready)
const fishImages = {};
let fishLoadedCount = 0;
const chestImages = [];

// --- Game Object Definitions ---
const player = {
    x: LEVEL_WIDTH / 2,
    y: 80,
    width: 60,
    height: 90,
    speed: 200,
    oxygen: 100,
    maxOxygen: 100,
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
    isReturning: false,
    shakeX: 0,
    shakeY: 0
};

const fishes = [];
const treasures = [];
let sessionCatch = {};
let sessionTotalCount = 0;
let sessionMoney = 0;
let gameOver = false;
let screenShake = 0;

// Input
const keys = {};
const mouse = { x: 0, y: 0, down: false };
let cameraX = 0;
let cameraY = 0;

// --- Functions ---
function initAssets() {
    fishCatalog.forEach(f => {
        const img = new Image();
        img.src = `${STATIC_PREFIX}assets/fish/${f.asset}.png`;
        img.onload = () => {
            fishLoadedCount++;
            fishImages[f.asset] = img;
        };
    });

    for (let i = 1; i <= 3; i++) {
        const img = new Image();
        img.src = `${STATIC_PREFIX}assets/宝箱/宝箱${i}.png`;
        chestImages.push(img);
    }
}

function initGame() {
    // Update player oxygen based on stats
    player.maxOxygen = 100 + (gameState.equipment.oxygenLevel || 0) * 20;
    player.oxygen = player.maxOxygen;

    // Initial Spawns
    for (let i = 0; i < 30; i++) spawnFish(true);
    for (let i = 0; i < 1; i++) spawnTreasure();

    // 播放潜水场景背景音乐
    if (window.audioManager) {
        window.audioManager.playBGM('diving');
    }

    const loop = new GameLoop(update, draw);
    loop.start();
}

function getBackpackLimit() {
    return 4 + (gameState.equipment.backpackLevel || 0) * 2;
}

function spawnTreasure() {
    const minTreasureDepth = 1500;
    const envIndex = bgOptions.indexOf(selectedBg);
    treasures.push({
        x: Math.random() * (LEVEL_WIDTH - 80),
        y: Math.random() * (LEVEL_DEPTH - minTreasureDepth - 100) + minTreasureDepth,
        width: 80,
        height: 70,
        opened: false,
        opening: false,
        progress: 0,
        type: envIndex,
        interactRange: 100
    });
}

function spawnFish(isInitial = false) {
    const envIndex = bgOptions.indexOf(selectedBg);
    let searchY = isInitial ? Math.random() * LEVEL_DEPTH : player.y;

    let candidates = fishCatalog.filter(f =>
        f.envs.includes(envIndex) &&
        searchY >= (f.minDepth || 0) - 400 &&
        searchY <= (f.maxDepth || 9999) + 400
    );

    if (candidates.length === 0) candidates = fishCatalog.filter(f => f.envs.includes(envIndex));
    if (candidates.length === 0) candidates = [fishCatalog[0]];

    const totalWeight = candidates.reduce((sum, f) => sum + f.rarity, 0);
    let rand = Math.random() * totalWeight;
    let typeCatalogEntry;
    for (const f of candidates) {
        if (rand < f.rarity) { typeCatalogEntry = f; break; }
        rand -= f.rarity;
    }
    if (!typeCatalogEntry) typeCatalogEntry = candidates[0];

    const minY = typeCatalogEntry.minDepth || 100;
    const maxY = typeCatalogEntry.maxDepth || (LEVEL_DEPTH - 150);
    let yPos = Math.random() * (maxY - minY) + minY;
    yPos = Math.max(100, Math.min(LEVEL_DEPTH - 150, yPos));

    fishes.push({
        x: Math.random() * LEVEL_WIDTH,
        y: yPos,
        name: typeCatalogEntry.name,
        asset: typeCatalogEntry.asset,
        width: typeCatalogEntry.width || 50,
        height: typeCatalogEntry.height || 40,
        speed: typeCatalogEntry.speed || 0,
        score: typeCatalogEntry.score || 10,
        aggressive: typeCatalogEntry.aggressive || false,
        direction: Math.random() > 0.5 ? 1 : -1,
        state: 'swimming',
        hitTimer: 0,
        shakeX: 0,
        shakeY: 0
    });
}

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
    if (type === 'spear') {
        const ratio = Math.min(Date.now() - player.chargeStart, 2000) / 2000;
        player.harpoon.power = ratio * 1.5 + 0.5;
        player.harpoon.maxRange = 50 + ratio * 450;
    } else {
        player.harpoon.power = 3.0;
        player.harpoon.maxRange = 800;
    }

    // 播放鱼叉发射音效
    if (window.audioManager) {
        window.audioManager.playHarpoonShoot();
    }
}

function update(dt) {
    if (!player) return;
    if (gameOver) return;
    if (player.oxygen <= 0) {
        player.oxygen = 0;
        gameOver = true;
        document.getElementById('game-over-modal').style.display = 'flex';
        return;
    }

    let currentSpeed = player.speed;
    let oxygenBurn = 2;
    if (keys['shift']) { currentSpeed *= 1.8; oxygenBurn = 6; player.sprintBonus = 1.5; }
    else player.sprintBonus = 1.0;
    if (player.charging) currentSpeed *= 0.3;

    const isAnyFishStruggling = fishes.some(f => f.state === 'hit');
    if (!isAnyFishStruggling) {
        if (keys['w']) player.y -= currentSpeed * dt;
        if (keys['s']) player.y += currentSpeed * dt;
        if (keys['a']) player.x -= currentSpeed * dt;
        if (keys['d']) player.x += currentSpeed * dt;
    }

    player.x = Math.max(0, Math.min(LEVEL_WIDTH - player.width, player.x));
    player.y = Math.max(0, Math.min(LEVEL_DEPTH - player.height, player.y));
    player.oxygen -= oxygenBurn * dt;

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

        // Show a simple feedback and redirect as soon as save is done
        const msgArea = document.getElementById('message-area');
        if (msgArea) {
            msgArea.style.display = 'block';
            msgArea.innerText = "成功上岸!";
        }

        saveGame().finally(() => {
            window.location.href = typeof HUB_URL !== 'undefined' ? HUB_URL : '/hub/';
        });
        return;
    }

    // UI
    document.getElementById('oxygen-bar').style.width = (player.oxygen / player.maxOxygen * 100) + '%';
    document.getElementById('depth-display').innerText = Math.floor(player.y / 10);
    document.getElementById('oxygen-text').innerText = `${Math.floor(player.oxygen)} / ${player.maxOxygen}`;
    document.getElementById('backpack-display').innerText = `🎒 ${sessionTotalCount} / ${getBackpackLimit()}`;
    const rp = document.getElementById('return-prompt');
    if (rp) rp.style.display = atBoat ? 'block' : 'none';

    // 氧气警告音效（氧气低于30%时）
    if (player.oxygen < player.maxOxygen * 0.3 && player.oxygen > 0) {
        const warningInterval = 3; // 每3秒警告一次
        if (!window.lastOxygenWarning || Date.now() - window.lastOxygenWarning > warningInterval * 1000) {
            if (window.audioManager) {
                window.audioManager.playOxygenWarning();
            }
            window.lastOxygenWarning = Date.now();
        }
    }

    // Harpoon
    if (player.harpoon.active) {
        const hspeed = player.harpoon.type === 'bullet' ? 600 : 400;
        player.harpoon.x += player.harpoon.dx * hspeed * dt;
        player.harpoon.y += player.harpoon.dy * hspeed * dt;
        player.harpoon.traveledDistance += hspeed * dt;
        if (player.harpoon.traveledDistance >= player.harpoon.maxRange) player.harpoon.active = false;

        for (let i = fishes.length - 1; i >= 0; i--) {
            const f = fishes[i];
            if (player.harpoon.x > f.x && player.harpoon.x < f.x + f.width &&
                player.harpoon.y > f.y && player.harpoon.y < f.y + f.height) {
                if (f.state === 'swimming') {
                    // --- 新增：深海装备校验逻辑 ---
                    const depth = f.y / 10;
                    const isDeepSea = depth > 120; // 120米以上算深海
                    const hasBetterGear = gameState.equipment.harpoonLevel >= 2 || gameState.equipment.hasGun;

                    if (isDeepSea && !hasBetterGear) {
                        showFloatingText(f.x, f.y, "威力不足! 请更新装备", "#ff4757");
                        player.harpoon.active = false; // 鱼叉弹回
                        screenShake = 5;
                        // 播放错误音效
                        if (window.audioManager) {
                            window.audioManager.playError();
                        }
                        break;
                    }
                    // --- 校验结束 ---

                    f.state = 'hit';
                    f.hitTimer = 1.0;
                    player.harpoon.active = false;
                    player.shakeX = (player.x < f.x ? -1 : 1) * 8;
                    player.shakeY = (Math.random() - 0.5) * 10;
                    break;
                }
            }
        }
    }

    let isAnyFishLocal = false;
    fishes.forEach((f, index) => {
        if (f.state === 'hit') {
            isAnyFishLocal = true;
            f.hitTimer -= dt;
            const time = Date.now() * 0.02;
            f.shakeX = Math.sin(time) * 12;
            f.rotation = Math.sin(time * 0.8) * 0.25;

            if (f.hitTimer <= 0) {
                if (sessionTotalCount < getBackpackLimit()) {
                    sessionCatch[f.name] = (sessionCatch[f.name] || 0) + 1;
                    sessionTotalCount++;
                    fishes.splice(index, 1);
                    showFloatingText(f.x, f.y, "CAPTURED!", "#2ecc71");
                    spawnFish(false);
                    screenShake = 15;
                    player.shakeX = (Math.random() - 0.5) * 20;
                    player.shakeY = (Math.random() - 0.5) * 20;

                    // 播放捕获鱼类音效（根据稀有度判断）
                    if (window.audioManager) {
                        const catalogEntry = fishCatalog.find(fc => fc.name === f.name);
                        let rarity = 'common';
                        if (catalogEntry) {
                            if (catalogEntry.rarity <= 5) rarity = 'epic';
                            else if (catalogEntry.rarity <= 15) rarity = 'rare';
                            else if (catalogEntry.rarity <= 30) rarity = 'uncommon';
                        }
                        window.audioManager.playCatchFish(rarity);
                    }
                } else {
                    showFloatingText(f.x, f.y, "FULL!", "#e74c3c");
                    f.state = 'swimming';
                    f.shakeX = 0;
                    // 播放错误音效
                    if (window.audioManager) {
                        window.audioManager.playError();
                    }
                }
            }
            return;
        }

        f.shakeX = 0;
        if (f.aggressive) {
            const dx = player.x - f.x; const dy = player.y - f.y; const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 400) {
                f.x += (dx / dist) * f.speed * 0.8 * dt; f.y += (dy / dist) * f.speed * 0.8 * dt; f.direction = dx > 0 ? 1 : -1;
                if (dist < 40 && player.invincibleTimer <= 0) {
                    player.oxygen -= 10;
                    player.invincibleTimer = 1.0;
                    showFloatingText(player.x, player.y, "-10 Oxygen!", "#e74c3c");
                    // 播放受伤音效
                    if (window.audioManager) {
                        window.audioManager.playError();
                    }
                }
            } else f.x += f.speed * f.direction * dt;
        } else f.x += f.speed * f.direction * dt;
        if (f.x > LEVEL_WIDTH || f.x < 0) f.direction *= -1;
    });

    if (isAnyFishLocal) {
        player.shakeX += (Math.random() - 0.5) * 4;
        player.shakeY += (Math.random() - 0.5) * 4;
    }
    player.shakeX *= 0.8; player.shakeY *= 0.8;
    if (screenShake > 0) { screenShake *= 0.9; if (screenShake < 0.5) screenShake = 0; }
    if (player.invincibleTimer > 0) player.invincibleTimer -= dt;

    treasures.forEach((t) => {
        if (!t.opened) {
            const dx = (player.x + player.width / 2) - (t.x + t.width / 2);
            const dy = (player.y + player.height / 2) - (t.y + t.height / 2);
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < t.interactRange) {
                t.showHint = true;
                if (keys['f']) {
                    t.opening = true;
                    t.progress += dt * 0.8;
                    if (t.progress >= 1) {
                        t.progress = 1; t.opened = true;
                        handleChestReward(t);
                        setTimeout(() => {
                            const idx = treasures.indexOf(t);
                            if (idx !== -1) treasures.splice(idx, 1);
                            spawnTreasure();
                        }, 2000);
                    }
                } else {
                    t.opening = false;
                    t.progress = Math.max(0, t.progress - dt * 2);
                }
            } else {
                t.showHint = false; t.opening = false; t.progress = 0;
            }
        }
    });

    // Bubbles
    if (!isAnyFishLocal) {
        const isFacingLeft = mouse.x < player.x + player.width / 2;
        const isSprinting = keys['shift'];
        const spawnCount = isSprinting ? 4 : (Math.random() > 0.7 ? 1 : 0);
        for (let i = 0; i < spawnCount; i++) {
            particles.push({
                x: player.x + player.width / 2 + (isFacingLeft ? 20 : -20),
                y: player.y + player.height / 2 + (Math.random() - 0.5) * 40,
                vx: (isFacingLeft ? 1 : -1) * (Math.random() * 40 + (isSprinting ? 30 : 10)),
                vy: (Math.random() - 0.5) * 20 - (isSprinting ? 15 : 5),
                size: Math.random() * (isSprinting ? 5 : 3) + 1, alpha: 0.8, life: 0.8 + Math.random() * 0.6
            });
        }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]; p.x -= p.vx * dt; p.y += (p.vy - 40) * dt; p.life -= dt; p.alpha = p.life;
        if (p.life <= 0) particles.splice(i, 1);
    }
}

function handleChestReward(t) {
    const rand = Math.random();
    if (rand < 0.4) {
        player.oxygen = Math.min(player.maxOxygen, player.oxygen + 50);
        showFloatingText(t.x, t.y, `+50 氧气!`, "#3498db");
    } else if (rand < 0.7) {
        const gold = 200 + Math.floor(Math.random() * 300);
        sessionMoney += gold;
        showFloatingText(t.x, t.y, `+$${gold}`, "#f1c40f");
    } else {
        const bait = ['鲜活小虾', '特制闪光饵'][Math.floor(Math.random() * 2)];
        sessionCatch[bait] = (sessionCatch[bait] || 0) + 1;
        showFloatingText(t.x, t.y, `获得: ${bait}`, "#9b59b6");
    }
    screenShake = 10;

    // 播放宝箱开启音效
    if (window.audioManager) {
        window.audioManager.playTreasureOpen();
    }
}

function drawFish(ctx, f) {
    let img = fishImages[f.asset];
    if (!img) return;
    ctx.save();
    ctx.translate(f.x + (f.shakeX || 0) + f.width / 2, f.y + (f.shakeY || 0) + f.height / 2);
    if (f.state === 'hit' && f.rotation) ctx.rotate(f.rotation);
    if (f.direction < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -f.width / 2, -f.height / 2, f.width, f.height);
    ctx.restore();
}

function draw() {
    if (!player) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    cameraX = Math.max(0, Math.min(player.x - canvas.width / 2, LEVEL_WIDTH - canvas.width));
    cameraY = Math.max(0, Math.min(player.y - canvas.height / 2, LEVEL_DEPTH - canvas.height));
    let sX = (Math.random() - 0.5) * screenShake;
    let sY = (Math.random() - 0.5) * screenShake;

    ctx.save();
    ctx.translate(-cameraX + sX, -cameraY + sY);
    if (bgLoaded) ctx.drawImage(bgImage, 0, 0, LEVEL_WIDTH, LEVEL_DEPTH);
    fishes.forEach(f => drawFish(ctx, f));
    treasures.forEach(t => {
        const img = chestImages[t.type];
        if (img && img.complete) {
            ctx.save();
            if (t.opened) ctx.globalAlpha = 0.6;
            ctx.drawImage(img, t.x, t.y, t.width, t.height);
            if (t.showHint && !t.opened) {
                ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(t.x + t.width / 2 - 60, t.y - 45, 120, 30);
                ctx.fillStyle = 'white'; ctx.font = 'bold 20px Arial'; ctx.textAlign = 'center';
                ctx.fillText("[F] 开启宝箱", t.x + t.width / 2, t.y - 23);
                if (t.progress > 0) {
                    ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillRect(t.x, t.y + t.height + 10, t.width, 8);
                    ctx.fillStyle = '#f1c40f'; ctx.fillRect(t.x, t.y + t.height + 10, t.width * t.progress, 8);
                }
            }
            ctx.restore();
        }
    });

    if (boatLoaded) ctx.drawImage(boatImage, LEVEL_WIDTH / 2 - 70, 0, 140, 90);
    ctx.fillStyle = 'white'; ctx.textAlign = 'center'; ctx.fillText("安全区 (按空格上岸)", LEVEL_WIDTH / 2, 110);
    particles.forEach(p => {
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.6})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
    });

    ctx.save();
    ctx.translate(player.x + player.width / 2 + player.shakeX, player.y + player.height / 2 + player.shakeY);
    if (mouse.x < player.x + player.width / 2) ctx.scale(-1, 1);
    if (playerLoaded) ctx.drawImage(playerImage, -player.width / 2, -player.height / 2, player.width, player.height);
    if (player.charging) {
        const ratio = Math.min(Date.now() - player.chargeStart, 2000) / 2000;
        ctx.fillStyle = 'yellow'; ctx.fillRect(-player.width / 2, -player.height / 2 - 10, player.width * ratio, 5);
        ctx.restore(); ctx.save();
        const maxRange = 50 + ratio * 450;
        ctx.strokeStyle = `rgba(255, ${255 * (1 - ratio)}, 0, 0.5)`;
        ctx.lineWidth = 2; ctx.setLineDash([10, 10]);
        ctx.beginPath(); ctx.arc(player.x + player.width / 2, player.y + player.height / 2, maxRange, 0, Math.PI * 2);
        ctx.stroke(); ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    }
    ctx.restore();

    if (player.harpoon.active) {
        const sX = player.x + player.width / 2, sY = player.y + player.height / 2;
        ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(sX, sY); ctx.lineTo(player.harpoon.x, player.harpoon.y); ctx.stroke();
        ctx.strokeStyle = '#ecf0f1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(sX, sY); ctx.lineTo(player.harpoon.x, player.harpoon.y); ctx.stroke();
        ctx.save(); ctx.translate(player.harpoon.x, player.harpoon.y);
        ctx.rotate(Math.atan2(player.harpoon.dy, player.harpoon.dx));
        ctx.fillStyle = '#95a5a6'; ctx.fillRect(-15, -2, 15, 4);
        ctx.fillStyle = '#bdc3c7'; ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(12, 0); ctx.lineTo(0, 6); ctx.lineTo(3, 0); ctx.fill();
        ctx.restore();
    }

    floatingTexts.forEach((ft, i) => {
        ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y);
        ft.y -= 1; ft.life -= 0.02; if (ft.life <= 0) floatingTexts.splice(i, 1);
    });
    ctx.restore();
}

function showFloatingText(x, y, text, color) { floatingTexts.push({ x, y, text, color, life: 1.0 }); }
const floatingTexts = [];
const particles = [];

// --- Event Listeners ---
window.addEventListener('keydown', e => keys[e.key.toLowerCase()] = true);
window.addEventListener('keyup', e => keys[e.key.toLowerCase()] = false);
canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const scX = canvas.width / rect.width, scY = canvas.height / rect.height;
    mouse.x = ((e.clientX - rect.left) * scX) + cameraX;
    mouse.y = ((e.clientY - rect.top) * scY) + cameraY;
});
canvas.addEventListener('mousedown', () => {
    if (!player) return;
    mouse.down = true;
    if (!player.harpoon.active) {
        if (gameState.equipment.hasGun) shoot('bullet');
        else { player.charging = true; player.chargeStart = Date.now(); }
    }
});
canvas.addEventListener('mouseup', () => {
    if (!player) return;
    mouse.down = false;
    if (player.charging) { player.charging = false; shoot('spear'); }
});

// Wait for data readiness from utils.js
if (window.gameDataLoaded) {
    console.log('Data already loaded, initializing game...');
    initAssets();
    initGame();
} else {
    window.addEventListener('gameDataReady', () => {
        console.log('Data ready, initializing game...');
        initAssets();
        initGame();
    });
}
