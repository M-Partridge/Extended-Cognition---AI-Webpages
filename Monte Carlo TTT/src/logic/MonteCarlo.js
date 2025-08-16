import TTT from './TTT.js'

class MonteCarlo {
    constructor(explorationRate = 1, learningRate = 1, numEpisodes=100000, explorationDecay = .995, explorationDecayStart = 0, decayTo = 0) {
        this.explorationRate = explorationRate;
        this.learningRate = learningRate;
        this.numEpisodes = numEpisodes;
        this.explorationDecay = explorationDecay;
        this.explorationDecayStart = explorationDecayStart;
        this.decayTo = decayTo;
        this.q = {};
    }

    getValidActions(ttt) {
        const boards = [];
        const moveIndexes = [];

        ttt.getMoves().forEach(action => {
            const temp = ttt.copy();
            temp.makeMove(action);
            boards.push([...temp.board]);
            moveIndexes.push(action);
        });

        return { boards, moveIndexes };
    }

    getValidActionsWithMoves(ttt) {
        const actions = [];
        ttt.getMoves().forEach(action => {
            const temp = ttt.copy();
            temp.makeMove(action);
            actions.push({ board: [...temp.board], moveIndex: action });
        });
        return actions;
    }




    getKey(board) {
        return TTT.getCanonicalForm(board);
    }

    getQ(board) {
        if(board === null) {
            return 0;
        }

        const canonical = this.getKey(board);

        if(canonical in this.q) {
            return this.q[canonical];
        }
        return 0;
    }

    setQ(board, newQ) {
        if(board === null) {
            return;
        }
        this.q[this.getKey(board)] = newQ;
    }

    updateQTable(boards, winner) {
        boards.forEach(board => {
            let G = null;
            // determine G score
            if(winner === null) {
                G = 0;
            } else {
                if(winner === 'X') {
                    G = 1;
                } else if(winner === 'O') {
                    G = -1;
                }
            }

            // update scores
            const key = this.getKey(board);
            if(key in this.q) {
                let q = this.getQ(board);
                this.setQ(board, q + this.learningRate * (G - q));
            } else {
                this.setQ(board, this.learningRate * G);
            }
        });
    }

    pickAction(ttt) {
        // make sure all boards are on the same move
        const { boards } = this.getValidActions(ttt);
        let moveCount = -1;
        boards.forEach(board => {
            const m = TTT.getMoveCount(board);
            if(moveCount === -1) {
                moveCount = m;
            } else if(m != moveCount) {
                return null;
            }
        });

        // get turn
        const turn = TTT.getWhoseMove(ttt.board);

        if(Math.random() < this.explorationRate) {
            return boards[Math.floor(Math.random() * boards.length)];
        }

        let bestValue = -1;
        let bestBoards = [];

        // get best boards
        boards.forEach(board => {
            const q = this.getQ(board);

            if(bestValue === -1) {
                bestValue = q;
                bestBoards = [board];
            } else {
                if((turn === 'X' && q > bestValue) || (turn === 'O' && q < bestValue)) {
                    bestValue = q;
                    bestBoards = [board];
                } else if(q === bestValue) {
                    bestBoards.push(board);
                }
            }
        });

        return bestBoards[Math.floor(Math.random() * bestBoards.length)];
    }

    train() {
        for(let i = 0; i < this.numEpisodes; i++) {
            if(i % (this.numEpisodes / 10) == 0) {
                console.log("10 more percent done");
            }
            if(i > this.explorationDecayStart) {
                this.explorationRate = Math.max(this.decayTo, this.explorationRate * this.explorationDecay);
            }

            let ttt = new TTT();
            let actions = [];

            while(ttt.hasMoves()) {
                const action = this.pickAction(ttt);
                
                
                ttt = new TTT(action);
                actions.push(action);  
                
                const win = ttt.hasWin();
                if(win != null) {
                    this.updateQTable(actions, win);
                    actions = null;
                    break;
                }
            }

            if(actions != null) {
                this.updateQTable(actions, null);
            }
        }
    }

    makeMove(ttt) {
        const board = ttt.board;
        const er = this.explorationRate;

        if(TTT.getMoveCount(board) === 0) {
            this.explorationRate = 1;
        } else {
            this.explorationRate = 0;
        }
        const action = this.pickAction(ttt);
        this.explorationRate = er;
        
        console.log("I choose", action);
        console.log("it has a score ", this.getQ(action));

        return (new TTT(action)).copy();
    }


}

export default MonteCarlo;