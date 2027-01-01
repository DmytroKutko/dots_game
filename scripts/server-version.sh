#!/usr/bin/env bash
# Prints a fingerprint of everything that runs on the server, as committed. The variable SERVER_VERSION of the
# environment `production` holds the one that was deployed by hand, see docs/decisions/0012-publishing.md.
set -euo pipefail
cd "$(dirname "$0")/.."
git rev-parse HEAD:supabase/migrations HEAD:supabase/functions HEAD:packages/rules HEAD:packages/judge \
  HEAD:packages/settings HEAD:hosts/server HEAD:workspace.blood | sha256sum | cut -c1-16
