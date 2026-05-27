const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// --- AJUSTE DE RESPONSIVIDADE DINÂMICA (Mobile & PC) ---
const BASE_WIDTH = 400;
const BASE_HEIGHT = 600;

function resizeCanvas() {
    if (window.innerWidth <= 768) {
        // Se for celular, calcula a proporção mantendo a lógica de 400x600
        let windowRatio = window.innerWidth / window.innerHeight;
        let baseRatio = BASE_WIDTH / BASE_HEIGHT;
        
        if (windowRatio < baseRatio) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerWidth / baseRatio;
        } else {
            canvas.height = window.innerHeight;
            canvas.width = window.innerHeight * baseRatio;
        }
    } else {
        // Se for PC, mantém o tamanho clássico do arcade
        canvas.width = BASE_WIDTH;
        canvas.height = BASE_HEIGHT;
    }
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas(); // Executa ao iniciar

// --- CARREGANDO AS IMAGENS ---
const birdSprite = new Image(); birdSprite.src = "img/bird.png";
const pipeTopImg = new Image(); pipeTopImg.src = "img/pipeup_1.png";
const pipeBottomImg = new Image(); pipeBottomImg.src = "img/pipedown_1.png";

// --- CARREGANDO OS SONS ---
const sndFlap = new Audio("wav/flap.wav");
const sndHit = new Audio("wav/hit.wav");
const sndScore = new Audio("wav/score.wav");
const sndDie = new Audio("wav/die.wav");
const sndStart = new Audio("wav/start.wav");

function playCoinSound() {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.4);
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.4);
}

// --- VARIÁVEIS DE SISTEMA ---
let gameState = "START"; 
let score = 0;
let highScore = localStorage.getItem("flappy_highscore") || 0;
let coins = parseInt(localStorage.getItem("flappy_coins")) || 0;
let currentSkin = localStorage.getItem("flappy_skin") || "Padrão";
let unlockedSkins = JSON.parse(localStorage.getItem("flappy_unlocked")) || ["Padrão"];

let frames = 0;
let screenShake = 0;
let flashEffect = 0;
let particles = [];
let buildings = [];
let floatingTexts = [];

let currentSpeed = 2.2;
let currentGap = 130;

const skins = {
    "Padrão": { filter: "none", cost: 0 },
    "Azul Sônico": { filter: "hue-rotate(140deg) saturate(1.5)", cost: 15 },
    "Esmeralda": { filter: "hue-rotate(70deg) brightness(1.2)", cost: 30 },
    "Sombrio": { filter: "grayscale(1) brightness(0.6)", cost: 50 }
};

function initBackground() {
    buildings = [];
    let x = 0;
    while (x < BASE_WIDTH + 100) {
        let w = Math.floor(Math.random() * 40) + 40;
        let h = Math.floor(Math.random() * 80) + 50;
        buildings.push({ x: x, w: w, h: h });
        x += w + 5;
    }
}
initBackground();

function createFloatingText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, alpha: 1, ySpeed: -0.8 });
}

function createParticle(x, y) {
    particles.push({
        x: x, y: y,
        size: Math.random() * 4 + 2,
        speedX: -(Math.random() * 1 + 1),
        speedY: (Math.random() * 1 - 0.5),
        alpha: 1
    });
}

// --- OBJETO DO PÁSSARO ---
const bird = {
    x: 60, y: 250, w: 42, h: 30,
    gravity: 0.28, jump: 5.8, velocity: 0, currentFrame: 0,
    
    update() {
        if (gameState === "PLAYING") {
            this.velocity += this.gravity;
            this.y += this.velocity;
            
            if (frames % 4 === 0) this.currentFrame = (this.currentFrame + 1) % 8;
            if (frames % 3 === 0) createParticle(this.x, this.y + this.h / 2);

            if (this.y + this.h >= BASE_HEIGHT - 40) {
                this.y = BASE_HEIGHT - 40 - this.h;
                gameOver();
            }
            if (this.y < 0) this.y = 0;
        }
    },
    
    draw() {
        let frameWidth = birdSprite.width / 8 || 45; 
        let frameHeight = birdSprite.height || 32;

        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        let rotation = Math.min(Math.max(this.velocity * 0.06, -0.4), 0.8);
        ctx.rotate(rotation);

        ctx.filter = skins[currentSkin].filter;
        ctx.drawImage(
            birdSprite,
            this.currentFrame * frameWidth, 0, frameWidth, frameHeight,
            -this.w / 2, -this.h / 2, this.w, this.h
        );
        ctx.restore();
    },
    
    flap() {
        this.velocity = -this.jump;
        sndFlap.currentTime = 0;
        sndFlap.play().catch(() => {});
    }
};

// --- OBJETO DOS CANOS ---
const pipes = {
    list: [],
    width: 65,
    
    spawn() {
        let minHeight = 60;
        let maxHeight = BASE_HEIGHT - currentGap - 100;
        let topY = Math.floor(Math.random() * (maxHeight - minHeight)) + minHeight;
        let hasCoin = Math.random() < 0.5;

        this.list.push({
            x: BASE_WIDTH,
            topHeight: topY,
            passed: false,
            coinX: BASE_WIDTH + 32,
            coinY: topY + currentGap / 2,
            hasCoin: hasCoin
        });
    },
    
    update() {
        if (gameState !== "PLAYING") return;

        let spawnRate = Math.max(80, Math.floor(250 / currentSpeed));
        if (frames % spawnRate === 0) this.spawn();

        for (let i = this.list.length - 1; i >= 0; i--) {
            let p = this.list[i];
            p.x -= currentSpeed;
            p.coinX -= currentSpeed;

            if (bird.x + bird.w > p.x && bird.x < p.x + this.width) {
                if (bird.y < p.topHeight || bird.y + bird.h > p.topHeight + currentGap) {
                    gameOver();
                }
            }

            if (p.hasCoin && Math.hypot((bird.x + bird.w/2) - p.coinX, (bird.y + bird.h/2) - p.coinY) < 25) {
                p.hasCoin = false; coins++;
                localStorage.setItem("flappy_coins", coins);
                playCoinSound();
                createFloatingText(p.coinX, p.coinY, "+1 MOEDA", "#f1c40f");
            }

            if (!p.passed && p.x + this.width / 2 < bird.x) {
                score++; p.passed = true;
                sndScore.currentTime = 0; sndScore.play().catch(() => {});

                if (score > highScore) {
                    if (highScore > 0 && score === parseInt(highScore) + 1) {
                        flashEffect = 0.5;
                        createFloatingText(bird.x, bird.y - 20, "NOVO RECORDE!", "#e74c3c");
                    }
                    highScore = score; localStorage.setItem("flappy_highscore", highScore);
                }

                if (score % 5 === 0) {
                    currentSpeed += 0.25;
                    currentGap = Math.max(95, currentGap - 4);
                    createFloatingText(BASE_WIDTH / 2, 120, "MUITO MAIS RÁPIDO!", "#2ecc71");
                }
            }
            if (p.x + this.width < 0) this.list.splice(i, 1);
        }
    },
    
    draw() {
        this.list.forEach(p => {
            ctx.drawImage(pipeTopImg, 0, pipeTopImg.height - p.topHeight, this.width, p.topHeight, p.x, 0, this.width, p.topHeight);
            let bottomY = p.topHeight + currentGap;
            let bottomH = BASE_HEIGHT - 40 - bottomY;
            ctx.drawImage(pipeBottomImg, 0, 0, this.width, bottomH, p.x, bottomY, this.width, bottomH);

            if (p.hasCoin) {
                ctx.save();
                let coinPulse = Math.sin(frames * 0.1) * 10;
                ctx.fillStyle = "#f1c40f"; ctx.strokeStyle = "#d35400"; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(p.coinX, p.coinY, Math.max(2, 10 + coinPulse), 10, 0, 0, Math.PI * 2);
                ctx.fill(); ctx.stroke();
                ctx.restore();
            }
        });
    }
};

function getSkyGradient() {
    let grad = ctx.createLinearGradient(0, 0, 0, BASE_HEIGHT);
    if (score < 5) { grad.addColorStop(0, "#3a7bd5"); grad.addColorStop(1, "#3a6073"); } 
    else if (score < 15) { grad.addColorStop(0, "#e65c00"); grad.addColorStop(1, "#f9d423"); } 
    else { grad.addColorStop(0, "#0f2027"); grad.addColorStop(1, "#203a43"); }
    return grad;
}

function getBuildingColor() {
    if (score < 5) return "#527c88"; if (score < 15) return "#935143"; return "#1c2d35";
}

function updateEntities() {
    buildings.forEach(b => {
        if (gameState === "PLAYING") b.x -= currentSpeed * 0.15;
        if (b.x + b.w < 0) b.x = BASE_WIDTH;
    });
    for (let i = particles.length - 1; i >= 0; i--) {
        let p = particles[i]; p.x += p.speedX; p.y += p.speedY; p.alpha -= 0.02;
        if (p.alpha <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        let t = floatingTexts[i]; t.y += t.ySpeed; t.alpha -= 0.015;
        if (t.alpha <= 0) floatingTexts.splice(i, 1);
    }
}

function gameOver() {
    if (gameState === "GAMEOVER") return;
    gameState = "GAMEOVER"; screenShake = 15;
    sndHit.play().catch(() => {});
    setTimeout(() => { sndDie.play().catch(() => {}); }, 250);
}

function resetGame() {
    bird.y = 250; bird.velocity = 0; score = 0; currentSpeed = 2.2; currentGap = 130;
    pipes.list = []; particles = []; floatingTexts = [];
    initBackground(); gameState = "PLAYING";
    sndStart.play().catch(() => {});
}

// --- CONTROLE DE CLIQUE CORRIGIDO PARA TELAS DE TODOS OS TAMANHOS ---
function handleAction(clientX, clientY, isInput) {
    if (!isInput) return; // Segurança contra chamadas vazias

    let rect = canvas.getBoundingClientRect();
    // Transforma a posição física do clique do celular na posição lógica (400x600) do jogo
    let logicalX = ((clientX - rect.left) / rect.width) * BASE_WIDTH;
    let logicalY = ((clientY - rect.top) / rect.height) * BASE_HEIGHT;

    if (gameState === "PLAYING") {
        bird.flap();
    } else if (gameState === "START") {
        if (logicalY > 300) {
            // Clicou na área da loja
            let keys = Object.keys(skins);
            let startY = 320;
            keys.forEach((skinName, index) => {
                let btnY = startY + (index * 45);
                if (logicalX > 40 && logicalX < BASE_WIDTH - 40 && logicalY > btnY && logicalY < btnY + 35) {
                    if (unlockedSkins.includes(skinName)) {
                        currentSkin = skinName;
                        localStorage.setItem("flappy_skin", currentSkin);
                    } else {
                        let cost = skins[skinName].cost;
                        if (coins >= cost) {
                            coins -= cost; unlockedSkins.push(skinName); currentSkin = skinName;
                            localStorage.setItem("flappy_coins", coins);
                            localStorage.setItem("flappy_unlocked", JSON.stringify(unlockedSkins));
                            localStorage.setItem("flappy_skin", currentSkin);
                            playCoinSound();
                        }
                    }
                }
            });
        } else {
            resetGame();
        }
    } else if (gameState === "GAMEOVER") {
        resetGame();
    }
}

// Ouvintes Universais (Suporta Mouse no PC e Toque no Celular)
window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
        if (gameState === "PLAYING") bird.flap();
        else if (gameState === "START" || gameState === "GAMEOVER") resetGame();
    }
});

canvas.addEventListener("click", (e) => {
    handleAction(e.clientX, e.clientY, true);
});

canvas.addEventListener("touchstart", (e) => {
    // Pega o primeiro dedo que tocou na tela do celular
    let touch = e.touches[0];
    handleAction(touch.clientX, touch.clientY, true);
}, { passive: true });


function drawHUD() {
    ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.textAlign = "center";

    if (gameState === "PLAYING") {
        ctx.fillStyle = "#FFF"; ctx.font = "30px 'Press Start 2P'";
        ctx.fillText(score, BASE_WIDTH / 2, 70); ctx.strokeText(score, BASE_WIDTH / 2, 70);
        
        ctx.font = "12px 'Press Start 2P'"; ctx.fillStyle = "#f1c40f"; ctx.textAlign = "right";
        ctx.fillText(`🪙 ${coins}`, BASE_WIDTH - 20, 40);
    } 
    else if (gameState === "START") {
        ctx.fillStyle = "#fff"; ctx.font = "16px 'Press Start 2P'";
        ctx.fillText("FLAPPY PREMIUM", BASE_WIDTH / 2, 80);
        ctx.font = "10px 'Press Start 2P'";
        ctx.fillText("TOQUE NO TOPO PARA JOGAR", BASE_WIDTH / 2, 130);
        
        ctx.fillStyle = "rgba(0, 0, 0, 0.4)"; ctx.fillRect(20, 240, BASE_WIDTH - 40, 300);
        ctx.strokeStyle = "#f1c40f"; ctx.strokeRect(20, 240, BASE_WIDTH - 40, 300);
        
        ctx.fillStyle = "#f1c40f"; ctx.font = "12px 'Press Start 2P'"; ctx.textAlign = "left";
        ctx.fillText("LOJA DE SKINS:", 40, 275);
        ctx.textAlign = "right"; ctx.fillText(`🪙 ${coins}`, BASE_WIDTH - 40, 275);
        
        let keys = Object.keys(skins);
        let startY = 320;
        keys.forEach((skinName, index) => {
            let btnY = startY + (index * 45);
            let isUnlocked = unlockedSkins.includes(skinName);
            let isEquipped = currentSkin === skinName;

            ctx.fillStyle = isEquipped ? "#27ae60" : (isUnlocked ? "#2980b9" : "#7f8c8d");
            ctx.fillRect(40, btnY, BASE_WIDTH - 80, 35);
            
            ctx.fillStyle = "#fff"; ctx.font = "9px 'Press Start 2P'"; ctx.textAlign = "left";
            ctx.fillText(skinName, 50, btnY + 22);
            
            ctx.textAlign = "right";
            let statusText = isEquipped ? "USANDO" : (isUnlocked ? "USAR" : `MOEDAS:${skins[skinName].cost}`);
            ctx.fillText(statusText, BASE_WIDTH - 50, btnY + 22);
        });
    } 
    else if (gameState === "GAMEOVER") {
        ctx.fillStyle = "#f39c12"; ctx.fillRect(40, BASE_HEIGHT / 2 - 120, BASE_WIDTH - 80, 180);
        ctx.strokeStyle = "#fff"; ctx.strokeRect(40, BASE_HEIGHT / 2 - 120, BASE_WIDTH - 80, 180);

        ctx.fillStyle = "#fff"; ctx.font = "15px 'Press Start 2P'"; ctx.textAlign = "center";
        ctx.fillText("FIM DE JOGO", BASE_WIDTH / 2, BASE_HEIGHT / 2 - 140);
        ctx.strokeText("FIM DE JOGO", BASE_WIDTH / 2, BASE_HEIGHT / 2 - 140);

        ctx.textAlign = "left"; ctx.font = "11px 'Press Start 2P'";
        ctx.fillText(`PONTOS: ${score}`, 60, BASE_HEIGHT / 2 - 70);
        ctx.fillText(`MELHOR: ${highScore}`, 60, BASE_HEIGHT / 2 - 30);
        ctx.fillStyle = "#f1c40f"; ctx.fillText(`MOEDAS: 🪙${coins}`, 60, BASE_HEIGHT / 2 + 10);

        let medal = "🥉"; if (score >= 20) medal = "🥇"; else if (score >= 10) medal = "🥈";
        ctx.font = "34px sans-serif"; ctx.fillText(medal, BASE_WIDTH - 110, BASE_HEIGHT / 2 - 35);

        ctx.textAlign = "center"; ctx.font = "10px 'Press Start 2P'"; ctx.fillStyle = "#fff";
        ctx.fillText("TOQUE PARA REINICIAR", BASE_WIDTH / 2, BASE_HEIGHT / 2 + 100);
    }

    floatingTexts.forEach(t => {
        ctx.save(); ctx.globalAlpha = t.alpha; ctx.fillStyle = t.color;
        ctx.font = "10px 'Press Start 2P'"; ctx.textAlign = "center";
        ctx.fillText(t.text, t.x, t.y); ctx.restore();
    });
}

function loop() {
    ctx.save();
    
    // Proporção de escala dinâmica para desenhar tudo perfeitamente se a tela encolher
    let scaleFactor = canvas.width / BASE_WIDTH;
    ctx.scale(scaleFactor, scaleFactor);

    if (screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);
        screenShake *= 0.9; if (screenShake < 0.5) screenShake = 0;
    }

    ctx.fillStyle = getSkyGradient(); ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);
    buildings.forEach(b => {
        ctx.fillStyle = getBuildingColor(); ctx.fillRect(b.x, BASE_HEIGHT - b.h - 40, b.w, b.h);
    });

    pipes.update(); pipes.draw();
    bird.update(); bird.draw();
    updateEntities();

    particles.forEach(p => {
        ctx.save(); ctx.globalAlpha = p.alpha; ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });

    ctx.fillStyle = "#27ae60"; ctx.fillRect(0, BASE_HEIGHT - 40, BASE_WIDTH, 40);
    ctx.fillStyle = "#2ecc71"; ctx.fillRect(0, BASE_HEIGHT - 40, BASE_WIDTH, 8);

    drawHUD();
    ctx.restore();

    if (flashEffect > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashEffect})`; ctx.fillRect(0, 0, canvas.width, canvas.height);
        flashEffect -= 0.05;
    }

    frames++;
    requestAnimationFrame(loop);
}

loop();