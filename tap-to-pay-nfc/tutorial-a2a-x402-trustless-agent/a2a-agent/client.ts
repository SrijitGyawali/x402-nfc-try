// client.ts
import { A2AClient } from "@a2a-js/sdk/client";
import {
  Message,
  SendMessageSuccessResponse,
  Task,
  TextPart,
} from "@a2a-js/sdk";
import { v4 as uuidv4 } from "uuid";
const client = await A2AClient.fromCardUrl(
  "http://localhost:4000/.well-known/agent-card.json"
);

const response = await client.sendMessage({
  message: {
    messageId: uuidv4(),
    role: "user",
    parts: [{ kind: "text", text: "Do something." }],
    kind: "message",
  },
});

if ("error" in response) {
  console.error("Error:", response.error.message);
} else {
  const result = (response as SendMessageSuccessResponse).result;

  // Check if the agent's response is a Task or a direct Message.
  if (result.kind === "task") {
    const task = result as Task;
    console.log(
      `Task [${task.id}] completed with status: ${task.status.state}`
    );

    if (task.artifacts && task.artifacts.length > 0) {
      console.log(`Artifact found: ${task.artifacts[0].name}`);
      console.log(`Content: ${(task.artifacts[0].parts[0] as TextPart).text}`);
    }
  } else {
    const message = result as Message;
    console.log(
      "Received direct message:",
      (message.parts[0] as TextPart).text
    );
  }
}
