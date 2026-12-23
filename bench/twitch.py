"""A made-up Twitch chat server. A channel's name sets its speed: `pm600_a` gets 600 messages a minute."""
import asyncio, random, re, sys, time, uuid
R = random.Random(7)
WORDS = "the a I you chat lol xdd KEKW catJAM PogChamp what is this game why did he do that again gg wp streamer really not now maybe good bad play next one my".split()
ODD = ["今日のゲームはとても楽しい", "مرحبا بالجميع كيف الحال", "😂😂😂", "https://www.example.com/a/very/long/path/that/keeps/going?with=a&query=string", "¿qué pasa?"]
COLORS = ["", "#FF4500", "#0000FF", "#8A2BE2", "#00FF7F", "#1E90FF", "#B22222"]
def said(name):
    who = R.randrange(4000); n = 1 + min(40, int(R.expovariate(1 / 7)))
    text = R.choice(ODD) if R.random() < .04 else " ".join(R.choice(WORDS) for _ in range(n))
    if R.random() < .06: text = (R.choice(WORDS) + " ") * 30
    mid = uuid.UUID(int=R.getrandbits(128))
    return (f"@badge-info=subscriber/14;badges=subscriber/12,premium/1;color={R.choice(COLORS)};display-name=Viewer_{who};emotes=;first-msg=0;flags=;id={mid};mod=0;"
            f"returning-chatter=0;room-id=1{len(name)};subscriber=1;tmi-sent-ts={int(time.time()*1000)};turbo=0;user-id={100000+who};user-type= "
            f":viewer_{who}!viewer_{who}@viewer_{who}.tmi.twitch.tv PRIVMSG #{name} :{text}\r\n")
async def talk(name, w):
    m = re.match(r"pm(\d+)_", name); rate = int(m[1]) / 60 if m else 0
    if not rate: return
    at = time.monotonic(); n = 0
    while True:
        at += R.expovariate(rate); await asyncio.sleep(max(0, at - time.monotonic())); n += 1
        w.write(said(name).encode())
        if n % 150 == 0: w.write(f"@ban-duration=600;room-id=1;target-user-id={100000+R.randrange(4000)};tmi-sent-ts={int(time.time()*1000)} :tmi.twitch.tv CLEARCHAT #{name} :someone\r\n".encode())
async def one(r, w):
    jobs = {}
    try:
        while line := (await r.readline()).decode().strip():
            c, _, rest = line.partition(" ")
            if c == "NICK": w.write(b":tmi.twitch.tv 001 x :Welcome\r\n")
            elif c == "PING": w.write(b":tmi.twitch.tv PONG tmi.twitch.tv :coven\r\n")
            elif c == "JOIN": w.write(f"@room-id=1 :tmi.twitch.tv ROOMSTATE {rest}\r\n".encode()); jobs[rest] = asyncio.create_task(talk(rest[1:], w))
            elif c == "PART" and rest in jobs: jobs.pop(rest).cancel()
    except ConnectionError: pass
    for j in jobs.values(): j.cancel()
    w.close()
async def main(): 
    s = await asyncio.start_server(one, "127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 16667)
    await s.serve_forever()
asyncio.run(main())
