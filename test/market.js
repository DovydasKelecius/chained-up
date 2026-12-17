const Market = artifacts.require("TrainingPackMarket");
const { rejects } = require("node:assert/strict");

contract("TrainingPackMarket", ([seller, buyer, other]) => {
  const price = web3.utils.toWei("0.01", "ether");
  const revised = web3.utils.toWei("0.025", "ether");
  let market;

  beforeEach(async () => {
    market = await Market.new();
    const tx = await market.createPack("Log review", 0, 1, "Group fictional events", price, { from: seller });
    assert.equal(tx.logs[0].event, "Created");
  });

  it("uses stable IDs, edits metadata and retains archived records", async () => {
    await market.updatePack(1, "Inbox", 1, 0, "Review messages", { from: seller });
    const pack = await market.getPack(1);
    assert.deepEqual([pack.name, pack.kind, pack.difficulty, pack.summary, pack.owner, pack.priceWei],
      ["Inbox", "1", "0", "Review messages", seller, price]);
    await market.deactivatePack(1);
    await market.createPack("Backup", 2, 0, "Check a restore", price);
    const packs = await market.getAllPacks();
    assert.deepEqual(packs.map(p => [p.id, p.status]), [["1", "2"], ["2", "0"]]);
    await rejects(market.changePrice(1, price), /Archived/);
    await rejects(market.buyPack(1, { from: buyer, value: price }), /Not listed/);
  });

  it("enforces owner permissions and valid fields", async () => {
    await rejects(market.updatePack(1, "Other", 0, 1, "Change", { from: buyer }), /Owner only/);
    await rejects(market.deactivatePack(1, { from: buyer }), /Owner only/);
    await rejects(market.changePrice(1, revised, { from: buyer }), /Owner only/);
    await rejects(market.changePrice(1, 0), /Invalid price/);
    await rejects(market.createPack("", 0, 0, "Summary", price), /Invalid name/);
    await rejects(market.updatePack(1, "Quiz", 1, 0, ""), /Invalid summary/);
  });

  it("rejects unknown IDs, self-purchase, underpayment and overpayment", async () => {
    await rejects(market.buyPack(2, { from: buyer, value: price }), /Unknown pack/);
    await rejects(market.buyPack(1, { from: seller, value: price }), /Already owned/);
    for (const value of ["0", revised]) {
      await rejects(market.buyPack(1, { from: buyer, value }), /Price changed/);
    }
    assert.equal((await market.getPack(1)).owner, seller);
    assert.equal(await web3.eth.getBalance(market.address), "0");
  });

  it("charges only the new price, pays exactly and transfers control", async () => {
    const change = await market.changePrice(1, revised);
    assert.equal(change.logs[0].args.oldPrice.toString(), price);
    assert.equal((await market.getPack(1)).priceWei, revised);
    await rejects(market.buyPack(1, { from: buyer, value: price }), /Price changed/);
    const before = BigInt(await web3.eth.getBalance(seller));
    const sale = await market.buyPack(1, { from: buyer, value: revised });
    const gain = BigInt(await web3.eth.getBalance(seller)) - before;
    assert.equal(gain.toString(), revised);
    assert.equal(sale.logs[0].event, "Purchased");
    const pack = await market.getPack(1);
    assert.equal(pack.owner, buyer);
    assert.equal(pack.status, "1");
    assert.equal(await web3.eth.getBalance(market.address), "0");
    await rejects(market.buyPack(1, { from: other, value: revised }), /Not listed/);
    await rejects(market.deactivatePack(1, { from: seller }), /Owner only/);
    await market.changePrice(1, price, { from: buyer });
    assert.equal((await market.getPack(1)).status, "0");
  });
});
