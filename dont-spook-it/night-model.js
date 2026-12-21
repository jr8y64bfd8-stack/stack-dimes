// Night runs on the game clock. Only permanent rewards touch storage.
class NightModel {
  constructor() {
    let save;
    try { save = JSON.parse(localStorage.getItem('spook-night-v1')); } catch {}
    const count = (n, cap) => Number.isSafeInteger(n) && n >= 0 ? Math.min(n, cap) : 0;
    this.points = count(save?.points, Number.MAX_SAFE_INTEGER);
    this.best = count(save?.best, 3);
    this.team = Array.from({length:5}, (_,i) => {
      const s = save?.team?.[i];
      return {strength:count(s?.strength,5), vitality:count(s?.vitality,5), instinct:count(s?.instinct,5)};
    });
    this.events = [];
    this.select(0, 0);
  }

  save() {
    const {points,best,team} = this;
    try { localStorage.setItem('spook-night-v1', JSON.stringify({points,best,team})); } catch {}
  }

  select(coat, hearts = 0) {
    if (!Number.isInteger(coat) || !this.team[coat]) return false;
    this.coat = coat;
    this.hearts = Number.isFinite(hearts) ? Math.max(0, Math.min(5, hearts)) : 0;
    this.stats = this.team[coat];
    this.phase = 'ready';
    this.wave = 1;
    this.events.length = 0;
    this.enemyHp = this.enemyMax = 0;
    this.hp = this.maxHp;
    this.cooldown = this.dodgeCooldown = this.dodgeTime = this.flurry = 0;
    return true;
  }

  get maxHp() { return 100 + 12*this.stats.vitality + Math.round(5*this.hearts); }
  get damage() { return 8 + this.stats.strength + Math.round(this.hearts*.6); }
  get specialName() { return ['Flurry','Ambush','Charge','Stun','Acorns'][this.coat]; }
  get specialHint() {
    return ['Strike faster for 3s','Extra damage during a warning','Hit hard and push back',
      'Delay the next attack','Quick recharge'][this.coat];
  }

  upgrade(stat) {
    if (!['ready','lost','won'].includes(this.phase) || this.points < 1 ||
        !['strength','vitality','instinct'].includes(stat) || this.stats[stat] >= 5) return false;
    this.points--;
    this.stats[stat]++;
    if (this.phase === 'ready') this.hp = this.maxHp;
    this.save();
    return true;
  }

  start() {
    if (this.phase === 'fight' || this.phase === 'between') return false;
    this.select(this.coat, this.hearts);
    this.spawn();
    return true;
  }

  spawn() {
    this.phase = 'fight';
    this.enemyMax = this.enemyHp = [60,96,138][this.wave-1];
    this.swing = .65;
    this.attack = 2.5;
    this.events.push('spawn');
  }

  get warning() { return this.phase === 'fight' && this.attack <= .85; }

  dodge() {
    if (this.phase !== 'fight' || this.dodgeCooldown > 0) return false;
    this.dodgeTime = .9;
    this.dodgeCooldown = 1.8;
    this.events.push('dodge');
    return true;
  }

  special() {
    if (this.phase !== 'fight' || this.cooldown > 0) return false;
    this.cooldown = (this.coat === 4 ? 3 : 5) - this.stats.instinct*.25;
    this.events.push('special');
    let power;
    switch (this.coat) {
      case 0: this.flurry = 3; this.swing = Math.min(.35,this.swing); power = 1.5; break;
      case 1: power = this.warning ? 4.5 : 2.8; break;
      case 2: this.attack += .65; power = 3; break;
      case 3: this.attack += 1.65; power = 2; break;
      case 4: power = 2; break;
    }
    this.strike(Math.round(power*this.damage));
    return true;
  }

  strike(amount) {
    this.enemyHp = Math.max(0,this.enemyHp - amount);
    if (this.enemyHp) return;
    this.events.push('burst');
    this.points = Math.min(Number.MAX_SAFE_INTEGER,this.points + 1);
    this.best = Math.max(this.wave,this.best);
    this.save();
    this.phase = this.wave === 3 ? 'won' : 'between';
    if (this.phase === 'won') this.events.push('won');
    else this.rest = 1.8;
  }

  step(dt) {
    if (!(dt > 0) || !Number.isFinite(dt) || !['fight','between'].includes(this.phase)) return;
    // Ignore long browser stalls so incoming attacks always have a visible cue.
    dt = Math.min(.1,dt);
    this.cooldown = Math.max(0,this.cooldown-dt);
    this.dodgeCooldown = Math.max(0,this.dodgeCooldown-dt);
    this.dodgeTime = Math.max(0,this.dodgeTime-dt);
    this.flurry = Math.max(0,this.flurry-dt);
    if (this.phase === 'between') {
      this.rest -= dt;
      if (this.rest <= 0) {
        this.wave++;
        this.hp = Math.min(this.maxHp,this.hp+12);
        this.spawn();
      }
      return;
    }
    this.swing -= dt;
    this.attack -= dt;
    if (this.swing <= 0) {
      this.swing += this.flurry > 0 ? .42 : 1;
      this.events.push('hit');
      this.strike(this.damage);
      if (!this.enemyHp) return;
    }
    if (this.attack <= 0) {
      this.attack += [2.65,2.35,2.05][this.wave-1];
      if (this.dodgeTime > 0) this.events.push('evade');
      else {
        this.events.push('hurt');
        this.hp = Math.max(0,this.hp-[16,21,28][this.wave-1]);
        if (!this.hp) {
          this.phase = 'lost';
          this.events.push('lost');
        }
      }
    }
  }
}
