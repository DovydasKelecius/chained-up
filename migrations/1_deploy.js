const Market = artifacts.require("TrainingPackMarket");
const fs = require("node:fs");

module.exports = async function (deployer, network) {
  if (network === "test") return;
  await deployer.deploy(Market);
  const market = await Market.deployed();

  // [name, kind, difficulty, public description, test ETH]
  const samples = [
    ["Midnight sign-ins", 0, 1, "Trace a night shift through fictional sign-in logs and flag activity outside the usual hours.", "0.025"],
    ["Inbox triage", 1, 0, "Sort six sample messages by sender, context and urgency. Decide which ones need a second look.", "0.01"],
    ["The last backup", 2, 0, "Walk through a restore drill and decide which copies of a project folder can be trusted.", "0.015"],
    ["Identity drift", 0, 2, "Compare two snapshots of a team directory and find permissions left behind after role changes.", "0.04"],
    ["Certificate watch", 2, 1, "Build a renewal schedule from a fictional inventory of service certificates and owners.", "0.02"],
    ["Signal or noise?", 1, 1, "Read a timeline of simulated alerts and decide which events belong in the same incident.", "0.018"]
  ];
  for (const [name, kind, level, summary, price] of samples) {
    await market.createPack(name, kind, level, summary, web3.utils.toWei(price, "ether"));
  }
  fs.mkdirSync("build", { recursive: true });
  fs.writeFileSync("build/market.json", JSON.stringify({ address: market.address, abi: Market.abi }));
};
