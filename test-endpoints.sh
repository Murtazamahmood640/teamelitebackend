#!/bin/bash

echo "🧪 Testing EventSphere API endpoints..."
echo ""

# Test base endpoint
echo "Testing base endpoint..."
curl -s http://localhost:3000/ | jq .

echo ""
echo "Testing calendar health endpoint..."
curl -s http://localhost:3000/api/calendar/health | jq .

echo ""
echo "Testing calendar info endpoint..."
curl -s http://localhost:3000/api/calendar/info | jq .

echo ""
echo "✅ Basic endpoint tests completed."