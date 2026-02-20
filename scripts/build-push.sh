#!/usr/bin/env bash
set -euo pipefail

IMAGE="jardathedev/vehicle-service-book"

echo "→ Build: ${IMAGE}:latest"
docker build -t "${IMAGE}:latest" .

echo "→ Push: ${IMAGE}:latest"
docker push "${IMAGE}:latest"

echo "✓ Hotovo."
