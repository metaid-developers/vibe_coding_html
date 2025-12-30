// snake.js - Snake Game Module
// This module provides all snake game functionality in a reusable composable format

const useSnakeGame = (dependencies = {}) => {
    // Extract dependencies (will be passed from index.html)
    const {
        containerElement = null
    } = dependencies;

    // Constants
    const GRID_SIZE = 20;
    const CELL_SIZE = 20;
    const INITIAL_SNAKE = [{ x: 10, y: 10 }];
    const INITIAL_DIRECTION = { x: 1, y: 0 };
    const GAME_SPEED = 150; // milliseconds

    // State variables
    let snake = [...INITIAL_SNAKE];
    let direction = { ...INITIAL_DIRECTION };
    let nextDirection = { ...INITIAL_DIRECTION };
    let food = { x: 15, y: 15 };
    let score = 0;
    let highScore = 0;
    let gameRunning = false;
    let gameLoop = null;
    let canvas = null;
    let ctx = null;
    let gameContainer = null;

    // Initialize high score from localStorage
    function initHighScore() {
        try {
            const saved = localStorage.getItem('snake_high_score');
            if (saved) {
                highScore = parseInt(saved, 10) || 0;
            }
        } catch (e) {
            console.warn('Failed to load high score:', e);
        }
    }

    // Save high score to localStorage
    function saveHighScore() {
        try {
            localStorage.setItem('snake_high_score', highScore.toString());
        } catch (e) {
            console.warn('Failed to save high score:', e);
        }
    }

    // Get DOM elements
    function getGameElements() {
        if (!gameContainer) {
            return {
                canvas: null,
                scoreDisplay: null,
                highScoreDisplay: null,
                startButton: null,
                pauseButton: null,
                resetButton: null,
                gameOverMessage: null
            };
        }

        return {
            canvas: gameContainer.querySelector('#snake-canvas'),
            scoreDisplay: gameContainer.querySelector('#snake-score'),
            highScoreDisplay: gameContainer.querySelector('#snake-high-score'),
            startButton: gameContainer.querySelector('#snake-start-btn'),
            pauseButton: gameContainer.querySelector('#snake-pause-btn'),
            resetButton: gameContainer.querySelector('#snake-reset-btn'),
            gameOverMessage: gameContainer.querySelector('#snake-game-over')
        };
    }

    // Initialize canvas
    function initCanvas() {
        const elements = getGameElements();
        canvas = elements.canvas;
        if (!canvas) return false;

        ctx = canvas.getContext('2d');
        canvas.width = GRID_SIZE * CELL_SIZE;
        canvas.height = GRID_SIZE * CELL_SIZE;
        return true;
    }

    // Generate random food position
    function generateFood() {
        let newFood;
        do {
            newFood = {
                x: Math.floor(Math.random() * GRID_SIZE),
                y: Math.floor(Math.random() * GRID_SIZE)
            };
        } while (snake.some(segment => segment.x === newFood.x && segment.y === newFood.y));
        
        food = newFood;
    }

    // Draw functions
    function drawCell(x, y, color) {
        if (!ctx) return;
        ctx.fillStyle = color;
        ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE - 2, CELL_SIZE - 2);
    }

    function drawSnake() {
        snake.forEach((segment, index) => {
            const color = index === 0 ? '#10b981' : '#34d399'; // Head is darker green
            drawCell(segment.x, segment.y, color);
        });
    }

    function drawFood() {
        drawCell(food.x, food.y, '#ef4444'); // Red food
    }

    function drawGrid() {
        if (!ctx) return;
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
        
        for (let i = 0; i <= GRID_SIZE; i++) {
            // Vertical lines
            ctx.beginPath();
            ctx.moveTo(i * CELL_SIZE, 0);
            ctx.lineTo(i * CELL_SIZE, GRID_SIZE * CELL_SIZE);
            ctx.stroke();
            
            // Horizontal lines
            ctx.beginPath();
            ctx.moveTo(0, i * CELL_SIZE);
            ctx.lineTo(GRID_SIZE * CELL_SIZE, i * CELL_SIZE);
            ctx.stroke();
        }
    }

    function draw() {
        if (!ctx || !canvas) return;
        
        // Clear canvas
        ctx.fillStyle = '#f9fafb';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        drawGrid();
        
        // Draw food
        drawFood();
        
        // Draw snake
        drawSnake();
    }

    // Game logic
    function checkCollision() {
        const head = snake[0];
        
        // Check wall collision
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
            return true;
        }
        
        // Check self collision
        for (let i = 1; i < snake.length; i++) {
            if (head.x === snake[i].x && head.y === snake[i].y) {
                return true;
            }
        }
        
        return false;
    }

    function moveSnake() {
        // Update direction
        direction = { ...nextDirection };
        
        // Calculate new head position
        const head = snake[0];
        const newHead = {
            x: head.x + direction.x,
            y: head.y + direction.y
        };
        
        // Add new head
        snake.unshift(newHead);
        
        // Check if food is eaten
        if (newHead.x === food.x && newHead.y === food.y) {
            score += 10;
            updateScore();
            generateFood();
        } else {
            // Remove tail if no food eaten
            snake.pop();
        }
    }

    function updateScore() {
        const elements = getGameElements();
        if (elements.scoreDisplay) {
            elements.scoreDisplay.textContent = `Score: ${score}`;
        }
        
        if (score > highScore) {
            highScore = score;
            if (elements.highScoreDisplay) {
                elements.highScoreDisplay.textContent = `High Score: ${highScore}`;
            }
            saveHighScore();
        }
    }

    function gameOver() {
        gameRunning = false;
        if (gameLoop) {
            clearInterval(gameLoop);
            gameLoop = null;
        }
        
        const elements = getGameElements();
        if (elements.gameOverMessage) {
            elements.gameOverMessage.classList.remove('hidden');
        }
        
        if (elements.startButton) {
            elements.startButton.disabled = false;
            elements.startButton.textContent = 'Start Game';
        }
        
        if (elements.pauseButton) {
            elements.pauseButton.disabled = true;
        }
    }

    function gameStep() {
        if (!gameRunning) return;
        
        moveSnake();
        
        if (checkCollision()) {
            gameOver();
            return;
        }
        
        draw();
    }

    // Control functions
    function changeDirection(newDirection) {
        // Prevent reversing into itself
        if (
            (newDirection.x === -direction.x && newDirection.y === direction.y) ||
            (newDirection.y === -direction.y && newDirection.x === direction.x)
        ) {
            return;
        }
        
        nextDirection = { ...newDirection };
    }

    function startGame() {
        if (gameRunning) return;
        
        // Reset game state
        snake = [...INITIAL_SNAKE];
        direction = { ...INITIAL_DIRECTION };
        nextDirection = { ...INITIAL_DIRECTION };
        score = 0;
        gameRunning = true;
        
        generateFood();
        updateScore();
        draw();
        
        const elements = getGameElements();
        if (elements.gameOverMessage) {
            elements.gameOverMessage.classList.add('hidden');
        }
        
        if (elements.startButton) {
            elements.startButton.disabled = true;
            elements.startButton.textContent = 'Running...';
        }
        
        if (elements.pauseButton) {
            elements.pauseButton.disabled = false;
        }
        
        // Start game loop
        if (gameLoop) {
            clearInterval(gameLoop);
        }
        gameLoop = setInterval(gameStep, GAME_SPEED);
    }

    function pauseGame() {
        if (!gameRunning) return;
        
        gameRunning = false;
        if (gameLoop) {
            clearInterval(gameLoop);
            gameLoop = null;
        }
        
        const elements = getGameElements();
        if (elements.startButton) {
            elements.startButton.disabled = false;
            elements.startButton.textContent = 'Resume';
        }
        
        if (elements.pauseButton) {
            elements.pauseButton.disabled = true;
        }
    }

    function resetGame() {
        gameRunning = false;
        if (gameLoop) {
            clearInterval(gameLoop);
            gameLoop = null;
        }
        
        snake = [...INITIAL_SNAKE];
        direction = { ...INITIAL_DIRECTION };
        nextDirection = { ...INITIAL_DIRECTION };
        score = 0;
        generateFood();
        updateScore();
        draw();
        
        const elements = getGameElements();
        if (elements.gameOverMessage) {
            elements.gameOverMessage.classList.add('hidden');
        }
        
        if (elements.startButton) {
            elements.startButton.disabled = false;
            elements.startButton.textContent = 'Start Game';
        }
        
        if (elements.pauseButton) {
            elements.pauseButton.disabled = true;
        }
    }

    // Keyboard event handler
    function handleKeyPress(event) {
        if (!gameRunning && event.key !== ' ') return;
        
        switch (event.key) {
            case 'ArrowUp':
                event.preventDefault();
                changeDirection({ x: 0, y: -1 });
                break;
            case 'ArrowDown':
                event.preventDefault();
                changeDirection({ x: 0, y: 1 });
                break;
            case 'ArrowLeft':
                event.preventDefault();
                changeDirection({ x: -1, y: 0 });
                break;
            case 'ArrowRight':
                event.preventDefault();
                changeDirection({ x: 1, y: 0 });
                break;
            case ' ':
                event.preventDefault();
                if (gameRunning) {
                    pauseGame();
                } else {
                    startGame();
                }
                break;
        }
    }

    // Initialize game
    function init(container) {
        gameContainer = container || containerElement;
        if (!gameContainer) {
            console.error('Snake game container not found');
            return false;
        }
        
        initHighScore();
        
        if (!initCanvas()) {
            console.error('Failed to initialize canvas');
            return false;
        }
        
        // Set up keyboard controls
        window.addEventListener('keydown', handleKeyPress);
        
        // Initial draw
        generateFood();
        updateScore();
        draw();
        
        return true;
    }

    // Cleanup
    function destroy() {
        gameRunning = false;
        if (gameLoop) {
            clearInterval(gameLoop);
            gameLoop = null;
        }
        window.removeEventListener('keydown', handleKeyPress);
    }

    // Return public API
    return {
        init,
        startGame,
        pauseGame,
        resetGame,
        changeDirection,
        getScore: () => score,
        getHighScore: () => highScore,
        isRunning: () => gameRunning,
        destroy
    };
};

