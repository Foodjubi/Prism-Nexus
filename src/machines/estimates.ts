export const estimates: Record<
  string,
  Record<
    string,
    {
      returnEstimate: number;
      winFrequency: number;
      completed: number;
      volatility: number;
    }
  >
> = {
  "crystal-rush": {
    easy: {
      returnEstimate: 46.638,
      winFrequency: 0.0912,
      completed: 20000,
      volatility: 4.777563868115823,
    },
    medium: {
      returnEstimate: 28.1622,
      winFrequency: 0.05835,
      completed: 20000,
      volatility: 9.505501056579439,
    },
    difficult: {
      returnEstimate: 118.7025,
      winFrequency: 0.0341,
      completed: 20000,
      volatility: 10.086255835403643,
    },
    hard: {
      returnEstimate: 110.13,
      winFrequency: 0.01165,
      completed: 20000,
      volatility: 12.585279407819627,
    },
  },
};
