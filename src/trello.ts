import "dotenv/config";

const API_KEY = process.env.TRELLO_API_KEY!;
const TOKEN = process.env.TRELLO_TOKEN!;

const BASE_URL = "https://api.trello.com/1";

const CARD_SUMMARY_FIELDS = [
  "id",
  "name",
  "idList",
  "due",
  "dueComplete",
  "labels",
  "idMembers",
  "dateLastActivity",
].join(",");

interface TrelloList {
  id: string;
  name: string;
  closed?: boolean;
}

interface TrelloRawCard {
  id: string;
  name: string;
  idList: string;
  due: string | null;
  dueComplete: boolean;
  labels?: Array<{ id: string; name: string; color: string | null }>;
  idMembers?: string[];
  dateLastActivity: string;
}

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

export async function getBoardLists(boardId: string): Promise<TrelloList[]> {
  return trelloRequest(
    `/boards/${encodeURIComponent(boardId)}/lists`,
    {},
    { fields: "id,name,closed", filter: "open" }
  );
}

export async function getBoardCards(boardId: string) {
  const [rawCards, lists] = await Promise.all([
    trelloRequest(
      `/boards/${encodeURIComponent(boardId)}/cards`,
      {},
      { fields: CARD_SUMMARY_FIELDS }
    ) as Promise<TrelloRawCard[]>,
    getBoardLists(boardId).catch(() => [] as TrelloList[]),
  ]);

  const listNameById = new Map(lists.map((list) => [list.id, list.name]));

  return rawCards.map((card) => ({
    id: card.id,
    name: card.name,
    idList: card.idList,
    listName: listNameById.get(card.idList) ?? null,
    due: card.due,
    dueComplete: Boolean(card.dueComplete),
    labels: card.labels ?? [],
    idMembers: card.idMembers ?? [],
    dateLastActivity: card.dateLastActivity,
  }));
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
      desc: description,
    }
  );
}