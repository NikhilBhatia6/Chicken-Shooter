const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const timeEl = document.getElementById('time');
const gameOverEl = document.getElementById('game-over');
const finalScoreEl = document.getElementById('final-score');
const restartBtn = document.getElementById('restart-btn');
const gameContainer = document.getElementById('game-container');

// Game State
let score = 0;
let startTime = 0;
let gameRunning = false;
let lastTime = 0;
let difficultyMultiplier = 1;

// Entities
const chickens = [];
const particles = [];

// Assets (Procedural for now since generation failed)
const chickenColor = '#d9a066'; // Cooked chicken brown
const chickenHighlight = '#f5c58e';
const bloodColor = '#ff0000';

// Resize canvas
function resize() {
    canvas.width = 800;
    canvas.height = 600;
}
resize();

class Chicken {
    constructor() {
        this.width = 40;
        this.height = 30;
        this.x = Math.random() < 0.5 ? -this.width : canvas.width;
        this.y = Math.random() * (canvas.height - 100) + 50;
        this.speed = (Math.random() * 2 + 1) * difficultyMultiplier;
        this.direction = this.x < 0 ? 1 : -1;
        this.vx = this.speed * this.direction;
        this.vy = Math.sin(Date.now() / 500) * 2; // Bobbing motion
        this.markedForDeletion = false;
        this.rotation = 0;
    }

    update(dt) {
        this.x += this.vx;
        this.y += Math.sin(Date.now() / 200 + this.x) * 0.5; // Wobbly flight
        
        // Remove if off screen
        if ((this.direction === 1 && this.x > canvas.width) || 
            (this.direction === -1 && this.x < -this.width)) {
            this.markedForDeletion = true;
        }
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.width/2, this.y + this.height/2);
        ctx.scale(this.direction, 1); // Flip based on direction
        
        // Draw "Pixel Art" Chicken (Procedural)
        ctx.fillStyle = chickenColor;
        ctx.fillRect(-20, -15, 40, 30); // Body
        
        ctx.fillStyle = chickenHighlight;
        ctx.fillRect(-15, -10, 25, 15); // Highlight
        
        ctx.fillStyle = '#8b4513'; // Darker brown for leg
        ctx.fillRect(10, 5, 15, 10); // Leg bone
        ctx.fillStyle = '#fff';
        ctx.fillRect(25, 8, 5, 5); // Bone tip

        ctx.restore();
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.size = Math.random() * 5 + 2;
        this.speedX = Math.random() * 6 - 3;
        this.speedY = Math.random() * 6 - 3;
        this.color = color;
        this.life = 1; // Opacity
        this.decay = Math.random() * 0.05 + 0.02;
    }

    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        this.life -= this.decay;
    }

    draw(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}

function spawnChicken() {
    if (!gameRunning) return;
    chickens.push(new Chicken());
    
    // Spawn rate increases with difficulty
    let spawnRate = Math.max(500, 2000 - (difficultyMultiplier * 200));
    setTimeout(spawnChicken, Math.random() * spawnRate + 500);
}

function createExplosion(x, y) {
    for (let i = 0; i < 10; i++) {
        particles.push(new Particle(x, y, bloodColor));
    }
    for (let i = 0; i < 5; i++) {
        particles.push(new Particle(x, y, '#ffaa00')); // Fire/Spark
    }
}

function checkClick(e) {
    if (!gameRunning) return;
    
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Scale mouse coordinates to canvas size
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = mouseX * scaleX;
    const y = mouseY * scaleY;

    let hit = false;

    // Check collision backwards (topmost first)
    for (let i = chickens.length - 1; i >= 0; i--) {
        const c = chickens[i];
        if (x > c.x && x < c.x + c.width &&
            y > c.y && y < c.y + c.height) {
            
            // Hit!
            createExplosion(x, y);
            chickens.splice(i, 1);
            score += 10;
            scoreEl.innerText = `Score: ${score}`;
            hit = true;
            
            // Screen shake
            gameContainer.classList.remove('shake');
            void gameContainer.offsetWidth; // Trigger reflow
            gameContainer.classList.add('shake');
            
            break; // Only hit one at a time
        }
    }
    
    if (!hit) {
        // Miss effect?
    }
}

function gameLoop(timestamp) {
    if (!gameRunning) return;
    
    const dt = timestamp - lastTime;
    lastTime = timestamp;
    
    // Update Difficulty
    const elapsed = (Date.now() - startTime) / 1000;
    timeEl.innerText = `Time: ${Math.floor(elapsed)}s`;
    difficultyMultiplier = 1 + (elapsed / 30); // Increase every 30s
    
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update & Draw Chickens
    chickens.forEach(c => {
        c.update(dt);
        c.draw(ctx);
    });
    
    // Remove off-screen chickens
    for (let i = chickens.length - 1; i >= 0; i--) {
        if (chickens[i].markedForDeletion) {
            chickens.splice(i, 1);
        }
    }
    
    // Update & Draw Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        particles[i].draw(ctx);
        if (particles[i].life <= 0) {
            particles.splice(i, 1);
        }
    }
    
    requestAnimationFrame(gameLoop);
}

function startGame() {
    score = 0;
    scoreEl.innerText = `Score: 0`;
    chickens.length = 0;
    particles.length = 0;
    gameRunning = true;
    startTime = Date.now();
    lastTime = 0;
    difficultyMultiplier = 1;
    
    gameOverEl.classList.add('hidden');
    spawnChicken();
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameRunning = false;
    finalScoreEl.innerText = score;
    gameOverEl.classList.remove('hidden');
}

// Input
canvas.addEventListener('mousedown', checkClick);
restartBtn.addEventListener('click', startGame);

// Start immediately
startGame()
