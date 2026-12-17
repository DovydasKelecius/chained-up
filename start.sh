#!/bin/sh
set -eu
cd "$(dirname "$0")"
fail() { echo "RangeShelf: $*" >&2; exit 1; }
command -v docker >/dev/null || fail "Install Docker Engine and Compose."
docker compose version >/dev/null 2>&1 || fail "Install the Docker Compose plugin."
docker info >/dev/null 2>&1 || fail "Start Docker and check your Docker permissions."
docker compose up --build -d --wait --wait-timeout 150 || {
  docker compose logs --tail 25
  fail "Startup failed. Check the logs above and ports 3000 and 8545."
}
cat <<'HELP'
RangeShelf ready at http://127.0.0.1:3000
Remote VM? Forward ports 3000 and 8545 over SSH as shown in README.md.
MetaMask > Add network manually > RangeShelf
RPC http://127.0.0.1:8545   Chain ID 1337   Symbol ETH
Use two disposable MetaMask accounts. For each public address, run
  docker compose exec web node fund.js 0xYOUR_ADDRESS
Only local test ETH. Never enter wallet secrets in the app or terminal.
HELP
if [ -n "${RANGESHELF_BIND_IP:-}" ]; then
  echo "VPN access: http://${RANGESHELF_BIND_IP}:3000"
  echo "MetaMask RPC: http://${RANGESHELF_BIND_IP}:8545"
fi
