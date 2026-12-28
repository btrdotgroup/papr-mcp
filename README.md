# Papr MCP server

We print and deliver your documents anywhere in India in 30 minutes. Papr ([withpapr.com](https://withpapr.com)) is a product of Better (Jalan Technology Consulting Pvt Ltd).

This repository documents Papr's remote MCP server. Let your AI assistant send documents on paper for you: it can price, send, track and cancel sends and manage your address book.

Server URL: `https://withpapr.com/mcp` (Streamable HTTP, OAuth 2.1 with dynamic client registration).

There is nothing to install. The server is hosted by Papr. This repo holds the setup guide, the MCP registry entry (`server.json`) and a Postman collection for the REST API.

## What it does

You ask your assistant to send a document to someone. It checks the price, confirms with you, and creates the send. We print it, put it in an envelope with your company as the sender, and deliver it. You get a tracking link, so you can see when it was delivered.

Delivery time depends on the address: 30 minutes in express PIN codes, one business day in other covered areas. If we cannot deliver, you get a full refund. Covered cities are listed at [withpapr.com/coverage](https://withpapr.com/coverage).

You pay from your company's prepaid Papr wallet. Every send is charged to that wallet.

## Before you connect

1. Create a Papr account at [withpapr.com](https://withpapr.com).
2. To send for real, top up the wallet under Billing. To try it first, pick test data when you sign in (see Test mode below).

When you connect, you sign in to Papr in your browser and choose the permissions (read only or full access) and live or test data. You can disconnect at any time in the Papr app under Settings, Security.

## Connect

### Claude (claude.ai and Claude Desktop)

Pro and Max:

1. Open [claude.ai/customize/connectors](https://claude.ai/customize/connectors).
2. Click **+ Add**, then **Add custom connector**.
3. Name: `Papr`. URL: `https://withpapr.com/mcp`. Click **Continue**.
4. Leave the sign-in method on OAuth with automatic registration, then sign in to Papr when asked.

Team and Enterprise: an Owner adds it under Organization settings, Connectors, **Add**, **Custom**, **Web**, with the same URL. Members then click **Connect** at claude.ai/customize/connectors.

Free plans can add one custom connector.

### Claude Code

```sh
claude mcp add --transport http papr https://withpapr.com/mcp
```

Then run `/mcp` inside Claude Code, pick `papr` and sign in to Papr in the browser.

### Cursor

Add this to `~/.cursor/mcp.json` (all projects) or `.cursor/mcp.json` (one project):

```json
{
  "mcpServers": {
    "papr": {
      "url": "https://withpapr.com/mcp"
    }
  }
}
```

Cursor opens the Papr sign-in the first time it connects.

### VS Code (GitHub Copilot)

Run **MCP: Add Server** from the Command Palette, choose **HTTP**, and enter `https://withpapr.com/mcp`. Or add it to `.mcp.json` in your workspace:

```json
{
  "mcpServers": {
    "papr": {
      "type": "http",
      "url": "https://withpapr.com/mcp"
    }
  }
}
```

Choose **Authenticate** when VS Code offers it, and sign in to Papr.

### ChatGPT

Custom MCP servers are available on ChatGPT Business, Enterprise and Edu on the web. On Business, only workspace admins and owners can add them. On Enterprise and Edu, admins can also allow selected members.

1. Open **Plugins** in ChatGPT (chatgpt.com/plugins).
2. Select **+**, then **Add custom MCP server**.
3. Name: `Papr`. Under **Connection**, enter `https://withpapr.com/mcp`.
4. Authentication: **OAuth**.
5. Read the warning, select **I understand and want to continue**, then **Create as a plugin**.
6. Sign in to Papr when asked.

ChatGPT asks you to approve each write action, such as creating a send, before it runs. Menu names change often: if these differ, see OpenAI's help article "Connecting custom MCP servers in ChatGPT".

### Other clients and API keys

Any MCP client that supports Streamable HTTP and OAuth can connect to `https://withpapr.com/mcp`.

Clients that cannot sign in can send a Papr API key instead. An owner creates one in the Papr app under Developers.

```json
{
  "mcpServers": {
    "papr": {
      "type": "http",
      "url": "https://withpapr.com/mcp",
      "headers": { "Authorization": "Bearer papr_test_..." }
    }
  }
}
```

Use a `papr_test_` key while you try it, and keep keys out of committed files. Keys can be read only, and can carry a daily spend cap.

## Tools

| Tool | Reads or writes | What it does |
| --- | --- | --- |
| `get_balance` | Read | Wallet balance and how much can be spent now. |
| `get_quote` | Read | Price of a send before you create it, GST included, and whether the address is covered. |
| `list_sends` | Read | Recent sends, newest first. Filter by status or search recipient, city or reference. |
| `get_send` | Read | One send in full: recipient, status, tracking link, any delivery problem and the delivery record. |
| `list_contacts` | Read | Search the address book by name, company, city, PIN or phone. |
| `get_contact` | Read | One saved recipient with phone and full address. |
| `create_send` | Write, charges the wallet | Prints and delivers a document. Cannot be undone once printed, so the assistant should confirm the recipient, copies and price with you first. Takes the document as a public https link or base64, and an idempotency key so a retry never sends twice. |
| `cancel_send` | Write | Cancels a send that has not been printed yet. The full amount goes back to the wallet. |
| `create_contact` | Write | Saves a recipient to the address book. |
| `update_contact` | Write | Changes fields of a saved contact. |
| `delete_contact` | Write | Removes a contact. Past sends keep their recipient. |

Amounts: Papr counts money in whole paise (100 paise = ₹1). Every `*_paise` field in a tool result comes with `*_rupees` (a decimal number, e.g. 44) and `*_formatted` (e.g. ₹44.00) next to it, and the tool descriptions tell the assistant to quote the rupee fields. So `available_paise: 861800` also reads `available_rupees: 8618` and `available_formatted: "₹8,618.00"`.

Every tool carries a title and `readOnlyHint` or `destructiveHint` annotations, so clients can ask before a write. With read-only access, the write tools return an error saying so.

File format: PDF, up to 200 pages and 50 MB.

Papr is not a courier or postal service. The delivery record is not proof of legal service.

## Example prompts

1. "What's my Papr balance?"
2. "How much would it cost to send a 6-page black and white document to Pune 411001?"
3. "Send the document at https://example.com/offer-letter.pdf to Priya Sharma, Office 402, 4th floor, Prestige Tech Park, Marathahalli, Bengaluru 560103, mobile 9876543210. Tell me the price first."
4. "Send the signed agreement at this link to Rohan Mehta from my address book, 2 copies, reference PO-2291."
5. "Where is send PP-7K3Q9M? When will it be delivered?"
6. "List everything I sent this week that hasn't been delivered yet."
7. "Cancel the send to Kochi I just made, if it hasn't been printed."
8. "Add Neha Gupta, Orbit Logistics, Office 501, 5th floor, DLF Centre, Connaught Place, New Delhi 110001, mobile 9000000105, to my address book."

## Test mode

When you sign in, pick **Test data** ("Nothing is printed, delivered or charged"). Test mode has its own wallet that starts at ₹10,000, its own sends and its own contacts.

A test send moves on its own: printing after about 10 seconds, out for delivery at 30 seconds, delivered at 60 seconds. To try the unhappy paths, use PIN code `000001` (the send fails and is refunded) or `000002` (the send is reported late).

To switch to live data, disconnect and connect again, then pick **Live data**.

## Pricing

A 1 page send costs ₹44, including GST. No subscription and no monthly fee. You top up a prepaid wallet and each send is charged to it.

More pages, colour and extra copies cost more. `get_quote` shows the exact price before you send. In heavy rain, late at night or at peak demand, a delivery surcharge of up to ₹50 per send can apply. The cap is shown before you send, and any surcharge is shown on the send and in your statement. GST-registered businesses get a monthly tax invoice and can claim the GST.

## Privacy

Papr's privacy policy: [withpapr.com/privacy](https://withpapr.com/privacy).

The server only sees what a tool call sends it: the document, the recipient and the send options. It does not read your chat history or anything else in your assistant. Papr does not sell personal data and does not use recipient data for marketing. Documents are deleted 7 days after delivery unless you choose longer legal retention. Application data is stored in India.

## Support

Email [hello@withpapr.com](mailto:hello@withpapr.com). API reference: [withpapr.com/docs/api](https://withpapr.com/docs/api).

## Postman

`postman/papr-api.postman_collection.json` covers the REST API: test key setup, quote, send, track, cancel and webhooks. See [postman/README.md](postman/README.md).

## Licence

The contents of this repository are MIT licensed. Papr the service is governed by the [terms](https://withpapr.com/terms).
