function initShop() {
    // 播放商店场景背景音乐
    if (window.audioManager) {
        window.audioManager.playBGM('shop');
    }

    updateHUD();
    renderInventory();
}

function renderInventory() {
    const list = document.getElementById('inventory-list');
    if (!list) return;
    list.innerHTML = '';

    const invEntries = Object.entries(gameState.inventory).filter(([item, count]) => count > 0);

    if (invEntries.length === 0) {
        list.innerHTML = '<p style="color: grey; grid-column: span 3; text-align: center; padding: 20px;">你的背包是空的。</p>';
        return;
    }

    for (const [item, count] of invEntries) {
        const div = document.createElement('div');
        div.className = 'shop-item';

        // Lookup in Central Database
        const dbItem = ITEM_DATABASE[item];
        const canSell = dbItem && dbItem.sell !== null && dbItem.sell !== undefined;
        const sellPrice = canSell ? dbItem.sell : 0;

        div.innerHTML = `
            <h3>${item}</h3>
            <p>拥有: ${count}</p>
            ${canSell ? `<p style="color:#2ecc71">单价: $${sellPrice}</p>` : (dbItem?.item_type === 'drift_bottle' ? '<p style="color:#9b59b6">收藏品</p>' : '<p style="color:#95a5a6">补给品</p>')}
            <div style="display: flex; gap: 10px; margin-top: 15px; width: 100%;">
                ${canSell ? `<button class="interactive-btn" onclick="sellItem('${item}')" style="flex:1; font-size: 16px; padding: 8px;">出售 1个</button>` : ''}
                ${canSell ? `<button class="interactive-btn" onclick="sellAllItems('${item}')" style="flex:1; font-size: 16px; padding: 8px; background: #e67e22;">全卖</button>` : ''}
            </div>
        `;
        list.appendChild(div);
    }
}

async function sellItem(item) {
    const dbItem = ITEM_DATABASE[item];
    if (gameState.inventory[item] > 0 && dbItem) {
        gameState.inventory[item]--;
        gameState.money += (dbItem.sell || 0);
        await saveGame();
        updateHUD();
        renderInventory();

        // 播放售出成功音效
        if (window.audioManager) {
            window.audioManager.playClick();
        }
    }
}

async function sellAllItems(item) {
    const count = gameState.inventory[item];
    const dbItem = ITEM_DATABASE[item];
    if (count > 0 && dbItem) {
        const total = count * (dbItem.sell || 0);
        gameState.inventory[item] = 0;
        gameState.money += total;
        showNotification(`出售了 ${count} 个 ${item}, 获得 $${total}`);
        await saveGame();
        updateHUD();
        renderInventory();

        // 播放批量售出音效
        if (window.audioManager) {
            window.audioManager.playFishingSuccess();
        }
    }
}

// Custom Notification System
function showNotification(msg, type = 'success') {
    const modal = document.getElementById('shop-modal');
    const msgEl = document.getElementById('modal-msg');
    const iconEl = document.getElementById('modal-icon');

    msgEl.innerText = msg;
    iconEl.innerText = type === 'success' ? '✅' : '❌';
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('shop-modal').style.display = 'none';
}

// Function for buying seeds and baits
async function buyTradeItem(name, price, event = null) {
    if (gameState.money >= price) {
        gameState.money -= price;
        gameState.inventory[name] = (gameState.inventory[name] || 0) + 1;
        await saveGame();
        updateHUD();
        renderInventory();
        // Visual feedback
        const btn = event?.target;
        if (!btn) return;
        const originalText = btn.innerText;
        btn.innerText = "已购买!";
        btn.style.background = "#2ecc71";

        // 播放购买成功音效
        if (window.audioManager) {
            window.audioManager.playClick();
        }

        setTimeout(() => {
            btn.innerText = originalText;
            btn.style.background = "";
        }, 1000);
    } else {
        showNotification("金钱不足!", 'error');
        // 播放错误音效
        if (window.audioManager) {
            window.audioManager.playError();
        }
    }
}

async function buyItem(type, event = null) {
    const btn = event?.target;
    const originalText = btn ? btn.innerText : null;

    const setFeedback = (text, color = "#2ecc71") => {
        if (btn) {
            btn.innerText = text;
            btn.style.background = color;
            setTimeout(() => {
                btn.innerText = originalText;
                btn.style.background = "";
            }, 1000);
        }
    };

    if (type === 'oxygen') {
        if (gameState.money >= 1000) {
            gameState.money -= 1000;
            gameState.equipment.oxygenLevel = (gameState.equipment.oxygenLevel || 1) + 1;
            setFeedback("已升级!");
            await saveGame();
            updateHUD();
            // 播放升级音效
            if (window.audioManager) {
                window.audioManager.playUpgrade();
            }
        } else {
            showNotification("金钱不足!", 'error');
            if (window.audioManager) {
                window.audioManager.playError();
            }
        }
    } else if (type === 'harpoon') {
        if (gameState.money >= 5000) {
            gameState.money -= 5000;
            gameState.equipment.harpoonLevel++;
            setFeedback("已升级!");
            showNotification(`鱼叉升级成功! 当前等级: ${gameState.equipment.harpoonLevel}`);
            await saveGame();
            updateHUD();
            // 播放升级音效
            if (window.audioManager) {
                window.audioManager.playUpgrade();
            }
        } else {
            showNotification("金钱不足!", 'error');
            if (window.audioManager) {
                window.audioManager.playError();
            }
        }
    } else if (type === 'gun') {
        if (gameState.equipment.hasGun) {
            showNotification("你已经拥有强力捕鱼枪了!");
            if (window.audioManager) {
                window.audioManager.playError();
            }
            return;
        }
        if (gameState.money >= 20000) {
            gameState.money -= 20000;
            gameState.equipment.hasGun = true;
            setFeedback("已购买!");
            showNotification("强力捕鱼枪购买成功!");
            await saveGame();
            updateHUD();
            // 播放购买成功音效
            if (window.audioManager) {
                window.audioManager.playUpgrade();
            }
        } else {
            showNotification("金钱不足!", 'error');
            if (window.audioManager) {
                window.audioManager.playError();
            }
        }
    } else if (type === 'backpack') {
        if (gameState.money >= 5000) {
            gameState.money -= 5000;
            gameState.equipment.backpackLevel = (gameState.equipment.backpackLevel || 0) + 1;
            setFeedback("已扩充!");
            showNotification(`背包升级成功!`);
            await saveGame();
            updateHUD();
            // 播放升级音效
            if (window.audioManager) {
                window.audioManager.playUpgrade();
            }
        } else {
            showNotification("金钱不足!", 'error');
            if (window.audioManager) {
                window.audioManager.playError();
            }
        }
    }
}

// Wait for data
if (window.gameDataLoaded) {
    initShop();
} else {
    window.addEventListener('gameDataReady', initShop);
}

