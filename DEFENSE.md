# RangeShelf | Six-minute defense

Follow one pack from creation to sale to retirement. Point to the same ID each time. Use two disposable MetaMask accounts called Seller and Buyer.

## Before class

1. Follow the [startup and MetaMask instructions](README.md#run-on-a-linux-vm). If the local preview is already running, open [RangeShelf](http://127.0.0.1:3000) and [the deployment](http://127.0.0.1:3000/health). The address there is the **contract** address. The count includes held and archived records.
2. Select Ganache in MetaMask. Use RPC `http://127.0.0.1:8545`, chain ID `1337`, currency `ETH`. Disable competing wallet extensions in the demo profile if they intercept the connection.
3. Fund each account once using its public address. For the native preview, run `node fund.js 0xYOUR_PUBLIC_ADDRESS` from the project directory. For Docker, use `docker compose exec web node fund.js 0xYOUR_PUBLIC_ADDRESS`. Each call sends 2 test ETH. Never display wallet secrets.
4. Rehearse switching accounts. The address in the header must change. If it stays the same, check the site's connected accounts in MetaMask. Disconnect the site in MetaMask before the presentation so the first screen is the guest view.
5. Keep the app, the health page, [the Solidity contract](contracts/TrainingPackMarket.sol) and a terminal open. Run `npm test` locally or `docker compose exec web npm test` under Docker. Keep the results visible. The tests use a separate chain.

## Live script

### 0:00–0:45 | Establish what runs where

“RangeShelf trades ownership of fictional cybersecurity training packs. Ganache runs a local Ethereum blockchain. Truffle deploys my Solidity contract. The Node server reads the catalog for guests. MetaMask signs changes.”

Show the contract address on the health page. In the catalog, search for **Inbox**, open the pack and point to its ID, name, type, difficulty, summary, price and owner. Guests can read the list and details. They cannot create, edit or purchase. Close the dialog and clear the search.

### 0:45–1:45 | Create one identifiable record

Choose **Connect wallet**, approve Seller, and point to the full wallet address and chain 1337. Click **New pack**. Use these values so the class can follow the changes.

| Field | Value |
| --- | --- |
| Name | Shift review |
| Type | Lab |
| Difficulty | Beginner |
| Public summary | Review five fictional sign-ins and identify activity outside working hours. |
| Price | 0.01 |

Click **Create listing** and approve in MetaMask. Open it under **My packs**. Note its ID and compare Owner with the header address. Say “The contract assigns the ID and uses the signer as the owner. Creating a listing costs gas, with no sale payment.”

### 1:45–2:45 | Prove two different updates

1. Choose **Edit details**, change the difficulty to Intermediate, save and approve. Reopen the same ID.
2. Show the original **0.01 ETH**. Choose **Change price**, enter **0.025**, click **List at this price** and approve.
3. Reload the page, select **My packs** again and reopen the same ID. Show Intermediate and **0.025 ETH**. This demonstrates the additional feature and persistence.
4. Record Seller's ETH balance **after** the last approval. Earlier transactions charged Seller gas. From here until the balance comparison, only Buyer should transact.

### 2:45–4:15 | Prove payment and ownership separately

Switch to Buyer in MetaMask. Point to the changed header address. In **Catalog**, open the same pack. Show that Buyer sees **Buy for 0.025 ETH** and has no owner controls. In MetaMask, distinguish the amount from the estimated network fee before approving.

After confirmation, **expand Transaction in block … before refreshing or switching accounts**. Point to the pack ID, 0.025 ETH, both addresses, gas fee and transaction hash. The sale data comes from the contract's Purchased event. The fee comes from the mined transaction receipt.

Open the pack in **My packs**. Compare Owner with Buyer. Held means the new owner has not offered it for resale. Switch to Seller and show that the same ID has left My packs. Compare balances at full precision.

> Seller gained 0.025 ETH, or 25,000,000,000,000,000 wei. Buyer paid 0.025 ETH plus gas. The contract reverts the entire sale if payment fails.

If MetaMask rounds the balance, use the final Truffle test to show the exact seller balance assertion. A normal wallet activity list may omit the contract's internal payment.

### 4:15–5:00 | Demonstrate deletion

Return to Buyer and open the held pack. Choose **List for sale**, set a price and approve. Show the ID in Catalog. Reopen it and choose **Deactivate**, then **Deactivate permanently**. Approve. Show that Catalog no longer lists it and My packs retains the archived ID with no edit or buy controls.

“Deactivation is my delete operation. The contract permanently closes the record. Earlier transactions remain in the chain history.”

### 5:00–6:00 | Show enforcement in code

Open [TrainingPackMarket.sol](contracts/TrainingPackMarket.sol). Point to the following names, then show [the four tests](test/market.js) and their output.

| Teacher asks | Show and explain |
| --- | --- |
| How are all records accessible? | `Pack[]` holds the collection. ID 1 occupies index 0. `getAllPacks` returns the collection and the browser filters by owner. |
| Could someone bypass the UI? | `onlyOwner` checks `msg.sender` and archive status. The tests attempt edits from another account. Connecting reveals an address. Signing authorizes each transaction. |
| Can the buyer still pay 0.01? | `changePrice` updates `priceWei`. In `buyPack`, `msg.value` must match exactly. The last test rejects the old price before buying at the new one. |
| What prevents two sales? | The first purchase changes the owner and sets Held before payment. Further purchases require a new listing. The payment lock blocks nested purchases. |
| What is public? | Metadata, addresses, prices and transactions are public to chain readers. Exercises, files and solutions stay outside the chain. |

## Final rubric check

- [ ] General pass/fail. Show a working web client, Ganache and at least one confirmed write to the deployed contract.
- [ ] Client, 2 points. Show guest restrictions, MetaMask signing, active address, list, detail, create, update, deactivate and My packs for both accounts.
- [ ] Object data, 2 points. Show ID, name, extra fields, owner relationship, collection and stored price.
- [ ] Transfer, 1 point. Contrast creation with a paid purchase. Show separate gas, seller gain and changed ownership.
- [ ] Additional feature, 1 point. Show 0.01 becoming 0.025, the persisted price, rejection of the old value and purchase at the new one.

If time is short, preserve the price change, two-account sale, expanded receipt and archive demonstration. These are easiest to miss if you spend too long introducing the stack.
