import { listBoards } from "./trello.js";

async function main() {
  try {
    const boards = await listBoards();

    console.log("Successfully connected to Trello!");
    console.log(JSON.stringify(boards, null, 2));

  } catch (error) {
    console.error("Trello connection failed:", error);
  }
}

main();
