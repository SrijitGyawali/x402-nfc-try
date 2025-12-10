#!/bin/bash

# NFC Payment System - Demo Script
# This script helps automate the demo flow

set -e

echo "🎬 NFC Payment System - Demo Script"
echo "===================================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if services are running
check_backend() {
    echo -e "${BLUE}Checking backend...${NC}"
    if curl -s http://localhost:4022/health > /dev/null; then
        echo -e "${GREEN}✅ Backend is running${NC}"
        return 0
    else
        echo -e "${RED}❌ Backend is not running${NC}"
        echo "Start backend with: cd nfc-payment-processor && npm run dev"
        return 1
    fi
}

check_frontend() {
    echo -e "${BLUE}Checking frontend...${NC}"
    if curl -s http://localhost:5173 > /dev/null; then
        echo -e "${GREEN}✅ Frontend is running${NC}"
        return 0
    else
        echo -e "${RED}❌ Frontend is not running${NC}"
        echo "Start frontend with: cd nfc-frontend && npm run dev"
        return 1
    fi
}

# Generate QR code via API
generate_qr() {
    echo -e "${BLUE}Generating QR code...${NC}"
    
    AGENT_ADDRESS="${1:-0x4c74ebd72921d537159ed2053f46c12a7d8e5923}"
    AMOUNT="${2:-1000000}"
    TOKEN_ID="${3:-0.0.429274}"
    CHAIN_ID="${4:-296}"
    
    RESPONSE=$(curl -s -X POST http://localhost:4022/api/qr/generate \
        -H "Content-Type: application/json" \
        -d "{
            \"agentAddress\": \"$AGENT_ADDRESS\",
            \"amount\": \"$AMOUNT\",
            \"tokenId\": \"$TOKEN_ID\",
            \"chainId\": $CHAIN_ID
        }")
    
    if echo "$RESPONSE" | grep -q "success"; then
        echo -e "${GREEN}✅ QR code generated successfully${NC}"
        echo "$RESPONSE" | jq -r '.data' > /tmp/qr-data.json
        echo "QR data saved to /tmp/qr-data.json"
        echo ""
        echo "QR Code Data:"
        cat /tmp/qr-data.json | jq
        return 0
    else
        echo -e "${RED}❌ Failed to generate QR code${NC}"
        echo "$RESPONSE"
        return 1
    fi
}

# Check transaction status
check_transaction() {
    local TX_ID="$1"
    if [ -z "$TX_ID" ]; then
        echo -e "${RED}❌ Transaction ID required${NC}"
        return 1
    fi
    
    echo -e "${BLUE}Checking transaction: $TX_ID${NC}"
    
    # Extract account and timestamp from transaction ID
    ACCOUNT=$(echo "$TX_ID" | cut -d'@' -f1)
    TIMESTAMP=$(echo "$TX_ID" | cut -d'@' -f2)
    
    # Query Mirror Node
    RESPONSE=$(curl -s "https://testnet.mirrornode.hedera.com/api/v1/transactions/$TX_ID")
    
    if echo "$RESPONSE" | grep -q "transactions"; then
        echo -e "${GREEN}✅ Transaction found${NC}"
        echo "$RESPONSE" | jq '.transactions[0] | {transaction_id, result, transfers}'
        return 0
    else
        echo -e "${YELLOW}⏳ Transaction not found yet (may still be processing)${NC}"
        return 1
    fi
}

# Verify reputation update
check_reputation() {
    local AGENT_ADDRESS="$1"
    if [ -z "$AGENT_ADDRESS" ]; then
        echo -e "${RED}❌ Agent address required${NC}"
        return 1
    fi
    
    echo -e "${BLUE}Checking reputation for agent: $AGENT_ADDRESS${NC}"
    echo -e "${YELLOW}Note: This requires querying the ReputationRegistry contract${NC}"
    echo "Use the ERC-8004 SDK to query reputation:"
    echo "  const reputation = await reputationClient.getReputation(agentId);"
}

# Main menu
show_menu() {
    echo ""
    echo -e "${BLUE}Demo Options:${NC}"
    echo "1. Check services status"
    echo "2. Generate QR code (default values)"
    echo "3. Generate QR code (custom values)"
    echo "4. Check transaction status"
    echo "5. Check agent reputation"
    echo "6. Full demo flow"
    echo "0. Exit"
    echo ""
    read -p "Select option: " choice
    
    case $choice in
        1)
            check_backend
            check_frontend
            ;;
        2)
            generate_qr
            ;;
        3)
            read -p "Agent Address: " agent
            read -p "Amount: " amount
            read -p "Token ID: " token
            read -p "Chain ID: " chain
            generate_qr "$agent" "$amount" "$token" "$chain"
            ;;
        4)
            read -p "Transaction ID: " tx_id
            check_transaction "$tx_id"
            ;;
        5)
            read -p "Agent Address: " agent
            check_reputation "$agent"
            ;;
        6)
            echo -e "${GREEN}Running full demo flow...${NC}"
            check_backend && check_frontend && generate_qr
            echo ""
            echo -e "${YELLOW}Next steps:${NC}"
            echo "1. Open frontend: http://localhost:5173"
            echo "2. Connect wallet"
            echo "3. Scan QR code (use /tmp/qr-data.json)"
            echo "4. Confirm payment"
            ;;
        0)
            echo "Exiting..."
            exit 0
            ;;
        *)
            echo -e "${RED}Invalid option${NC}"
            ;;
    esac
}

# Check if jq is installed
if ! command -v jq &> /dev/null; then
    echo -e "${YELLOW}Warning: jq is not installed. Some features may not work.${NC}"
    echo "Install with: sudo apt-get install jq (or brew install jq)"
fi

# Main loop
while true; do
    show_menu
done



