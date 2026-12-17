// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/// @notice One transferable record per pack. All metadata is public.
contract TrainingPackMarket {
    enum Status { Listed, Held, Archived }
    enum Kind { Lab, Quiz, Checklist }
    enum Difficulty { Beginner, Intermediate, Advanced }

    struct Pack {
        uint256 id;
        string name;
        Kind kind;
        Difficulty difficulty;
        string summary;
        address owner;
        uint256 priceWei;
        Status status;
    }

    // IDs start at one. Archived records keep their slot forever.
    Pack[] private packs;
    bool private paying;

    event Created(uint256 indexed id, address indexed owner, uint256 priceWei);
    event Updated(uint256 indexed id);
    event PriceChanged(uint256 indexed id, uint256 oldPrice, uint256 newPrice);
    event Deactivated(uint256 indexed id);
    event Purchased(uint256 indexed id, address indexed seller, address indexed buyer, uint256 priceWei);

    function find(uint256 id) private view returns (Pack storage) {
        require(id > 0 && id <= packs.length, "Unknown pack");
        return packs[id - 1];
    }

    modifier onlyOwner(uint256 id) {
        Pack storage pack = find(id);
        require(pack.owner == msg.sender, "Owner only");
        require(pack.status != Status.Archived, "Archived");
        _;
    }

    function validate(string calldata name, string calldata summary) private pure {
        require(bytes(name).length > 0 && bytes(name).length <= 80, "Invalid name");
        require(bytes(summary).length > 0 && bytes(summary).length <= 320, "Invalid summary");
    }

    /// @notice Create a listing owned by the signer. Prices are in wei.
    function createPack(string calldata name, Kind kind, Difficulty difficulty,
                        string calldata summary, uint256 priceWei) external {
        validate(name, summary);
        require(priceWei > 0, "Invalid price");
        uint256 id = packs.length + 1;
        packs.push(Pack(id, name, kind, difficulty, summary, msg.sender, priceWei, Status.Listed));
        emit Created(id, msg.sender, priceWei);
    }

    /// @notice Owner only. Correct metadata without changing the sale terms.
    function updatePack(uint256 id, string calldata name, Kind kind, Difficulty difficulty,
                        string calldata summary) external onlyOwner(id) {
        validate(name, summary);
        Pack storage pack = find(id);
        pack.name = name;
        pack.kind = kind;
        pack.difficulty = difficulty;
        pack.summary = summary;
        emit Updated(id);
    }

    /// @notice Owner only. Setting a price puts a held pack back on sale.
    function changePrice(uint256 id, uint256 priceWei) external onlyOwner(id) {
        require(priceWei > 0, "Invalid price");
        Pack storage pack = find(id);
        emit PriceChanged(id, pack.priceWei, priceWei);
        pack.priceWei = priceWei;
        pack.status = Status.Listed;
    }

    /// @notice Owner only. Permanently close this record while preserving history.
    function deactivatePack(uint256 id) external onlyOwner(id) {
        find(id).status = Status.Archived;
        emit Deactivated(id);
    }

    /// @notice Pay the exact price. A failed seller payment reverts the entire sale.
    function buyPack(uint256 id) external payable {
        require(!paying, "Payment in progress");
        Pack storage pack = find(id);
        address seller = pack.owner;
        require(pack.status == Status.Listed, "Not listed");
        require(msg.sender != seller, "Already owned");
        require(msg.value == pack.priceWei, "Price changed");

        pack.owner = msg.sender;
        pack.status = Status.Held;
        paying = true;
        (bool paid, ) = payable(seller).call{value: msg.value}("");
        require(paid, "Payment failed");
        paying = false;
        emit Purchased(id, seller, msg.sender, msg.value);
    }

    function getPack(uint256 id) external view returns (Pack memory) {
        return find(id);
    }

    /// @notice Small class catalog. The client filters this collection by owner.
    function getAllPacks() external view returns (Pack[] memory) {
        return packs;
    }
}
