const { getAddress, parseEther } = require("ethers");
const { provider, ready } = require("./rpc");

async function fund() {
  const to = getAddress(process.argv[2]);
  await ready();
  const faucet = await provider.getSigner(0);
  const tx = await faucet.sendTransaction({ to, value: parseEther("2") });
  await tx.wait();
  console.log("Sent 2 test ETH to", to, tx.hash);
}
fund().catch(error => {
  console.error(error.shortMessage || error.message);
  process.exitCode = 1;
});
