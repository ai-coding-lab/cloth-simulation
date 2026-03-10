// Matter.js modules
const { Engine, Body, Bodies, Composite, Constraint, Mouse, MouseConstraint, Events } = Matter;

// Canvas setup
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Simulation parameters
let params = {
    gravity: 1.0,
    stiffness: 0.9,
    damping: 0.05,
    wind: 0,
    turbulence: 0.5
};

// Cloth configuration
const CLOTH_COLS = 20;
const CLOTH_ROWS = 15;
const CLOTH_SPACING = 20;
const PARTICLE_RADIUS = 3;

// Matter.js engine
let engine;
let particles = [];
let constraints = [];
let mouseConstraint;

// Initialize canvas size
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

// Create cloth particles and constraints
function createCloth() {
    // Calculate starting position (centered horizontally, near top)
    const startX = (canvas.width - (CLOTH_COLS - 1) * CLOTH_SPACING) / 2;
    const startY = 80;

    particles = [];
    constraints = [];

    // Create particles
    for (let row = 0; row < CLOTH_ROWS; row++) {
        particles[row] = [];
        for (let col = 0; col < CLOTH_COLS; col++) {
            const x = startX + col * CLOTH_SPACING;
            const y = startY + row * CLOTH_SPACING;

            // Top row is fixed (static)
            const isFixed = row === 0;

            const particle = Bodies.circle(x, y, PARTICLE_RADIUS, {
                isStatic: isFixed,
                friction: 0.1,
                restitution: 0.1,
                frictionAir: params.damping,
                render: { visible: false },
                label: `particle_${row}_${col}`
            });

            particles[row][col] = particle;
            Composite.add(engine.world, particle);
        }
    }

    // Create constraints (springs)
    for (let row = 0; row < CLOTH_ROWS; row++) {
        for (let col = 0; col < CLOTH_COLS; col++) {
            // Structural springs (horizontal)
            if (col < CLOTH_COLS - 1) {
                const c = createConstraint(particles[row][col], particles[row][col + 1], CLOTH_SPACING);
                constraints.push(c);
            }

            // Structural springs (vertical)
            if (row < CLOTH_ROWS - 1) {
                const c = createConstraint(particles[row][col], particles[row + 1][col], CLOTH_SPACING);
                constraints.push(c);
            }

            // Shear springs (diagonal)
            if (row < CLOTH_ROWS - 1 && col < CLOTH_COLS - 1) {
                const diagonalLength = Math.sqrt(2) * CLOTH_SPACING;
                const c1 = createConstraint(particles[row][col], particles[row + 1][col + 1], diagonalLength);
                const c2 = createConstraint(particles[row + 1][col], particles[row][col + 1], diagonalLength);
                constraints.push(c1, c2);
            }

            // Bend springs (skip one)
            if (col < CLOTH_COLS - 2) {
                const c = createConstraint(particles[row][col], particles[row][col + 2], CLOTH_SPACING * 2);
                constraints.push(c);
            }
            if (row < CLOTH_ROWS - 2) {
                const c = createConstraint(particles[row][col], particles[row + 2][col], CLOTH_SPACING * 2);
                constraints.push(c);
            }
        }
    }
}

// Create a constraint between two particles
function createConstraint(bodyA, bodyB, length) {
    const constraint = Constraint.create({
        bodyA: bodyA,
        bodyB: bodyB,
        length: length,
        stiffness: params.stiffness,
        damping: params.damping,
        render: { visible: false }
    });
    Composite.add(engine.world, constraint);
    return constraint;
}

// Update constraint stiffness
function updateConstraints() {
    constraints.forEach(c => {
        c.stiffness = params.stiffness;
        c.damping = params.damping;
    });
}

// Update particle air friction (damping)
function updateParticleDamping() {
    for (let row = 0; row < CLOTH_ROWS; row++) {
        for (let col = 0; col < CLOTH_COLS; col++) {
            particles[row][col].frictionAir = params.damping;
        }
    }
}

// Apply wind force to particles
function applyWind() {
    const time = Date.now() * 0.001;

    for (let row = 0; row < CLOTH_ROWS; row++) {
        for (let col = 0; col < CLOTH_COLS; col++) {
            const particle = particles[row][col];
            if (particle.isStatic) continue;

            // Base wind force
            let windX = params.wind * 0.0001;
            let windY = 0;

            // Add turbulence (Perlin-like noise using sin)
            if (params.turbulence > 0) {
                const noiseX = Math.sin(time * 2 + row * 0.5 + col * 0.3) * params.turbulence * 0.0001;
                const noiseY = Math.cos(time * 1.5 + row * 0.4 + col * 0.6) * params.turbulence * 0.00005;
                windX += noiseX;
                windY += noiseY;
            }

            Body.applyForce(particle, particle.position, { x: windX, y: windY });
        }
    }
}

// Draw the cloth
function drawCloth() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw filled mesh
    ctx.fillStyle = 'rgba(255, 107, 107, 0.7)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;

    for (let row = 0; row < CLOTH_ROWS - 1; row++) {
        for (let col = 0; col < CLOTH_COLS - 1; col++) {
            const p1 = particles[row][col].position;
            const p2 = particles[row][col + 1].position;
            const p3 = particles[row + 1][col + 1].position;
            const p4 = particles[row + 1][col].position;

            // Fill quad
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.lineTo(p3.x, p3.y);
            ctx.lineTo(p4.x, p4.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        }
    }

    // Draw fixed points
    ctx.fillStyle = '#4fd1c5';
    for (let col = 0; col < CLOTH_COLS; col++) {
        const p = particles[0][col].position;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
        ctx.fill();
    }
}

// Setup mouse interaction
function setupMouse() {
    const mouse = Mouse.create(canvas);
    mouseConstraint = MouseConstraint.create(engine, {
        mouse: mouse,
        constraint: {
            stiffness: 0.2,
            render: { visible: false }
        }
    });

    Composite.add(engine.world, mouseConstraint);

    // Keep mouse in sync with page scrolling
    mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
    mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
}

// Setup UI controls
function setupControls() {
    const gravitySlider = document.getElementById('gravity');
    const stiffnessSlider = document.getElementById('stiffness');
    const dampingSlider = document.getElementById('damping');
    const windSlider = document.getElementById('wind');
    const turbulenceSlider = document.getElementById('turbulence');
    const resetBtn = document.getElementById('resetBtn');

    gravitySlider.addEventListener('input', (e) => {
        params.gravity = parseFloat(e.target.value);
        document.getElementById('gravityValue').textContent = params.gravity.toFixed(1);
        engine.gravity.y = params.gravity;
    });

    stiffnessSlider.addEventListener('input', (e) => {
        params.stiffness = parseFloat(e.target.value);
        document.getElementById('stiffnessValue').textContent = params.stiffness.toFixed(2);
        updateConstraints();
    });

    dampingSlider.addEventListener('input', (e) => {
        params.damping = parseFloat(e.target.value);
        document.getElementById('dampingValue').textContent = params.damping.toFixed(2);
        updateConstraints();
        updateParticleDamping();
    });

    windSlider.addEventListener('input', (e) => {
        params.wind = parseFloat(e.target.value);
        document.getElementById('windValue').textContent = params.wind.toFixed(1);
    });

    turbulenceSlider.addEventListener('input', (e) => {
        params.turbulence = parseFloat(e.target.value);
        document.getElementById('turbulenceValue').textContent = params.turbulence.toFixed(1);
    });

    resetBtn.addEventListener('click', resetCloth);
}

// Reset cloth to initial state
function resetCloth() {
    // Clear world
    Composite.clear(engine.world, false);

    // Recreate cloth
    createCloth();
    setupMouse();
}

// Main animation loop
function animate() {
    applyWind();
    Engine.update(engine, 1000 / 60);
    drawCloth();
    requestAnimationFrame(animate);
}

// Initialize
function init() {
    resizeCanvas();

    // Create Matter.js engine
    engine = Engine.create();
    engine.gravity.y = params.gravity;

    // Create cloth
    createCloth();

    // Setup mouse
    setupMouse();

    // Setup UI
    setupControls();

    // Handle resize
    window.addEventListener('resize', () => {
        resizeCanvas();
        resetCloth();
    });

    // Start animation
    animate();
}

// Start when DOM is ready
document.addEventListener('DOMContentLoaded', init);
