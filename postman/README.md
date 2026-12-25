# Papr API Postman collection

Requests for the Papr REST API ([withpapr.com/docs/api](https://withpapr.com/docs/api)), API version `2026-12-01`.

Folders, in run order:

1. Setup: check your key and the wallet, reset the test wallet.
2. Quote: price a send before you create it.
3. Send, track, cancel: create a send (JSON with a sample document, or multipart with your own file), retrieve it, see its timeline, update it, advance a test send, cancel one, and trigger a failure with PIN code `000001`.
4. Contacts: create, search, update, send to and delete a contact.
5. Webhooks and events: list endpoints, send a test event, see and retry deliveries, list and resend events, and an example of the payload Papr posts to your endpoint.

## Use it

1. In Postman, **Import** `papr-api.postman_collection.json` and `papr-test.postman_environment.json`.
2. Sign in at [withpapr.com](https://withpapr.com). An owner creates an API key under Developers, mode Test.
3. Select the **Papr test mode** environment and paste the `papr_test_...` key into `apiKey` (Current value).
4. Run the folders in order, or run the collection.

Test mode never prints, delivers or charges. The test wallet starts at ₹10,000 and a test send is delivered in about a minute. Switch to a `papr_live_...` key only when you want real sends charged to your wallet.

Webhook endpoints are added by an owner in the Papr app under Developers. The webhook folder works once one exists.

`build.js` regenerates the collection: `node postman/build.js postman`.
