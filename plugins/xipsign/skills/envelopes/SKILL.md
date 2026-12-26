---
name: envelopes
description: Find, start and cancel XipSign envelopes with XipSign's tools, say who has signed and who hasn't yet, and get a completed envelope's signed copy. Use when someone asks who still has to sign or where an envelope stands, wants an envelope started for people they name, wants the signed copy of a document, or wants an envelope canceled.
---

# Envelopes

XipSign's MCP server has the tools. Each acts on the XipSign organization the person connected when
they signed in. If XipSign's tools aren't available, ask the person to connect XipSign first.

## Who still has to sign

Call `find_envelopes`. To find one envelope, pass words from its title, or a recipient's name or
email address, as `query`. For the envelopes still out for signature, pass `state` as `waiting`;
the other states are `completed`, `declined`, `expired` and `canceled`. It lists the newest first.
If `has_more` is true, pass `next_cursor` as `starting_after` for the page after.

Each envelope in `data` has its `id`, `title`, `status` and `state`, its `recipients` by name,
`waiting_on`, those whose turn it is, and `declined_by`, who declined, if anyone did.
Tell the person who each envelope is waiting on, by name.

For one envelope, call `get_envelope` with its `id`. Each of its `recipients` has a `role`,
`signer`, `approver` or `copy`, and a `status`: `pending`, `opened`, `adopted`, `signed`,
`approved`, `declined` or `handed_off`, with `signed_at` or `approved_at` once they have,
`declined_at` and `decline_reason` if they declined, and `handed_off_to`, the `id` of who took their
turn, if they handed it on.

An envelope whose `status` is `signed` has every signature and is waiting on its seal. It has no
signed copy until its `status` is `completed`.

## Start an envelope

Ask the person who signs, who approves and who only gets a copy, with each one's name and email
address, in the order they take their turns. At least one signs. For a signer who signs in person,
on someone else's device, ask for that person's address too and pass it as `host_email`: the link
goes there. Use only the names and addresses they give you. Then call `start_envelope` with those
people in that order, each with their role, and the title if they gave one.

It answers a link to a new envelope in XipSign with the title and the people filled in. Give the
person the link: they open it, add the document, place the fields and send it. Nothing is sent,
and no one is emailed, until they do.

## Get the signed copy

Find the envelope with `find_envelopes`, passing `state` as `completed`, then call
`get_signed_document` with its `id`. It answers `url`, a link to download the signed document,
sealed, with its certificate of completion as its last pages; `expires_at`, when the link stops
working; and the file's `size_bytes` and `sha256`. Give the person the link, and tell them when it
stops working.

## Cancel an envelope

`void_envelope` cancels an envelope that's out for signature: no recipient can open or sign it
after, and no reminder goes out. It can't be undone. Before you call it, name the envelope to the
person by its title and its recipients, and call it only once they say to cancel it.
