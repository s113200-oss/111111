let score = 0;
let gameActive = false;
let player;
let projectiles = [];
let enemies = [];
let particles = [];
let spawnTimer = 0;
let stars = []; // Declare stars array
let lastShotTime = 0; // Time of the last shot
const fireRate = 100; // Milliseconds between shots (e.g., 100ms for 10 shots/sec)

const scoreEl = document.getElementById('score');
const modalOverlay = document.getElementById('modal-overlay');
const modalTitle = document.getElementById('modal-title');
const modalSubtitle = document.getElementById('modal-subtitle');
const finalScoreContainer = document.getElementById('final-score-container');
const finalScoreEl = document.getElementById('final-score');
const startBtn = document.getElementById('start-btn');

function setup() {
    createCanvas(windowWidth, windowHeight);
    noCursor(); // 隱藏鼠標

    // Populate stars array
    for (let i = 0; i < 200; i++) { // 200 stars
        stars.push(new Star());
    }

    initGame();
}

function initGame() {
    score = 0;
    scoreEl.innerText = score;
    player = new Player();
    // Use data-player-speed from HTML if available, otherwise default to player's constructor speed
    const dataAttributeExampleDiv = document.getElementById('data-attribute-example');
    if (dataAttributeExampleDiv && dataAttributeExampleDiv.dataset.playerSpeed) {
        player.speed = parseFloat(dataAttributeExampleDiv.dataset.playerSpeed);
        console.log('Player speed set from HTML data attribute:', player.speed);
    }
    player.health = player.maxHealth; // Initialize player health
    projectiles = [];
    enemies = [];
    healingItems = []; // Initialize healingItems array
    particles = [];
    spawnTimer = 0;
}

function draw() {
    // Draw background and stars
    background(10, 10, 20); // Solid dark background for stars
    for (let star of stars) {
        star.show();
    }

    if (gameActive) {
        // Handle continuous firing
        if (keyIsDown(32) && millis() - lastShotTime > fireRate) { // 32 is keyCode for spacebar
            projectiles.push(new Projectile(player.pos.x, player.pos.y));
            lastShotTime = millis();
        }

        // 更新玩家
        handleInput();
        player.update();
        player.show();

        // 處理子彈
        for (let i = projectiles.length - 1; i >= 0; i--) {
            projectiles[i].update();
            projectiles[i].show();
            if (projectiles[i].isOffScreen()) {
                projectiles.splice(i, 1);
            }
        }

        // 處理敵人
        for (let i = enemies.length - 1; i >= 0; i--) {
            let enemy = enemies[i];
            enemy.update();
            enemy.show();

            // Remove finished BigBombs or off-screen enemies
            if (enemy instanceof BigBomb && enemy.isFinished()) {
                enemies.splice(i, 1);
                continue; // Skip to next enemy
            }
            if (enemy.isOffScreen()) {
                enemies.splice(i, 1);
                continue; // Skip to next enemy
            }

            // 碰撞檢測 (玩家)
            let dPlayer = dist(player.pos.x, player.pos.y, enemy.pos.x, enemy.pos.y);
            if (dPlayer < (player.size + enemy.size) / 2) {
                if (enemy instanceof BigBomb) {
                    enemy.explode();
                } else {
                    player.takeDamage(20); // Player takes 20 damage from regular enemy
                }
                enemies.splice(i, 1); // Remove enemy after collision
                if (player.health <= 0) {
                    endGame();
                }
                continue; // Skip to next enemy
            }

            // 碰撞檢測 (子彈)
            for (let j = projectiles.length - 1; j >= 0; j--) {
                let dProjectile = dist(projectiles[j].pos.x, projectiles[j].pos.y, enemy.pos.x, enemy.pos.y);
                if (dProjectile < (enemy.size + projectiles[j].size) / 2) {
                    if (enemy instanceof BigBomb) {
                        enemy.hits++; // Increment hits
                        projectiles.splice(j, 1); // Remove projectile
                        if (enemy.hits >= 20) { // Check if 20 hits reached
                            enemy.explode(); // Explode the bomb
                            enemies.splice(i, 1); // Remove the bomb
                        }
                        break; // Break from projectile loop
                    } else { // This is the missing else block
                        // 產生粒子
                        for (let k = 0; k < 10; k++) {
                            particles.push(new Particle(enemy.pos.x, enemy.pos.y, enemy.color));
                        }
                        score += 10;
                        scoreEl.innerText = score;
                        enemies.splice(i, 1); // Remove enemy
                        projectiles.splice(j, 1); // Remove projectile
                        break; // Break from projectile loop, enemy is gone
                    }
                }
            }
        }

        // 處理粒子
        for (let i = particles.length - 1; i >= 0; i--) {
            particles[i].update();
            particles[i].show();
            if (particles[i].finished()) {
                particles.splice(i, 1);
            }
        }

        // 處理治療道具
        for (let i = healingItems.length - 1; i >= 0; i--) {
            let item = healingItems[i];
            item.update();
            item.show();
            item.update();
            item.show(); // ADD THIS LINE

            if (item.isOffScreen()) {
                console.log(`HealingItem ID: ${item.id} went off-screen and removed.`); // ADD THIS LINE
                healingItems.splice(i, 1);
                continue;
            }
        }

        // 生成敵人或炸彈
        spawnTimer++;
        // Use enemySpawnRateMultiplier from configProps
        let effectiveSpawnRateMultiplier = configProps.enemySpawnRateMultiplier || 1; // Default to 1 if not set
        let spawnRate = max(15, (40 - floor(score / 150)) * effectiveSpawnRateMultiplier); // Apply multiplier
        if (spawnTimer >= spawnRate) {
            if (random() < 0.05) { // 5% chance to spawn a BigBomb (increased from 2%)
                enemies.push(new BigBomb());
            } else {
                enemies.push(new Enemy());
            }
            spawnTimer = 0;
        }

        player.showHealthBar(); // Display the health bar
    }
}

function handleInput() {
    player.pos.x = mouseX;
    player.pos.y = mouseY;
    player.pos.x = constrain(player.pos.x, player.size, width - player.size);
    player.pos.y = constrain(player.pos.y, player.size, height - player.size);
}

function keyPressed() {
    if (key === ' ') {
        if (!gameActive && !modalOverlay.classList.contains('hidden')) {
            startGame();
        } else if (gameActive) { // If game is active, fire a projectile on spacebar press
            projectiles.push(new Projectile(player.pos.x, player.pos.y));
            lastShotTime = millis(); // Reset lastShotTime to respect fireRate for subsequent continuous firing
        }
    }
}

function windowResized() {
    resizeCanvas(windowWidth, windowHeight);
}

// 實體類別
class Player {
    constructor() {
        this.pos = createVector(width / 2, height - 80);
        this.speed = 8; // Default speed
        this.size = 30;
        this.color = color(0, 255, 255);
        this.maxHealth = 100;
        this.health = this.maxHealth;
    }

    move(x, y) {
        this.pos.x += x * this.speed;
        this.pos.y += y * this.speed;
        this.pos.x = constrain(this.pos.x, this.size, width - this.size);
        this.pos.y = constrain(this.pos.y, this.size, height - this.size);
    }

    takeDamage(amount) {
        this.health -= amount;
        if (this.health < 0) {
            this.health = 0;
        }
    }

    update() {}

    show() {
        push();
        translate(this.pos.x, this.pos.y);
        drawingContext.shadowBlur = 20;
        drawingContext.shadowColor = 'cyan';
        stroke(this.color);
        strokeWeight(3);
        noFill();

        // Head (circle)
        ellipse(0, -this.size * 0.8, this.size * 0.8);

        // Body (rectangle)
        rectMode(CENTER);
        rect(0, this.size * 0.2, this.size * 0.8, this.size * 1.2);

        // Arms (lines)
        line(-this.size * 0.4, 0, -this.size * 0.8, this.size * 0.4);
        line(this.size * 0.4, 0, this.size * 0.8, this.size * 0.4);

        // Legs (lines)
        line(-this.size * 0.2, this.size * 0.8, -this.size * 0.4, this.size * 1.5);
        line(this.size * 0.2, this.size * 0.8, this.size * 0.4, this.size * 1.5);

        pop();
    }

    

    showHealthBar() {
        let barWidth = 100;
        let barHeight = 10;
        let barX = width / 2 - barWidth / 2;
        let barY = height - 30;

        // Background for health bar
        noStroke();
        fill(50);
        rect(barX, barY, barWidth, barHeight);

        // Current health
        let currentBarWidth = map(this.health, 0, this.maxHealth, 0, barWidth);
        fill(0, 255, 0); // Green health bar
        rect(barX, barY, currentBarWidth, barHeight);

        // Health bar border
        stroke(255);
        strokeWeight(1);
        noFill();
        rect(barX, barY, barWidth, barHeight);
    }
}

class Projectile {
    constructor(x, y) {
        this.pos = createVector(x, y);
        this.vel = createVector(0, -12);
        this.size = 8;
    }

    update() {
        this.pos.add(this.vel);
        // Spawn projectile trail particles
        if (frameCount % 2 == 0) { // Spawn a particle every 2 frames
            particles.push(new ProjectileParticle(this.pos.x, this.pos.y, color(0, 255, 255))); // Neon blue color
        }
    }

    show() {
        push();
        translate(this.pos.x, this.pos.y); // Translate to projectile's position
        drawingContext.shadowBlur = 25; // Increased glow
        drawingContext.shadowColor = 'cyan'; // Neon blue shadow
        fill(0, 255, 255); // Neon blue fill
        noStroke();

        // Draw dart tip (triangle)
        triangle(0, -this.size * 2, -this.size / 2, 0, this.size / 2, 0);

        // Draw dart body (rectangle)
        rectMode(CENTER);
        rect(0, this.size, this.size / 2, this.size * 2);

        // Draw dart fletching (two small triangles)
        triangle(-this.size / 2, this.size * 1.5, -this.size, this.size * 2.5, -this.size / 2, this.size * 2.5);
        triangle(this.size / 2, this.size * 1.5, this.size, this.size * 2.5, this.size / 2, this.size * 2.5);

        pop();
    }

    isOffScreen() {
        return (this.pos.y < -50);
    }
}

// Helper function to draw a star
function drawStar(x, y, radius1, radius2, npoints) {
    let angle = TWO_PI / npoints;
    let halfAngle = angle / 2.0;
    beginShape();
    for (let a = 0; a < TWO_PI; a += angle) {
        let sx = x + cos(a) * radius2;
        let sy = y + sin(a) * radius2;
        vertex(sx, sy);
        sx = x + cos(a + halfAngle) * radius1;
        sy = y + sin(a + halfAngle) * radius1;
        vertex(sx, sy);
    }
    endShape(CLOSE);
}

// Array of 20 different enemy shapes
const enemyShapes = [
    (x, y, s) => { rectMode(CENTER); rect(x, y, s, s); }, // Square
    (x, y, s) => { ellipse(x, y, s, s); }, // Circle
    (x, y, s) => { triangle(x, y - s/2, x - s/2, y + s/2, x + s/2, y + s/2); }, // Triangle
    (x, y, s) => { rectMode(CENTER); rect(x, y, s, s/2); }, // Rectangle (wide)
    (x, y, s) => { rectMode(CENTER); rect(x, y, s/2, s); }, // Rectangle (tall)
    (x, y, s) => { arc(x, y, s, s, 0, PI); }, // Half-circle (top)
    (x, y, s) => { arc(x, y, s, s, PI, TWO_PI); }, // Half-circle (bottom)
    (x, y, s) => { quad(x - s/2, y, x, y - s/2, x + s/2, y, x, y + s/2); }, // Diamond
    (x, y, s) => { drawStar(x, y, s/3, s/2, 5); }, // 5-point star
    (x, y, s) => { drawStar(x, y, s/4, s/2, 8); }, // 8-point star
    (x, y, s) => { beginShape(); vertex(x - s/2, y - s/2); vertex(x + s/2, y - s/2); vertex(x + s/4, y + s/2); vertex(x - s/4, y + s/2); endShape(CLOSE); }, // Trapezoid
    (x, y, s) => { ellipse(x - s/4, y, s/2, s/2); ellipse(x + s/4, y, s/2, s/2); }, // Two circles
    (x, y, s) => { rectMode(CENTER); rect(x, y, s, s); line(x - s/2, y - s/2, x + s/2, y + s/2); line(x + s/2, y - s/2, x - s/2, y + s/2); }, // Square with X
    (x, y, s) => { ellipse(x, y, s, s); line(x - s/2, y, x + s/2, y); line(x, y - s/2, x, y + s/2); }, // Circle with cross
    (x, y, s) => { beginShape(); vertex(x - s/2, y - s/4); vertex(x + s/2, y - s/4); vertex(x, y + s/2); endShape(CLOSE); }, // Inverted triangle
    (x, y, s) => { rectMode(CENTER); rect(x, y, s/2, s/2); ellipse(x, y, s, s); }, // Circle with inner square
    (x, y, s) => { ellipse(x, y, s, s); rectMode(CENTER); rect(x, y, s/2, s/2); }, // Square with inner circle
    (x, y, s) => { beginShape(); vertex(x - s/2, y); vertex(x, y - s/2); vertex(x + s/2, y); vertex(x, y + s/2); endShape(CLOSE); }, // Rotated square (diamond)
    (x, y, s) => { triangle(x - s/2, y + s/2, x + s/2, y + s/2, x, y - s/2); triangle(x - s/2, y - s/2, x + s/2, y - s/2, x, y + s/2); }, // Two overlapping triangles
    (x, y, s) => { beginShape(); vertex(x - s/2, y - s/2); vertex(x + s/2, y - s/2); vertex(x + s/2, y + s/2); vertex(x - s/2, y + s/2); endShape(CLOSE); ellipse(x, y, s/4, s/4); } // Square with small inner circle
];

class Enemy {
    constructor() {
        this.size = random(40, 100); // Increased range for enemy sizes
        this.pos = createVector(random(this.size, width - this.size), -this.size);
        this.vel = createVector(0, random(3, 7 + score / 250)); // Increased base speed and scaling
        this.color = color(random(100, 255), random(100, 255), random(100, 255));
        this.shapeFunction = random(enemyShapes); // Randomly select a shape function
    }

    update() {
        this.pos.add(this.vel);
    }

    show() {
        push();
        translate(this.pos.x, this.pos.y);
        drawingContext.shadowBlur = 15;
        drawingContext.shadowColor = this.color.toString();
        stroke(this.color);
        strokeWeight(2);
        noFill();
        this.shapeFunction(0, 0, this.size); // Call the selected shape function
        pop();
    }

    isOffScreen() {
        return this.pos.y > height + this.size;
    }
}

class BigBomb {
    constructor() {
        this.size = random(100, 150); // Larger varying size for BigBomb
        this.pos = createVector(random(this.size, width - this.size), -this.size);
        this.vel = createVector(0, 1); // Slower initial speed
        this.color = color(255, 0, 0); // Red bomb
        this.isExploding = false;
        this.explosionRadius = 0;
        this.maxExplosionRadius = 300;
        this.explosionDuration = 30; // frames
        this.explosionTimer = 0;
        this.damage = 50; // Health deduction
        this.scorePenalty = 100; // Score deduction
                this.id = Math.random(); // Unique ID for tracking
        this.hits = 0; // New property to track hits
    }

    update() {
        if (this.isExploding) {
            this.explosionTimer++;
            this.explosionRadius = map(this.explosionTimer, 0, this.explosionDuration, 0, this.maxExplosionRadius);
        } else {
            this.pos.add(this.vel);
        }
    }

    show() {
        push();
        translate(this.pos.x, this.pos.y);
        if (this.isExploding) {
            noFill();
            stroke(255, 150, 0, map(this.explosionTimer, 0, this.explosionDuration, 255, 0)); // Orange fading explosion
            strokeWeight(map(this.explosionTimer, 0, this.explosionDuration, 10, 0));
            ellipse(0, 0, this.explosionRadius * 2);

            // Inner yellow flash
            fill(255, 255, 0, map(this.explosionTimer, 0, this.explosionDuration, 200, 0));
            noStroke();
            ellipse(0, 0, this.explosionRadius * 1.5);

        } else {
            // Bomb body
            fill(this.color);
            stroke(200, 0, 0);
            strokeWeight(3);
            ellipse(0, 0, this.size);

            // Fuse
            stroke(150, 75, 0);
            strokeWeight(2);
            line(0, -this.size / 2, 0, -this.size / 2 - 10);
            point(0, -this.size / 2 - 10); // Spark
        }
        pop();
    }

    explode() {
        if (!this.isExploding) {
            this.isExploding = true;
            // Deduct player health and score
            player.takeDamage(this.damage);
            score += 100; // Gain 100 points for defeating a BigBomb
            if (score < 0) score = 0; // Prevent negative score
            scoreEl.innerText = score;

            // Clear nearby enemies
            for (let i = enemies.length - 1; i >= 0; i--) {
                let currentEnemy = enemies[i];
                // Ensure we don't try to explode the bomb itself again or remove it prematurely
                if (currentEnemy.id === this.id) {
                    continue;
                }
                let d = dist(this.pos.x, this.pos.y, currentEnemy.pos.x, currentEnemy.pos.y);
                if (d < this.maxExplosionRadius) {
                    // Generate particles for exploded enemies
                    for (let k = 0; k < 10; k++) {
                        particles.push(new Particle(currentEnemy.pos.x, currentEnemy.pos.y, currentEnemy.color));
                    }
                    enemies.splice(i, 1);
                }
            }
        }
    }

    isFinished() {
        return this.isExploding && this.explosionTimer >= this.explosionDuration;
    }

    isOffScreen() {
        return !this.isExploding && this.pos.y > height + this.size;
    }
}

class HealingItem {
    constructor() {
        this.size = 25; // Size of the healing item
        this.pos = createVector(random(this.size, width - this.size), -this.size);
        this.vel = createVector(0, random(2, 4)); // Speed of the healing item
        this.color = color(0, 255, 0); // Green color for healing item
        this.hits = 0; // Hits required to obtain
        this.maxHits = 10; // 10 hits to obtain
        this.healingAmount = 30; // Amount of health to restore
        this.id = Math.random(); // Add unique ID for tracking
        console.log(`HealingItem created with ID: ${this.id} at x: ${this.pos.x}, y: ${this.pos.y}`); // ADD THIS LINE
    }

    update() {
        this.pos.add(this.vel);
    }

    show() {
        push();
        translate(this.pos.x, this.pos.y);
        drawingContext.shadowBlur = 10;
        drawingContext.shadowColor = 'lime';
        fill(this.color);
        noStroke();
        ellipse(0, 0, this.size); // Draw a circle
        pop();
    }

    isOffScreen() {
        return this.pos.y > height + this.size;
    }
}

class Particle {
    constructor(x, y, col) {
        this.pos = createVector(x, y);
        this.vel = p5.Vector.random2D().mult(random(2, 6));
        this.acc = createVector(0, 0);
        this.alpha = 255;
        this.color = col;
    }

    update() {
        this.vel.add(this.acc);
        this.pos.add(this.vel);
        this.alpha -= 8;
    }

    finished() {
        return this.alpha < 0;
    }

    show() {
        push();
        noStroke();
        let c = color(red(this.color), green(this.color), blue(this.color), this.alpha);
        fill(c);
        ellipse(this.pos.x, this.pos.y, 4);
        pop();
    }
}

// New class for projectile trail particles
class ProjectileParticle extends Particle {
    constructor(x, y, col) {
        super(x, y, col);
        this.vel = p5.Vector.random2D().mult(random(0.5, 2)); // Slower, less spread out
        this.alpha = 150; // Start with lower alpha
        this.lifespan = random(20, 40); // Shorter lifespan
        this.size = random(2, 5); // Smaller size
    }

    update() {
        super.update();
        this.lifespan -= 1;
        this.alpha = map(this.lifespan, 0, 40, 0, 150); // Fade out
    }

    finished() {
        return this.lifespan < 0;
    }

    show() {
        push();
        noStroke();
        let c = color(red(this.color), green(this.color), blue(this.color), this.alpha);
        fill(c);
        ellipse(this.pos.x, this.pos.y, this.size);
        pop();
    }
}

class Star {
    constructor() {
        this.x = random(width);
        this.y = random(height);
        this.size = random(1, 3);
        this.brightness = random(100, 255);
    }

    show() {
        noStroke();
        fill(this.brightness);
        ellipse(this.x, this.y, this.size, this.size);
    }
}

// UI 邏輯
function startGame() {
    initGame();
    gameActive = true;
    modalOverlay.classList.add('hidden');
    loop();
}

function endGame() {
    gameActive = false;
    noLoop();
    modalTitle.innerText = "GAME OVER";
    modalSubtitle.innerText = "The Void Consumed You";
    finalScoreEl.innerText = score;
    finalScoreContainer.classList.remove('hidden');
    startBtn.innerText = "RETRY";
    modalOverlay.classList.remove('hidden');
}

startBtn.addEventListener('click', startGame);

// 初始顯示
modalOverlay.classList.remove('hidden');
noLoop(); // 在點擊開始前先暫停循環

// --- Props Example 1: HTML Data Attributes ---
const dataAttributeExampleDiv = document.getElementById('data-attribute-example');
if (dataAttributeExampleDiv) {
    const message = dataAttributeExampleDiv.dataset.message; // Access data-message
    const id = dataAttributeExampleDiv.dataset.id;           // Access data-id

    console.log('Data from HTML attributes:');
    console.log('Message:', message);
    console.log('ID:', id);

    dataAttributeExampleDiv.innerHTML = `
        <p>Message from data-attribute: <strong>${message}</strong></p>
        <p>ID from data-attribute: <strong>${id}</strong></p>
        <p>This content was updated by script.js!</p>
    `;
    dataAttributeExampleDiv.style.color = '#0f0'; // Add some styling
    dataAttributeExampleDiv.style.border = '1px solid #0f0';
    dataAttributeExampleDiv.style.padding = '10px';
    dataAttributeExampleDiv.style.marginTop = '20px';
}

// --- Props Example 2: JavaScript Object Properties ---
const configProps = {
    title: "Dynamic Content from JS Props",
    description: "This element was created and configured entirely using properties from a JavaScript object.",
    backgroundColor: "#333",
    textColor: "#fff",
    borderColor: "#f0f",
    enemySpawnRateMultiplier: 0.5 // New prop: lower value means enemies spawn slower (easier game)
};

const dynamicContentDiv = document.createElement('div');
dynamicContentDiv.id = 'dynamic-content-example';
dynamicContentDiv.style.backgroundColor = configProps.backgroundColor;
dynamicContentDiv.style.color = configProps.textColor;
dynamicContentDiv.style.border = `2px solid ${configProps.borderColor}`;
dynamicContentDiv.style.padding = '15px';
dynamicContentDiv.style.marginTop = '20px';
dynamicContentDiv.style.borderRadius = '8px';
dynamicContentDiv.style.boxShadow = `0 0 15px ${configProps.borderColor}`;
dynamicContentDiv.style.textAlign = 'center';

dynamicContentDiv.innerHTML = `
    <h3>${configProps.title}</h3>
    <p>${configProps.description}</p>
    <p>Enemy Spawn Rate Multiplier: <strong>${configProps.enemySpawnRateMultiplier}</strong> (Lower is easier)</p>
`;

document.body.appendChild(dynamicContentDiv);

console.log('Dynamic content created using JavaScript object properties:', configProps);

