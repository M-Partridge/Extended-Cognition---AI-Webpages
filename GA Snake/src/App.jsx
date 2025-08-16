import React, { useState, useEffect, useRef } from "react";
import Snake from "./logic/Snake.js";
import NeuralNetwork from "./logic/NeuralNetwork.js";

// Web Worker setup
const trainerWorker = new Worker(new URL("./trainerWorker.js", import.meta.url), { type: "module" });

function App() {
  const [population, setPopulation] = useState([]);
  const [activeSnakes, setActiveSnakes] = useState([]);
  const [boards, setBoards] = useState([]);
  const [watchingGeneration, setWatchingGeneration] = useState(0);
  const [trainingGeneration, setTrainingGeneration] = useState(0);
  const [generationScores, setGenerationScores] = useState([]);
  const [selectedInputs, setSelectedInputs] = useState([]); // selected keys
  const latestGeneration = useRef(0);

  // Create a default snake to get input options
  const defaultSnake = useRef(new Snake());

  useEffect(() => {
    // Select all inputs by default
    setSelectedInputs(Object.keys(defaultSnake.current.getXInputs()));

    trainerWorker.postMessage({ type: "start" });

    trainerWorker.onmessage = (e) => {
      if (e.data.type === "update") {
        const { generation, bestScore, population } = e.data;
        latestGeneration.current = generation;
        setTrainingGeneration(generation);

        const pop = population.map(data => NeuralNetwork.fromJSON(data));
        setPopulation(pop);

        setGenerationScores(prev => [
          { generation, score: bestScore },
          ...prev
        ]);
      }
    };
  }, []);

  // Active snakes loop
  useEffect(() => {
    const interval = setInterval(() => {
      if (population.length === 0) return;

      let allDead = true;
      const newBoards = activeSnakes.map((s) => {
        if (!s.alive) return s.game.getBoard();

        // Get input vector from snake
        const input = s.game.getX(); 

        s.game.setDirection(s.model.pickDirection(input));
        s.alive = s.game.move();
        if (s.alive) allDead = false;

        return s.game.getBoard();
      });

      setBoards(newBoards);

      if (allDead || activeSnakes.length === 0) {
        const batch = [];
        for (let i = 0; i < 10; i++) {
          const model = population[Math.floor(Math.random() * population.length)];
          batch.push({ game: new Snake(), model, alive: true });
        }
        setActiveSnakes(batch);
        setBoards(batch.map((s) => s.game.getBoard()));
        setWatchingGeneration(latestGeneration.current);
      }
    }, 75);

    return () => clearInterval(interval);
  }, [activeSnakes, population]);

  const toggleInput = (key) => {
    setSelectedInputs(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const restartTraining = () => {
    // Clear UI state
    setPopulation([]);
    setActiveSnakes([]);
    setBoards([]);
    setGenerationScores([]);
    setWatchingGeneration(0);
    setTrainingGeneration(0);
    latestGeneration.current = 0;

    // Notify worker to restart with selected inputs
    trainerWorker.postMessage({ type: "restart", inputs: selectedInputs });
  };


  const cellStyle = {
    width: 20,
    height: 20,
    border: "1px solid #999",
    display: "inline-block",
  };

  const inputOptions = defaultSnake.current.getXInputs();

  return (
    <div style={{ display: "flex", margin: 20 }}>
      <div style={{ flex: 1 }}>
        <h2>Watching Generation: {watchingGeneration}</h2>
        <h2>Training Generation: {trainingGeneration}</h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, auto)",
            gridGap: "20px",
          }}
        >
          {boards.map((board, idx) => (
            <div key={idx}>
              <h4>Snake #{idx + 1}</h4>
              {board.map((row, r) => (
                <div key={r} style={{ height: 20 }}>
                  {row.map((cell, c) => {
                    let bgColor = "white";
                    if (cell === "APPLE") bgColor = "green";
                    else if (cell === "HEAD") bgColor = "black";
                    else if (cell === "BODY") bgColor = "red";

                    return <div key={c} style={{ ...cellStyle, backgroundColor: bgColor }} />;
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div style={{ width: 220, marginLeft: 20, display: "flex", flexDirection: "column" }}>
        <h3>Input Options</h3>
        <div style={{ flex: 1, overflowY: "auto", border: "1px solid #ccc", padding: 10 }}>
          {Object.keys(inputOptions).map((key) => (
            <button
              key={key}
              onClick={() => toggleInput(key)}
              style={{
                display: "block",
                width: "100%",
                marginBottom: 5,
                backgroundColor: selectedInputs.includes(key) ? "#4caf50" : "#eee",
                color: selectedInputs.includes(key) ? "white" : "black",
                border: "none",
                padding: "5px 10px",
                cursor: "pointer"
              }}
            >
              {key} ({inputOptions[key]})
            </button>
          ))}
        </div>
        <button
          onClick={restartTraining}
          style={{
            marginTop: 10,
            padding: "10px",
            backgroundColor: "#f44336",
            color: "white",
            border: "none",
            cursor: "pointer"
          }}
        >
          Restart Training
        </button>

        <h3 style={{ marginTop: 20 }}>Generation Scores</h3>
        <div style={{ maxHeight: "200px", overflowY: "auto", border: "1px solid #ccc", padding: 10 }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={{ borderBottom: "1px solid #999" }}>Gen</th>
                <th style={{ borderBottom: "1px solid #999" }}>Score</th>
              </tr>
            </thead>
            <tbody>
              {generationScores.map((g, idx) => (
                <tr key={idx}>
                  <td style={{ textAlign: "center", padding: "2px 5px" }}>{g.generation}</td>
                  <td style={{ textAlign: "center", padding: "2px 5px" }}>{g.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default App;