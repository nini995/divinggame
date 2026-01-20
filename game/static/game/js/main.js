// Home Screen Logic
const canvas = document.getElementById('home-canvas');
const ctx = canvas.getContext('2d');

function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- Asset Initialization ---
const clouds = Array.from({ length: 5 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height * 0.3,
    speed: 0.2 + Math.random() * 0.3,
    size: 0.5 + Math.random() * 0.5
}));

const seagulls = Array.from({ length: 3 }, () => ({
    x: Math.random() * canvas.width,
    y: 50 + Math.random() * 150,
    speed: 1 + Math.random() * 1
}));

let time = 0;

// --- Main Drawing Function ---
function drawPixelCoast() {
    const w = canvas.width;
    const h = canvas.height;

    // 1. Sky & Sun
    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, "#3498db");
    skyGrad.addColorStop(0.5, "#87CEEB");
    skyGrad.addColorStop(0.5, "#E0F7FA");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Sun
    ctx.fillStyle = "#f1c40f";
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.15, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(241, 196, 15, 0.3)";
    ctx.beginPath();
    ctx.arc(w * 0.8, h * 0.15, 80 + Math.sin(time * 2) * 5, 0, Math.PI * 2);
    ctx.fill();

    // 2. Clouds
    ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
    clouds.forEach(c => {
        c.x += c.speed;
        if (c.x > w + 100) c.x = -100;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 30 * c.size, 0, Math.PI * 2);
        ctx.arc(c.x + 25 * c.size, c.y - 10 * c.size, 35 * c.size, 0, Math.PI * 2);
        ctx.arc(c.x + 50 * c.size, c.y, 30 * c.size, 0, Math.PI * 2);
        ctx.fill();
    });

    // 3. Ocean Surface
    const seaLevel = h * 0.5;
    ctx.fillStyle = "#2980b9";
    ctx.fillRect(0, seaLevel, w, h - seaLevel);

    for (let i = 0; i < 5; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#3498db" : "#2980b9";
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        const waveY = seaLevel + i * 40;
        ctx.moveTo(0, h);
        ctx.lineTo(0, waveY);
        for (let x = 0; x <= w; x += 20) {
            ctx.lineTo(x, waveY + Math.sin((x + time * (50 - i * 10)) * 0.01) * 10);
        }
        ctx.lineTo(w, h);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }

    // 4. Island & Palm Tree
    ctx.fillStyle = "#27ae60";
    ctx.beginPath();
    ctx.ellipse(w * 0.2, seaLevel + 20, 150, 40, 0, Math.PI, 0);
    ctx.fill();

    ctx.strokeStyle = "#8B4513";
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(w * 0.2, seaLevel); ctx.quadraticCurveTo(w * 0.2 + 20, seaLevel - 50, w * 0.2 - 10, seaLevel - 100); ctx.stroke();
    ctx.fillStyle = "#2ecc71";
    ctx.beginPath(); ctx.arc(w * 0.2 - 10, seaLevel - 100, 30, 0, Math.PI * 2); ctx.fill();

    // 5. Boat (Cobra)
    const boatX = w * 0.5;
    const boatY = seaLevel + 50 + Math.sin(time * 2) * 10;
    ctx.save();
    ctx.translate(boatX, boatY);
    ctx.rotate(Math.sin(time) * 0.05);

    // Hull
    ctx.fillStyle = "#e74c3c";
    ctx.beginPath(); ctx.moveTo(-60, -20); ctx.lineTo(60, -20); ctx.lineTo(50, 20); ctx.lineTo(-50, 20); ctx.fill();
    ctx.fillStyle = "white"; ctx.fillRect(-62, -20, 124, 10);

    // Cabin
    ctx.fillStyle = "#ecf0f1"; ctx.fillRect(-20, -40, 40, 30);
    ctx.fillStyle = "#3498db"; ctx.fillRect(-10, -35, 20, 15);

    // Text
    ctx.fillStyle = "white"; ctx.font = "bold 12px Arial"; ctx.textAlign = "center"; ctx.fillText("Cobra", 0, 5);
    ctx.restore();

    // 6. Seagulls
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    seagulls.forEach(g => {
        g.x += g.speed;
        g.y += Math.sin(time * 5 + g.x) * 0.5;
        if (g.x > w + 20) g.x = -20;
        ctx.beginPath();
        const wingY = Math.sin(time * 10);
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(g.x - 10, g.y - 10 + wingY * 5, g.x - 20, g.y);
        ctx.moveTo(g.x, g.y);
        ctx.quadraticCurveTo(g.x + 10, g.y - 10 + wingY * 5, g.x + 20, g.y);
        ctx.stroke();
    });
}

function update(dt) {
    time += dt;
}

const gameLoop = new GameLoop(update, () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawPixelCoast();
});

// 播放主菜单背景音乐
if (window.audioManager) {
    window.audioManager.playBGM('menu');
}

gameLoop.start();
updateHUD();
