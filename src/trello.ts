
import "dotenv/config";

const API_KEY = process.env.TRELLO_API_KEY!;
const TOKEN = process.env.TRELLO_TOKEN!;

const BASE_URL = "https://api.trello.com/1";

async function trelloRequest(
  endpoint: string,
  options: RequestInit = {}
) {
  const separator = endpoint.includes("?") ? "&" : "?";

  const url =
    `${BASE_URL}${endpoint}${separator}` +
    `key=${API_KEY}&token=${TOKEN}`;

  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(
      `Trello API error: ${response.status}`
    );
  }

  return response.json();
}

export async function listBoards() {
  return trelloRequest("/members/me/boards");
}

export async function getBoardCards(boardId: string) {
  return trelloRequest(`/boards/${boardId}/cards`);
}

export async function getCardDetails(cardId: string) {
  return trelloRequest(
    `/cards/${encodeURIComponent(cardId)}?fields=id,name,desc,due,dueComplete,idList,url`
  );
}

export async function updateCard(
  cardId: string,
  updates: {
    name?: string;
    description?: string;
    listId?: string;
  }
) {
  const params: Record<string, string> = {};

  if (updates.name !== undefined) {
    params.name = updates.name;
  }

  if (updates.description !== undefined) {
    params.desc = updates.description;
  }

  if (updates.listId !== undefined) {
    params.idList = updates.listId;
  }

  return trelloRequest(
    `/cards/${encodeURIComponent(cardId)}`,
    "PUT",
    params
  );
}

export async function createCard(
  listId: string,
  name: string,
  description: string
) {
  return trelloRequest("/cards", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      idList: listId,
      name,
      desc: description
    })
  });
}