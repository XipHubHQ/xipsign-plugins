# XipSign

Has the buyer signed yet? Who are we still waiting on? Ask Claude, and it checks your XipSign and
tells you.

When something new needs a signature, tell Claude who signs and in what order. It opens a new
envelope in XipSign with their names filled in. You add the document, place the fields and send it.

They sign on any phone, with no account.

Once everyone has signed, ask for the signed copy. It comes with a certificate that shows who
signed and when.

## What it adds

- **XipSign's connector,** at `https://mcp.xipsign.com/mcp`. Its tools act on your XipSign account
  once you sign in: finding your envelopes and where each one stands, starting an envelope,
  getting a completed envelope's signed copy, and canceling an envelope that's still out for
  signature.
- **The Envelopes skill,** `/xipsign:envelopes`, which takes Claude through those tools.

## Sign in

Run `/mcp`, choose `plugin:xipsign:xipsign`, and sign in to XipSign in your browser.

## Privacy, terms and help

- [Privacy](https://xipsign.com/legal/privacy?utm_source=claude-plugins&utm_medium=referral&utm_campaign=claude-code)
- [Terms](https://xipsign.com/legal/terms?utm_source=claude-plugins&utm_medium=referral&utm_campaign=claude-code)
- [Contact](https://xipsign.com/contact?utm_source=claude-plugins&utm_medium=referral&utm_campaign=claude-code)
