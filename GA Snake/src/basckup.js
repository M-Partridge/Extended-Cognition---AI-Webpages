// trainerWorker.js
import NeuralNetwork from "./logic/NeuralNetwork.js";
import Snake from "./logic/Snake.js";

const layers = [19, 15, 12, 4];
const populationSize = 200;
const elitismCount = 15;
const mutationRate = 0.25;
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

self.onmessage = async (e) => {
  if (e.data.type === "start") {
    let pop = Array.from({ length: populationSize }, () =>
      new NeuralNetwork(layers, mutationRate, mutationStrength)
    );
    let gen = 1;

    while (true) {
      // Evaluate
      for (const nn of pop) {
        nn.score = await evaluateNetwork(nn, 2);
      }

      // Sort by best score
      pop.sort((a, b) => b.score - a.score);

      // Send best score + population to main thread
      self.postMessage({
        type: "update",
        generation: gen,
        bestScore: pop[0].score,
        population: pop.map(nn => nn.toJSON())
      });

      // Create new generation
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
    }
  }
};