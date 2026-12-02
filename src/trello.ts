import "dotenv/config";

const API_KEY = process.env.TRELLO_API_KEY!;
const TOKEN = process.env.TRELLO_TOKEN!;

const BASE_URL = "https://api.trello.com/1";

async function trelloRequest(
  endpoint: string,
  options: RequestInit = {},
  queryParams?: Record<string, string>
) {
  const url = new URL(`${BASE_URL}${endpoint}`);
  url.searchParams.set("key", API_KEY);
  url.searchParams.set("token", TOKEN);

  if (queryParams) {
    for (const [k, v] of Object.entries(queryParams)) {
      url.searchParams.set(k, v);
    }
  }

  const response = await fetch(url.toString(), options);

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    throw new Error(
      `Trello API error: ${response.status}${bodyText ? ` - ${bodyText}` : ""}`
    );
  }

  return response.json();
}

export async function listBoards() {
  return trelloRequest("/members/me/boards");
}

export async function getBoardCards(boardId: string) {
  return trelloRequest(`/boards/${encodeURIComponent(boardId)}/cards`);
}

export async function getCardDetails(cardId: string) {
  return trelloRequest(
    `/cards/${encodeURIComponent(cardId)}`,
    {},
    { fields: "id,name,desc,due,dueComplete,idList,url" }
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
    { method: "PUT" },
    params
  );
}

export async function createCard(
  listId: string,
  name: string,
  description: string
) {
  return trelloRequest(
    "/cards",
    { method: "POST" },
    {
      idList: listId,
      name,
      desc: description
    }
  );
}