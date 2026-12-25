# Coven on a weak signal

A plan, made on 25 December 2026. Nothing here is built.

The owner wants the Android app to suit streamers who are out and about, where the signal is weak and their own stream takes most of it. They asked for the use of several connections at once and for less to send.

## What goes wrong there

Chat is small. The trouble is that a connection stalls for seconds, dies without saying so, or changes from Wi-Fi to mobile data. So the aim isn't more speed but this:

- A message is on the phone soon after it was said, also when one network is bad or gone.
- What the user writes is sent once, and the app knows whether it was.
- The app says how old what it shows is, and never looks alive when it isn't.
- It takes as little as it can from the stream.

Now the app waits 20 seconds before it takes a silent connection for dead, then dials again, signs in and asks for all it missed.

## What there is to win

A chat message with about 33 bytes of text, made up from ordinary words, 400 chatters and 80 emotes, 2,000 of them:

| | Bytes each |
|---|---|
| JSON, as now | 421 |
| Without empty fields | 311 |
| JSON, compressed by itself with Zstandard and a dictionary both sides have | 115 |
| The same with the 32 KB before it as the dictionary | 106 |

So JSON stays, and is compressed. A format of our own would win little more, and every client would have to follow it. With a fixed dictionary every message can be read without the one before, which matters once they come by two ways. Blood's `std.compress.zstd` has both sides of it. (Measured with Node's Zstandard. Blood's may differ a little.)

At 10 messages a second that is about 1.2 KB/s instead of 4.2. One emote that moves is often bigger than a hundred messages, so pictures matter more than any of this.

## The steps

Each is of use without the next. After each we measure, and stop when it is good enough.

### 0. Bad weather to test in

`tools/try` gets a proxy between the app and the server, and a container with Linux's `tc netem`, which can lose packets for real; a proxy can't. Five kinds of weather, the same every time:

| | |
|---|---|
| Fair | 50 ms, nothing lost |
| Crowded | 300 ms ± 200, 3% lost, 100 kbit/s |
| Edge of the cell | 800 ms ± 600, 15% lost, 30 kbit/s |
| Tunnels | fair, with nothing at all for 3 to 20 seconds, a few times a minute |
| Walking out | Wi-Fi gets worse for 20 seconds and goes; mobile data is there |

What is measured: how long after the server had a message the phone has it (half of them, 95% and the worst), bytes each way in a minute, and whether anything was lost, came twice or was sent twice.

### 1. Less to send, and honest about it

For every app, not only Android's.

- **Compression.** The app says in `Hello` that it can, and the server then sends binary frames. The dictionary is a file in `libs/protocol` made from made-up chat, with a number, so that an older app and a newer server still understand each other. Short messages that don't get smaller go as they are. Fields that are empty aren't sent.
- **The weak signal mode.** On by itself when answers take long, or by hand. Emotes and badges stay words or empty boxes until there is room, moving ones stand still, and pictures wait for chat. Only the chat on screen is followed; others only count what is unread. Each connection has one line for pictures, never several.
- **Sooner to notice.** While the app is on screen it asks after 4 quiet seconds, and dials anew after 8, beside the old connection instead of after it. Android tells when a network comes or goes, and then it dials at once.
- **Said on the screen:** "Last heard 8 s ago", and that messages can't be sent.

*Good enough when:* Crowded looks like fair, and in Tunnels chat is there within 2 seconds after the tunnel.

### 2. The same over both networks

Wi-Fi and mobile data at once, each with a connection of its own. Everything goes over both, and what comes first counts. That isn't bonding: both together carry no more than the better one. Chat doesn't need more, and this way neither has to be waited for.

- **The server** has one session for a device with one or two connections. What it sends the session is numbered and compressed once, and goes to both. It keeps the last 256 KB, so a connection that comes back gets what it missed at once instead of signing in and loading everything anew. A session without connections lives for 2 minutes. Of the server's 64 MB that takes 256 KB for each device.
- **The app** takes each number once and in order, and asks for a gap on the other connection.
- **What the user writes** has a number too, and the server does each only once. The server says up to where it has them. So after a tunnel the app knows whether a message was sent, instead of guessing. As now, nothing is sent late: what the server didn't get within 5 seconds comes back to the box.
- **On Android**, `ConnectivityManager.requestNetwork` keeps mobile data up beside Wi-Fi, and each socket is bound to its network. It costs battery and mobile data, so it is a switch, off at first, and works only while Coven is on screen.
- **Safety:** the second connection signs in with the device's token like the first. A number of a session alone opens nothing.

*Good enough when:* in Walking out no message comes more than 1 second later than over the better network alone, and nothing comes or is sent twice.

*Its limits:* most phones use one SIM for data at a time, so it is Wi-Fi and one SIM. With a hotspot that bonds, the phone sees one network, and only step 1 helps.

### 3. UDP, only if it is still needed

Over TCP, one lost packet holds up all that came after it, and on a bad network the wait doubles each time. QUIC does that better and stays connected when the address changes.

It is much work: Blood's `quic` is early and needs ngtcp2 and OpenSSL 3.5, built for Android too, and hosts would have to open a UDP port that Caddy doesn't cover. Several paths in QUIC became a standard only this year, and Blood's has none. Because step 2 numbers everything itself, QUIC could take the place of either connection later without changing the rest.

*Do it when* step 2 at the edge of the cell still leaves 1 message in 20 more than 5 seconds late.

## Not to be done

- **Multipath TCP.** Android's common kernel settings don't mention it, so an app can't count on it.
- **Splitting chat over both networks.** Then the worse one decides how late everything is.
- **Cryptography or a transport of our own.**

## Order and size

| Step | Size | Needs |
|---|---|---|
| 0 | small | |
| 1, compression and noticing sooner | medium | a change of the protocol |
| 1, the weak signal mode | medium | the Android app, if the prototype says go |
| 2 | large | 1 |
| 3 | very large | a reason |

Step 0, and compression with noticing sooner, are also good for the desktop apps, so they don't have to wait for Android.
