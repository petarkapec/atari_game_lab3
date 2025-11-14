/* nekekav overview koda : ovdje sam implementirao nekakav krnji MVC kao sto sam ucio na predmetu 
oblikovni obrasci i to mi je dosta pomoglo da ovo nekako organizirano koliko toliko sredim 
imamo 3 komponente samog koda znaci nekakav kontroler nasa funkcija bindevents koja postavlja eventlistener 
za pritiske samih gumbiju pa imamo nekakav model koji bi nam bile klase i na kraju view sto bi bilo ovo
crtanje po canvasu. Jako jednostavan game design glavna mašinerija same animacije se krije u 
funkciji requestAnimationFrame() koja po svakom frejmu unutar browsera kreira novu situaciju i iznova crta 
razlicite elemente. Da si olaksam samo pracenje cigli osim sto smo na predavanju ucili ono kreiranje ponavljajucih elemenata 
u htmlu nekako sam nasao bolji nacin da kreiram tvornicu cigli koja instancira vec gotove objekte cigle i drzi njihove 
reference u svojoj matrici pa sam imao pregled kako se dogadja koja kolizija s njima da ih micem sa platna, dodajem Bodove ,
ubrzavam lopticu i tako dalje ostatak implementacija matematika za same kolizije nacine mjenjanja smjera loptice mozete pronaci ispod u kodu. Imam 
par glavnih klasa kao sto su cigla palica loptica i polje cigli sa kojima je znatno lakse operirati nego da sam te sve vrijednosti drzao po nekakvim 
varijablama. oni su taj takozvani model te imaju svoje metode za update odnosno ponasanje neko koje je uvjetovano posebnim eventima (kolizija pritisak tipke
etc) */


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
        //pozicije ciglice
        this.x = x; 
        this.y = y; 
        // sirina i visina
        this.w = w; 
        this.h = h;
        // bool sluzi za counting i da znam jel prikazujem
        this.ziva = true;
        // kozmetika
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
        //dimenzije
        this.w = Math.max(VELICINA_PALICE.w, VELICINA_PALICE_MIN.w);
        this.h = VELICINA_PALICE.h;
        //pozicija
        this.x = (KANVAS_SIRINA - this.w) / 2;
        this.y = KANVAS_VISINA - POMAK_PALICE_OD_DNA;
        //konstanta neka brzina kaj sam dobio eksperimentiranjem da je ugodno za igrat
        this.speed = 8;
        //boolovi da se zna u koju stranu dodajem brzinu
        this.pomakLijevo = false;
        this.pomakDesno = false;
    }

    update() {
        if (this.pomakLijevo) this.x -= this.speed;
        if (this.pomakDesno) this.x += this.speed;

        //osiguraj da mi palica ne pobjegne iz igrice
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
        //pozicije
        this.x = pocetniX - this.size / 2;
        this.y = pocetniY - this.size;
        //brzine izrazene u komponentnama
        this.vx = 0;
        this.vy = 0;
        //skalar brzine
        this.brzina = POCETNA_BRZINA_LOPTE;
        //bool da znam kako da upravljam ovisno jel se krece il ne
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
    // tu sam si napravio funkciju kao nekakv malo jači getter da mie lakše baratat s kolizijama
    // realno sam mogo sve pojedinacno dohvatit dolje al ovak je preglednije
    kvadrat() { return { x: this.x, y: this.y, w: this.size, h: this.size }; }


    //malo jača matiša za pravilno odbijanje lopte nadjem centar lopte i poziciju pa ju znam otkud odbit vx mi je brzina po x osi pa znam gdje treba odgurnut
    odbijOdPalice(palica) {
        const centarLopte = this.x + this.size / 2;
        const rel = (centarLopte - palica.x) / palica.w;
        this.vy = -Math.abs(this.brzina);
        this.vx = (rel < 0.5 ? -1 : 1) * this.brzina;
        this.y = palica.y - this.size - 0.1;
    }
    //najbolje ubrzat po 10 posto svaki put da se ne desi šumaher nakon 8 cigle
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
    // radim matricu cigle i sve spremam unutra da se to fino zabilježi
    izradi() {
        this.cigle = [];
        for (let r = 0; r < REDOVI_CIGLE; r++) {
            for (let c = 0; c < STUPCI_CIGLE; c++) {
                const x = this.offsetLeft + c * (this.w + RAZMAK_X_CIGLA);
                const y = this.offsetTop + r * (this.h + RAZMAK_Y_CIGLA);
                //šaltanje boja po zadatku ali i da se mogu lagano nove ubaciti
                const boja = BOJE_CIGLI[r % BOJE_CIGLI.length];
                this.cigle.push(new Cigla(x, y, this.w, this.h, boja));
            }
        }
    }

    iscrtaj(ctx) {
        this.cigle.forEach(b => b.iscrtaj(ctx));
    }
    // klasicna for petlja pogleda poziciju i dimenziju cigli poziciju i dimenziju loptice tu nam dodje korisna ona funkcija kvadrat od prije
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

                    loptica.ubrzaj(1.1);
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

//tu je ovaj graficki dio koriste se klasicne funkcije fillRect fillTExt fillStyle koje su obradjene na predavanjima dosta intuitivno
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
    //ako je nesto sto nije igra vrati lopticu da ne skakuce jadna po platnu
    //nekakav primitivni oblikovni obrazac stejtova
    if (pocetakEkran || kraj || pobjeda) {
        if (!loptica.uPokretu) loptica.postaviNaPalicu(palica);
        palica.update();
        return;
    }

    //ako se nesto promjenilo od smjera brzine ili pozicije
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

    // ovo sam mogo i sa cssom za pozadinu ali ovako je lakse upravljat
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
