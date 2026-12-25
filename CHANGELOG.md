# Changelog

## 1.0.0 (2026-12-25)

- Remote MCP server at `https://withpapr.com/mcp` with OAuth 2.1 sign-in and dynamic client registration.
- 11 tools: `get_balance`, `get_quote`, `list_sends`, `get_send`, `create_send`, `cancel_send`, `list_contacts`, `get_contact`, `create_contact`, `update_contact`, `delete_contact`.
- Every tool has a title and read-only or destructive hints. `create_send` is marked destructive because it charges the wallet.
- Test data option at sign-in: nothing is printed, delivered or charged.
- `server.json` for the MCP registry, as `com.withpapr/papr`.
- Postman collection for the REST API.
