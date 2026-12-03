import "dotenv/config";

const API_KEY = process.env.TRELLO_API_KEY;
const TOKEN = process.env.TRELLO_TOKEN;

if (!API_KEY || !TOKEN) {
  throw new Error("Missing Trello credentials in .env");
}

const BASE_URL = "https://api.trello.com/1";

async function trelloRequest(
  endpoint: string,
  method = "GET",
  params: Record<string, string> = {}
): Promise<any> {
  const url = new URL(`${BASE_URL}${endpoint}`);

  url.searchParams.set("key", API_KEY!);
  url.searchParams.set("token", TOKEN!);

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, { method });
  const result = await response.text();

  if (!response.ok) {
    throw new Error(
      `Trello error ${response.status}: ${result}`
    );
  }

  return result ? JSON.parse(result) : null;
}

const BOARD_NAME = "NovaTech Product Launch — Q1 2027";

const listNames = [
  "To Do",
  "In Progress",
  "Review",
  "Done"
];

const sampleCards = [
  {
    list: "To Do",
    name: "Conduct competitor analysis",
    desc: "Research the top five competitors. Compare pricing, positioning, features and marketing strategies.",
    due: "2026-11-28T17:00:00.000Z"
  },
  {
    list: "To Do",
    name: "Define target customer personas",
    desc: "Create three customer personas based on industry, company size, pain points and buying behaviour.",
    due: "2026-12-08T17:00:00.000Z"
  },
  {
    list: "To Do",
    name: "Finalize product launch budget",
    desc: "Define the Q1 launch budget for paid advertising, content production and events.",
    due: "2026-12-12T17:00:00.000Z"
  },
  {
    list: "In Progress",
    name: "Build product landing page",
    desc: "Create the landing page with product benefits, pricing, testimonials and a registration form.",
    due: "2026-12-05T17:00:00.000Z"
  },
  {
    list: "In Progress",
    name: "Prepare email marketing sequence",
    desc: "Develop a five-email sequence for product launch announcements and lead nurturing.",
    due: "2026-12-10T17:00:00.000Z"
  },
  {
    list: "In Progress",
    name: "Launch LinkedIn campaign",
    desc: "Prepare organic posts and sponsored campaign assets for the product launch.",
    due: "2026-12-15T17:00:00.000Z"
  },
  {
    list: "Review",
    name: "Approve brand messaging",
    desc: "Review the product positioning, value proposition and messaging before publication.",
    due: "2026-12-03T17:00:00.000Z"
  },
  {
    list: "Review",
    name: "Review product demo video",
    desc: "Check the final video for product accuracy, branding and call-to-action.",
    due: "2026-12-07T17:00:00.000Z"
  },
  {
    list: "Done",
    name: "Complete project kickoff",
    desc: "Kickoff meeting completed. Objectives, scope and responsibilities agreed.",
    due: "2026-11-20T17:00:00.000Z",
    dueComplete: true
  },
  {
    list: "Done",
    name: "Approve marketing brief",
    desc: "Marketing brief approved by the project manager.",
    due: "2026-11-25T17:00:00.000Z",
    dueComplete: true
  },
  {
    list: "Done",
    name: "Define campaign KPIs",
    desc: "Defined website traffic, conversion rate, lead generation and engagement targets.",
    due: "2026-11-27T17:00:00.000Z",
    dueComplete: true
  },
  {
    list: "Done",
    name: "Approve product pricing",
    desc: "Final product pricing reviewed and approved by management.",
    due: "2026-11-29T17:00:00.000Z",
    dueComplete: true
  }
];

async function main() {
  console.log("Starting NovaTech demo setup...");

  // 1. Find or create the board
  const boards = await trelloRequest(
    "/members/me/boards",
    "GET",
    { fields: "id,name" }
  );

  let board = boards.find(
    (item: any) => item.name === BOARD_NAME
  );

  if (!board) {
    board = await trelloRequest("/boards", "POST", {
      name: BOARD_NAME,
      desc: "Demo project board for the Trello-Dust integration.",
      defaultLists: "false",
      prefs_permissionLevel: "private"
    });

    console.log("Board created:", board.name);
  } else {
    console.log("Using existing board:", board.name);
  }

  // 2. Find or create the four lists
  const existingLists = await trelloRequest(
    `/boards/${board.id}/lists`,
    "GET",
    { filter: "open", fields: "id,name" }
  );

  const listIds: Record<string, string> = {};

  for (const name of listNames) {
    let list = existingLists.find(
      (item: any) => item.name === name
    );

    if (!list) {
      list = await trelloRequest(
        `/boards/${board.id}/lists`,
        "POST",
        { name }
      );

      console.log("List created:", name);
    } else {
      console.log("List already exists:", name);
    }

    listIds[name] = list.id;
  }

  // 3. Retrieve existing cards
  const existingCards = await trelloRequest(
    `/boards/${board.id}/cards`,
    "GET",
    { fields: "id,name" }
  );

  // 4. Create sample cards without duplicating them
  for (const card of sampleCards) {
    const alreadyExists = existingCards.some(
      (item: any) => item.name === card.name
    );

    if (alreadyExists) {
      console.log("Card already exists:", card.name);
      continue;
    }

    const targetListId = listIds[card.list];

    if (!targetListId) {
      throw new Error(`Missing list ID for list name: ${card.list}`);
    }

    const params: Record<string, string> = {
      idList: targetListId,
      name: card.name,
      desc: card.desc,
      due: card.due,
      dueComplete: String(card.dueComplete ?? false)
    };

    await trelloRequest("/cards", "POST", params);

    console.log("Card created:", card.name);
  }

  console.log("\nDemo setup completed!");
  console.log("Board URL:", board.url);
}

main().catch((error) => {
  console.error("Demo setup failed:", error.message);
  process.exitCode = 1;
});