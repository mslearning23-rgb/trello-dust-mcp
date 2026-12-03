import { McpServer } from
  "@modelcontextprotocol/sdk/server/mcp.js";

import { z } from "zod";

import {
  listBoards,
  getBoardCards,
  createCard,
  getCardDetails,
  updateCard
} from "./trello.js";

export function registerTools(server: McpServer) {

  // TOOL 1: List Trello boards
  server.tool(
    "list_boards",
    "List all Trello boards accessible to the user.",
    {},
    async () => {
      const boards = await listBoards();

      return {
        content: [{
          type: "text",
          text: JSON.stringify(boards, null, 2)
        }]
      };
    }
  );

  // TOOL 2: Get cards from a board
  server.tool(
    "get_board_cards",
    "Retrieve all cards from a specific Trello board.",
    {
      boardId: z.string()
    },
    async ({ boardId }) => {
      const cards = await getBoardCards(boardId);

      return {
        content: [{
          type: "text",
          text: JSON.stringify(cards, null, 2)
        }]
      };
    }
  );

  // TOOL 3: Create a Trello card
  server.tool(
    "create_card",
    "Create a new card in a Trello list.",
    {
      listId: z.string(),
      name: z.string(),
      description: z.string()
    },
    async ({ listId, name, description }) => {
      const card = await createCard(
        listId,
        name,
        description
      );

      return {
        content: [{
          type: "text",
          text: JSON.stringify(card, null, 2)
        }]
      };
    }
  );

  // TOOL 4: Get individual card details
  server.tool(
    "get_card_details",
    "Retrieve details of a specific Trello card.",
    {
      cardId: z.string()
    },
    async ({ cardId }) => {
      const card = await getCardDetails(cardId);

      return {
        content: [{
          type: "text",
          text: JSON.stringify(card, null, 2)
        }]
      };
    }
  );

  // TOOL 5: Update a Trello card
  server.tool(
    "update_card",
    "Update a Trello card name, description or list.",
    {
      cardId: z.string(),
      name: z.string().optional(),
      description: z.string().optional(),
      listId: z.string().optional()
    },
    async ({ cardId, name, description, listId }) => {
      const updates: {
        name?: string;
        description?: string;
        listId?: string;
      } = {};

      if (name !== undefined) {
        updates.name = name;
      }

      if (description !== undefined) {
        updates.description = description;
      }

      if (listId !== undefined) {
        updates.listId = listId;
      }

      const card = await updateCard(cardId, updates);

      return {
        content: [{
          type: "text",
          text: JSON.stringify(card, null, 2)
        }]
      };
    }
  );

}