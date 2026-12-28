'use strict';
/* The Lantern Cup: eight rivals, each in their own corner of the valley, and each a little better than the last. */
const Cup=(()=>{
/* look: coat, skin and hat colours. m: how the rival's team is stronger or weaker than yours. */
const RIVALS=[
  {n:'Tansy Reed',place:'green',team:['cobbit','fernip'],skill:.12,m:{hp:.92,atk:.88},look:{coat:0xd9a441,skin:0xd9a47a,hat:0x7a3b2c},hi:'My first cup too! Shall we just see what happens?',bye:'That was wonderful. Go on, light the next one.'},
  {n:'Old Perrin',place:'jetty',team:['lilybara','lumibbit'],skill:.25,m:{hp:1.0,atk:.94},look:{coat:0x35606e,skin:0xf0c8a4,hat:0xd8d2c4},hi:'I have fished this shore for sixty years. Patience usually wins.',bye:'Ha! Patience usually wins. Usually.'},
  {n:'Bracken Holt',place:'glade',team:['fernip','hedgeron','thicketusk'],skill:.30,m:{hp:.84,atk:.88},look:{coat:0x4a6b35,skin:0x8a5636,hat:0x2f3b22},hi:'Mind the ferns. They mind you.',bye:'The forest likes you. I can tell.'},
  {n:'Joss Ember',place:'square',team:['huffbelly','cindle','smoldrin'],skill:.42,m:{hp:.90,atk:.92},look:{coat:0xa63d32,skin:0xb67c50,hat:0x2a2422},hi:'Whole village is watching. No pressure!',bye:'Best show we’ve had in years. Take a bow.'},
  {n:'Skye Arden',place:'heron',team:['zephyrail','veilmoth','nimbaleen'],skill:.55,m:{hp:.94,atk:.96},look:{coat:0x7f93c9,skin:0xf0c8a4,hat:0xe8e2d2},hi:'You’ll hear us before you see us.',bye:'Well flown. Wherever you go next, go fast.'},
  {n:'Marlo Finch',place:'eastwater',team:['frostoat','gloamowl','lilybara'],skill:.68,m:{hp:1.05,atk:1.04},look:{coat:0x2f6f73,skin:0x5b3825,hat:0xb9c4cc},hi:'I watched your last three matches. Twice.',bye:'I had a plan for everything except that.'},
  {n:'Ida Stone',place:'table',team:['cobbit','amethorn','gargruff'],skill:.82,m:{hp:1.12,atk:1.08},look:{coat:0x6d5a86,skin:0xb67c50,hat:0x46414f},hi:'Nobody has moved us this year. You may try.',bye:'So that is what moving feels like. Go. Finish it.'},
  {n:'The Lamplighter',place:'moon',team:['gloamowl','smoldrin','murkmantle'],skill:.95,m:{hp:1.10,atk:1.10,boss:{murkmantle:1.35}},look:{coat:0x2b2833,skin:0x8a5636,hat:0x15131a},hi:'Seven lanterns lit. This one has been dark a long time.',bye:'Look at it burn. It was only waiting for someone patient enough.'}];
return{RIVALS}})();
if(typeof module!=='undefined')module.exports=Cup;
