let gameState = {
    money: 0,
    day: 1,
    inventory: {},
    farm: Array(9).fill(null),
    equipment: {
        harpoonLevel: 1,
        hasGun: false,
        backpackLevel: 0
    },
    collection: [],
    hasSeenIntro: false,
    isCheatMode: false
};

window.toggleCheat = function () {
    console.log("toggleCheat called, current state:", gameState.isCheatMode);
    gameState.isCheatMode = !gameState.isCheatMode;
    if (gameState.isCheatMode) {
        gameState.money = 999999999;
    }
    updateHUD();
    saveGame();
    alert(gameState.isCheatMode ? "无限金币已开启！" : "无限金币已关闭。");
};

let ITEM_DATABASE = {};
let fishCatalog = [];

// Helper to get CSRF token
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

async function saveGame() {
    const csrftoken = getCookie('csrftoken');
    try {
        const response = await fetch('/api/state/save/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': csrftoken,
            },
            body: JSON.stringify(gameState)
        });
        const result = await response.json();
        if (result.status === 'success') {
            console.log('Game Saved to Backend');
        } else {
            console.error('Save failed:', result.message);
        }
    } catch (e) {
        console.error('Network error during save:', e);
    }
}

async function loadGame() {
    try {
        // Load Game State
        const stateRes = await fetch('/api/state/get/');
        const stateData = await stateRes.json();
        Object.assign(gameState, stateData);
        console.log('Game State Loaded from Backend');

        // Load Fish Catalog
        const fishRes = await fetch('/api/fish/catalog/');
        fishCatalog = await fishRes.json();
        console.log('Fish Catalog Loaded');

        // Load Item Database
        const itemRes = await fetch('/api/items/database/');
        ITEM_DATABASE = await itemRes.json();
        console.log('Item Database Loaded');

        // Trigger UI update if necessary
        updateHUD();

        // Dispatch an event to let other scripts know data is ready
        window.gameDataLoaded = true;
        window.dispatchEvent(new Event('gameDataReady'));
    } catch (e) {
        console.error('Error loading game data:', e);
    }
}

async function resetGame() {
    const csrftoken = getCookie('csrftoken');
    try {
        const response = await fetch('/api/state/reset/', {
            method: 'POST',
            headers: {
                'X-CSRFToken': csrftoken,
            }
        });
        const result = await response.json();
        if (result.status === 'success') {
            console.log('Game State Reset on Backend');
            // Explicitly clear local state object before reload to avoid any race condition saves
            gameState = {
                money: 0,
                day: 1,
                inventory: {},
                farm: Array(9).fill(null),
                equipment: { harpoonLevel: 1, hasGun: false, backpackLevel: 0 },
                collection: [],
                hasSeenIntro: false
            };
            localStorage.removeItem('divingGameSave');
            window.location.href = '/';
        } else {
            alert('重置失败: ' + result.message);
        }
    } catch (e) {
        console.error('Error during reset:', e);
        alert('网络错误，请稍后再试');
    }
}

function updateHUD() {
    const moneyEl = document.getElementById('money-display');
    const dayEl = document.getElementById('day-display');
    if (moneyEl) {
        moneyEl.innerText = gameState.isCheatMode ? "∞" : gameState.money;
    }
    if (dayEl) dayEl.innerText = gameState.day;
}

function getRarityLabel(rarity) {
    if (rarity >= 8) return { label: '常见', color: '#bdc3c7' };
    if (rarity >= 3) return { label: '稀有', color: '#3498db' };
    if (rarity >= 1) return { label: '史诗', color: '#9b59b6' };
    return { label: '传说', color: '#f1c40f' };
}

// Simple loop for canvas animation
class GameLoop {
    constructor(updateFn, drawFn) {
        this.updateFn = updateFn;
        this.drawFn = drawFn;
        this.lastTime = 0;
        this.running = false;
    }

    start() {
        this.running = true;
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this));
    }

    stop() {
        this.running = false;
    }

    loop(currentTime) {
        if (!this.running) return;
        const deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;

        this.updateFn(deltaTime);
        this.drawFn();

        requestAnimationFrame(this.loop.bind(this));
    }
}

// Auto-load on script execution
loadGame();
