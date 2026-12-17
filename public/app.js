import { BrowserProvider, Contract, formatEther, parseEther } from "./ethers.js";
import { artwork } from "./art.js";

const $ = selector => document.querySelector(selector);
// Prefer MetaMask when the browser also injects a built-in wallet.
let wallet = window.ethereum?.providers?.find(p => p.isMetaMask) || window.ethereum;
function selectMetaMask({ detail }) {
  if (detail.info.rdns === "io.metamask") wallet = detail.provider;
}
window.addEventListener("eip6963:announceProvider", selectMetaMask);
window.dispatchEvent(new Event("eip6963:requestProvider"));
const types = ["Lab", "Quiz", "Checklist"];
const levels = ["Beginner", "Intermediate", "Advanced"];
const states = ["Listed", "Held", "Archived"];
const dialog = $("dialog");
const form = $("form");
const fields = form.elements;
let packs = [], blocks = [], account = "", network = "", mine = false, showBlocks = false, busy = false, deployment, rpcUrl;

types.forEach((type, i) => {
  $("#filter").add(new Option(type, i));
  fields.kind.add(new Option(type, i));
});
levels.forEach((level, i) => fields.level.add(new Option(level, i)));

const owns = pack => pack.owner.toLowerCase() === account.toLowerCase();
const connected = () => account && network === "0x539";
const price = pack => formatEther(pack.priceWei) + " ETH";

function message(text, error = false) {
  const box = dialog.open ? $("#feedback") : $("#notice");
  box.textContent = text;
  box.classList.toggle("error", error);
}

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function card(pack) {
  const button = element("button", "", "card");
  button.innerHTML = artwork(Number(pack.id) - 1);
  const body = element("span", "", "body");
  const meta = element("span", "", "meta");
  meta.append(element("span", types[pack.kind]), levels[pack.difficulty],
    element("span", "#" + pack.id.padStart(3, "0")));
  const foot = element("span", "", "foot");
  foot.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
  foot.prepend(pack.status === "0" ? price(pack) : states[pack.status]);
  if (!mine && owns(pack)) foot.lastChild.replaceWith(element("span", "Your listing"));
  body.append(meta, element("span", pack.name, "name"), element("span", pack.summary, "summary"), foot);
  button.append(body);
  button.onclick = () => showPack(pack);
  return button;
}

function render() {
  const wrong = account && !connected();
  $("#wallet").hidden = !account;
  $("#account").textContent = account;
  $("#network").textContent = wrong ? "Wrong network. Select Ganache (1337)" : "Ganache (1337)";
  $("#network").classList.toggle("error", !!wrong);
  $("#connect").textContent = wrong ? "Switch network" : "Connect wallet";
  $("#connect").hidden = !!connected();
  $("#create").hidden = !connected();
  $("#mine").setAttribute("aria-pressed", mine && !showBlocks);
  $("#catalog").setAttribute("aria-pressed", !mine && !showBlocks);
  $("#blocks").setAttribute("aria-pressed", showBlocks);
  $("h1").textContent = showBlocks ? "Blockchain blocks" : mine ? "My packs" : "Training packs";
  $("#blockPanel").hidden = !showBlocks;
  $(".tools").hidden = showBlocks;
  $("#grid").hidden = showBlocks;
  $("#empty").hidden = showBlocks || packs.length > 0;
  $("#create").hidden = showBlocks || !connected();
  if (showBlocks) {
    $("#intro").textContent = "Recent Ganache blocks and their confirmed transactions.";
    $("#blockEmpty").hidden = blocks.length > 0;
    $("#blockList").replaceChildren(...blocks.map(blockRow));
    return;
  }
  $("#intro").textContent = mine ? "Your listed, held and archived packs. Purchased packs stay off sale until you list them."
    : "Explore cybersecurity labs, quizzes and checklists. Prices use test ETH.";
  $("#intro").textContent = mine ? "Your listed, held and archived packs. Purchased packs stay off sale until you list them."
    : "Explore cybersecurity labs, quizzes and checklists. Prices use test ETH.";
  const query = $("#search").value.toLowerCase().trim();
  const kind = $("#filter").value;
  const shown = packs.filter(p => (mine ? owns(p) : p.status === "0") &&
    (!kind || kind === p.kind) && (p.name + " " + p.summary).toLowerCase().includes(query));
  $("#grid").replaceChildren(...shown.map(card));
  $("#count").textContent = shown.length + (shown.length === 1 ? " pack" : " packs");
  $("#empty").hidden = shown.length > 0;
  $("#empty").textContent = query || kind ? "No matches. Try another search or type."
    : mine ? "You don’t own any packs yet. Create one or buy one from the catalog." : "No packs are for sale.";
}

function blockRow(block) {
  const section = element("article", "", "block-row");
  const button = element("button", "", "block-summary");
  button.append(element("strong", "Block " + block.number),
    element("span", new Date(block.timestamp * 1000).toLocaleString()),
    element("span", block.transactions.length + (block.transactions.length === 1 ? " transaction" : " transactions")),
    element("code", block.hash));
  const details = element("div", "", "block-details");
  details.hidden = true;
  button.onclick = () => { details.hidden = !details.hidden; };
  const blockInfo = element("dl", "", "block-info");
  addField(blockInfo, "Block hash", block.hash);
  addField(blockInfo, "Parent block hash", block.parentHash);
  addField(blockInfo, "Timestamp", new Date(block.timestamp * 1000).toLocaleString());
  details.append(blockInfo);
  for (const tx of block.transactions) {
    const item = element("div", "", "block-tx");
    const txInfo = element("dl", "", "block-info");
    item.append(element("h3", "Transaction"), txInfo);
    addField(txInfo, "Transaction hash", tx.hash);
    addField(txInfo, "Status", tx.status);
    addField(txInfo, "Nonce", String(tx.nonce));
    addField(txInfo, "From", tx.from);
    addField(txInfo, "To", tx.to || "Contract creation");
    addField(txInfo, "Input function selector", tx.input);
    addField(txInfo, "Transferred value", formatEther(tx.valueWei) + " ETH · " + tx.valueWei + " wei");
    addField(txInfo, "Gas limit", tx.gasLimit + " units");
    addField(txInfo, "Gas used", tx.gasUsed + " units");
    addField(txInfo, "Gas price", formatEther(tx.gasPriceWei) + " ETH per gas · " + tx.gasPriceWei + " wei per gas");
    addField(txInfo, "Transaction fee", formatEther(tx.feeWei) + " ETH · " + tx.feeWei + " wei");
    details.append(item);
  }
  section.append(button, details);
  return section;
}

function addField(list, label, value) {
  list.append(element("dt", label), element("dd", value));
}

async function loadBlocks() {
  const response = await fetch("/blocks");
  if (!response.ok) throw Error("Could not load Ganache blocks.");
  blocks = await response.json();
  render();
}

async function load() {
  const response = await fetch("/packs");
  if (!response.ok) throw Error("Market unavailable. Check Ganache and refresh.");
  packs = await response.json();
  render();
}

function view(personal) {
  mine = personal;
  showBlocks = false;
  $("#filter").value = $("#search").value = "";
  render();
}

async function viewBlocks() {
  showBlocks = true;
  render();
  try { await loadBlocks(); }
  catch (error) { message(error.message, true); }
}

async function refresh() {
  try {
    message("");
    await load();
  } catch (error) {
    $("#empty").hidden = true;
    message(error.message, true);
  }
}

async function syncWallet() {
  const [accounts, chain] = await Promise.all([
    wallet.request({ method: "eth_accounts" }), wallet.request({ method: "eth_chainId" })
  ]);
  account = accounts[0] || "";
  network = chain;
  if (!account) mine = false;
  render();
}

async function connect() {
  if (!wallet) return message("Install or enable MetaMask in this browser, then reload.", true);
  try {
    if (!account) await wallet.request({ method: "eth_requestAccounts" });
    await syncWallet();
    if (account && !connected()) {
      try {
        await wallet.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x539" }] });
      } catch (error) {
        if (error.code !== 4902) throw error;
        await wallet.request({ method: "wallet_addEthereumChain", params: [{
          chainId: "0x539", chainName: "RangeShelf", rpcUrls: [rpcUrl],
          nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 }
        }] });
      }
      await syncWallet();
    }
    message(connected() ? "" : "Select Ganache 1337 in MetaMask.", !connected());
    if (connected() && dialog.open) dialog.close();
  } catch (error) {
    message(error.code === 4001 ? "Wallet request cancelled." : "Check MetaMask and select the local network on chain 1337.", true);
  }
}

function openPanel(title) {
  $("#title").textContent = title;
  $("#detail").replaceChildren();
  $("#feedback").textContent = "";
  form.hidden = true;
  if (!dialog.open) dialog.showModal();
}

function showPack(pack) {
  openPanel(pack.name);
  const data = element("dl", "");
  for (const [label, value] of [
    ["Pack ID", "#" + pack.id], ["Type", types[pack.kind]], ["Difficulty", levels[pack.difficulty]],
    ["Status", states[pack.status]], ["Owner", pack.owner],
    [pack.status === "0" ? "Price" : "Last price", price(pack)]
  ]) {
    const dd = element("dd", value);
    if (label === "Owner") dd.replaceChildren(element("code", value));
    data.append(element("dt", label), dd);
  }
  const actions = element("div", "", "actions");
  function action(label, handler, style = "") {
    const button = element("button", label, style);
    button.onclick = handler;
    actions.append(button);
  }
  $("#detail").append(element("p", pack.summary), data, actions);
  if (pack.status === "2") return;
  if (!connected()) action(account ? "Switch network" : "Connect wallet", connect, "primary");
  else if (owns(pack)) {
    action(pack.status === "1" ? "List for sale" : "Change price", () => edit(pack, true), "primary");
    action("Edit details", () => edit(pack));
    action("Deactivate", () => {
      actions.replaceChildren();
      actions.append(element("p", "Permanently remove this pack from sale? Its record will remain in My packs."));
      action("Deactivate permanently", () => transact("deactivatePack", [pack.id], "Pack deactivated"), "error");
      action("Cancel", () => showPack(pack));
    });
  } else if (pack.status === "0") {
    action("Buy for " + price(pack), () => transact("buyPack", [pack.id, { value: BigInt(pack.priceWei) }],
      "Purchase confirmed. You now own " + pack.name + "."), "primary");
    actions.append(element("small", "The seller receives the listed price. Gas is charged separately."));
  }
}

function edit(pack, pricing = false) {
  openPanel(!pack ? "New pack" : !pricing ? "Edit details" : pack.status === "1" ? "List for sale" : "Change price");
  form.hidden = false;
  $("#metadata").hidden = $("#metadata").disabled = pricing;
  $("#priceLabel").hidden = fields.price.disabled = !!pack && !pricing;
  fields.packName.value = pack?.name || "";
  fields.kind.value = pack?.kind || "0";
  fields.level.value = pack?.difficulty || "0";
  fields.summary.value = pack?.summary || "";
  fields.price.value = pack ? formatEther(pack.priceWei) : "";
  $("#submit").textContent = !pack ? "Create listing" : pricing ? "List at this price" : "Save details";
  form.onsubmit = event => {
    event.preventDefault();
    const name = fields.packName.value.trim(), summary = fields.summary.value.trim();
    const size = text => new TextEncoder().encode(text).length;
    if (!pricing && (!name || !summary || size(name) > 80 || size(summary) > 320)) {
      return message("Enter a name (up to 80 bytes) and summary (up to 320 bytes).", true);
    }
    const args = [name, fields.kind.value, fields.level.value, summary];
    if (pack && !pricing) return transact("updatePack", [pack.id, ...args], "Details updated");
    const amount = fields.price.value.trim();
    if (!/^\d{1,40}(\.\d{1,18})?$/.test(amount) || parseEther(amount) <= 0n) {
      return message("Enter a positive ETH price with up to 18 decimal places.", true);
    }
    const value = parseEther(amount);
    if (pricing) transact("changePrice", [pack.id, value], "Listed at " + formatEther(value) + " ETH");
    else transact("createPack", [...args, value], "Pack listed");
  };
}

function showReceipt(receipt) {
  const details = element("details", "");
  details.append(element("summary", "Transaction in block " + receipt.blockNumber));
  const rows = element("dl", "");
  function row(label, value) {
    rows.append(element("dt", label), element("dd", value));
  }
  const sale = receipt.logs.find(log => log.eventName === "Purchased");
  if (sale) {
    const { id, seller, buyer, priceWei } = sale.args;
    row("Pack #" + id, "Sold for " + formatEther(priceWei) + " ETH");
    row("Seller", seller);
    row("Buyer", buyer);
  }
  row("Gas fee", formatEther(receipt.fee) + " ETH");
  row("Hash", receipt.hash);
  details.append(rows);
  $("#notice").append(details);
}

async function transact(method, args, success) {
  if (busy || !connected()) return;
  busy = true;
  dialog.querySelectorAll("button").forEach(b => b.disabled = true);
  try {
    message("Confirm in MetaMask…");
    const provider = new BrowserProvider(wallet);
    const signer = await provider.getSigner(account);
    if ((await provider.getNetwork()).chainId !== 1337n || await provider.getCode(deployment.address) === "0x") {
      return message("Check the network and RPC address in MetaMask.", true);
    }
    const market = new Contract(deployment.address, deployment.abi, signer);
    const tx = await market[method](...args);
    message("Waiting for confirmation…");
    const receipt = await tx.wait();
    dialog.close();
    if (method === "buyPack" || method === "createPack") view(true);
    message(success);
    showReceipt(receipt);
    try { await load(); } catch { message(success + ". Refresh to load the updated catalog.", true); }
  } catch (error) {
    message(error.code === "ACTION_REJECTED" ? "Transaction cancelled." :
      error.code === "INSUFFICIENT_FUNDS" ? "Fund this account with test ETH first." :
      error.reason || "Transaction could not be confirmed. Refresh and check your balance and the listing.", true);
  } finally {
    busy = false;
    dialog.querySelectorAll("button").forEach(b => b.disabled = false);
  }
}

$("#connect").onclick = connect;
$("#mine").onclick = async () => { if (!account) await connect(); if (account) view(true); };
$("#catalog").onclick = () => view(false);
$("#blocks").onclick = viewBlocks;
$("#search").oninput = $("#filter").onchange = render;
$("#refresh").onclick = refresh;
$("#create").onclick = () => edit();
$("#close").onclick = () => dialog.close();
dialog.oncancel = event => { if (busy) event.preventDefault(); };

try {
  ({ rpcUrl } = await (await fetch("/config.json")).json());
  deployment = await (await fetch("/market.json")).json();
  await refresh();
} catch {
  $("#empty").textContent = "Deployment unavailable. Check the server and reload.";
}
window.removeEventListener("eip6963:announceProvider", selectMetaMask);
if (wallet) {
  const changed = async () => {
    if (!busy) dialog.close();
    await syncWallet();
    if (!busy) await refresh();
  };
  wallet.on("accountsChanged", changed);
  wallet.on("chainChanged", changed);
  await syncWallet().catch(() => message("Unlock MetaMask to connect.", true));
}
