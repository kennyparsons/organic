#!/bin/bash

echo "Starting Organic API..."
(cd api && npm run dev -- --port 8787 2>&1 | tee -a ../api.log) &
API_PID=$!

echo "Starting Organic Web..."
(cd web && npm run dev -- --port 5173 2>&1 | tee -a ../web.log) &
WEB_PID=$!

echo "Servers running in background."
echo "API PID: $API_PID (Logs: api.log)"
echo "Web PID: $WEB_PID (Logs: web.log)"

# We don't wait here so it returns to the agent
# The agent will kill them later if needed