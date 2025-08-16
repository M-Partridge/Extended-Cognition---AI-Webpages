import * as tf from '@tensorflow/tfjs';
tf.setBackend('cpu');

const directions = [[0, 1], [1, 0], [0, -1], [-1, 0]];

class Snake {
    constructor(boardSize = [10, 10], startPosition = [[0, 3], [0, 2], [0, 1], [0, 0]], direction = [0, 1], apple = [5, 5]) {
        this.boardSize = boardSize;
        this.snake = startPosition;
        this.direction = direction;
        this.apple = apple;
        this.setNewApple();
        this.movesWithoutApple = 0;
    }

    positionsEqual(pos1, pos2) {
        return (pos1[0] === pos2[0] && pos1[1] === pos2[1]);
    }

    positionInBounds(pos) {
        return (
            pos[0] >= 0 &&
            pos[1] >= 0 &&
            pos[0] < this.boardSize[0] &&
            pos[1] < this.boardSize[1]
        );
    }


    // returns true if move was valid, i.e. did not hit snake or wall
    move() {
        this.movesWithoutApple++;
        if(this.movesWithoutApple > 50) {
            return false;
        }

        const head = this.snake[0];
        const newHead = [head[0] + this.direction[0], head[1] + this.direction[1]];

        // check if snake ocllided with wall
        if(!this.positionInBounds(newHead)) {
            return false;
        }

        // chcek if snake collided with itself
        const collision = this.snake.some((cell, index) => {
            if(index != 0) {
                if(this.positionsEqual(cell, newHead)) {
                    return true;
                }
            }
        });

        if(collision) {
            return false;
        }

        this.snake.unshift(newHead);
        if(!this.positionsEqual(newHead, this.apple)) {
            this.snake.pop();
        } else {
            this.setNewApple();
            this.movesWithoutApple = 0;
        }

        return true;
    }

    setNewApple() {
        const board = this.getBoard();

        const emptyCells = board.flatMap((row, r) => row.map((cell, c) => ({cell, r, c}))).filter(({cell}) => cell === "EMPTY");    

        const {r, c} = emptyCells[Math.floor(Math.random() * emptyCells.length)];
        this.apple = [r, c];
    }

    setDirection(newDirection) {
        const currentIndex = directions.findIndex(
            d => d[0] === this.direction[0] && d[1] === this.direction[1]
        );
        const newIndex = directions.findIndex(
            d => d[0] === newDirection[0] && d[1] === newDirection[1]
        );

        // if direction not found, or would result in a 180 degree turn then return false
        if(newIndex === -1 || Math.abs(currentIndex - newIndex) === 2) {
            return false;
        }

        this.direction = newDirection;

        return true;
    }

    // returns 2d array of strings
    // each index is a position on the board and can be EMPTY, APPLE, HEAD, or BODY
    getBoard() {
        const board = Array.from({ length: this.boardSize[0] }, () =>
            Array(this.boardSize[1]).fill("EMPTY")
        );

        for (let y = 0; y < this.boardSize[0]; y++) {
            for (let x = 0; x < this.boardSize[1]; x++) {
                const pos = [y, x];

                // check if pos is not empty
                if (this.positionsEqual(pos, this.apple)) {
                    board[y][x] = "APPLE";
                } else {
                    // Check if pos is in snake
                    const snakeIndex = this.snake.findIndex(sPos => this.positionsEqual(sPos, pos));
                    if (snakeIndex !== -1) {
                        board[y][x] = snakeIndex === 0 ? "HEAD" : "BODY";
                    }
                }
            }
        }

        return board;
    }

    getXInputs() {
        return {
            "Head Position": 2,
            "Tail Position": 2,
            "Distance From Head to Apple": 2,
            "Distance To Walls": 4,
            "Snake Collision Flags": 4,
            "Apple Direction Flags": 4,
            "Snake Length Ratio": 1
        };
    }


    getX(selectedInputs) {
        const boardH = this.boardSize[0];
        const boardW = this.boardSize[1];
        const head = this.snake[0];
        const tail = this.snake[this.snake.length - 1];

        // Normalized head/tail
        const head_y = head[0] / boardH;
        const head_x = head[1] / boardW;
        const tail_y = tail[0] / boardH;
        const tail_x = tail[1] / boardW;

        // Apple relative
        const dy = (this.apple[0] - head[0]) / boardH;
        const dx = (this.apple[1] - head[1]) / boardW;

        // Walls
        const wall_up = head[0] / boardH;
        const wall_left = head[1] / boardW;
        const wall_down = (boardH - head[0] - 1) / boardH;
        const wall_right = (boardW - head[1] - 1) / boardW;

        // Snake collision
        const directions = [[-1,0],[0,-1],[1,0],[0,1]];
        const snakeCollision = directions.map(direction => {
            const pos = [head[0] + direction[0], head[1] + direction[1]];
            for (const segment of this.snake) {
                if (segment[0] === pos[0] && segment[1] === pos[1]) return 1.0;
            }
            return 0.0;
        });

        // Apple direction
        const apple_left  = this.apple[1] < head[1] ? 1.0 : 0.0;
        const apple_right = this.apple[1] > head[1] ? 1.0 : 0.0;
        const apple_up    = this.apple[0] < head[0] ? 1.0 : 0.0;
        const apple_down  = this.apple[0] > head[0] ? 1.0 : 0.0;

        const allFeatures = {
            "Head Position": [head_y, head_x],
            "Tail Position": [tail_y, tail_x],
            "Distance From Head to Apple": [dy, dx],
            "Distance To Walls": [wall_up, wall_left, wall_down, wall_right],
            "Snake Collision Flags": snakeCollision,
            "Apple Direction Flags": [apple_left, apple_right, apple_up, apple_down],
            "Snake Length Ratio": [this.snake.length / (boardH * boardW)]
        };

        // Default: all features if no filtering
        const useFeatures = selectedInputs && selectedInputs.length > 0
            ? selectedInputs
            : Object.keys(allFeatures);

        let values = [];
        useFeatures.forEach(name => {
            if (allFeatures[name]) values.push(...allFeatures[name]);
        });

        return tf.tensor2d(values, [1, values.length]);
    }


}





export default Snake;