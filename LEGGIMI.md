# Sito L'Autobella

Sito vetrina di una pagina per L'Autobella Snc (Montecosaro Scalo), con i prodotti in 3D che si muovono mentre scorri.

## Cartelle

| File | Cosa c'è |
|---|---|
| `index.html` | Tutti i testi della pagina, gli orari e l'informativa privacy |
| `css/stile.css` | Colori, caratteri e impaginazione (versione computer e telefono) |
| `js/sito.js` | Il codice del sito: animazione 3D, "Aperto adesso / Ora chiuso", indice, informativa |
| `js/librerie-three.min.js` | three.js, la libreria per il 3D (licenza MIT, non va modificata) |
| `js/modelli-3d.js` | I modelli 3D già pronti per il sito |
| `modelli/*.glb` | Gli stessi modelli come file 3D normali (si aprono con Blender) |
| `fonts/` | I caratteri Fraunces e DM Sans (licenza SIL OFL) |

Il sito si apre anche facendo doppio clic su `index.html`, senza server.

## Cose da fare prima di pubblicarlo

1. **Partita IVA**: in `index.html` cerca `00000000000 (da inserire)` e scrivi quella vera. Per legge deve stare sul sito di un'azienda.
2. **Informativa privacy**: in `index.html` (in fondo, nel riquadro `<dialog id="privacy">`) aggiungi il nome del fornitore di hosting. Va fatta controllare dal commercialista o consulente del negozio.
3. **Crediti**: le righe nel piede della pagina sui modelli 3D (licenza CC BY 4.0) e sui caratteri **devono restare**: sono la condizione per poterli usare.

## Cambiare gli orari

Gli orari stanno in due punti, da cambiare tutti e due:

- `index.html`, la tabella `<table id="orari">` (quello che si legge);
- `js/sito.js`, l'oggetto `ORARI` in alto (quello che serve per "Aperto adesso"). Gli orari sono in minuti dalla mezzanotte: 8:45 = 525, 12:45 = 765, 16:00 = 960, 19:45 = 1185. Il giorno 0 è la domenica.

## Pubblicarlo

Basta caricare tutta la cartella così com'è su qualsiasi hosting (Aruba, Netsons, Netlify, ecc.): non serve database né PHP.
Il sito non usa cookie e non carica niente da altri siti, quindi non serve il banner dei cookie.
