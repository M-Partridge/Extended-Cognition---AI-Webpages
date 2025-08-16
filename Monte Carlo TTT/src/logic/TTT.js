class TTT {
    constructor(board = null) {
        if(board === null) {
            this.board = Array(9).fill(null);
        } else {
            this.board = [...board];
        }
        this.moveCount = TTT.getMoveCount(this.board);
    }

    clearBoard() {
        this.board = Array(9).fill(null)
        this.moveCount = 0;
    }

    makeMove(position) {
        // check for OOB position
        if(position < 0 || position > 8) {
            return false;
        }

        // check if move is valid
        if(this.board[position] != null) {
            return false;
        }

        // make the move
        this.board[position] = this.whoseMove();
        this.moveCount++;

        return true;
    }

    getMoves() {
        const moves = []
        for(let i = 0; i < 9; i++) {
            if(this.board[i] === null) {
                moves.push(i);
            }
        }

        return moves;
    }

    hasMoves() {
        return this.moveCount < 9;
    }

    whoseMove() {
        if(this.moveCount % 2 === 0) {
            return 'X';
        }
        return 'O';
    }

    hasWin() {
        // check for horizontal win
        for(let i = 0; i < 3; i++) {
            if(this.board[3 * i] != null && this.board[3 * i] === this.board[3 * i + 1] && this.board[3 * i] === this.board[3 * i + 2]) {
                return this.board[3 * i];
            }
        }

        // check for vertical win
        for(let i = 0; i < 3; i++) {
            if(this.board[i] != null && this.board[i] === this.board[i + 3] && this.board[i] === this.board[i + 6]) {
                return this.board[i];
            }
        }
        
        // check diagonals
        if(this.board[0] != null && this.board[0] === this.board[4] && this.board[0] === this.board[8]) {
            return this.board[0];
        }
        
        if(this.board[2] != null && this.board[2] === this.board[4] && this.board[2] === this.board[6]) {
            return this.board[2];
        }

        // no winner
        return null;
    }

    copy() {
        return new TTT(this.board);
    }

    static getMoveCount(board) {
        let moveCount = 0;
        board.forEach(cell => {
            if(cell != null) {
                moveCount++;
            }
        });
        return moveCount;
    }

    static getWhoseMove(board) {
        const moveCount = this.getMoveCount(board);

        if(moveCount % 2 === 0) {
            return 'X';
        }
        return 'O';
    }

    static rotate90(board) {
        return [
            board[6], board[3], board[0],
            board[7], board[4], board[1],
            board[8], board[5], board[2]
        ];
    }

    static rotate180(board) {
        return TTT.rotate90(TTT.rotate90(board));
    }

    static rotate270(board) {
        return TTT.rotate180(TTT.rotate90(board));
    }

    static reflectHor(board) {
        return [
            board[2], board[1], board[0],
            board[5], board[4], board[3],
            board[8], board[7], board[6]
        ];
    }

    static getCanonicalForm(board) {
        // Create array of all forms
        const forms = [];

        forms.push(board);
        forms.push(TTT.rotate90(board));
        forms.push(TTT.rotate180(board));
        forms.push(TTT.rotate270(board));

        const mirrored = TTT.reflectHor(board);
        forms.push(mirrored);
        forms.push(TTT.rotate90(mirrored));
        forms.push(TTT.rotate180(mirrored));
        forms.push(TTT.rotate270(mirrored));

        // Convert each form to a string and stick them in a set
        const uniqueFormsSet = new Set(forms.map(f => f.join(',')));

        // Convert back to array of arrays
        const uniqueForms = Array.from(uniqueFormsSet, s => s.split(','));

        // Sort lexicographically
        uniqueForms.sort();

        // first one is canonical form
        return uniqueForms[0];
    }

    static copyBoard(board) {
        return [...board];
    }
}

export default TTT;