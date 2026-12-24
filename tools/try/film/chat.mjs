// Who chats in the pretend evening, and what they say. All of it is made up. The words that are
// emotes are in brand/draw.mjs. WitchOfSoup cooks soup on stream, and has a cat called Biscuit.
const ink = ['#ff4c93', '#ffd21f', '#ff5a1f', '#1fd6c1', '#b08cff', '#7ee04a', '#59b8ff', '#ff8ad0', '#f0c94a', '#ff7a7a', '#a5f3e4', '#d7a6ff'];
// Name, badges, 7TV paint. The rest follows from the name.
const cast = `SoupGoblin sub12|lava
bogwitch_brit mod,sub24|toxic
TinyCauldron sub3
nattugle vip,sub12|aurora
MrPebbles
left_sock_only sub1
GravyBaron sub12|gold
KrakenInATub
catnip_dealer sub3|candy
ElBrujoDeLaSopa sub1
hexHexHooray sub24|uv
Pfannkuchenfee sub3
oboro_neko sub12|ghost
batsinmyattic vip
SopaDeLetras_BR sub1
moldy_grimoire artist,sub3
CountSpatula sub24|gold
wizard_of_ohs
fiskebolle99 sub3
UnpaidIntern666 sub1
ladle_enjoyer sub12
Kesselflicker
MidnightNoodle sub3|candy
possumprincess vip,sub24|lava
three_raccoons sub1
JustAGhostOk
croutonstan sub3
yoru_no_soup sub1
BroomParkingOnly sub12|aurora
VampireOnADiet
snegletroll sub1
bruxinha_do_mar sub12|uv
certifiedbog sub3
SirMeowsalot sub12
not_a_frog
DustBunnyDan sub1
haunted_toaster sub3|toxic
spookyspreadsheet
gato_con_botox sub1
WickedWifi sub3
ToeOfNewt sub24|ghost
eggs_benedictus
Knoblauchritter sub12
crypt_keeperson
BeansBeansBeans sub1
mildlycursed sub3|candy
OwlInAHoodie
pumpkin_tax sub12
sourdough_steve founder,sub24
fjordfairy sub1
the_other_dave
LintWizard sub3
MuffledScreams
gremlin_hr mod,sub12
TeaspoonOfDoom sub1
bubbelbadet
warlockandkey sub3
pickledeyeball sub12|toxic
NeinDankeBob
sleepy_lich sub24|uv`;
export const people = {};
cast.split('\n').forEach((l, i) => {
  const [, name, badges = '', paint = ''] = /^(\S+) ?([^|]*)\|?(.*)$/.exec(l);
  people[name] = { id: String(5100 + i), login: name.toLowerCase(), display_name: name, color: ink[(i * 5 + (i / 12 | 0)) % ink.length], badges: badges.split(',').filter(Boolean), paint, created_at: `201${i % 10}-0${1 + i % 9}-12T10:00:00Z` };
});
const lines = s => s.trim().split('\n').map(l => { const m = /^(\w+): (.*)$/.exec(l); return m && people[m[1]] ? [m[1], m[2]] : ['', l]; });

export const calm = lines(`
ladle_enjoyer: evening everyone catSip
TinyCauldron: what are we making tonight
bogwitch_brit: soup
TinyCauldron: what kind
bogwitch_brit: wet
fiskebolle99: hei fra bergen, det regner
MrPebbles: is the cat allowed in the kitchen
SoupGoblin: it's the cat's kitchen
snegletroll: natta alle sammen catSleep
croutonstan: first time here, is this a cooking stream or a cult
hexHexHooray: yes
left_sock_only: it's so cozy tonight candleLit
the_other_dave: biscuit is just sitting there. judging catStare
nattugle: i could fall asleep to this
MidnightNoodle: she's humming again hexHeart`);

// The raiders arrive.
export const arriving = lines(`
SoupGoblin: oh no
bogwitch_brit: OH NO
KrakenInATub: SOUP RAID
three_raccoons: SOUP RAID pawSlam
VampireOnADiet: hello from the crypt batFlap
TinyCauldron: hide the good spoons
crypt_keeperson: SOUP RAID SOUP RAID
spookyspreadsheet: hi we were told there would be soup
eggs_benedictus: what is this stream
ladle_enjoyer: soup
JustAGhostOk: ghostBoo ghostBoo ghostBoo
haunted_toaster: GRUMBLECRYPT RAID batFlap batFlap
nattugle: and it was so quiet
MuffledScreams: WHY IS THERE A CAT IN THE POT
the_other_dave: that's biscuit
MuffledScreams: WHY IS BISCUIT IN THE POT
hexHexHooray: welcome raiders covJam covJam
warlockandkey: SOUP RAID pawSlam pawSlam
CountSpatula: 1313 people and one ladle skullLol
gremlin_hr: hi raiders, read the rules. there is one rule. don't touch the soup`);

const PASTA = 'I am a normal soup enjoyer. I enjoy soup a normal amount. Please let me out of the cauldron.';
const WITCH = 'dear witch, my cat watched your stream and now she walks backwards and knows my tax number. 10/10';
export const flood = lines(`
SOUP RAID pawSlam pawSlam pawSlam
SOUP SOUP SOUP SOUP SOUP
covJam covJam covJam covJam
who touched the soup
i touched the soup
HE TOUCHED THE SOUP catScream
ban him
nobody is banned, the soup forgives
the soup does NOT forgive NOPE
@MoonCrumb is it soup yet
@MoonCrumb blink twice if the soup is alive
@SoupGoblin you said there would be bread
${PASTA}
${PASTA}
${PASTA}
${WITCH}
${WITCH}
is it stable
nothing here is stable
skullLol skullLol skullLol
broomZoom
broomZoom broomZoom
get off the keyboard biscuit
aaaaaaaaaaaaaaaaaaaaaaaaaaaa
that was biscuit
hhhhhhhhhhhhhhhhhhjjjjjjjjj
BISCUIT IS TYPING
the cat has mod??
she has always had mod
chat is french for cat
wait it is
catStare
catStare catStare
skullLol hatOn
ghostBoo hatOn ghostBoo hatOn ghostBoo hatOn
fishBone hatOn he's one of us now
i blinked and missed 400 messages
can someone scroll up and tell me what happened
no
soup happened
hva skjer her
HVA ER DET I GRYTA
det er suppe
det er ikke suppe
katten sitter i gryta igjen catLoaf
hei mamma jeg er på stream
nei
qué está pasando
SOPA SOPA SOPA
el gato manda aquí
no toques la sopa
mi abuela hace mejor sopa
tu abuela está en el chat
hola abuela hexHeart
was ist hier los
SUPPE
die katze hat den löffel
nein nein nein nein NOPE
ich wollte nur schlafen
warum ist die suppe lila
スープ！！！
猫がいる
猫しかいない
こわい
かわいい hexHeart
a sopa tá viva
socorro
que isso gente
o gato roubou a colher
kkkkkkkkkkkkkkkkk
boa noite só pra quem gosta de sopa
WHY IS IT PURPLE
WHY IS IT LOOKING AT ME
IT BLINKED
soup doesn't blink
this one does eyesDark
eyesDark eyesDark
my dog left the room
my landlord left the room
i AM the landlord
rent is due catRage
W SOUP
L ladle
W cat
hatPop hatPop hatPop
hatPop
her hat fell off again
the hat is load bearing
do NOT remove the hat
she removed the hat catScream catScream
catScream catScream catScream catScream
brewBubble brewBubble
add more bat
batFlap batFlap batFlap batFlap
not that much bat
too much bat
never too much bat batFlap
is this gluten free
it's not even soup free
what's the recipe
1 onion, 2 regrets
three regrets actually
i put the onion in and now it's crying
catCry
catCry catCry catCry
the onion is crying about YOU
NOPE NOPE NOPE
NOPE
nope nope nope nope
yes
hi youtube
how do i leave the coven
you don't
candleLit candleLit candleLit
who lit the candles
who is lighting the candles
nobody is lighting the candles ghostBoo
ghostBoo
JustAGhostOk please stop
i'm just a ghost ok
crystalBall says soup
crystalBall crystalBall
the ball said "later". later what
i asked it about my exam and it laughed
ok but where is the bread
BREAD
BREAD WHEN
bread is a subscriber feature
i subbed for bread and got a moon
nice moon
thank you it's new
first
you are message 9000
first (derogatory)
last
is grumblecrypt here
grumblecrypt is asleep on camera
let him sleep catSleep
the raid left without him skullLol
my wife asked what i'm watching and i said "soup"
she's watching too now
hi it's the wife. soup
SOUP WIFE
SOUP WIFE SOUP WIFE
catLove catLove
marry the soup
objection
fishBone
who left this here fishBone
biscuit did
biscuit is 90% fish by now
slow mode please
fast mode please
FASTER
SLOWER
this chat moves so fast nobody will know i like raisins
we know
we ALL saw that
raisin guy
get him pawSlam pawSlam
RAISIN GUY
i can explain
he can't
mods are asleep post spoons
mods are awake. no spoons
spoon
she's stirring counterclockwise
CLOCKWISE
that's how you get weather
it's raining indoors
told you
is that my cat
wait that is my cat
sir this is a cauldron
catSip
catSip catSip
sipping this mess like tea catSip
smells like tuesday
can confirm, i am the tuesday
do you ship to norway
we ship to norway but the soup swims there itself
ok who gave the soup a name
his name is kevin
KEVIN
KEVIN KEVIN KEVIN
kevin blinked
long live kevin hatPop
don't eat kevin
i ate kevin catCry
hexHeart hexHeart hexHeart
pawUp pawUp pawUp
pawUp if you're a cat
pawUp i'm a cat
i'm three cats in a coat
one of us is a raccoon
all of us are raccoons
my screen is just fur now
she's in the chat box again
ggggggggggggggfffffffff
good point biscuit
biscuit for president
she won't debate
she knocked the podium over
turn the soup down, i can hear it
the soup can hear YOU
someone clip the ladle
clip it clip it clip it
clipped my own toenail by accident
WHAT
TMI pawSlam
new here, is it always like this
only on days that end in y
it was calm 5 seconds ago
i miss 5 seconds ago
bring back 5 seconds ago
catRage catRage catRage
who said raisins again
@MoonCrumb say something
@MoonCrumb are you getting all this
unsubscribed. resubscribed. i panicked
covJam catLove covJam catLove covJam
the bass goes so hard for a soup
what song is this
it's the kettle
KETTLE DROP pawSlam covJam pawSlam
@MoonCrumb HELP
@MoonCrumb you're a mod, arrest the kettle
@MoonCrumb the cat is on YOUR keyboard now
@MoonCrumb he said raisins, i have screenshots
MODS MODS MODS MODS catRage catRage
to whoever is in charge of the soup: there is a second, smaller soup inside the soup
i have been a soup inspector for 14 years and i have never been looked at by one before
breaking news: local witch adds one (1) carrot, chat loses its entire mind, more at eleven
my doctor said no more screens so i printed the whole chat and i'm reading it in the bath
petition to replace the ladle with a bigger ladle, sign below
signed
signed
signed with a paw pawUp
THE BIG LADLE THE BIG LADLE THE BIG LADLE
if you can read this you are too slow, there are already forty messages under it
my ears are full of soup`);

// One chat from three platforms: t is Twitch, k is Kick, y is YouTube.
export const merged = `
t bogwitch_brit: carrots go in first
y FjordFairy: hi from youtube, what are we cooking
k KrakenInATub: soup
t MidnightNoodle: soup covJam
y tiny_ladle: is that a cat in the background
t SoupGoblin: foreground
k possumprincess: she runs the place catStare
y Noodlemancer: hallo aus köln
t nattugle: kveld alle sammen candleLit
k BeansBeansBeans: wait there's a twitch chat too?
t TinyCauldron: there's a kick chat??
y FjordFairy: hello neighbours
k mildlycursed: we can see each other
t hexHexHooray: one pot for everybody hexHeart
y tiny_ladle: this is so confusing i love it
k KrakenInATub: does the soup know
t the_other_dave: the soup knows eyesDark
y Noodlemancer: warum ist sie lila
t pickledeyeball: that's just how it is now
k possumprincess: brewBubble brewBubble
t GravyBaron: who let kick in the kitchen
k BeansBeansBeans: the door was open
y GrandmaBats: what a lovely choir
t bogwitch_brit: stir it, don't scold it
k mildlycursed: biscuit is on the counter
y FjordFairy: biscuit is in the counter
t sleepy_lich: biscuit IS the counter catLoaf
k KrakenInATub: skullLol
y tiny_ladle: grandma bats is my hero
t croutonstan: three chats one spoon
y GrandmaBats: wash your hands, all of you
k possumprincess: yes grandma
t SoupGoblin: yes grandma
t MidnightNoodle: yes grandma catLove`.trim().split('\n').map(l => { const [, on, who, text] = /^(\w) (\w+): (.*)$/.exec(l); return { on, who, text }; });

// Into English by macOS itself, so these are sentences it can do well.
export const foreign = lines(`
fiskebolle99: katten min nekter å spise noe annet enn suppe nå
ElBrujoDeLaSopa: ¿por qué el gato lleva un sombrero más grande que yo?
Knoblauchritter: Ich habe die Suppe probiert und jetzt kann ich fliegen
oboro_neko: 猫が鍋の中で寝ています
bruxinha_do_mar: minha avó disse que essa sopa está assombrada
the_other_dave: what are they all saying
snegletroll: hvem har stjålet skjeen til heksa?
Pfannkuchenfee: Der Kater ist der eigentliche Koch`);

export const troll = { id: '6666', login: 'souphater3000', display_name: 'SoupHater3000', color: '#9a9aa5', badges: [], created_at: '2026-12-23T10:00:00Z' };
export const trolling = [['ladle_enjoyer', 'smells amazing from here'], ['SoupHater3000', 'your soup is just hot water'], ['TinyCauldron', 'rude catStare'], ['MidnightNoodle', 'all soup is hot water if you hate joy'],
  ['SoupHater3000', 'HOT WATER HOT WATER HOT WATER'], ['CountSpatula', 'who let him in'], ['SoupHater3000', 'my toaster makes better soup'], ['haunted_toaster', 'leave me out of this']];

// The time while the app is away.
export const nightly = lines(`
is she still stirring
hour three of stirring
biscuit fell asleep in the bowl catSleep
she put a tiny hat on the ladle hatPop
guys the soup is glowing
it's supposed to do that
is it
brewBubble
who's still here pawUp
pawUp
pawUp i should be in bed
i am in bed
the owl is back
noen som er våkne?
alltid
the kettle is singing covJam
good night everyone catSleep
night noodle
she's telling the story about the well again
i love the well story
don't go in the well
i went in the well
how's the well
wet
that's the soup's cousin
eyesDark
did anyone else hear that
no
yes
it was biscuit
it's always biscuit catStare
1 am soup hits different
refill time catSip
candleLit
she's whispering to the onions
the onions are whispering back
what did they say
"chop"
skullLol
buenas noches a todos
gute nacht
おやすみ
boa noite
hexHeart hexHeart
the soup turned blue
now it's purple again
phew
broomZoom
who was that
grumblecrypt woke up
hi grumblecrypt batFlap
he missed his own raid skullLol
someone tell mooncrumb what happened when they're back
nobody will believe it
it's fine, it's all in the chat`);
