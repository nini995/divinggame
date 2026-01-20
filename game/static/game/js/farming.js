const farmGrid = document.getElementById('farm-grid');
const seedSelector = document.getElementById('seed-selector');
const dragGhost = document.getElementById('drag-ghost');
const canvas = document.getElementById('farm-canvas');
const ctx = canvas.getContext('2d');

function initFarm() {
    initClouds();
    initCropData();
    updateHUD();
    updateSeedSelector();
    renderFarm();
    animate();
}

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- Background Animation ---
let time = 0;
let clouds = [];

function initClouds() {
    clouds = Array(5).fill(0).map(() => ({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height * 0.3,
        speed: 0.2 + Math.random() * 0.3
    }));
}

function drawBackground() {
    const w = canvas.width;
    const h = canvas.height;

    // Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h / 2);
    skyGrad.addColorStop(0, "#87CEEB");
    skyGrad.addColorStop(1, "#E0F7FA");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h / 2);

    // Grass
    ctx.fillStyle = "#91c34a"; // Bright green
    ctx.fillRect(0, h / 2, w, h / 2);

    // Clouds
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    clouds.forEach(c => {
        c.x += c.speed;
        if (c.x > w + 100) c.x = -100;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 30, 0, Math.PI * 2);
        ctx.arc(c.x + 20, c.y - 10, 25, 0, Math.PI * 2);
        ctx.arc(c.x + 40, c.y, 30, 0, Math.PI * 2);
        ctx.fill();
    });

    // Simple landscape
    ctx.fillStyle = "#81b33a";
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.quadraticCurveTo(w / 4, h / 2 - 40, w / 2, h / 2);
    ctx.quadraticCurveTo(3 * w / 4, h / 2 + 40, w, h / 2);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.fill();
}

// --- Farming System ---
let CROP_DATA = {};

function initCropData() {
    CROP_DATA = {
        '萝卜种子': {
            name: '白萝卜',
            icon: '🌱',
            ripeIcon: '🥕',
            growTime: 60000,
            profit: (ITEM_DATABASE['白萝卜']?.sell || 0) - (ITEM_DATABASE['萝卜种子']?.buy || 0)
        },
        '西红柿种子': {
            name: '西红柿',
            icon: '🌿',
            ripeIcon: '🍅',
            growTime: 300000,
            profit: (ITEM_DATABASE['西红柿']?.sell || 0) - (ITEM_DATABASE['西红柿种子']?.buy || 0)
        },
        '神奇南瓜种子': {
            name: '金南瓜',
            icon: '☘️',
            ripeIcon: '🎃',
            growTime: 720000,
            profit: (ITEM_DATABASE['金南瓜']?.sell || 0) - (ITEM_DATABASE['神奇南瓜种子']?.buy || 0)
        }
    };
}

let selectedSeed = '萝卜种子';
let isDragging = false;
let draggedSeedType = null;

function updateSeedSelector() {
    if (!seedSelector) return;
    seedSelector.innerHTML = '';
    Object.keys(CROP_DATA).forEach(seedName => {
        const count = gameState.inventory[seedName] || 0;
        const div = document.createElement('div');
        div.className = `seed-option ${selectedSeed === seedName ? 'active' : ''}`;
        div.innerHTML = `
            <div class="seed-icon">${CROP_DATA[seedName].ripeIcon}</div>
            <div class="seed-info">
                <div class="seed-name">${seedName}</div>
                <div class="seed-count">库存: ${count}</div>
            </div>
        `;

        // DRAG START
        div.onmousedown = (e) => {
            if (count > 0) startDragging(seedName, e.clientX, e.clientY);
        };
        // TOUCH START
        div.ontouchstart = (e) => {
            if (count > 0) {
                const touch = e.touches[0];
                startDragging(seedName, touch.clientX, touch.clientY);
            }
        };

        seedSelector.appendChild(div);
    });
}

function startDragging(seedName, x, y) {
    isDragging = true;
    draggedSeedType = seedName;
    selectedSeed = seedName;
    updateSeedSelector();

    dragGhost.innerText = CROP_DATA[seedName].ripeIcon;
    dragGhost.style.display = 'block';
    updateDragGhostPosition(x, y);
}

function updateDragGhostPosition(x, y) {
    dragGhost.style.left = x + 'px';
    dragGhost.style.top = y + 'px';
}

// Global Drag Listeners
window.addEventListener('mousemove', (e) => {
    if (isDragging) {
        updateDragGhostPosition(e.clientX, e.clientY);
        checkDragOver(e.clientX, e.clientY);
    }
});

window.addEventListener('touchmove', (e) => {
    if (isDragging) {
        const touch = e.touches[0];
        updateDragGhostPosition(touch.clientX, touch.clientY);
        checkDragOver(touch.clientX, touch.clientY);
    }
}, { passive: false });

window.addEventListener('mouseup', (e) => {
    if (isDragging) finishDragging(e.clientX, e.clientY);
});

window.addEventListener('touchend', (e) => {
    if (isDragging) {
        const touch = e.changedTouches[0];
        finishDragging(touch.clientX, touch.clientY);
    }
});

function checkDragOver(x, y) {
    document.querySelectorAll('.farm-slot').forEach(slot => {
        const rect = slot.getBoundingClientRect();
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            slot.classList.add('drag-over');
        } else {
            slot.classList.remove('drag-over');
        }
    });
}

function finishDragging(x, y) {
    isDragging = false;
    dragGhost.style.display = 'none';

    const slots = document.querySelectorAll('.farm-slot');
    let droppedOnIndex = -1;

    slots.forEach((slot, index) => {
        const rect = slot.getBoundingClientRect();
        slot.classList.remove('drag-over');
        if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
            droppedOnIndex = index;
        }
    });

    if (droppedOnIndex !== -1) {
        handlePlant(droppedOnIndex, draggedSeedType); // 锁定当前种子名称传进去
    }
    draggedSeedType = null;
}

async function handlePlant(index, seedName) { // 接收 seedName 参数
    const slot = gameState.farm[index];
    const now = Date.now();

    if (!slot) {
        const seedCount = gameState.inventory[seedName] || 0;
        if (seedCount > 0) {
            gameState.inventory[seedName]--;
            const data = CROP_DATA[seedName];
            gameState.farm[index] = {
                seedType: seedName,
                plantTime: now,
                harvestTime: now + data.growTime
            };
            await saveGame();
            updateHUD();
            updateSeedSelector();
            renderFarm();
            // 修改消息文字确保是最新版本在运行，并使用传入的 seedName
            showFloatingMsg(window.innerWidth / 2, window.innerHeight / 2, `✨ 已成功种植: ${seedName}`);
        } else {
            showFloatingMsg(window.innerWidth / 2, window.innerHeight / 2, "种子不足！");
        }
    } else {
        showFloatingMsg(window.innerWidth / 2, window.innerHeight / 2, "此地块已有作物！");
    }
}

function renderFarm() {
    if (!farmGrid) return;
    farmGrid.innerHTML = '';

    if (!gameState.farm || gameState.farm.length !== 9) {
        gameState.farm = Array(9).fill(null);
    }

    gameState.farm.forEach((slot, index) => {
        const div = document.createElement('div');
        div.className = 'farm-slot';

        if (slot) {
            const data = CROP_DATA[slot.seedType];
            if (!data) return;

            const now = Date.now();
            const isRipe = now >= slot.harvestTime;

            const wrapper = document.createElement('div');
            wrapper.className = 'plant-wrapper';

            const content = document.createElement('div');
            content.className = 'plant-content';

            const plantImg = document.createElement('div');
            plantImg.className = `plant-img ${isRipe ? 'ripe-pulse' : ''}`;
            plantImg.innerText = isRipe ? data.ripeIcon : data.icon;

            // 新增：使用一个专门的缩放层，避免使用 style.scale (部分浏览器兼容性问题)
            // 也不使用 transform (会覆盖 CSS 的 3D 旋转)
            const scaler = document.createElement('div');
            scaler.className = 'plant-scaler';

            if (!isRipe) {
                const progress = (now - slot.plantTime) / (slot.harvestTime - slot.plantTime);
                const scale = 0.4 + progress * 0.6;
                scaler.style.transform = `scale(${scale})`;
            }

            scaler.appendChild(plantImg);
            content.appendChild(scaler);

            const info = document.createElement('div');
            info.className = 'slot-info';
            if (!isRipe) {
                const diff = slot.harvestTime - now;
                const minutes = Math.floor(diff / 60000);
                const seconds = Math.floor((diff % 60000) / 1000);
                info.innerText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            } else {
                info.innerText = '点击收获';
                info.style.color = '#f1c40f';
            }
            content.appendChild(info);
            wrapper.appendChild(content);
            div.appendChild(wrapper);

            div.onclick = (e) => {
                e.stopPropagation();
                harvestSlot(index);
            };
        } else {
            div.onclick = (e) => {
                e.stopPropagation();
                showFloatingMsg(e.clientX, e.clientY, "请从左侧拖拽种子种植");
            };
        }
        farmGrid.appendChild(div);
    });
}


async function harvestSlot(index) {
    const slot = gameState.farm[index];
    if (!slot) return;

    const now = Date.now();
    if (now >= slot.harvestTime) {
        const data = CROP_DATA[slot.seedType];
        gameState.inventory[data.name] = (gameState.inventory[data.name] || 0) + 1;
        showFloatingMsg(window.innerWidth / 2, window.innerHeight / 4, `收获了 ${data.name}!`);
        gameState.farm[index] = null;
        await saveGame();
        renderFarm();
    } else {
        showFloatingMsg(window.innerWidth / 2, window.innerHeight / 4, `还要等等哦...`);
    }
}

function showFloatingMsg(x, y, text) {
    const msg = document.createElement('div');
    msg.id = 'harvest-msg';
    msg.style.left = x + 'px';
    msg.style.top = y + 'px';
    msg.innerText = text;
    document.body.appendChild(msg);
    // Auto-remove after animation
    setTimeout(() => msg.remove(), 1200);
}

function animate() {
    time += 0.016;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBackground();

    const now = Date.now();
    let needsReRender = false;

    gameState.farm.forEach((slot, index) => {
        if (!slot) return;
        const isRipe = now >= slot.harvestTime;
        const slotEl = farmGrid?.children[index];
        if (!slotEl) return;

        const infoEl = slotEl.querySelector('.slot-info');
        const scalerEl = slotEl.querySelector('.plant-scaler');

        if (isRipe) {
            if (infoEl && infoEl.innerText !== '点击收获') needsReRender = true;
            if (scalerEl) scalerEl.style.transform = 'scale(1)';
        } else {
            if (infoEl) {
                const diff = slot.harvestTime - now;
                const minutes = Math.floor(diff / 60000);
                const seconds = Math.floor((diff % 60000) / 1000);
                infoEl.innerText = `${minutes}:${seconds.toString().padStart(2, '0')}`;
            }
            if (scalerEl) {
                const progress = (now - slot.plantTime) / (slot.harvestTime - slot.plantTime);
                const scale = 0.4 + progress * 0.6;
                scalerEl.style.transform = `scale(${scale})`;
            }
        }
    });



    if (needsReRender) renderFarm();
    requestAnimationFrame(animate);
}

// Wait for data
if (window.gameDataLoaded) {
    initFarm();
} else {
    window.addEventListener('gameDataReady', initFarm);
}

