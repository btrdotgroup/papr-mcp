// Builds the Papr Postman collection (v2.1) for the live 2026-12-01 API. Usage: node postman/build.js postman
const fs = require("fs");

function minimalPdf() {
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    null,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  const text = "BT /F1 18 Tf 72 760 Td (Papr test document) Tj ET";
  objs[3] = `<< /Length ${text.length} >>\nstream\n${text}\nendstream`;
  let out = "%PDF-1.4\n";
  const offsets = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((n) => { out += `${String(n).padStart(10, "0")} 00000 n \n`; });
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1").toString("base64");
}

const PDF_B64 = minimalPdf();
const json = (o) => ({ mode: "raw", raw: JSON.stringify(o, null, 2), options: { raw: { language: "json" } } });
const url = (path, query) => {
  const raw = `{{baseUrl}}${path}` + (query ? "?" + query.map((q) => `${q.key}=${q.value}`).join("&") : "");
  const u = { raw, host: ["{{baseUrl}}"], path: path.replace(/^\//, "").split("/") };
  if (query) u.query = query;
  return u;
};
const test = (lines) => [{ listen: "test", script: { type: "text/javascript", exec: lines } }];
const req = (name, method, path, { body, query, headers = [], description, tests, auth } = {}) => {
  const r = { name, request: { method, header: headers, url: url(path, query) } };
  if (body) r.request.body = body;
  if (description) r.request.description = description;
  if (auth) r.request.auth = auth;
  if (tests) r.event = test(tests);
  return r;
};
const jsonHeader = { key: "Content-Type", value: "application/json" };
const idem = { key: "Idempotency-Key", value: "{{$guid}}", description: "Reuse the same key when you retry, so a send is never created twice." };
const saveSendNeedsFile = [
  "pm.test('send created (choose a file in the Body tab first)', () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));",
  "const s = pm.response.json();",
  "if (s.id) pm.collectionVariables.set('sendId', s.id);",
];
const saveSend = [
  "pm.test('send created', () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));",
  "const s = pm.response.json();",
  "if (s.id) pm.collectionVariables.set('sendId', s.id);",
  "pm.test('test mode', () => pm.expect(s.livemode).to.eql(false));",
];
const ok200 = ["pm.test('200 OK', () => pm.response.to.have.status(200));"];

const recipient = {
  name: "Priya Sharma",
  phone: "9876543210",
  house_number: "Office 402",
  floor: "4",
  building: "Prestige Tech Park",
  area: "Marathahalli Outer Ring Road",
  landmark: "Opposite the Kadubeesanahalli bus stop",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560103",
};

const collection = {
  info: {
    name: "Papr API",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    description: [
      "We print and deliver your documents anywhere in India in 30 minutes. This collection covers the Papr API (withpapr.com), so your own software can send a document on paper with one API call.",
      "",
      "Setup:",
      "1. Sign in at https://withpapr.com. An owner creates an API key under Developers. Pick mode Test.",
      "2. Set the collection variable `apiKey` to the `papr_test_...` key (use the Current value column so it stays on your machine).",
      "3. Run the requests in order. Test mode never prints, delivers or charges. The test wallet starts at ₹10,000 and a test send is delivered in about a minute.",
      "",
      "Switch to a `papr_live_...` key only when you want real sends charged to your wallet.",
      "",
      "API version 2026-12-01. Reference: https://withpapr.com/docs/api. Support: hello@withpapr.com.",
    ].join("\n"),
  },
  auth: { type: "bearer", bearer: [{ key: "token", value: "{{apiKey}}", type: "string" }] },
  variable: [
    { key: "baseUrl", value: "https://api.withpapr.com/v1" },
    { key: "apiKey", value: "papr_test_replace_me" },
    { key: "sendId", value: "" },
    { key: "contactId", value: "" },
    { key: "webhookEndpointId", value: "" },
    { key: "webhookDeliveryId", value: "" },
    { key: "eventId", value: "" },
    { key: "webhookUrl", value: "https://example.com/papr-webhook" },
    { key: "testPdfBase64", value: PDF_B64 },
  ],
  item: [
    {
      name: "1. Setup",
      description: "Check the key works and see the wallet. With a test key you see the test wallet.",
      item: [
        req("Get balance", "GET", "/balance", {
          description: "Returns `balance_paise`, `credit_limit_paise` and `available_paise`, in whole paise (100 paise = ₹1, so 861800 is ₹8,618). Sends fail with `402 insufficient_funds` when the available amount is lower than the price.",
          tests: [...ok200, "pm.test('has available_paise', () => pm.expect(pm.response.json()).to.have.property('available_paise'));"],
        }),
        req("Reset the test wallet", "POST", "/test/balance/reset", {
          description: "Test keys only. Sets the test wallet back to ₹10,000.",
          tests: ok200,
        }),
      ],
    },
    {
      name: "2. Quote",
      item: [
        req("Price a send", "POST", "/quote", {
          headers: [jsonHeader],
          body: json({ page_count: 1, color_mode: "bw", copies: 1, pincode: "560103" }),
          description: "Price before you send, in whole paise (100 paise = ₹1, so 4400 is ₹44), GST included. `express` says whether the address is in an express PIN code. `held_until` is set when a send made now falls outside your delivery hours.",
          tests: [...ok200, "pm.test('has amount_paise', () => pm.expect(pm.response.json()).to.have.property('amount_paise'));"],
        }),
      ],
    },
    {
      name: "3. Send, track, cancel",
      item: [
        req("Create a send (JSON, base64 document)", "POST", "/sends", {
          headers: [jsonHeader, idem],
          body: { mode: "raw", raw: JSON.stringify({ file_base64: "{{testPdfBase64}}", file_name: "test-document.pdf", color_mode: "bw", copies: 1, reference: "POSTMAN-001", recipient }, null, 2).replace('"{{testPdfBase64}}"', '"{{testPdfBase64}}"'), options: { raw: { language: "json" } } },
          description: "Charges the wallet. Papr prints the document and delivers it. The recipient needs a 10 digit mobile and a structured address. `testPdfBase64` holds a one-page sample document. Saves the send id to `sendId`.",
          tests: saveSend,
        }),
        req("Create a send (multipart, your file)", "POST", "/sends", {
          headers: [idem],
          body: {
            mode: "formdata",
            formdata: [
              { key: "file", type: "file", src: [], description: "Pick a PDF file, up to 200 pages and 50 MB." },
              { key: "color_mode", value: "bw", type: "text" },
              { key: "copies", value: "1", type: "text" },
              { key: "reference", value: "POSTMAN-002", type: "text" },
              { key: "recipient", value: JSON.stringify(recipient), type: "text", description: "JSON-encoded recipient." },
            ],
          },
          description: "The same as above with the document uploaded as a file. Choose the file in the Body tab before you send.",
          tests: saveSendNeedsFile,
        }),
        req("Retrieve a send", "GET", "/sends/{{sendId}}", {
          description: "Status, tracking link (`tracking.tracking_url`, a Papr page you can share), any delivery problem and the delivery record.",
          tests: ok200,
        }),
        req("Send timeline", "GET", "/sends/{{sendId}}/timeline", { description: "Every status change for the send.", tests: ok200 }),
        req("List sends", "GET", "/sends", {
          query: [{ key: "limit", value: "10" }, { key: "status", value: "queued,printing,out_for_delivery", disabled: true }],
          description: "Newest first. Filter with `status` and search with `q` (recipient, city, reference). Cursor pagination with `starting_after` and `ending_before`.",
          tests: ok200,
        }),
        req("Update a send", "PATCH", "/sends/{{sendId}}", {
          headers: [jsonHeader],
          body: json({ note: "Hand to reception", recipient: { landmark: "Next to the main gate" } }),
          description: "While the send is open you can change the phone, floor, landmark or note. Until printing starts you can also change the address.",
          tests: ok200,
        }),
        req("Advance a test send", "POST", "/test/sends/{{sendId}}/advance", {
          headers: [jsonHeader],
          body: json({ status: "delivered" }),
          description: "Test keys only. Moves a test send to `printing`, `out_for_delivery`, `delivered` or `failed` right away and fires the same webhooks a real send would.",
          tests: ok200,
        }),
        req("Create a send to cancel", "POST", "/sends", {
          headers: [jsonHeader, idem],
          body: { mode: "raw", raw: JSON.stringify({ file_base64: "{{testPdfBase64}}", file_name: "cancel-me.pdf", reference: "POSTMAN-CANCEL", recipient }, null, 2), options: { raw: { language: "json" } } },
          description: "A fresh send for the cancel example. Run Cancel within about 10 seconds, before the test send starts printing.",
          tests: saveSend,
        }),
        req("Cancel a send", "POST", "/sends/{{sendId}}/cancel", {
          headers: [idem],
          description: "Works until the document is printed. The full amount returns to the wallet. Returns `409` once printing has started.",
          tests: ["pm.test('cancelled', () => pm.expect(pm.response.json().status).to.eql('cancelled'));"],
        }),
        req("Create a failing test send (PIN 000001)", "POST", "/sends", {
          headers: [jsonHeader, idem],
          body: { mode: "raw", raw: JSON.stringify({ file_base64: "{{testPdfBase64}}", file_name: "fails.pdf", reference: "POSTMAN-FAIL", recipient: { ...recipient, pincode: "000001" } }, null, 2), options: { raw: { language: "json" } } },
          description: "Test mode only. PIN code 000001 makes the send fail at 30 seconds with a full refund and a `send.failed` event. PIN code 000002 makes it late (`send.late`).",
          tests: saveSend,
        }),
      ],
    },
    {
      name: "4. Contacts",
      item: [
        req("Create a contact", "POST", "/contacts", {
          headers: [jsonHeader, idem],
          body: json({ name: "Ravi Kumar", company: "Acme Ltd", phone: "9876543211", house_number: "Office 12", floor: "2", building: "Brigade Towers", area: "MG Road", city: "Bengaluru", state: "Karnataka", pincode: "560001" }),
          tests: ["pm.test('created', () => pm.expect(pm.response.code).to.be.oneOf([200, 201]));", "pm.collectionVariables.set('contactId', pm.response.json().id);"],
        }),
        req("List contacts", "GET", "/contacts", { query: [{ key: "q", value: "Ravi" }], tests: ok200 }),
        req("Retrieve a contact", "GET", "/contacts/{{contactId}}", { tests: ok200 }),
        req("Update a contact", "PATCH", "/contacts/{{contactId}}", { headers: [jsonHeader], body: json({ floor: "3" }), tests: ok200 }),
        req("Send to a contact", "POST", "/sends", {
          headers: [jsonHeader, idem],
          body: { mode: "raw", raw: JSON.stringify({ file_base64: "{{testPdfBase64}}", file_name: "to-contact.pdf", contact_id: "{{contactId}}", reference: "POSTMAN-CONTACT" }, null, 2), options: { raw: { language: "json" } } },
          tests: saveSend,
        }),
        req("Delete a contact", "DELETE", "/contacts/{{contactId}}", { description: "Removes the contact. Past sends keep their recipient.", tests: ok200 }),
      ],
    },
    {
      name: "5. Webhooks and events",
      description: [
        "An owner adds webhook endpoints in the Papr app under Developers, picks the events and the mode, and copies the signing secret. Creating endpoints through the API returns `403 owner_required`.",
        "",
        "Papr POSTs each event as JSON. Answer with any 2xx within 10 seconds. Failed deliveries retry for about 3 days. Dedupe on the `webhook-id` header. Signatures follow the Standard Webhooks spec (https://www.standardwebhooks.com).",
      ].join("\n"),
      item: [
        req("List webhook endpoints", "GET", "/webhook_endpoints", {
          tests: [...ok200, "const d = pm.response.json().data || []; if (d[0]) pm.collectionVariables.set('webhookEndpointId', d[0].id);"],
        }),
        req("Send a test event", "POST", "/webhook_endpoints/{{webhookEndpointId}}/test", { description: "Sends a `webhook_endpoint.test` event to the endpoint.", tests: ok200 }),
        req("List deliveries for an endpoint", "GET", "/webhook_endpoints/{{webhookEndpointId}}/deliveries", {
          tests: [...ok200, "const d = pm.response.json().data || []; if (d[0]) pm.collectionVariables.set('webhookDeliveryId', d[0].id);"],
        }),
        req("Retry a delivery", "POST", "/webhook_deliveries/{{webhookDeliveryId}}/retry", { tests: ok200 }),
        req("List events", "GET", "/events", {
          query: [{ key: "type", value: "send.*" }, { key: "limit", value: "10" }],
          description: "Everything that happened in the last 30 days. Filter by `type` and `related_object`.",
          tests: [...ok200, "const d = pm.response.json().data || []; if (d[0]) pm.collectionVariables.set('eventId', d[0].id);"],
        }),
        req("Resend an event", "POST", "/events/{{eventId}}/resend", { description: "Delivers the event again to every matching endpoint, or to one with `webhook_endpoint_id`.", tests: ok200 }),
        {
          name: "Example: what Papr sends to your endpoint",
          request: {
            method: "POST",
            auth: { type: "noauth" },
            header: [
              jsonHeader,
              { key: "webhook-id", value: "msg_01jf8x3m2k9q4w7e5r6t8y0u1i" },
              { key: "webhook-timestamp", value: "1765528450" },
              { key: "webhook-signature", value: "v1,K5oZfzN95Z9UVu1EsfQmfVNQhnkZ2pj9o9NDN/H/pI4=" },
            ],
            url: { raw: "{{webhookUrl}}", host: ["{{webhookUrl}}"] },
            body: json({
              id: "evt_example",
              object: "event",
              type: "send.delivered",
              api_version: "2026-12-01",
              created_at: "2026-12-12T08:58:02.000Z",
              livemode: false,
              data: { object: { id: "PP-7K3Q9M", object: "send", status: "delivered" } },
              request: null,
            }),
            description: [
              "Not a Papr API call. This shows the shape of a `send.delivered` delivery so you can point it at your own handler (`webhookUrl`) while you build. The signature here is a sample and will not verify.",
              "",
              "To verify a real delivery: base64-decode the secret after `whsec_`, compute HMAC-SHA256 of `{webhook-id}.{webhook-timestamp}.{raw body}`, base64-encode it, and compare with each `v1,` value in `webhook-signature`. Reject timestamps more than 5 minutes old.",
              "",
              "Events: send.created, send.printing, send.out_for_delivery, send.delivered, send.cancelled, send.failed, send.late, send.issue_opened, send.issue_resolved, send.surcharge_applied, send.disputed, send.updated, contact.created, contact.updated, contact.deleted, balance.low, topup.succeeded.",
            ].join("\n"),
          },
        },
      ],
    },
  ],
};

const env = {
  name: "Papr test mode",
  values: [
    { key: "baseUrl", value: "https://api.withpapr.com/v1", enabled: true },
    { key: "apiKey", value: "", type: "secret", enabled: true },
  ],
};

const outDir = process.argv[2];
fs.writeFileSync(`${outDir}/papr-api.postman_collection.json`, JSON.stringify(collection, null, 2) + "\n");
fs.writeFileSync(`${outDir}/papr-test.postman_environment.json`, JSON.stringify(env, null, 2) + "\n");
console.log("ok", PDF_B64.length);
