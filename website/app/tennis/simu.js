// Monte Carlo tennis match simulator

export class TennisMatchSimulator {
  constructor(edge = 0.5) {
    /**
     * Initializes the TennisMatchSimulator.
     * @param {number} edge - Probability of winning a point (default: 0.50).
     */
    this.edge = edge;
    this.details = [];
    this.scores = [];
    this.nbMatches = 0;
    this.nbMatchesWon = 0;
    this.totalPoints = [];
    this.totalPointsWon = [];
    this.totalGames = [];
    this.totalGamesWon = [];
    this.sep = "------------\n";
  }

  _randomPoint() {
    /**
     * Simulates a single point based on the edge probability.
     * @returns {boolean} - True if the point is won, false otherwise.
     */
    return Math.random() <= this.edge;
  }

  _playGame(index = 0) {
    /**
     * Simulates a single game.
     * @param {number} index - The index of the match being played.
     * @returns {Array} - [gameWon (boolean), scoreSequence (string)].
     */
    let playerScore = 0,
      opponentScore = 0;
    let scoreSequence = "";
    this.totalPoints[index] = this.totalPoints[index] || 0;
    this.totalPointsWon[index] = this.totalPointsWon[index] || 0;
    this.totalGames[index] = this.totalGames[index] || 0;
    this.totalGamesWon[index] = this.totalGamesWon[index] || 0;

    while (
      !(
        (playerScore >= 4 || opponentScore >= 4) &&
        Math.abs(playerScore - opponentScore) >= 2
      )
    ) {
      this.totalPoints[index]++;
      if (this._randomPoint()) {
        playerScore++;
        this.totalPointsWon[index]++;
        scoreSequence += "W";
      } else {
        opponentScore++;
        scoreSequence += "L";
      }
    }

    this.totalGames[index]++;
    if (playerScore > opponentScore) {
      this.totalGamesWon[index]++;
    }
    return [playerScore > opponentScore, scoreSequence];
  }

  _playTiebreak(index = 0) {
    /**
     * Simulates a tiebreak.
     * @param {number} index - The index of the match being played.
     * @returns {Array} - [tiebreakWon (boolean), scoreSequence (string)].
     */
    let playerScore = 0,
      opponentScore = 0;
    let scoreSequence = "Tie - ";

    while (
      !(playerScore >= 7 || opponentScore >= 7) ||
      Math.abs(playerScore - opponentScore) < 2
    ) {
      if (this._randomPoint()) {
        playerScore++;
        scoreSequence += "W";
      } else {
        opponentScore++;
        scoreSequence += "L";
      }
    }

    return [playerScore > opponentScore, scoreSequence];
  }

  _playSet(index = 0) {
    /**
     * Simulates a single set.
     * @param {number} index - The index of the match being played.
     * @returns {boolean} - True if the set is won, false otherwise.
     */
    let playerGames = 0,
      opponentGames = 0;
    this.details[index] = this.details[index] || [];
    this.scores[index] = this.scores[index] || "";

    while (playerGames < 6 && opponentGames < 6) {
      const [gameWon, score] = this._playGame(index);
      if (gameWon) {
        playerGames++;
      } else {
        opponentGames++;
      }
      this.details[index].push(`${playerGames}-${opponentGames} (${score})`);
    }

    if (Math.abs(playerGames - opponentGames) >= 2) {
      this.scores[index] += `${playerGames}-${opponentGames} `;
      return playerGames > opponentGames;
    }

    const [gameWon, _score] = this._playGame(index);
    if (gameWon) {
      playerGames++;
    } else {
      opponentGames++;
    }
    this.details[index].push(`${playerGames}-${opponentGames} (${_score})`);

    if (Math.abs(playerGames - opponentGames) >= 2) {
      this.scores[index] += `${playerGames}-${opponentGames} `;
      return playerGames > opponentGames;
    }

    const [tiebreakWon, score] = this._playTiebreak(index);
    if (tiebreakWon) {
      playerGames++;
    } else {
      opponentGames++;
    }
    this.details[index].push(`${playerGames}-${opponentGames} (${score})`);
    this.scores[index] += `${playerGames}-${opponentGames} `;
    return tiebreakWon;
  }

  _playMatch(index = 0) {
    /**
     * Simulates a match (best of 2 sets. Can easily be changed to Slam)
     * @param {number} index - The index of the match being played.
     * @returns {boolean} - True if the match is won, false otherwise.
     */
    let playerSets = 0,
      opponentSets = 0;
    this.nbMatches++;

    while (
      !(
        (playerSets + opponentSets >= 2 && playerSets == 2) ||
        opponentSets == 2
      )
    ) {
      if (this._playSet(index)) {
        playerSets++;
      } else {
        opponentSets++;
      }
    }

    const matchWon = playerSets > opponentSets;
    if (matchWon) {
      this.nbMatchesWon++;
    }
    return matchWon;
  }

  simulate(numMatches = 3) {
    /**
     * Simulates multiple matches and prints the results.
     * @param {number} numMatches - The number of matches to simulate.
     * @returns {Array} - List of {outcome,score,totalGames,totalGamesWon,totalPoints,totalPointsWon} where outcome is Victory/Loss.
     */
    var cache = [];
    for (let i = 0; i < numMatches; i++) {
      var result = {};
      const matchWon = this._playMatch(i);
      result.outcome = matchWon ? "Victory" : "Loss";
      result.score = this.scores[i];
      result.totalGames = this.totalGames[i];
      result.totalGamesWon = this.totalGamesWon[i];
      result.totalPoints = this.totalPoints[i];
      result.totalPointsWon = this.totalPointsWon[i];
      result.details = this.details[i];
      cache.push(result);
    }
    return cache;
  }
}
