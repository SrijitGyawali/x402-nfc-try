// Simple demo script to exercise verify and record endpoints
// Usage: node scripts/demo.mjs http://localhost:4022 0.0.123-1234567890-123456789

const backend = process.argv[2] || "http://localhost:4022";
const txId = process.argv[3];

if (!txId) {
  console.error("Usage: node scripts/demo.mjs <backend_url> <transaction_id>");
  process.exit(1);
}

async function run() {
  console.log(`Backend: ${backend}`);
  console.log(`Transaction ID: ${txId}`);

  // Verify
  const verifyRes = await fetch(`${backend}/api/verify/${encodeURIComponent(txId)}`);
  const verifyJson = await verifyRes.json();
  console.log("Verify Response:", verifyJson);
  if (!verifyRes.ok || verifyJson.status !== "SUCCESS") {
    console.error("Transaction not SUCCESS on Mirror Node. Exiting.");
    process.exit(2);
  }

  // Record
  const recordRes = await fetch(`${backend}/api/payment/record`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transactionId: txId }),
  });
  const recordJson = await recordRes.json();
  console.log("Record Response:", recordJson);
  if (!recordRes.ok || !recordJson.success) {
    console.error("Failed to record payment.");
    process.exit(3);
  }

  console.log("Demo complete.");
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});




