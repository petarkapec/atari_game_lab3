const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// konstante
const KANVAS_SIRINA = canvas.width;
const KANVAS_VISINA = canvas.height;

const REDOVI_CIGLE = 5;
const STUPCI_CIGLE = 10;

const RAZMAK_X_CIGLA = 30; // >= 30 px zadano u zadatkz
const RAZMAK_Y_CIGLA = 15; // >= 15 px isto

// minimalna širina palice (visina se preuzima iz VELICINA_PALICE)
const VELICINA_PALICE_MIN = { w: 25 };
const VELICINA_PALICE = { w: 110, h: 14 };
const POMAK_PALICE_OD_DNA = 34;

const VELICINA_LOPTE = 10; // kvadrat
const POCETNA_BRZINA_LOPTE = 4; // konstanta brzina
//nije bilo ovakvog zadatka ali ogranicavanjem brzine mi je lakse bilo proc igru
//lako se makne min funkcija gdje ogranicavam brzinu pa onda loptica moze ubrzavati beskonacno
const MAKS_BRZINA_LOPTE = 10;

const BOJE_CIGLI = [
    'rgb(153,51,0)',    
    'rgb(255,0,0)',     
    'rgb(255,153,204)', 
    'rgb(0,255,0)',     
    'rgb(255,255,153)'  
];

const STORAGE_KEY_BEST = 'najbolji';

// klase
class Cigla {
    constructor(x, y, w, h, boja) {
        this.x = x; 
        this.y = y; 
        this.w = w; 
        this.h = h;
        this.ziva = true;
        this.boja = boja;
    }

    iscrtaj(ctx) {
        if (!this.ziva) return;
        ctx.fillStyle = this.boja;
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.fillRect(this.x, this.y, this.w, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(this.x, this.y + this.h - 3, this.w, 3);
    }

    udaraKvadrat(kx, ky, kw, kh) {
        if (!this.ziva) return false;
        return !(kx + kw < this.x || kx > this.x + this.w || ky + kh < this.y || ky > this.y + this.h);
    }
}

class Palica {
    constructor() {
        this.w = Math.max(VELICINA_PALICE.w, VELICINA_PALICE_MIN.w);
        this.h = VELICINA_PALICE.h;
        this.x = (KANVAS_SIRINA - this.w) / 2;
        this.y = KANVAS_VISINA - POMAK_PALICE_OD_DNA;
        this.speed = 8;
        this.pomakLijevo = false;
        this.pomakDesno = false;
    }

    update() {
        if (this.pomakLijevo) this.x -= this.speed;
        if (this.pomakDesno) this.x += this.speed;
        if (this.x < 0) this.x = 0;
        if (this.x + this.w > KANVAS_SIRINA) this.x = KANVAS_SIRINA - this.w;
    }

    iscrtaj(ctx) {
        //pokusaj kvazi sjencanja
        ctx.fillStyle = '#eeeeee';
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(this.x, this.y, this.w, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(this.x, this.y + this.h - 3, this.w, 3);
    }
}

class Loptica {
    constructor(pocetniX, pocetniY) {
        this.size = VELICINA_LOPTE;
        this.x = pocetniX - this.size / 2;
        this.y = pocetniY - this.size;
        this.vx = 0;
        this.vy = 0;
        this.brzina = POCETNA_BRZINA_LOPTE;
        this.uPokretu = false;
    }

    postaviNaPalicu(palica) {
        this.x = palica.x + palica.w / 2 - this.size / 2;
        this.y = palica.y - this.size - 1;
    }
    //smjer odbijanja
    pokreniNasumicno45() {
        const dir = Math.random() < 0.5 ? -1 : 1;
        this.vx = dir * this.brzina;
        this.vy = -this.brzina;
        this.uPokretu = true;
    }

    update() {
        if (!this.uPokretu) return;
        this.x += this.vx;
        this.y += this.vy;
        if (this.x <= 0) { this.x = 0; this.vx = -this.vx; }
        if (this.x + this.size >= KANVAS_SIRINA) { this.x = KANVAS_SIRINA - this.size; this.vx = -this.vx; }
        if (this.y <= 0) { this.y = 0; this.vy = -this.vy; }
    }

    iscrtaj(ctx) {
        ctx.fillStyle = '#f8f8f8';
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(this.x, this.y, this.size, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(this.x, this.y + this.size - 2, this.size, 2);
    }

    kvadrat() { return { x: this.x, y: this.y, w: this.size, h: this.size }; }

    odbijOdPalice(palica) {
        const centarLopte = this.x + this.size / 2;
        const rel = (centarLopte - palica.x) / palica.w;
        this.vy = -Math.abs(this.brzina);
        this.vx = (rel < 0.5 ? -1 : 1) * this.brzina;
        this.y = palica.y - this.size - 0.1;
    }

    ubrzaj(mnozitelj = 1.1) {
        this.brzina = Math.min(MAKS_BRZINA_LOPTE, this.brzina * mnozitelj);
        const znakX = this.vx < 0 ? -1 : 1;
        const znakY = this.vy < 0 ? -1 : 1;
        this.vx = znakX * this.brzina;
        this.vy = znakY * Math.abs(this.brzina);
    }
}

class PoljeCigli {
    constructor() {
        this.cigle = [];
        const ukupniRazmakX = (STUPCI_CIGLE - 1) * RAZMAK_X_CIGLA;
        const raspolozivaSirina = KANVAS_SIRINA - 2 * 20 - ukupniRazmakX;
        // znam da pise da je u zadatku trebalo statican okvir ali lakse mi je bilo namjestit vizualno ako pripremim sve kao da ce igrica biti responzivna
        this.w = Math.floor(raspolozivaSirina / STUPCI_CIGLE);
        this.h = 22;
        this.offsetLeft = (KANVAS_SIRINA - (this.w * STUPCI_CIGLE + ukupniRazmakX)) / 2;
        // ovo sam proizvoljno naštimo da paše nekako vizualno offset od gornjeg ruba
        this.offsetTop = 70;
        this.izradi();
    }

    izradi() {
        this.cigle = [];
        for (let r = 0; r < REDOVI_CIGLE; r++) {
            for (let c = 0; c < STUPCI_CIGLE; c++) {
                const x = this.offsetLeft + c * (this.w + RAZMAK_X_CIGLA);
                const y = this.offsetTop + r * (this.h + RAZMAK_Y_CIGLA);
                const boja = BOJE_CIGLI[r % BOJE_CIGLI.length];
                this.cigle.push(new Cigla(x, y, this.w, this.h, boja));
            }
        }
    }

    iscrtaj(ctx) {
        this.cigle.forEach(b => b.iscrtaj(ctx));
    }

    provjeriSudare(loptica) {
        const kv = loptica.kvadrat();
        for (let i = 0; i < this.cigle.length; i++) {
            const cigla = this.cigle[i];
            if (!cigla.ziva) continue;
            if (cigla.udaraKvadrat(kv.x, kv.y, kv.w, kv.h)) {
                const overlapX = Math.min(kv.x + kv.w, cigla.x + cigla.w) - Math.max(kv.x, cigla.x);
                const overlapY = Math.min(kv.y + kv.h, cigla.y + cigla.h) - Math.max(kv.y, cigla.y);

                if (Math.abs(overlapX - overlapY) < 2) {
                    loptica.vx = -loptica.vx;
                    loptica.vy = -loptica.vy;
                    loptica.ubrzaj(1.08);
                } else if (overlapX > overlapY) {
                    loptica.vy = -loptica.vy;
                } else {
                    loptica.vx = -loptica.vx;
                }

                cigla.ziva = false;
                return { pogodak: true };
            }
        }
        return { pogodak: false };
    }

    preostale() {
        return this.cigle.filter(c => c.ziva).length;
    }
}

/* // main
let palica, polje, loptica;
let score = 0;
let best = 0;
let pocetakEkran = true;
let kraj = false;
let pobjeda = false;
 */

// kontroler za tipke koji spaja i ima event listner
function bindEvents() {
    window.addEventListener('keydown', (e) => {
        if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') palica.pomakLijevo = true;
        if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') palica.pomakDesno = true;
        if (e.code === 'Space') {
            if (pocetakEkran) {
                pocetakEkran = false;
                loptica.postaviNaPalicu(palica);
                loptica.pokreniNasumicno45();
            } else if (kraj || pobjeda) {
                resetiraj();
            }
            e.preventDefault();
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowLeft' || e.key === 'a' || e.key === 'A') palica.pomakLijevo = false;
        if (e.code === 'ArrowRight' || e.key === 'd' || e.key === 'D') palica.pomakDesno = false;
    });
}

function crtajPozadinu() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, KANVAS_SIRINA, KANVAS_VISINA);
}

function crtajHUD() {
    ctx.fillStyle = '#fff';
    ctx.font = '16px Helvetica, Verdana, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Score: ' + score, 20, 20);
    ctx.fillText('MAX: ' + best, KANVAS_SIRINA - 100, 20);
}

function crtajPocetniEkran() {
    crtajPozadinu();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 36px Helvetica, Verdana, sans-serif';
    ctx.fillText('BREAKOUT', KANVAS_SIRINA / 2, KANVAS_VISINA / 2 - 19);
    ctx.font = 'italic bold 18px Helvetica, Verdana, sans-serif';
    ctx.fillText('Press SPACE to begin', KANVAS_SIRINA / 2, KANVAS_VISINA / 2 + 19);
    crtajHUD();
}
//game logic sto se desava unutar svakog frejma u igrici sto nam je omogucila bozanstvena funkcija requestAnimationFrame
function update() {
    if (pocetakEkran || kraj || pobjeda) {
        if (!loptica.uPokretu) loptica.postaviNaPalicu(palica);
        palica.update();
        return;
    }

    palica.update();
    loptica.update();


    // kolizija palice i loptice
    const kv = loptica.kvadrat();
    if (kv.y + kv.h >= palica.y && kv.y <= palica.y + palica.h &&
        kv.x + kv.w >= palica.x && kv.x <= palica.x + palica.w &&
        loptica.vy > 0) {
        loptica.odbijOdPalice(palica);
    }

    // count sistem za brojanje poena
    const res = polje.provjeriSudare(loptica);
    if (res.pogodak) {
        score += 1;
        if (score > best) {
            best = score;
            localStorage.setItem(STORAGE_KEY_BEST, String(best));
        }
    }

    // fail
    if (loptica.y > KANVAS_VISINA) {
        kraj = true;
        loptica.uPokretu = false;
    }

    // WIN
    if (polje.preostale() === 0) {
        pobjeda = true;
        loptica.uPokretu = false;
    }
}


//grafika

function draw() {
    crtajPozadinu();
    polje.iscrtaj(ctx);
    palica.iscrtaj(ctx);
    loptica.iscrtaj(ctx);
    crtajHUD();

    if (pocetakEkran) {
        crtajPocetniEkran();
    }

    // i dalje je moguce micati pad

    if (kraj) {
        ctx.fillStyle = 'yellow';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 40px Helvetica, Verdana, sans-serif';
        ctx.fillText('GAME OVER', KANVAS_SIRINA / 2, KANVAS_VISINA / 2);
        ctx.font = '16px Helvetica, Verdana, sans-serif';
        ctx.fillText('Press SPACE to restart', KANVAS_SIRINA / 2, KANVAS_VISINA / 2 + 44);
    }

    if (pobjeda) {
        ctx.fillStyle = 'yellow';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = 'bold 40px Helvetica, Verdana, sans-serif';
        ctx.fillText('YOU WIN!', KANVAS_SIRINA / 2, KANVAS_VISINA / 2);
        ctx.font = '16px Helvetica, Verdana, sans-serif';
        ctx.fillText('Press SPACE to restart', KANVAS_SIRINA / 2, KANVAS_VISINA / 2 + 44);
    }
}


//postavi sve dafaulte
function resetiraj() {
    palica = new Palica();
    polje = new PoljeCigli();
    loptica = new Loptica(palica.x + palica.w / 2, palica.y);
    score = 0;
    kraj = false;
    pobjeda = false;
    pocetakEkran = true;
}

//glavna logika
function petlja() {
    update();
    draw();
    requestAnimationFrame(petlja);
}

function initGame() {
    palica = new Palica();
    polje = new PoljeCigli();
    loptica = new Loptica(palica.x + palica.w / 2, palica.y);
    score = 0;
    best = Number(localStorage.getItem(STORAGE_KEY_BEST) || '0'); // vadi iz lokalnog spremnika ako nema
    pocetakEkran = true;
    kraj = false;
    pobjeda = false; // inicijaliziraj pocetnepodatke
    bindEvents(); // dodaj eventlistener za kontrole
    crtajPocetniEkran(); // prvo crtanje
    requestAnimationFrame(petlja);
}

// inicijalizacija igre
initGame();
