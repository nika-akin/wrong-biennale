#!/bin/sh
# Fetches the published models used here, at the exact versions, into external/ (about 1.5 GB).
set -e; cd "$(dirname "$0")"; mkdir -p external; cd external
get() { [ -d "$2" ] || git clone -q "$1" "$2"; git -C "$2" checkout -q "$3"; }
get https://github.com/isl-org/ZoeDepth.git ZoeDepth d87f17b2f5fdcb174cf4fb115491f4a6c60de152
get https://github.com/isl-org/MiDaS.git MiDaS 454597711a62eabcbf7d1e89f3fb9f569051ac9b
get https://github.com/forresti/SqueezeNet.git SqueezeNet 51147dc0681638c28aad593b9e923f3500117125
[ -f ZoeD_M12_N.pt ] || curl -L -o ZoeD_M12_N.pt https://github.com/isl-org/ZoeDepth/releases/download/v1.0/ZoeD_M12_N.pt
echo "c97f94c4d53c5b788af46c5da0462262aebb37ea116fd70014bcbba93146c33b  ZoeD_M12_N.pt" | sha256sum -c
