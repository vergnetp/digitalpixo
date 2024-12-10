"use client";
import { useState } from "react";
import { TennisMatchSimulator } from "./simu";
import { SmartButton } from "../../smart";

const NB = 100000;
const Tennis = () => {
  const [edge, setEdge] = useState(75); // Default edge value (percentage)
  const [matches, setMatches] = useState([]);
  const [detailsVisibility, setDetailsVisibility] = useState([]); // Track visibility of details

  const handleInputChange = (e) => {
    const value = Math.min(Math.max(parseInt(e.target.value, 10) || 0, 0), 100); // Clamp value between 0 and 100
    setEdge(value);
  };

  const simulateMatches = () => {
    const simulator = new TennisMatchSimulator(edge / 100); // Convert to decimal
    const simulatedMatches = simulator.simulate(NB); // Simulate 10000 matches
    setMatches(simulatedMatches);
    setDetailsVisibility(new Array(simulatedMatches.length).fill(false)); // Initialize visibility state
  };

  const toggleDetails = (index) => {
    setDetailsVisibility((prevState) =>
      prevState.map((visible, i) => (i === index ? !visible : visible))
    );
  };

  const calculateSummary = () => {
    let totalMatches = matches.length;
    let totalMatchesWon = matches.filter((m) => m.outcome === "Victory").length;
    let totalGames = 0,
      totalGamesWon = 0,
      totalPoints = 0,
      totalPointsWon = 0;

    matches.forEach((match) => {
      totalGames += match.totalGames;
      totalGamesWon += match.totalGamesWon;
      totalPoints += match.totalPoints;
      totalPointsWon += match.totalPointsWon;
    });

    return {
      matchWinRate:
        Math.round((totalMatchesWon / totalMatches) * 1000) / 10 || 0,
      gameWinRate: Math.round((totalGamesWon / totalGames) * 1000) / 10 || 0,
      pointWinRate: Math.round((totalPointsWon / totalPoints) * 1000) / 10 || 0,
      totalMatches,
      totalGames,
      totalPoints,
    };
  };

  const summary = calculateSummary();

  return (
    <>
      <section />
      <section className="section">
        <div className="container text-center py-4" data-aos="fade-up">
          <h2>Tennis Simulation</h2>
          <p className="text-muted">
            Simulate {NB} tennis matches with adjustable edge probability
          </p>
        </div>
        <div className="container" data-aos="fade-up">
          <div className="row mb-3">
            <div className="col-auto d-flex align-items-center">
              <label
                className="form-check-label text-nowrap"
                htmlFor="edgeInput"
              >
                Your chance of winning a point (%):
              </label>
              <input
                type="number"
                id="edgeInput"
                className="form-control form-control-sm ms-2"
                defaultValue={edge}
                onBlur={handleInputChange}
                min="0"
                max="100"
              />
              <SmartButton
                className="btn-sm ms-3"
                onClick={simulateMatches}
                text="Simulate"
              />
            </div>
          </div>
          {matches.length > 0 && (
            <table className="table table-striped table-bordered">
              <thead className="thead-dark">
                <tr>
                  <th>Matches won ({summary.matchWinRate}%)</th>
                  <th>Score</th>
                  <th>Games Won ({summary.gameWinRate}%)</th>
                  <th>Points Won ({summary.pointWinRate}%)</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {matches.splice(0, 100).map((match, i) => (
                  <tr key={i}>
                    <td>{match.outcome}</td>
                    <td>{match.score}</td>
                    <td>
                      {Math.round(
                        (match.totalGamesWon / match.totalGames) * 100
                      )}
                      % ({match.totalGamesWon}/{match.totalGames})
                    </td>
                    <td>
                      {Math.round(
                        (match.totalPointsWon / match.totalPoints) * 100
                      )}
                      % ({match.totalPointsWon}/{match.totalPoints})
                    </td>
                    <td>
                      <button
                        className="btn btn-sm btn-dark"
                        onClick={() => toggleDetails(i)}
                      >
                        {detailsVisibility[i] ? "Hide" : "Show"}
                      </button>
                      {detailsVisibility[i] && (
                        <table className="table mt-2 table-sm">
                          <thead>
                            <tr>
                              <th>Details</th>
                            </tr>
                          </thead>
                          <tbody>
                            {match.details.map((detail, idx) => (
                              <tr key={idx}>
                                <td>{detail}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
};

export default Tennis;
