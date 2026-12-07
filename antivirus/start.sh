#!/bin/sh
set -eu
freshclam --config-file=/etc/clamav/freshclam.conf --quiet
freshclam --config-file=/etc/clamav/freshclam.conf --daemon --quiet &
updates=$!
trap 'kill "$updates" 2>/dev/null || true' EXIT INT TERM
clamd --config-file=/etc/clamav/clamd.conf

