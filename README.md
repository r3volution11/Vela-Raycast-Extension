# Vela IRC

Search your IRC channels and private conversations in [Vela](https://velairc.app), see where you're mentioned and what's unread, send a message, and open Catch Me Up, without leaving Raycast.

## Requirements

- **Vela 1.5 or later, on your Mac.** Vela is a free IRC app for Mac, iPhone and iPad, from the [Mac App Store](https://apps.apple.com/app/id6844703471) or [velairc.app](https://velairc.app). With an older Vela, the extension says which one it needs.
- **Permission to control Vela, once.** The first time the extension asks Vela for something, macOS asks: "“Raycast” wants access to control “Vela”." Click **Allow**.

If you clicked **Don't Allow**, the extension says so and offers **Open Automation Settings**: turn on **Vela** under **Raycast** in **System Settings → Privacy & Security → Automation**. **Open in Vela** and **Copy Link** use `vela://` links, which need no permission.

You can also install the extension from Vela, in **Settings → Integrations**.

## Commands

| Command | What It Does |
| --- | --- |
| **Search Conversations** | Every channel and private conversation, in three sections: **Mentions** (most first), **Unread** (most first) and **All** (the rest, in Vela's sidebar order). Each row shows its network, the unread count, mentions as a red `@` tag, and whether it's muted or a channel you've left. Type to filter by name or network. |
| **Send Message** | Pick a channel you're in or a private conversation (mentions and unread ones first) and send a message. |
| **Catch Me Up** | Opens Catch Me Up in Vela for the unmuted conversation with the most unread messages, as Vela's own Catch Me Up does. If nothing is unread, it says you're all caught up. |
| **Unread Conversations** (menu bar) | Off until you turn it on in Raycast's settings (Extensions → Vela IRC). Shows your mentions in the menu bar, with the conversations that have something unread in its menu. It refreshes every 5 minutes and when you open the menu. |

None of them ever opens Vela by themselves: if Vela isn't running, they say so and offer to open it.

## Search Conversations: Actions and Shortcuts

| Action | Shortcut | What It Does |
| --- | --- | --- |
| Open in Vela | ↩ | Shows the conversation in Vela. |
| Write Message | ⌘↩ | A form to write and send a message to it. Not offered for channels you've left. |
| Catch Me Up | ⌘U | Opens the conversation in Vela with its Catch Me Up card. |
| Open Recap | ⌘⇧R | Opens a Recap of the conversation since your first unread message. |
| Draft in Vela | ⌘⇧D | A form whose text goes into Vela's message box; you press Return in Vela to send it. |
| Mark Read | ⌘⇧U | Marks the conversation read (shown only when something is unread). |
| Mark All Read | ⌥⇧⌘U | Marks every channel and conversation read. |
| Copy Link | ⌘⇧C | Copies the conversation's `vela://open?id=…` link, for your notes or a Raycast quicklink. |
| Reload | ⌘R | Reads your conversations again. |

In the **Write Message** and **Send Message** forms, ⌘↩ sends and ⌘⇧↩ puts the text in Vela's message box instead (in the **Draft in Vela** form it's the other way round).

Messages are sent as plain text, as Vela's message box sends them: a message starting with `/` is sent as it is, never run as a command, and long text is split and paced as Vela does. More than 3 lines asks first: tick **Send all N lines** to send them. Vela sends at most 50 IRC messages at once.

## Privacy

The extension has no analytics or tracking of any kind. It talks only to Vela, on your Mac, through Vela's [AppleScript dictionary](https://velairc.app/guide/automation#applescript) and its [`vela://` links](https://velairc.app/guide/automation#links). The only thing that leaves your Mac is a message you send, which Vela sends to your IRC network.

To show your conversations at once, Raycast keeps the last list it read on your Mac: names, networks and counts, never messages. Reading the list never opens Vela, and nothing polls: lists are read when they open, and the menu bar command every 5 minutes.

## Troubleshooting

- **"Vela isn't running."** Open Vela (the empty view and the toast have **Open Vela**), then reopen the command or press ⌘R.
- **"Raycast isn't allowed to control Vela."** Turn on **Vela** under **Raycast** in **System Settings → Privacy & Security → Automation**, as in [Requirements](#requirements).
- **"Vela didn't answer in time."** macOS may be waiting for you to answer its permission prompt: click **Allow**, then try again.
- **"This extension needs Vela 1.5 or later."** Your Vela is older than that. Update it from the Mac App Store, or get the latest from [velairc.app](https://velairc.app).
- **"Vela is still starting."** Vela was just opened and is restoring your networks. Try again in a moment.
- **"Not in the channel" or no Write Message.** You've left that channel: rejoin it in Vela. **Draft in Vela** still works.
- **Catch Me Up says Apple Intelligence isn't available or is turned off.** Catch Me Up needs Apple Intelligence or one of your own AI models in Vela's **Settings → Intelligence**, and it must be turned on there.
- **Counts look out of date.** Press ⌘R. The list shows what Raycast saw last time at once, then refreshes.

The source code is on [GitHub](https://github.com/r3volution11/vela-raycast-extension).

## License

[MIT](https://github.com/r3volution11/vela-raycast-extension/blob/main/LICENSE).

---

<sub>Vela and this extension were made with the help of AI. The source code is open, so anyone can read exactly what it does.</sub>
