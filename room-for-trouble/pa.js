// Room for Trouble: Doris from Announcements. That is a man's voice and nobody makes a fuss about it. She has worked here for a very long time, and nothing down here is ever wrong.
//
// No page and no drawing. hear() gets everything that happens, tick() gets the time, and now is what she's saying.
// A line has two halves with a | between them. She stops there, and that's where the joke is. Add, cut or rewrite freely.
// She never talks over a hint, never says the same thing twice in a row, and leaves you alone for a while in between.
import * as S from './sim.js';

export const LINES = {
  // what she says when you turn up
  enter: {
    'Mind the gap': ['The elevator is out of order.|You may have noticed.', 'You again. The elevator is still broken.|It is mostly shaft.'],
    'Look up': ['This platform was installed upside down.|Kevin has been told.', 'Passengers for the train, please look up.|Further up.'],
    'Fall fast': ['Please do not run into the advertising.|It was very expensive.', 'The next jump will be judged.|Smile.'],
    'Heavy lifting': ['The vending machine has eaten a passenger.|He is fine. He is square.', 'Snacks are out of order.|So is the snack.'],
    'Boing': ['The escalator has been replaced by chewing gum.|You are welcome.', 'Please do not bounce on the gum.|I can see you bouncing.'],
    'Gertie': ['There are no goats on this line.|Please ignore the goat.', 'We have asked the goat to leave.|She has asked us to leave.'],
    'Duchess': ['The station master is on a break.|She has been since March.', 'Employee of the month is the cat.|Again.'],
    'Flop': ['Our new greeter is very friendly.|Stand well back.', 'Mattress sale today.|Bring your own landing.'],
    'Tiny': ['Tickets will be checked at this stop.|He can not read. Do not tell him.', 'Penguins ride free.|He made that rule himself.'],
    'Everyone at once': ['Rush hour has begun.|All five of you, please stand clear.', 'This stop is busy today.|By our standards.'],
    'Hot floor': ['The heating has been fixed.|That is all we can say about the heating.', 'Passengers may feel warm.|Passengers may also feel fire.'],
    'Fall forever': ['Your fall is important to us.|Please stay on the line.', 'You are number one in the queue.|It is a deep queue.'],
    'Keep going': ['Chewing gum costs this city millions.|So now we use it.', 'Please keep both feet off the floor.|The floor asked.'],
    'Flop Airlines': ['This is an airport now.|We do not want to talk about it.', 'Now boarding all rows.|There is one row. It is you.'],
    'Frequent flyer': ['Your connection is around the corner.|At speed.', 'Please have your boarding pass ready.|And your knees.'],
    'Step stool': ['The escalator is out of order.|Kevin is five minutes away.', 'Kevin says five minutes.|He said that last year.'],
    'Special delivery': ['Parcels are now delivered by throwing.|It saves a stamp.', 'Please throw responsibly.|He can hear you.'],
    'Knock knock': ['The ticket window is closed.|It is also four inches thick.', 'Please knock.|Harder.'],
    'Catapult': ['Your luggage will be handled.|We mean that.', 'Do not stand on the scale.|Do not stand on the other end either.'],
    'Good kitty': ['The cat has been promoted.|She is in charge of both gates.', 'All complaints go to the cat.|She pushes them off the desk.'],
    'Definitely a Block': ['Lost property has two blocks today.|One of them signed himself in.', 'If you lost a block, please describe him.|He will be listening.'],
    'Keep an eye on him': ['The lights are off to save money.|So far we have saved four dollars.', 'The night guard is a block.|We think.'],
    'Batter up': ['The staff softball team trains here.|Flop is the whole team.', 'Please mind the batter.|He does not mind you.'],
    'Return to sender': ['Ring the bell and win a prize.|The prize is leaving.', 'The high striker is tested daily.|By whoever is here.'],
    'Moving day': ['This is the last stop.|Please take everything. We mean everything.', 'We are moving out today.|Do not ask where.']
  },
  drop: ['Your arrival was considerably earlier than anticipated.|Your luggage is still upstairs.', 'We felt that up here.|The floor would like a word.', 'That was quite a drop.|Ten out of ten. Knees, four.', 'Please use the stairs.|There are no stairs.', 'Somebody has landed.|We can tell by the crack.', 'Passengers must not arrive from above.|This is the third time today.'],
  splat: ['The wall has made a statement.|It was standing perfectly still.', 'That was a wall.|It was there yesterday, too.', 'The wall is not an exit.|Several people have checked.', 'Please do not hug the walls.|They have asked us.', 'You hit that wall quite well.|It is sending a bill.', 'A reminder that walls are hard.|All of them.'],
  again: ['That wall again.|You two should get dinner.', 'We could move the wall.|We will not.'],
  paper: ['That billboard was rented until May.|It is a door now.', 'Thank you for your interest in advertising.|Most people just look.', 'What an expensive hole.|It looks exactly like you.', 'The advertiser has called.|They want to hire you.'],
  boxes: ['Those boxes were marked fragile.|So were you.', 'Somebody packed those for a week.|It was me.'],
  glass: ['That window was load-bearing.|Probably.', 'Somebody has broken a window.|We are looking at somebody.'],
  board: ['The next train is now.|It was always going to be now.', 'The board is fixed.|Please stop fixing things.'],
  half: ['The train is now five minutes away.|So is Kevin.', 'It says five minutes.|Everything here takes five minutes.'],
  vend: ['Your change has been returned.|He is your change.', 'The machine works now.|It feels bad about it.'],
  fuse: ['Somebody has found the lights.|We were happier before.'],
  ding: ['We have a winner.|The prize is the next train.', 'Somebody rang the bell.|He is very proud of himself.'],
  burn: ['The floor is a little warm today.|Everybody says so.', 'Please do not sit on the heating.|You sat on the heating.', 'Passengers have asked if the floor is lava.|It is not. Lava is cheaper.', 'If you smell toast, that is normal.|It is you.', 'The heating is working.|We can hear that it is working.'],
  gum: ['That is a lot of bounces.|The record is held by a goat.', 'Please stop bouncing.|Fine. One more.', 'If you feel sick, use the bag provided.|There is no bag.'],
  loop: ['You seem to be going around in circles.|Tall ones.', 'Still falling?|Take a magazine.', 'You have now fallen past me nine times.|Hello.'],
  fling: ['That passenger was not wearing a helmet.|Neither was the wall.', 'For your safety, please do not fly.|Never mind.'],
  paint: ['You have painted a lot of doors.|There used to be one. We liked it.', 'The paint budget is for the year.|It is still Thursday.', 'Somebody will have to clean this.|Kevin. In five minutes.'],
  // (Doris is a man with a deep voice. He explains the name now and then, and never the same way twice)
  idle: ['My name is Doris.|The sign was already paid for.', 'I was named after my grandfather.|Also Doris.', 'Doris was the lady before me.|They only had the one name tag.', 'People ask why I am called Doris.|Nobody asks Kevin why he is called Kevin.', 'A passenger has asked to speak to Doris.|This is as Doris as it gets.', 'You have stopped moving.|So has the train. Out of respect.', 'Take your time.|The next one is in 47 years.', 'Kevin from Escalators is on his way.|He is five minutes away.', 'If you see something, say something.|We would love the company.', 'A duck has been seen near the tracks.|Do not follow the duck.', 'This is a test of the speakers.|The speakers passed.', 'Lost: one skeleton. Tall, patient.|Last seen waiting.', 'Kevin called. He took the stairs.|He is five minutes away.', 'A reminder that there are no mice here.|They left. They had standards.', 'Smoking is not allowed.|If you are smoking, please step off the heating.', 'Doris from Announcements is me.|I just like hearing it.'],
  // stuck: the second half is one of the stop's own hints
  stuck: ['A passenger has asked for help.|It was not you, but:', 'We do not give advice.|Off the record:', 'Kevin left a note about this one.|It says:', 'Last time I say this.|Until next time:'],
  win: ['You have been riding with Doris.|Yes. That Doris.', 'Mind the gap.|Also mind the other gap.', 'Doors closing.|The ones we made, anyway.', 'Thank you for riding with us.|You had no choice.', 'This train is not on the map.|The map is not on speaking terms.', 'You have left a hole in our station.|Several, actually.'],
  // once Kevin has been to his escalator (outside), nobody is five minutes away anymore
  after: ['Kevin has fixed the escalator.|I had forty more of those jokes.', 'The escalator is working.|Please stop asking me how.', 'Kevin is on his way home.|He will be there in 47 years.', 'It has been five minutes.|He did it. He actually did it.'],
  quick: ['That was fast.|I had a whole speech.', 'Already?|I was still clearing my throat.'],
  end: ['That was the last stop.|I do not know what I do now.|Hello?']
};
// The stops are big enough to wander off in. The first time you go somewhere you have no business being, she has something to say about it.
// Where that is: nosy in levels.js, with the same names
export const NOSY = {
  'Keep an eye on him': { guard: 'Please let the cameras sleep.|They had to watch a whole night.', screens: 'You are on camera three.|Wave if you can see which one that is.', up: 'This bed is for the night watch.|The watch is on the pillow.' },
  'Return to sender': { hammer: 'The hammer is for public use.|Bring forty friends.', prize: 'First prize is a smaller hammer.|You can actually lift this one.', up: 'Nobody has rung the big bell yet.|Please keep a safe distance from Tuesday.' },
  'Moving day': { parcel: 'The station is packed and ready.|Please sign for the station.', window: 'We left the tunnel for you.|It would not fit in the box.', office: 'This office handles forwarding addresses.|Our own is somewhere in space.' },
  'Batter up': { ball: 'We asked for a bigger ball.|We should have said when to stop.', crowd: 'Thank you for attending.|You have doubled the crowd.', up: 'That seat is out of range.|We have never found the one beside it.' },
  'Definitely a Block': { claim: 'The small umbrella has been claimed.|Its mother came for it.', back: 'You found Lost Property.|We have been looking for it since June.', tunnel: 'Please describe the tunnel you lost.|Yes. That sounds like ours.' },
  'Mind the gap': {
    up: 'There is nothing up there.|We even put up a sign.', over: 'Nobody has been on that balcony in years.|It got very good reviews.', track: 'Please get off the tracks.|A train could come. Any decade now.',
    tunnel: 'You are walking away from the train.|It has noticed.', gate: 'That gate is there for a reason.|Nobody remembers the reason.', end: 'You have found the end of the tunnel.|We turned off the light to save money.', hall: 'That hallway goes nowhere.|It is very popular.'
  },
  'Fall fast': { wait: 'That is the waiting room.|Please wait somewhere else.', shop: 'Falling insurance is sold out.|It was a busy Tuesday.', down: 'That train has been leaving for nine years.|It is very thorough.', gate: 'You are behind a gate now.|The gate would like an explanation.' },
  'Heavy lifting': { belt: 'That luggage has been going around since March.|It seems happy.', train: 'That is not your train.|Nobody has told it yet.', shelf: 'We keep lost luggage for thirty days.|It has been nine years. We got attached.', hall: 'That way to the other terminal.|There is no other terminal.' },
  'Boing': { stairs: 'This escalator is half finished.|You are on the good half.', machine: 'Please do not shake the gum machine.|That is how this happened.', hall: 'That way to the elevators.|You have met the elevators.', up: 'There is nothing at that end.|We looked. There was a sandwich.' },
  'Gertie': { out: 'You have left the petting zoo.|She can jump, by the way.', up: 'The balcony is for people without goats.|You still have a goat.', buy: 'The ticket machines take coins.|The goat took the coins.', hall: 'There used to be a platform down there.|She was hungry.' },
  'Duchess': { throne: 'That is her chair.|They are all her chair.', tree: 'Please get off her tree.|Slowly. She likes it when you fall.', up: 'She likes to sit up there and judge.|It is her whole job.', hall: 'Her office is down that hallway.|So are her other offices.' },
  'Flop': { bed: 'Please do not stand on the beds.|They are for looking at.', up: 'More beds up there.|Nobody knows who ordered them.', hall: 'That way to the warehouse.|It is full of beds.', tunnel: 'The train at the end is asleep.|Please walk quietly.' },
  'Tiny': { line: 'You are standing in the line now.|Welcome to the next 47 years.', up: 'From up there you can see the whole line.|It can see you, too.', hall: 'The express lane is closed.|Somebody went too fast.', tunnel: 'That line has retired.|It moved to Florida.' },
  'Everyone at once': { out: 'Please stay behind the fence.|The goat is on this side as well.', desk: 'The help desk is open.|Nobody has ever asked anything.', up: 'There is a second line up there.|It is for the first line.', hall: 'That exit leads to the other exit.|People have been very patient.' },
  'Hot floor': { left: 'This is the control room.|Nobody is in control.', right: 'That room used to be an office.|People went home early.', hall: 'That way to cold storage.|It has been warm for years.', far: 'You made it across.|The boilers are very proud of you.' },
  'Fall forever': { left: 'The stairs are that way.|They left.', right: 'Please choose a floor.|You have chosen this one.', hall: 'The stairs got off at twelve.|We are still waiting.', far: 'These elevators go up.|We have never seen one do it.' },
  'Keep going': { left: 'The mixer runs day and night.|Nobody remembers why.', hall: 'That is where the raw materials come in.|Please check your shoes.', far: 'This is where the gum gets finished.|It finished us first.', back: 'That way to shipping.|It is stuck.' },
  'Flop Airlines': { left: 'Please take off your shoes.|And your head.', right: 'This is the lounge.|Please stand.', hall: 'The bus to the city leaves in 47 years.|It is early.', far: 'All of these people were on time.|It did not help.' },
  'Frequent flyer': { left: 'You are in the wrong terminal.|There is no right terminal.', hall: 'The shuttle bus has shuttled.|It did not come back.', far: 'From up here you can watch planes.|There are no planes.', back: 'The moving walkway moved.|We are looking for it.' },
  'Look up': { side: 'This gallery is the right way up.|We are looking into it.', hall: 'That hallway is closed.|It was put in back to front.', other: 'That hallway is also closed.|It matches the other one.', back: 'You are standing on the ceiling.|Please wipe your feet.' },
  'Step stool': { boot: 'Your left shoe is ready.|The right is in another station.', up: 'This is the waiting room.|Your seat will be along shortly.' },
  'Special delivery': { scales: 'Please step off the parcel scales.|We have already stamped you.', express: 'Express passengers, please wait.|Your feet went on ahead.' },
  'Knock knock': { queue: 'All seats are taken.|Their owners are still in line.', counters: 'Window one is closed for lunch.|Window two is having the same lunch.', up: 'The line starts up here.|Please take a number downstairs.' },
  'Catapult': { weights: 'Please lift with your knees.|Your suitcase has no knees.', up: 'You have reached the spectator seats.|Please applaud yourself.' },
  'Good kitty': { catch: 'The inspector has seized a fish.|She will finish inspecting it after her nap.', up: 'The red lane is for declarations.|The green lane is also for the cat.' },
};
// Outside she only talks to whoever is on the roof of the express. One line for each place it goes by, in case somebody asks for a tour
export const TOUR = {
  roof: ['Somebody is on the roof.|We can hear your shoes.', 'There is no ticket for the roof.|Please hold on to nothing.', 'The roof is closed to passengers.|Hello, passenger.'],
  whack: ['The express has hit a passenger.|The express is fine.', 'Please stay off the track.|And out of the windshield.'],
  fixed: ['The escalator is working again.|We are all very confused.'],
  'Home': ['That was the last stop.|We did not stop.'], 'The Needle': ['The tall one is The Needle.|People jump off it. On purpose.'], 'Track 2': ['This is Track 2.|There is no Track 1.'], 'The Lower Deck': ['Down there is The Lower Deck.|It used to be higher.'],
  'The Deep End': ['The Deep End is open for swimming.|It is not water.'], 'The Twins': ['Those are The Twins.|They are not speaking.'], 'Goat Rock': ['Please do not wave at Goat Rock.|They charge.'], "Tiny's Place": ["Tiny's Place. Very exclusive.|Nobody has ever been in."],
  'The Big Block': ['Please keep your voice down.|He thinks we are a mosquito.'], 'The Greenhouse': ['No throwing stones at The Greenhouse.|Or blocks. Or yourself.'], 'The Car Wash': ['The Car Wash, on laundry day.|Mind the underpants.'], 'The Well': ['Below us is The Well.|How far below, nobody has said.'],
  'The Escalator': ['The escalator is out of order.|Kevin is five minutes away.'], 'The Court': ['The Court. Home team: nobody.|They are winning.']
};
// how soon she may speak again, in seconds, and which things she'd interrupt herself for
const REST = 11, LOUD = new Set(['board', 'half', 'vend', 'fuse', 'ding', 'paper', 'win', 'quick', 'end', 'enter', 'nosy']);

export class Announcer {
  // seen: what she has said since the game started, so a list runs out before it starts over
  constructor(seen = {}, dice = Math.random) { this.seen = seen; this.dice = dice; this.on = true; this.start(null); }
  start(s) { this.s = s; this.now = null; this.next = s && this.on ? { k: 'enter', wait: S.LV?.drop ? .25 : 2.7 } : null; this.rest = 0; this.still = 0; this.walls = 0; this.hops = 0; this.told = 0; this.t = 0; this.burnt = 0; this.shots = 0; }
  pick(k) {
    // Guarantee the suitcase setup on the first qualifying landing, then rotate as usual.
    if (k === 'drop' && !this.seen.drop) {
      this.seen.drop = LINES.drop.map((_, i) => i).slice(1);
      return LINES.drop[0];
    }
    if (k === 'enter' && this.incident && this.incident !== S.LV.name) {
      this.incident = null;
      return 'The wall has withdrawn its complaint.|It says you two just clicked.';
    }
    const text = this.draw(k); return this.fixed && k !== 'after' && k !== 'half' && /five minutes away|is five minutes|Kevin says five/i.test(text || '') ? this.draw('after') : text; }
  draw(k) { // the next one from a list, in an order nobody can guess, without repeats
    const list = k === 'enter' ? LINES.enter[S.LV.name] : LINES[k]; if (!list) return null; const id = k === 'enter' ? 'enter ' + S.LV.name : k; let left = this.seen[id]; if (k === 'enter') { const n = this.seen[id] = (this.seen[id] ?? -1) + 1; return list[n % list.length]; }
    if (!left?.length) { const last = left?.last; left = list.map((_, i) => i); for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(this.dice() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; } if (left.length > 1 && left.at(-1) === last) left.unshift(left.pop()); this.seen[id] = left; } const i = left.pop(); left.last = i; return list[i];
  }
  // say something from a list. extra: another half to put after it
  say(k, extra = '', wait = .5) { if (!this.on || !this.s) return false; if ((this.rest > 0 || this.now || this.next) && !LOUD.has(k)) return false; if (this.next && LOUD.has(this.next.k) && k !== 'win' && k !== 'quick' && k !== 'end') return false; this.next = { k, wait, extra }; return true; }
  hear(e) {
    const s = this.s; if (!s) return; const you = e.who === 'you' || !e.who;
    if (e.k === 'land' && e.v > 15 && s.time > 1) this.say('drop'); if (e.k === 'splat' && e.v > 11) { this.walls++; this.incident = S.LV.name; if (this.say(this.walls % 3 === 0 ? 'again' : 'splat') && this.walls === 1) this.next.own = LINES.splat[0]; }
    if (e.k === 'smash' && you && e.who === 'you') { if (e.kind === 'paper') this.say('paper', '', 1.1); else if (e.kind === 'boxes') this.say('boxes', '', 1.2); else if (!e.kind) this.say('glass'); } if (e.k === 'half') this.say('half', '', 1.1); if (e.k === 'bang') this.say({ board: 'board', vend: 'vend', fuse: 'fuse' }[e.box.look] || 'board', '', .9);
    if (e.k === 'ding') this.say('ding', '', 1.4); if (e.k === 'ouch' && this.burnt++ % 2 === 0) this.say('burn', '', 1.3); if (e.k === 'boing' && e.who === 'you') { if (++this.hops % 7 === 0) this.say('gum', '', .2); } if (e.k === 'land' || e.k === 'win') this.hops = 0; if (e.k === 'slapped' && !e.who) this.say('fling', '', .9);
    if (e.k === 'shoot' && ++this.shots % 26 === 25) this.say('paint'); if (e.k === 'warp' && s.trips % 12 === 9) this.say('loop', '', .1); if (e.k === 'win') { this.now = null; this.next = null; this.say(S.LV.name === 'Moving day' ? 'end' : s.time < 12 ? 'quick' : 'win', '', .35); }
  }
  // outside. She waits for nobody, but she does finish her sentence
  tell(k) { const list = TOUR[k]; if (!this.on || !list || this.now) return false; const id = 'tour ' + k, n = this.seen[id] = (this.seen[id] ?? -1) + 1; this.now = timing(k, list[n % list.length]); return true; }
  // busy: somebody else is explaining something right now, so she waits
  tick(dt, { busy = false, moving = true } = {}) {
    const s = this.s; if (!s) { if (this.now && (this.now.t += dt) > this.now.T) this.now = null; return; } this.t += dt; this.rest = Math.max(0, this.rest - dt); this.still = moving ? 0 : this.still + dt;
    if (this.now) { const n = this.now; n.t += dt; if (n.t > n.T) { this.now = null; this.rest = REST; } return; }
    if (this.next) { if (busy && this.next.k !== 'enter' && !LOUD.has(this.next.k)) { this.next = null; return; } if ((this.next.wait -= dt) > 0) return; const { k, extra, own } = this.next; this.next = null; const text = own || this.pick(k); if (text) this.now = timing(k, extra ? text + '|' + extra : text); return; }
    if (this.on && !s.won && this.snoop()) return;
    if (busy || this.rest > 0 || s.won) return; const hints = S.LV.hints || [];
    if (this.t > 80 + this.told * 75 && this.told < hints.length) { this.say('stuck', hints[this.told++]); return; } // (you've been here a while)
    if (this.still > 17) { this.still = 0; this.say('idle'); }
  }
  // have you ever been here before?
  snoop() {
    const all = NOSY[S.LV.name], where = S.LV.nosy; if (!all || !where) return false;
    for (const k in where) { const id = `nosy ${S.LV.name} ${k}`; if (this.seen[id] || !all[k] || ![where[k]].flat().some(b => S.inside(this.s.p.e, b))) continue; this.seen[id] = true; this.next = { k: 'nosy', wait: .4, own: all[k] }; return true; }
    return false;
  }
  // what's readable right now: the halves so far, letter by letter
  get captionRows() {
    const n = this.now;
    if (!n) return ['', ''];
    const visible = n.halves.map(h => n.t <= h.at ? '' : h.text.slice(0, Math.ceil((n.t - h.at) * SPEED)));
    return [visible[0], visible.slice(1).filter(Boolean).join(' ')];
  }
  get text() { return this.captionRows.join(' ').trimEnd(); }
  get part() { const n = this.now; return n ? n.halves.filter(h => n.t >= h.at).length : 0; }
}
export const SPEED = 46; // letters a second
function timing(k, text) { let t = 0; const halves = text.split('|').map((h, i) => { const at = t; t += h.length / SPEED + (i ? .55 : .85); return { text: h.trim(), at }; }); return { k, halves, t: 0, T: t + 1.5 + halves.at(-1).text.length * .042 }; }
