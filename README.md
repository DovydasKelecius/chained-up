# RangeShelf

A local Ethereum marketplace for fictional cybersecurity training packs. A purchase transfers the pack record and its editing rights to one buyer. It pays the seller in simulated ETH. This project demonstrates ownership and payment. It does not host exercises, sell access to files or protect hidden content.

## Run on a Linux VM

Use a recent Docker Engine with Docker Compose v2 or newer supporting `up --wait` and `--wait-timeout`. The user running the script needs Docker access. The first build needs internet access to Docker Hub and npm. From the cloned directory run

```sh
./start.sh
```

Open [RangeShelf](http://127.0.0.1:3000). The [health endpoint](http://127.0.0.1:3000/health) returns the deployed address and record count. Expect six records on first boot. The script waits for both services. The web service runs Truffle on first boot and reuses the saved deployment on later starts.

### Connect from another device on the school VPN

Find the VM's VPN interface address with `ip -brief address` or `hostname -I`, and use that VPN-only address below as `VPN_IP`.

Set `RANGESHELF_BIND_IP` to that address in the shell that launches RangeShelf, then recreate the published ports:

```sh
export RANGESHELF_BIND_IP=VPN_IP
docker compose up --build -d --force-recreate --wait
```

Set `PUBLIC_RPC_URL` to the public IP and OpenNebula's externally forwarded port that maps to VM port 8545. For example, when the public RPC port is 8545:

```sh
export PUBLIC_RPC_URL=http://193.219.91.103:8545
docker compose up -d --force-recreate --wait
```

The app reads this URL from `/config.json` when it asks MetaMask to add RangeShelf. If MetaMask already saved `RangeShelf` with `127.0.0.1:8545`, edit that network's RPC URL or remove and add it again. The browser's network must be able to reach the configured RPC URL.

Open `http://VPN_IP:3000`. Use the configured `PUBLIC_RPC_URL` for MetaMask, chain ID `1337`, currency `ETH`. Allow TCP ports through the VM and OpenNebula firewalls only from the intended client networks.

When done, restore loopback-only ports with `unset RANGESHELF_BIND_IP; docker compose up -d --force-recreate --wait`.

For SSH access instead, keep the following command running **on the computer with the browser**. Replace `student@vm` with the SSH destination.

```sh
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:3000:127.0.0.1:3000 -L 127.0.0.1:8545:127.0.0.1:8545 student@vm
```

Use the same localhost URLs through the tunnel. Keep both ports on loopback. Ganache has predictable, unlocked simulator accounts. Anyone with RPC access could spend their test balances or manipulate the demonstration. Use a dedicated demo browser profile and only local test ETH.

## Set up MetaMask

1. Install the MetaMask extension in the presenting browser. Use two new disposable accounts named Seller and Buyer. Keep secrets inside the wallet. The project needs only their public addresses.
2. Add or select a custom network named RangeShelf. Enter RPC URL `http://127.0.0.1:8545`, chain ID `1337`, currency `ETH`. If 1337 already exists, confirm its RPC URL.
3. Copy the public address of each account. In the VM project directory run this command once per account, replacing the example argument. Each receives 2 test ETH from Ganache.

   ```sh
   docker compose exec web node fund.js 0xYOUR_PUBLIC_ADDRESS
   ```

4. Connect from the catalog. Approve access in the extension and select the Seller account. Verify the full address above the page title. When switching, make sure the new account is connected to this site. Use **Switch network** if prompted.

## Defense walkthrough

Use the [six-minute presentation guide](DEFENSE.md) for a rehearsal script, grading checklist and questions to practice.

| Step | Action | What to point out |
| --- | --- | --- |
| 1 | Browse as a guest. Search for Inbox and open it. | Six initial listings. Details include ID, description, type, difficulty, owner, status and price. Guests have read access. |
| 2 | Clear search, connect Seller and create a lab named Shift review at 0.01 ETH. | Approve the transaction. My packs shows the new ID. Creation costs gas only. |
| 3 | Edit the summary, then use Change price to set 0.025 ETH. Reload and reopen the same ID. | The owner signed two writes. The revised price survives a reload. Record the seller balance now. |
| 4 | Select Buyer in MetaMask, verify the address and find Shift review in Catalog. | Buyer sees Buy instead of edit controls. The exact amount is 0.025 ETH plus separate gas. |
| 5 | Buy and expand **Transaction in block …** before switching accounts. Open the same ID in My packs. | Show the sale price, seller, buyer, separate gas fee and transaction hash. Buyer owns the Held pack. Check Seller's balance before making more transactions. |
| 6 | Switch back to Buyer. Choose List for sale and set a price. Then deactivate and confirm. | The archived ID remains under My packs. It disappears from Catalog and cannot be purchased or edited. |
| 7 | Run the tests below. | Demonstrate that bypassing the interface cannot override ownership or pay the old price. |

## How it works

The **Blocks** tab reads the latest 20 blocks directly from Ganache. Select a block to see its parent hash, transactions, sender and recipient addresses, ETH value, and nonce. A block records confirmed transactions. Merely connecting a wallet does not add a transaction to the chain.

```mermaid
flowchart LR
  Browser[HTML and JavaScript] -->|GET /packs and /market.json| Node[Node server]
  Node -->|read| RPC[Ganache RPC]
  Browser -->|request signature| Wallet[MetaMask]
  Wallet -->|signed transaction| RPC
  Truffle -->|deploy and seed| RPC
  Truffle -->|address and ABI| Node
  RPC --> Market[TrainingPackMarket]
```

- A wallet manages accounts. Each account has a public address. MetaMask shows a transaction for approval and signs it with the selected account's private key. Connecting shares the selected address. The contract checks the signer through `msg.sender` on every protected write.
- Ganache simulates an Ethereum chain. JSON-RPC is the interface for reading state and submitting transactions. The chain ID identifies the network. The contract address locates this deployment. The ABI describes how JavaScript encodes calls and decodes results.
- [The migration](migrations/1_deploy.js) deploys and seeds the market, then writes the ABI and address into `build/market.json`. [The server](server.js) reads the contract for guests. [The browser](public/app.js) uses ethers and MetaMask to write. It filters the same collection by owner for My packs.
- [The contract](contracts/TrainingPackMarket.sol) stores an array of structs. ID 1 uses slot 0. Appending and retaining archived records keeps IDs stable. Events log each change. Archiving changes the status. Past transactions remain in chain history.
- Only a purchase is payable. The transaction value must match the listing price in wei. One ETH equals 10¹⁸ wei. Gas pays for processing. The seller receives the full listing amount. Other writes have zero sale value and still use gas.
- The purchase checks the ID, status, caller and price, then changes the owner and marks the pack Held before calling the seller. A payment lock prevents nested purchases. If payment fails, the transaction reverts, including the owner change. A buyer must explicitly set a price to relist.

## Checks and operations

```sh
docker compose exec web npm test
docker compose logs --tail 40
docker compose down
```

[The four Truffle tests](test/market.js) use an isolated in-memory chain. They check stable IDs, edits, archive rules, owner restrictions, validation, invalid purchases, price changes, seller balance and the new owner's control. Stop with `docker compose down` and start again with `./start.sh`. The ledger and deployment stay in two named volumes.

To **delete all local chain history, balances and deployment data for this Compose project** and seed a fresh market, run

```sh
docker compose down -v
./start.sh
```

Fund the demo wallets again after a reset. If MetaMask remembers a previous nonce, clear activity and nonce data for the disposable test account on this network or use fresh demo accounts.

## Course checklist

Checked items were demonstrated on native Node with Ganache. The automated browser run used an injected test provider backed by Ganache accounts. The actual extension and VM gates remain open.

| Group | Evidence |
| --- | --- |
| General, pass/fail | [x] Browser UI, [x] Ganache blockchain, [x] Truffle deployment and contract writes |
| Client, 2 | [x] Guest restrictions and wallet requests, [x] create, read list and detail, edit and deactivate, [x] address display, [x] My packs follows ownership |
| Object data, 2 | [x] ID, name, type, difficulty and summary, [x] owner address, [x] enumerable array, [x] price in wei |
| Transfer, 1 | [x] Only purchase requires value, [x] seller payment and ownership change, [x] invalid purchase reverts |
| Additional feature, 1 | [x] Owner sets a new price, [x] old value rejected, [x] browser purchase at the updated price |
| Defense | [x] Architecture, setup, explanation, demo and troubleshooting, [ ] student rehearsal |
| Environment | [ ] Run ./start.sh on a clean Linux Docker host, [ ] approve both accounts' transactions in real MetaMask |

## Troubleshooting and limits

- A native Node preview is also possible with Node 22.16.0 and npm. Run `npm ci --ignore-scripts`, then `npm run chain` in one terminal. In a second terminal run `npm run deploy` followed by `npm start`. Fund each public address with `node fund.js 0xYOUR_PUBLIC_ADDRESS` from a third terminal. Stop both servers with Ctrl+C before using Docker. Native Ganache defaults to memory, so redeploy after restarting it. Set `CHAIN_DB=build/local-chain` in the chain process environment for persistence and reuse the existing deployment on restart.
- If startup fails, check `docker info`, `docker compose version`, port conflicts and the service logs. If a VM is remote, check both SSH forwards.
- If the account is unavailable, unlock MetaMask and check site permissions. If a purchase fails, refresh the catalog and check the current price, status and test ETH balance including gas. A rejected request leaves the form open.
- The simulator and Truffle are legacy course tools. A missing native µWS binary may produce a warning followed by a working JavaScript fallback. Use only this local demo environment.
- Metadata is public. Use short fictional text only, up to 80 UTF-8 bytes for names and 320 for summaries. Reads fetch the whole small collection. Use Refresh after another browser changes a listing.
- Startup reuses saved bytecode. After changing Solidity or the seed data, use a separate fresh Compose project or the documented destructive reset if the old demo is disposable. Keep the two volumes together.
