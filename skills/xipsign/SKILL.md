---
name: xipsign
description: Send a PDF for signature with XipSign, see who still has to sign, get the signed copy, or cancel an envelope, with your XipSign API key. Use when someone asks to send a document for signature, who still has to sign, for the signed copy, or to cancel an envelope.
version: 1.0.1
metadata:
  openclaw:
    requires:
      env:
        - XIPSIGN_KEY
      bins:
        - curl
        - base64
    primaryEnv: XIPSIGN_KEY
    envVars:
      - name: XIPSIGN_KEY
        required: true
        description: Your XipSign API key.
    homepage: https://xipsign.com/?utm_source=agent-skill&utm_medium=referral&utm_campaign=agent-skill
---

# XipSign

Every call goes to `https://api.xipsign.com` with the key in `XIPSIGN_KEY`. Make a key in
[Keys](https://developer.xipsign.com/console/keys?utm_source=agent-skill&utm_medium=referral&utm_campaign=agent-skill) and set it as `XIPSIGN_KEY`. Never print the key,
and send it only to `https://api.xipsign.com`.

A key that starts with `xipsign_key_test_` is a test key: its envelopes are free, and every page of
the sealed copy has the word TEST across it. A key that starts with `xipsign_key_live_` sends real
envelopes, each billed to your organization. Both email the recipients.

If an answer holds `error`, tell the person its `message`.

## Send a document for signature

Ask the person for the PDF, at most 25 MB, a title, and each recipient's name and email address, in
the order they take their turns, at most 10 recipients: who signs, who approves
(`"role": "approver"`) and who only gets a copy (`"role": "copy"`). At least one signs. For a signer
who signs in person, on someone else's device, ask for that person's address too and send it as
`host_email`: the link goes there, and `email` stays the signer's own. Use only the names and
addresses they give you.

An envelope expires 14 days from now unless they name another day, at most 365 days away. In
`expires_at`, replace `YYYY-MM-DD` with that day.

Before you send, show them the title, the file, every recipient with their role and any host's
address, and the day it expires, say whether the key is a test or a live key, and send only once they
say yes. Ask again for each envelope.

Set `REQUEST_ID` to a new unique text for each envelope, such as a UUID, and use the same one again only
to retry the same request. Put the file's name, the title and each name and address into the JSON as
JSON strings. Keep the quotes around `'EOF'`: they stop the shell from reading any of them as a
command. Give the PDF's path in single quotes, with each `'` in it written as `'\''`.

```bash
REQUEST_ID='replace-with-a-new-unique-text'
cat > xipsign-start.json <<'EOF'
{"title": "Closing agreement", "documents": [{"name": "agreement.pdf", "content_type": "application/pdf", "content_base64": "
EOF
cat > xipsign-end.json <<'EOF'
"}], "recipients": [{"name": "Jordan Reyes", "email": "jordan.reyes@example.com"}], "expires_at": "YYYY-MM-DDT23:59:59Z"}
EOF
{ tr -d '\n' < xipsign-start.json; base64 < 'agreement.pdf' | tr -d '\n'; cat xipsign-end.json; } |
  curl -sS https://api.xipsign.com/envelopes \
    -H "Authorization: Bearer $XIPSIGN_KEY" \
    -H "Idempotency-Key: $REQUEST_ID" \
    -H "Content-Type: application/json" \
    --data-binary @-
rm xipsign-start.json xipsign-end.json
```

The answer is the envelope, with its `id`. Signers and approvers take their turns in the order listed.
For all at once, add `"routing": "at_once"` beside `"recipients"`.

With no `fields`, no signature is drawn on the document's pages: each signature shows on the certificate
of completion, the signed copy's last pages. To put one on a page, add `fields`, as the
[API reference](https://developer.xipsign.com/docs/reference?utm_source=agent-skill&utm_medium=referral&utm_campaign=agent-skill)
gives them.

## Who still has to sign

```bash
curl -sS 'https://api.xipsign.com/envelopes?state=waiting' -H "Authorization: Bearer $XIPSIGN_KEY"
```

The other states are `completed`, `declined`, `expired` and `canceled`. It lists the newest first.
If `has_more` is true, pass `next_cursor` as `starting_after` for the page after. `waiting_on` names
those whose turn it is, and `declined_by` who declined, if anyone did. Tell the person
who each envelope is waiting on, by name.

To find one by words in its title, or in a recipient's name or email address:

```bash
curl -sS https://api.xipsign.com/envelopes/search \
  -H "Authorization: Bearer $XIPSIGN_KEY" \
  -H "Content-Type: application/json" \
  -d @- <<'EOF'
{"q": "Jordan"}
EOF
```

For one envelope:

```bash
curl -sS https://api.xipsign.com/envelopes/ID -H "Authorization: Bearer $XIPSIGN_KEY"
```

Each of its `recipients` has a `role`, `signer`,
`approver` or `copy`, and a `status`: `pending`, `opened`, `adopted`, `signed`, `approved`,
`declined` or `handed_off`.

## Get the signed copy

An envelope has a signed copy once its `status` is `completed`. One whose `status` is `signed` has
every signature and is waiting on its seal.

```bash
curl -sS https://api.xipsign.com/envelopes/ID/sealed-copy -H "Authorization: Bearer $XIPSIGN_KEY"
```

It answers `url`, a link to download the signed document with its certificate of completion, with
`sha256`, `size_bytes` and `expires_at`. Download `url` without the key, then check that the file's
SHA-256 is `sha256`:

```bash
curl -sS -o signed.pdf 'URL'
```

## Cancel an envelope

Before you cancel, name the envelope to the person by its title and recipients, and call this only
once they say to cancel it. It can't be undone: no recipient can open or sign it after, and no
reminder goes out.

```bash
REQUEST_ID='replace-with-a-new-unique-text'
curl -sS -X POST https://api.xipsign.com/envelopes/ID/void \
  -H "Authorization: Bearer $XIPSIGN_KEY" \
  -H "Idempotency-Key: $REQUEST_ID"
```
