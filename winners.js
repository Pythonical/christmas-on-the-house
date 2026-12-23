/*
  THE WINNERS LIST
  This is the only file you need to change after a draw.
  Open it in a plain text editor such as Notepad or TextEdit, not Word.

  TO ADD WINNERS
  1. Start a new line under the last name in the list below.
  2. Copy one of these headings and change only the number and the date.
     The date is the day the winners were announced.

        WEEK 2 - 19 December 2026
        DECEMBER MONTHLY DRAW - 5 January 2027
        JANUARY MONTHLY DRAW - 5 February 2027
        GRAND FINAL DRAW - 5 March 2027

  3. Paste the names under the heading, one name on each line.
     From Excel, copy only the name columns, without the title row.
     To show what someone won, add a | and the prize after their name:

        Full Name | Smart TV

  4. Save the file. Then open index.html from the same folder and check that:
     - the names are under the right week or draw
     - the number of winners at the top of the page has gone up by exactly the
       number of names you added.
  5. Put this file on the website in place of the old one. Keep its name,
     winners.js. Then check the page on the website too.

  NAMES ONLY
  Anyone can read this file, so never paste phone numbers, addresses or account
  numbers here.

  IF THE PAGE SAYS "THE LIST COULD NOT LOAD"
  Undo your last change. The list must start and end with a ` mark and have no
  other ` in it, so write names like N'Dlovu with a ' instead.

  TO SHARE ONE WEEK
  The page opens on the newest week. To link to another one, add #week-1 (or any
  week number) to the end of the page's address.
*/

window.WINNERS = `

WEEK 1 - 12 December 2026

Patricia Phiri
Tracy Duplooy
Chido Viola Masanzu
Ken Sharpe
Yvonne Nhetekwa
Trish N Majachani
Walter Makuwere
Duduzile Ndlovu
Sydney Farayi
Ngonidzashe Morrice
Eric Musiyazviriyo
Sacha Makanaka Mashingaidze
Obey Emmanuel Mafunde
Rory Mcwade
Farisai Chitsva
Courage Chigerwe
Gracious Masuka
Patricia Mungwadzi-Musemesi
Darlington Mtomba
Stembile Kamutando

`;

// The web address of the full terms and conditions, starting with https://
// A link to them appears on the page once this is filled in.
window.TERMS_LINK = "";
