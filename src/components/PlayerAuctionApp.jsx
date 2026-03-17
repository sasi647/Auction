import React, { useState } from "react";
import Papa from "papaparse";
import "bootstrap/dist/css/bootstrap.min.css";

const TEAMS = ["SKY Thunders", "Super V", "Royal Kings"];
const INITIAL_BALANCE = 1_000_000_000;
const START_BID = 10_000_000;
const BID_INCREMENT = 2_000_000;
const FEATURED_PLAYERS = [
  { name: "Adil RASHID", category: "Bowlers", price: START_BID, team: null },
  { name: "Rashid khan", category: "Bowlers", price: START_BID, team: null },
  { name: "Steve Smith", category: "Batsmans", price: START_BID, team: null }
];
const PlayerAuctionApp = () => {
  const [featuredAdded, setFeaturedAdded] = useState(false);
  const [teams, setTeams] = useState(() => {
    const data = {};
    TEAMS.forEach((team) => {
      data[team] = { balance: INITIAL_BALANCE, players: [] };
    });
    return data;
  });

  const [playersByCategory, setPlayersByCategory] = useState({});
  const [round, setRound] = useState(0);
  const [freePickDone, setFreePickDone] = useState(false);
  const [currentCategory, setCurrentCategory] = useState("");
  const [csvLoaded, setCsvLoaded] = useState(false);
  const [currentFreePickTeam, setCurrentFreePickTeam] = useState(null);
  const [currentAuctionPlayers, setCurrentAuctionPlayers] = useState([]);
  const [currentBids, setCurrentBids] = useState({});
  const [auctionComplete, setAuctionComplete] = useState(false);
  const [auctionHistory, setAuctionHistory] = useState([]);
  const [unsoldPlayers, setUnsoldPlayers] = useState([]);

  const categories = ["Batsmans", "Bowlers", "All rounders", "Wicket Keepers"];

  const handleCSVUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const data = results.data;
        const players = {
          Batsmans: [],
          Bowlers: [],
          "All rounders": [],
          "Wicket Keepers": []
        };
        data.forEach((row) => {
          categories.forEach((cat) => {
            if (row[cat]) players[cat].push(row[cat]);
          });
        });
        categories.forEach((cat) => {
          players[cat] = players[cat].filter((player) => player !== "");
        });
        setPlayersByCategory(players);
        setCsvLoaded(true);
        setCurrentFreePickTeam(TEAMS[Math.floor(Math.random() * TEAMS.length)]);
      },
    });
  };

  const getAllAvailablePlayers = () => {
    return categories.flatMap((cat) =>
      playersByCategory[cat]?.map((name) => ({ name, category: cat })) || []
    );
  };

  const handleFreePick = (team, player) => {
    if (!player || team !== currentFreePickTeam) return;

    setTeams((prev) => ({
      ...prev,
      [team]: {
        ...prev[team],
        players: [...prev[team].players, player],
      },
    }));

    setPlayersByCategory((prev) => {
      const updated = { ...prev };
      updated[player.category] = updated[player.category].filter((p) => p !== player.name);
      return updated;
    });

    const remainingTeams = TEAMS.filter((t) => t !== team && teams[t].players.length === 0);
    if (remainingTeams.length === 0) {
      setFreePickDone(true);
    } else {
      setCurrentFreePickTeam(remainingTeams[Math.floor(Math.random() * remainingTeams.length)]);
    }
  };

  const handleBid = (team, category) => {
    const player = playersByCategory[category]?.[0];
    if (!player || teams[team].balance < START_BID) return;

    setTeams((prev) => ({
      ...prev,
      [team]: {
        balance: prev[team].balance - START_BID,
        players: [...prev[team].players, { name: player, category }],
      },
    }));

    setPlayersByCategory((prev) => ({
      ...prev,
      [category]: prev[category].slice(1),
    }));
  };

  const nextRound = () => {
    if (!freePickDone) {
      setFreePickDone(true);
    } else {
      const nextCategory = categories[round % categories.length];
      setCurrentCategory(nextCategory);
      setRound((prev) => prev + 1);

      if (round >= 12 && !featuredAdded) {
        setCurrentAuctionPlayers(FEATURED_PLAYERS);
        const bids = {};
        FEATURED_PLAYERS.forEach((p) => (bids[p.name] = { price: START_BID, team: null }));
        setCurrentBids(bids);
        setFeaturedAdded(true);
        return;
      } else {
        const newPlayers = categories.map((cat) => {
          const players = playersByCategory[cat] || [];
          const name = players.length ? players[Math.floor(Math.random() * players.length)] : null;
          return name ? { name, category: cat, price: START_BID, team: null } : null;
        }).filter(Boolean);
        setCurrentAuctionPlayers(newPlayers);
        const bids = {};
        newPlayers.forEach((p) => (bids[p.name] = { price: START_BID, team: null }));
        setCurrentBids(bids);
      }
    }
  };

  const handleRaiseBid = (team, playerName) => {
    setCurrentBids((prev) => {
      const current = prev[playerName];
      if (!current) return prev;

      let increment = 2000000;
      if (current.price >= 100_000_000) increment = 10_000_000;
      else if (current.price >= 30_000_000) increment = 5_000_000;

      if (teams[team].balance < current.price + increment) return prev;

      return {
        ...prev,
        [playerName]: {
          price: current.price + increment,
          team,
        },
      };
    });
  };

  const finalizeCategory = (category) => {
    const updatedTeams = { ...teams };
    const updatedPlayers = { ...playersByCategory };
    const remainingPlayers = [];
    const history = [];
    const unsold = [];

    currentAuctionPlayers.forEach((p) => {
      if (p.category === category) {
        const bid = currentBids[p.name];
        if (bid?.team) {
          history.push({ ...p, price: bid.price, team: bid.team });
          updatedTeams[bid.team].players.push({ name: p.name, category: p.category, price: bid.price });
          updatedTeams[bid.team].balance -= bid.price;
          updatedPlayers[p.category] = updatedPlayers[p.category].filter((n) => n !== p.name);
        } else {
          unsold.push(p);
        }
      } else {
        remainingPlayers.push(p);
      }
    });

    setAuctionHistory((prev) => [...prev, ...history]);
    setUnsoldPlayers((prev) => [...prev, ...unsold]);
    setTeams(updatedTeams);
    setPlayersByCategory(updatedPlayers);
    setCurrentAuctionPlayers(remainingPlayers);

    if (TEAMS.every((t) => updatedTeams[t].players.length >= 18)) {
      setAuctionComplete(true);
    }
  };

  const finalizeRound = () => {
    const updatedTeams = { ...teams };
    const updatedPlayers = { ...playersByCategory };

    currentAuctionPlayers.forEach((p) => {
      const bid = currentBids[p.name];
      if (bid?.team) {
        updatedTeams[bid.team].players.push({ name: p.name, category: p.category, price: bid.price });
        updatedTeams[bid.team].balance -= bid.price;
        updatedPlayers[p.category] = updatedPlayers[p.category].filter((n) => n !== p.name);
      }
    });

    setTeams(updatedTeams);
    setPlayersByCategory(updatedPlayers);
    setCurrentAuctionPlayers([]);

    if (TEAMS.every((t) => updatedTeams[t].players.length >= 18)) {
      setAuctionComplete(true);
    }
  };

  const undoLastAuction = () => {
    if (!auctionHistory.length) return;

    const last = auctionHistory[auctionHistory.length - 1];
    setAuctionHistory((prev) => prev.slice(0, -1));

    setTeams((prev) => {
      const updated = { ...prev };
      updated[last.team].players = updated[last.team].players.filter(p => p.name !== last.name);
      updated[last.team].balance += last.price;
      return updated;
    });

    setPlayersByCategory((prev) => {
      const updated = { ...prev };
      updated[last.category] = [...(updated[last.category] || []), last.name];
      return updated;
    });

    setCurrentAuctionPlayers((prev) => [...prev, last]);
  };

  const exportCSV = () => {
    const headers = ["Team", "Player", "Category", "Price"];
    const rows = TEAMS.flatMap((team) =>
      teams[team].players.map((p) => [team, p.name, p.category, p.price || 0])
    );
    const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "auction_results.csv";
    a.click();
  };

  const auctionGroups = categories.map((cat) => ({
    category: cat,
    players: currentAuctionPlayers.filter((p) => p.category === cat)
  }));

  return (
    <div className="container py-4">
      <h1 className="mb-4 text-center">Cincinnati Cricket League - Player Auction</h1>

      {!csvLoaded && (
        <div className="mb-3">
          <input type="file" accept=".csv" onChange={handleCSVUpload} className="form-control" />
        </div>
      )}

      {csvLoaded && (
        <>
          <div className="text-center mb-4">
            <button onClick={nextRound} className="btn btn-primary">
              {freePickDone ? `Start Round ${round + 1}` : "Complete Free Pick Round"}
            </button>
          </div>

          {!freePickDone && (
            <div className="row mb-5">
              <div className="col-12">
                <h5 className="text-center text-primary mb-3">
                  {currentFreePickTeam ? `${currentFreePickTeam}'s turn to pick` : ''}
                </h5>
                <h4 className="mb-3">Available Players for Free Pick</h4>
                <div className="d-flex flex-wrap gap-2">
                  {getAllAvailablePlayers().map((player, index) => (
                    <span key={index} className="badge bg-secondary">
                      {player.name} ({player.category})
                    </span>
                  ))}
                </div>
                {currentFreePickTeam && (
                  <div className="mt-3">
                    <h5 className="text-center text-success mb-2">Select a player for {currentFreePickTeam}</h5>
                    <div className="d-flex flex-wrap gap-2 justify-content-center">
                      {getAllAvailablePlayers().map((player, index) => (
                        <button
                          key={index}
                          className="btn btn-outline-success btn-sm"
                          onClick={() => handleFreePick(currentFreePickTeam, player)}
                        >
                          Pick {player.name} ({player.category})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentAuctionPlayers.length > 0 && !auctionComplete && (
            <div className="mb-4">
              <h4>Auction Round - Place Your Bids</h4>
              <button className="btn btn-warning me-2" onClick={undoLastAuction}>
                Undo Last Auction
              </button>
              {auctionGroups.map((group) => (
                <div key={group.category} className="mb-4">
                  <h5>{group.category}</h5>
                  {group.players.map((p, index) => {
                    return (
                      <div key={index} className="border p-2 mb-2">
                        <strong>{p.name}</strong> - Current Bid: ${(currentBids[p.name]?.price || 0) / 1_000_000}M by {currentBids[p.name]?.team || 'None'}
                        <div className="mt-1">
                          {TEAMS.map((team) => {
                              const currentBid = currentBids[p.name]?.price || START_BID;
                              let increment = 2000000;
                              if (currentBid >= 100_000_000) increment = 10000000;
                              else if (currentBid >= 30000000) increment = 5000000;
                              const nextBid = currentBid + increment;
                              const canAfford = teams[team].balance >= nextBid;
                              const isHighestBidder = currentBids[p.name]?.team === team;

                            return canAfford && !isHighestBidder ? (
                              <button
                                key={team}
                                disabled={teams[team].players.length >= 18}
                                className="btn btn-sm btn-outline-primary me-1"
                                onClick={() => handleRaiseBid(team, p.name)}
                              >
                                {team} Raise +{increment / 1_000_000}M
                              </button>
                            ) : (
                              <span key={team} className="badge bg-secondary me-2">
                                {team} Balance: {(teams[team].balance / 1_000_000).toFixed(1)}M
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  <button
                    className="btn btn-success"
                    onClick={() => finalizeCategory(group.category)}
                  >
                    Finalize {group.category}
                  </button>
                </div>
              ))}
              <button className="btn btn-success mt-3" onClick={finalizeRound}>Finalize Round</button>
            </div>
          )}

          <div className="row">
            {TEAMS.map((team) => (
              <div key={team} className="col-md-6 col-lg-3 mb-4">
                <div className="card h-100">
                  <div className="card-body">
                    <h5 className="card-title">{team}</h5>
                    <p className="card-text">Balance: ${(teams[team].balance / 1_000_000).toFixed(2)}M</p>
                    <p className="card-text">Players: {teams[team].players.length}</p>

                    <ul className="list-group list-group-flush mb-2">
                      {teams[team].players.map((p, index) => (
                        <li key={index} className="list-group-item">
                          {p.category}: {p.name} - Price: ${(p.price / 1_000_000).toFixed(2)}M
                        </li>
                      ))}
                    </ul>

                    <div>
                      {freePickDone ? (
                        null
                      ) : (
                        null
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {auctionComplete && (
            <div className="text-center mt-5">
              <h3>Auction Completed!</h3>
              <button className="btn btn-primary mt-2" onClick={exportCSV}>Download Results CSV</button>
            </div>
          )}

          {unsoldPlayers.length > 0 && (
            <div className="mt-5">
              <h4>Unsold Players</h4>
              <ul className="list-group">
                {unsoldPlayers.map((p, index) => (
                  <li key={index} className="list-group-item">
                    {p.name} ({p.category})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default PlayerAuctionApp;