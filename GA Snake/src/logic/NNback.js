import * as tf from '@tensorflow/tfjs';

class NeuralNetwork {
    constructor(layers = [], mutationRate = .1, mutationStrength = .1) {
        this.layers = layers;
        this.mutationRate = mutationRate;
        this.mutationStrength = mutationStrength;
        this.weights = [];
        this.biases = [];
        this.inputSize = layers[0];

        for(let i = 0; i < layers.length - 1; i++) {
            const inputSize = layers[i];
            const outputSize = layers[i + 1];

            this.weights.push(tf.randomNormal([inputSize, outputSize]));
            this.biases.push(tf.randomNormal([outputSize]));
        }
    }

    // runs an input vector x forwad through the nN
    forward(x) {
        
        return tf.tidy(() => {
            let a = x;
            for (let i = 0; i < this.weights.length - 1; i++) {
                const z = tf.add(tf.matMul(a, this.weights[i]), this.biases[i]);
                a = tf.relu(z);
            }
            const z = tf.add(tf.matMul(a, this.weights[this.weights.length - 1]), this.biases[this.biases.length - 1]);
            return tf.softmax(z).clone();
        });
    }

    crossover(other) {
        const child = this.deepClone();

        for (let i = 0; i < this.weights.length; i++) {
            const shape = this.weights[i].shape;
            const biasShape = this.biases[i].shape;

            // Use tf.tidy only to create temporary masks
            const { mask, biasMask } = tf.tidy(() => {
                return {
                    mask: tf.less(tf.randomUniform(shape), 0.5),
                    biasMask: tf.less(tf.randomUniform(biasShape), 0.5),
                };
            });

            // Use tf.where outside tidy (persistent tensors outside)
            const newWeights = tf.where(mask, this.weights[i], other.weights[i]);
            const newBiases = tf.where(biasMask, this.biases[i], other.biases[i]);

            // Dispose old tensors
            child.weights[i].dispose();
            child.biases[i].dispose();

            // Assign clones so they don't get disposed outside tidy
            child.weights[i] = newWeights.clone();
            child.biases[i] = newBiases.clone();

            // Dispose temporaries
            newWeights.dispose();
            newBiases.dispose();
            mask.dispose();
            biasMask.dispose();
        }

        return child;
    }

    mutate() {
        for (let i = 0; i < this.weights.length; i++) {
            const shape = this.weights[i].shape;
            const biasShape = this.biases[i].shape;

            // Create masks and noise using tf.randomUniform and tf.randomNormal
            const weightMask = tf.randomUniform(shape).less(this.mutationRate);
            const weightNoise = tf.randomNormal(shape).mul(this.mutationStrength);
            const biasMask = tf.randomUniform(biasShape).less(this.mutationRate);
            const biasNoise = tf.randomNormal(biasShape).mul(this.mutationStrength);

            // Mutate weights and biases
            const newWeights = this.weights[i].add(weightMask.mul(weightNoise));
            const newBiases = this.biases[i].add(biasMask.mul(biasNoise));

            // Dispose old tensors and assign new mutated tensors
            this.weights[i].dispose();
            this.biases[i].dispose();

            this.weights[i] = newWeights.clone();
            this.biases[i] = newBiases.clone();

            // Dispose intermediate tensors
            newWeights.dispose();
            newBiases.dispose();
            weightMask.dispose();
            weightNoise.dispose();
            biasMask.dispose();
            biasNoise.dispose();
        }

    }

    pickDirection(x) {
        // x should be a tf.tensor [inputSize, 1]
        const directions = [
            [0, 1],
            [1, 0],
            [0, -1],
            [-1, 0],
        ];
        const output = this.forward(x);
        const values = output.arraySync().flat();
        
        let max = -Infinity;
        let bestIndex = 0;
        values.forEach((value, index) => {
            if (value > max) {
                max = value;
                bestIndex = index;
            }
        });

        return directions[bestIndex];
    }

    deepClone() {
        const clone = new NeuralNetwork(this.layers, this.mutationRate, this.mutationStrength);
        clone.weights = this.weights.map((w) => w.clone());
        clone.biases = this.biases.map((b) => b.clone());
        return clone;
    }

    toJSON() {
        return {
            layers: this.layers,
            mutationRate: this.mutationRate,
            mutationStrength: this.mutationStrength,
            weights: this.weights.map(w => w.arraySync()), // Convert tensors to arrays
            biases: this.biases.map(b => b.arraySync())    // Convert tensors to arrays
        };
    }

    static fromJSON(data) {
        const nn = new NeuralNetwork(data.layers, data.mutationRate, data.mutationStrength);
        nn.weights.forEach(w => w.dispose());
        nn.biases.forEach(b => b.dispose());
        nn.weights = data.weights.map(arr => tf.tensor(arr));
        nn.biases = data.biases.map(arr => tf.tensor(arr));
        return nn;
    }


}

export default NeuralNetwork;