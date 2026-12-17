const { JsonRpcProvider } = require("ethers");
const provider = new JsonRpcProvider("http://" + (process.env.RPC_HOST || "127.0.0.1") + ":8545");

async function ready() {
  if ((await provider.getNetwork()).chainId !== 1337n) throw Error("Expected Ganache chain 1337");
}

module.exports = { provider, ready };
