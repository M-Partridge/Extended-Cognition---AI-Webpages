import NeuralNetwork from "./logic/NeuralNetwork.js";
import Snake from "./logic/Snake.js";

const layers = [19, 15, 4];
const populationSize = 200;
const elitismCount = 15;
const mutationRate = 0.1;
const mutationStrength = 0.1;

async function evaluateNetwork(network, numTrials = 1) {
  let totalScore = 0;
  for (let i = 0; i < numTrials; i++) {
    const game = new Snake();
    let step = 0;
    let length = game.snake.length;

    while (game.move()) {
      if (length === game.snake.length) {
        if (step > game.boardSize[0] * game.boardSize[1] * 1.5) {
          break;
        }
      } else {
        length = game.snake.length;
        step = 0;
      }
      const input = game.getX();
      game.setDirection(network.pickDirection(input));
      step++;
    }
    totalScore += game.snake.length;
  }
  return totalScore / numTrials;
}
let stop = false;
let pop = [];
let gen = 1;

self.onmessage = async (e) => {
  const { type } = e.data;

  if (type === "start") {
    stop = false;
    gen = 1;
    pop = Array.from({ length: populationSize }, () =>
      new NeuralNetwork(layers, mutationRate, mutationStrength)
    );
    runGenerations();
  }

  if (type === "restart") {
    stop = true;
    gen = 1;
    pop = Array.from({ length: populationSize }, () =>
      new NeuralNetwork(layers, mutationRate, mutationStrength)
    );
    stop = false;
    runGenerations();
  }
};

async function runGenerations() {
  while (!stop) {
    // Evaluate
    for (const nn of pop) {
      nn.score = await evaluateNetwork(nn, 2);
    }

    // Sort by best score
    pop.sort((a, b) => b.score - a.score);

    // Send update
    self.postMessage({
      type: "update",
      generation: gen,
      bestScore: pop[0].score,
      population: pop.map(nn => nn.toJSON())
    });

    // Create next generation
    const newPop = [];
    while (newPop.length < populationSize) {
      const parent1 = pop[Math.floor(Math.random() * elitismCount)];
      const parent2 = pop[Math.floor(Math.random() * elitismCount)];

      let child;
      if (Math.random() < 0.2) {
        child = new NeuralNetwork(layers, mutationRate, mutationStrength);
      } else {
        child = parent1.crossover(parent2);
        child.mutate();
      }
      newPop.push(child);
    }
    pop = newPop;
    gen++;
    await new Promise(r => setTimeout(r, 0)); // allow message processing
  }
}