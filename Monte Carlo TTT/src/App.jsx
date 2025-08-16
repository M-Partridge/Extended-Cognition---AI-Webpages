import { useEffect, useState, useRef } from 'react'
import './App.css'
import TTT from './logic/TTT.js'
import MC from './logic/MonteCarlo.js'

// if onClick is null then the board is non-interactive
function TTTFrame({ ttt, model, setMessage, setTTT, highlightIndex }) {
  function handleClick(index) {
    if (!model) return

    if (!ttt.makeMove(index)) return

    const winner = ttt.hasWin()
    if (winner) {
      setMessage(`${winner} wins!`)
      setTTT(new TTT())
      return
    } else if (!ttt.hasMoves()) {
      setMessage("It's a draw!")
      setTTT(new TTT())
      return
    }

    setTTT(new TTT(ttt.board))
  }

  if (model == null) {
    return (
      <div className="board">
        {ttt.board.map((cell, index) => (
          <button
            key={index}
            className={`cell ${index === highlightIndex ? "highlight" : ""}`}
          >
            {cell}
          </button>
        ))}
      </div>
    )
  } else {
    return (
      <div className="board">
        {ttt.board.map((cell, index) => (
          <button
            key={index}
            className="cell"
            onClick={() => handleClick(index)}
          >
            {cell}
          </button>
        ))}
      </div>
    )
  }
}

function App() {
  const [ttt, setTTT] = useState(new TTT())
  const [model, setModel] = useState(null)
  const [message, setMessage] = useState('Training...')
  const [chosenRightBoardIndex, setChosenRightBoardIndex] = useState(null)
  const [chosenMoveIndex, setChosenMoveIndex] = useState(null)
  const [showModelQ, setShowModelQ] = useState(false) 
  const [startingPlayer, setStartingPlayer] = useState('X') 
  const hasTrained = useRef(false)
  const modelMoveTimeout = useRef(null)

  // once the page loads, train the model
  useEffect(() => {
    if (hasTrained.current) return
    hasTrained.current = true

    const mc = new MC(1, 0.25, 25000, 0.995, 10000, 0.2)
    mc.train()
    setModel(mc)
    setMessage(`Model trained. ${startingPlayer}'s turn!`)
  }, [])

  useEffect(() => {
    const winner = ttt.hasWin()
    const noMoves = !ttt.hasMoves()

    if (winner || noMoves) {
      // Delay reset so user can see final state
      setTimeout(() => {
        setTTT(new TTT())
      }, 1500)
    }
  }, [ttt, startingPlayer])

  const turn = TTT.getWhoseMove(ttt.board)
  const isPlayerTurn = turn === startingPlayer 

  // Cache valid actions once
  const validActions = model ? model.getValidActions(ttt) : { boards: [], moveIndexes: [] }

  useEffect(() => {
    if (!model) return

    if (isPlayerTurn) {
      //setShowModelQ(false)
      setChosenRightBoardIndex(null)
      setChosenMoveIndex(null)
      if (modelMoveTimeout.current) {
        clearTimeout(modelMoveTimeout.current)
        modelMoveTimeout.current = null
      }
      return
    }

    setShowModelQ(true)

    const { boards, moveIndexes } = validActions
    let bestValue = turn === 'O' ? Infinity : -Infinity
    let bestIndices = []

    boards.forEach((board, i) => {
      const q = model.getQ(board)
      if (
        (turn === 'X' && q > bestValue) ||
        (turn === 'O' && q < bestValue) ||
        bestValue === (turn === 'O' ? Infinity : -Infinity)
      ) {
        bestValue = q
        bestIndices = [i]
      } else if (q === bestValue) {
        bestIndices.push(i)
      }
    })

    if (bestIndices.length === 0) {
      setChosenRightBoardIndex(null)
      setChosenMoveIndex(null)
      return
    }

    const chosenIndex = bestIndices[Math.floor(Math.random() * bestIndices.length)]
    setChosenRightBoardIndex(chosenIndex)
    setChosenMoveIndex(moveIndexes[chosenIndex])

    if (modelMoveTimeout.current) clearTimeout(modelMoveTimeout.current)
    modelMoveTimeout.current = setTimeout(() => {
      setTTT(model.makeMove(ttt))
      setChosenRightBoardIndex(null)
      setChosenMoveIndex(null)
    }, 7000)

    return () => {
      if (modelMoveTimeout.current) {
        clearTimeout(modelMoveTimeout.current)
        modelMoveTimeout.current = null
      }
    }
  }, [ttt, model, isPlayerTurn, turn, validActions, setTTT])

  return (
    <>
      <div className="boards">
        <div className="left">
          <h1>Tic Tac Toe</h1>
          <p>{message}</p>
          <TTTFrame
            ttt={ttt}
            model={model}
            setMessage={setMessage}
            setTTT={setTTT}
          />
        </div>
        <div className="right">
          {model &&
            validActions.boards.map((board, index) => {
              const moveIndex = validActions.moveIndexes[index]
              return (
                <div
                  key={index}
                  className={`rightBoard ${index === chosenRightBoardIndex ? "highlightRight" : ""}`}
                >
                  <TTTFrame
                    ttt={new TTT(board)}
                    model={null}
                    highlightIndex={index === chosenRightBoardIndex ? chosenMoveIndex : null}
                  />
                  {showModelQ && (
                    <span className="boardScore">{model.getQ(board).toFixed(3)}</span>
                  )}
                </div>
              )
            })}
        </div>
      </div>
    </>
  )
}

export default App