# XipSign plugins

See who still has to sign, start an envelope, and get the signed copy, from Claude Code or Codex.
XipSign's plugin connects your assistant to XipSign's MCP server, at `https://mcp.xipsign.com/mcp`,
and adds the Envelopes skill.

Once you sign in to XipSign, your assistant can:

- find your envelopes, and say who has signed and who hasn't yet;
- start an envelope with its people filled in, which you finish in XipSign: you add the document,
  place the fields and send it;
- give you a completed envelope's signed copy, with its certificate of completion;
- cancel an envelope that's still out for signature.

## Claude Code

In Claude Code:

```
/plugin marketplace add XipHubHQ/xipsign-plugins
/plugin install xipsign@xipsign-plugins
```

Or from a shell:

```
claude plugin marketplace add XipHubHQ/xipsign-plugins
claude plugin install xipsign@xipsign-plugins
```

To sign in to XipSign, run `/mcp`, choose `plugin:xipsign:xipsign`, and sign in in your browser.
Then ask who still has to sign, or run `/xipsign:envelopes`.

## Codex

```
codex plugin marketplace add XipHubHQ/xipsign-plugins
codex plugin add xipsign@xipsign-plugins
```

Then start a new session, and connect XipSign when Codex asks. Ask Codex who still has to sign, or
pick `envelopes` in `/skills`.

## Gemini CLI

```
gemini extensions install https://github.com/XipHubHQ/xipsign-plugins
```

This adds the `xipsign` skill. Set `XIPSIGN_KEY` to a
[XipSign API key](https://developer.xipsign.com/console/keys?utm_source=gemini-cli-extensions&utm_medium=referral&utm_campaign=gemini-cli-extensions), then ask Gemini CLI to send a
PDF for signature or to find an envelope.

## Privacy, terms and help

- [Privacy](https://xipsign.com/legal/privacy)
- [Terms](https://xipsign.com/legal/terms)
- [Contact](https://xipsign.com/contact)
