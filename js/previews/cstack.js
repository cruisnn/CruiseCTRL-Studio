CRUISE.preview("cstack", (art, ctx) => {
"use strict";

/* Artwork adapted from CStacK Explorer, https://github.com/cruisnn/cstack-explorer
MIT License

Copyright (c) 2026 cruisnn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
function gradient(id,colors,vertical=false) {
  return '<linearGradient id="'+id+'" x2="'+(vertical?0:1)+'" y2="'+(vertical?1:0)+'">'+colors.map((c,i)=>'<stop offset="'+i/(colors.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>';
}

const letters=[
  [9,13,-5,'M103 27C93 8 78 3 57 3 22 3 2 30 2 67S24 130 60 130C85 130 106 115 106 98Q106 83 90 80C78 78 75 95 61 95Q41 95 41 66C41 44 50 37 61 37C76 37 77 52 91 48Q110 44 103 27Z'],
  [116,11,3,'M98 28C90 9 69 3 51 3C22 3 5 18 5 41C5 82 65 74 65 90Q65 99 52 99C37 99 31 86 17 87Q1 89 3 104C6 120 29 130 51 130C82 130 103 114 103 89C103 48 43 57 43 41Q43 33 54 33C65 33 75 47 89 43Q101 40 98 28Z'],
  [221,32,-5,'M16 26V15Q16 1 33 1Q51 1 51 15V26H64Q77 26 77 41Q77 55 63 55H51V71Q51 82 64 80Q77 77 78 90C80 101 68 109 49 109Q16 109 16 74V55H12Q2 55 2 41Q2 26 16 26Z'],
  [303,47,3,'M67 10C56 -2 3 -1 3 49C3 97 49 105 68 86C76 101 101 93 101 79V20C101 3 80 -2 67 10ZM53 32C34 32 34 66 53 66C72 66 72 32 53 32Z'],
  [409,48,-4,'M87 21Q75 2 50 2C22 2 3 22 3 50C3 79 24 96 51 96C73 96 91 82 89 69Q87 56 74 56C65 56 63 66 52 66Q38 66 38 49Q38 32 52 32C62 32 65 43 75 42Q94 40 87 21Z'],
  [506,12,5,'M4 21Q4 3 24 3Q43 3 43 21V48L73 11Q85 -3 99 8Q115 20 104 34L76 64L105 98Q118 114 101 126Q86 136 72 120L43 82V111Q43 130 24 130Q4 130 4 111Z']
];
function lettering(){
  const cuts=letters.map(([x,y,r,d],i)=>'<g transform="translate('+x+' '+y+') rotate('+r+' 48 60)"><g id="glyph'+i+'"><path d="'+d+'" fill="#131237" stroke="#131237" stroke-width="12" transform="translate(0 9)"/>'+
    '<path d="'+d+'" fill="'+(i>1&&i<5?'#ed792e':'#9f9cec')+'" stroke="#131237" stroke-width="7" transform="translate(0 6)"/>'+
    '<path d="'+d+'" fill="url(#'+(i>1&&i<5?'honey':'milk')+')" stroke="#131237" stroke-width="5"/>'+
    '<path d="'+d+'" transform="translate(0 2)" stroke="#fff" stroke-opacity=".52" stroke-width="3" fill="none" stroke-dasharray="12 5 3 800"/></g></g>').join('');
  return '<svg viewBox="-8 -4 646 177" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"><defs>'+gradient('milk',['#fffef4','#fffce5','#dddafa'],true)+gradient('honey',['#fff193','#ffcf53','#ffac4c'],true)+'</defs><g id="word">'+cuts+'</g></svg>';
}
function sparkle(x,y,s,color){
  return '<path transform="translate('+x+' '+y+') scale('+s+')" fill="'+color+'" d="M0-12Q2-1 10 0Q1 2 0 12Q-2 1-10 0Q-1-2 0-12Z"/>';
}

let unique=0;
const id=()=> 's'+(++unique)+'_';
function title(x,y,w){
 const p=id();
 return '<g transform="translate('+x+' '+y+') scale('+(w/646)+')">'+lettering().replace('<svg ','<svg width="646" height="177" ').replace(/id="/g,'id="'+p).replace(/url\(#/g,'url(#'+p)+'</g>';
}

const names=['Communication','Testing','Evidence','Decisions','Delivery'];
const schemes=[
 ['#ffaba1','#ff4868','#851435','#340f43'],
 ['#94ffff','#20dce8','#1663c0','#181645'],
 ['#e4c5ff','#be83ff','#6230bd','#201043'],
 ['#fff59a','#ffae3c','#da492b','#470e3c'],
 ['#b9ffbf','#47e39f','#09857b','#071f3a']
];
const foil=['#fff3a6','#f695c8','#9794ff','#68ffff','#fcffd9','#ffc071','#cd76ff','#69f8ff','#ffef97'];
const repeat=(n,f)=>Array.from({length:n},(_,j)=>f(j)).join('');
function pal(i,prefix='shell'){
  const [bright,deep]=[['#ff9396','#fb516c'],['#7bf7f4','#20bfcf'],['#d9b5ff','#9864ee'],['#ffe686','#ffa83c'],['#98f5be','#36b686']][i];
  const id=prefix+i, fill='url(#'+id+')';
  const shell=[
    'M27 105C27 56 70 35 120 39C179 43 207 78 196 126C190 157 159 178 121 178L83 198Q74 201 79 171Q24 158 27 105Z',
    'M30 105Q30 56 90 56H133Q194 56 194 109V139Q193 177 143 180H82Q30 178 30 138Z',
    'M37 83L44 34Q46 18 60 27L92 53Q111 49 135 54L169 26Q181 17 185 34L191 83Q209 104 201 137Q192 178 117 182Q37 181 26 137Q18 106 37 83Z',
    'M62 79C24 6 69 -2 92 64Q109 59 130 64C140 4 178 -7 172 34L162 78Q201 92 194 139Q187 182 110 182Q38 182 30 139Q22 100 62 79Z',
    'M36 80Q36 56 60 56H164Q188 56 188 80V153Q188 177 164 177H60Q36 177 36 153Z'
  ][i];
  const extras=[
    '<path d="M52 72Q70 52 103 53" stroke="#ffebe0" stroke-width="8" fill="none"/><circle cx="43" cy="86" r="4" fill="white" stroke="none"/>',
    '<path d="M114 51V43M78 68H99" stroke="#d4ffff" stroke-width="7"/><path d="M104 186l5 16 8-16" fill="#fff098"/>',
    '<path d="M52 64l4-23 19 18M150 59l23-18 3 25" fill="#ffb7bd" stroke="none"/><path d="M82 69q23-9 50-2" fill="none" stroke="#f6dfff" stroke-width="6"/>',
    '<path d="M75 67Q59 38 64 32M145 62L156 30" stroke="#ff9a64" stroke-width="10"/><path d="M65 90q15-13 38-13" stroke="#fff4ad" fill="none" stroke-width="7"/>',
    '<path d="M41 69L96 101Q112 111 128 101L183 69Q180 56 164 56H61Q46 56 41 69Z" fill="#d8ffdf" stroke-width="5"/><path d="M45 168l26-19m108 19-26-19" fill="none" stroke-width="4"/><circle cx="112" cy="100" r="12" fill="#ff987c" stroke-width="4"/>'
  ][i];
  const behind=[
    '<path d="M42 136Q3 133 17 161Q25 173 47 152M178 146Q212 165 211 136Q209 118 187 124" fill="'+fill+'"/>',
    '<path d="M111 60L128 28" stroke-width="8"/><circle cx="129" cy="25" r="12" fill="#ffdf63"/><rect x="14" y="92" width="28" height="49" rx="12" fill="'+fill+'"/><rect x="181" y="92" width="28" height="49" rx="12" fill="'+fill+'"/><path d="M69 173Q82 213 94 176M125 176Q141 210 152 170" fill="'+fill+'"/>',
    '<path d="M169 155C224 190 228 88 202 112" stroke-width="19" fill="none"/><path d="M169 155C224 190 228 88 202 112" stroke-width="10" stroke="'+deep+'" fill="none"/>',
    '<ellipse cx="77" cy="178" rx="15" ry="13" fill="'+fill+'"/><ellipse cx="146" cy="178" rx="15" ry="13" fill="'+fill+'"/>',
    '<g fill="#fff9e7"><path d="M50 106Q-8 38 4 92L14 106Q-1 113 21 129Q13 143 46 145Z"/><path d="M174 106Q232 38 220 92L210 106Q225 113 203 129Q211 143 178 145Z"/></g>'
  ][i];
  const bot=i===1||i===2;
  const ink=bot?(i===1?'#74ffff':'#fff3fc'):'#24183e';
  const eyes=[-1,1].map((dir)=>{
    const x=112+dir*(bot?34:32), y=i===3||i===4?124:114;
    return '<g class="eyes"><ellipse cx="'+x+'" cy="'+y+'" rx="'+(bot?9:8)+'" ry="14" fill="'+ink+'"/><circle cx="'+(x-2)+'" cy="'+(y-6)+'" r="3" fill="white"/></g>'+
      '<path class="happy" d="M'+(x-11)+' '+(y+2)+'q11-19 22 0" stroke="'+ink+'" stroke-width="7" fill="none"/>'+
      '<ellipse cx="'+(x+dir*14)+'" cy="'+(y+19)+'" rx="11" ry="5.5" opacity=".85" fill="'+(i===0?'#dc3959':'#ff869c')+'"/>';
  }).join('');
  const mouth=['M100 131q12 16 24 0','M104 132q8 10 16 0','M100 131q6 10 12 0q6 10 12 0','M100 141q12 19 24 0Z','M101 139q11 15 22 0'][i];
  const hand=i===0||i===4?'':'<g class="paws" fill="'+fill+'"><path d="M40 132Q25 111 15 129Q6 148 32 162Q54 166 51 149Z"/><path d="M182 132Q193 105 205 116Q222 129 202 154Q182 168 176 148Z"/></g>';
  const gear=[
    '<g fill="none" stroke="#2a1b43" stroke-width="6"><circle cx="80" cy="115" r="25"/><circle cx="144" cy="115" r="25"/><path d="M105 112q7-6 14 0M55 111l-14-6M169 111l14-6"/></g>',
    '<path fill="#ffe568" d="M127 32L109 30 142 -9 136 12 154 12 118 49Z"/><path d="M60 107l19-12m-15 20 12-8" stroke="white" stroke-width="3"/>',
    '<path fill="#ffcf47" d="M84 69L71 29 98 42 114 14 130 42 155 29 143 69Z"/><path d="M105 52l9-13 9 13-9 12Z" fill="#fe7799" stroke-width="3"/>',
    '<path d="M38 98Q114 67 186 100L179 81Q111 47 44 79Z" fill="#ff7166"/><path d="M108 81L94 79 123 48 117 66 130 66 102 98Z" fill="#fff18f" stroke-width="4"/>',
    '<path d="M53 60Q63 20 112 20T171 60Z" fill="#658aff"/><path d="M51 57H176Q164 86 107 75L51 66Z" fill="#4352ac"/>'+sparkle(113,43,1.1,'#ffdf60')
  ][i];
  return '<svg class="buddy" viewBox="0 0 224 222" aria-hidden="true"><defs>'+gradient(id,['#fff7e7',bright,bright,deep],true)+'</defs>'+
    '<g class="boost">'+sparkle(20,49,1.7,'#ffef83')+sparkle(193,26,1.1,'#fff')+'<path fill="#ffd861" stroke="#fff5ab" stroke-width="4" d="M16 161L-5 106L22 120L6 45L56 79L50 9L103 52L130 -12L149 57L210 18L192 85L232 60L218 150L173 184H48Z"/></g>'+
    '<g stroke="#161337" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">'+behind+'<path d="'+shell+'" fill="'+fill+'"/>'+extras+
    (bot?'<rect x="48" y="82" width="128" height="73" rx="32" fill="#191932" stroke="#141333" stroke-width="4"/><path d="M63 99q5-9 24-9h34" fill="none" stroke="#41446c" stroke-width="4"/>':'')+
    '<g stroke="none">'+eyes+'<path d="'+mouth+'" stroke="'+ink+'" stroke-width="5" fill="'+(i===3?'#ef6d75':'none')+'"/></g>'+hand+
    '<g class="badge">'+gear+'</g></g></svg>';
}
function face(i,x,y,w,angle=0){
 return '<g class="cast" data-face="'+i+'" transform="translate('+x+' '+y+') rotate('+angle+')"><g class="move">'+pal(i,id()).replace('<svg ','<svg x="'+(-w/2)+'" y="'+(-w/2)+'" width="'+w+'" height="'+w+'" ')+'</g></g>';
}
function card(i){
 const p=id(),[lit,,b,d]=schemes[i],paint=k=>'url(#'+p+k+')';
 const rand=j=>Math.abs(Math.sin(j*91.73+1.27)*7053.7)%1;
 const sign=['M-10-9H10V5H0L-6 11V5H-10Z','M4-13L-10 2H-2L-5 13L10-3H2Z','M0-12L11 0L0 12L-11 0ZM0-5L-4 0L0 5L4 0Z','M-12 8L-3-10L3-10L-6 8ZM-2 8L7-10H13L4 8Z','M-13-4L13-11L5 12L-1 3L8-6L-3 1Z'][i];

 const number=[2,4,1,3,5][i];
 // Each shard reflects a different slice of the foil spectrum.
 const flakes=repeat(155,j=>{
  const x=15+rand(j+5)*270,y=20+rand(j+23)*379;
  if(Math.hypot(x-150,y-175)<99)return '';
  const k=1+rand(j+21)*5;
  return `<path fill="${foil[j%9]}" opacity="${.22+rand(j)*.6}" transform="translate(${x} ${y}) rotate(${j*117})" d="M0 -${k}L${k} 0L0 ${k}L-${k*.45} 0Z"/>`;
 });
 const cuts=repeat(36,j=>`<path transform="rotate(${10*j} 150 175)" d="M150 61L${141+rand(j)*9} -49L166 -30Z" opacity="${.04+rand(j)*.19}"/>`);
 const rays=repeat(24,j=>`<path transform="rotate(${j*15} 150 177)" d="M150 61L150 ${j%3?57:51}"/>`);
 return `<span class="turn"><span class="print"><svg viewBox="0 0 300 420" aria-hidden="true"><defs>
 <linearGradient id="${p}foil" x1="0" y1="0" x2=".94" y2=".36" spreadMethod="reflect">${foil.map((c,j)=>'<stop offset="'+j/8+'" stop-color="'+c+'"/>').join('')}</linearGradient>
 <linearGradient id="${p}edge" x1="0" y1="0" x2=".64" y2="1">${['#fdfbff','#b996fe','#98edfe','#fff8c4','#fdbbaf','#e7adfb','#baf6ff','#fff9c2'].map((c,j)=>'<stop offset="'+j/7+'" stop-color="'+c+'"/>').join('')}</linearGradient>
 <radialGradient id="${p}field" cy=".412" r=".58"><stop stop-color="#fffdeb"/><stop offset=".28" stop-color="${lit}"/><stop offset=".56" stop-color="${b}"/><stop offset=".94" stop-color="${d}"/></radialGradient>
 <clipPath id="${p}crop"><rect x="11" y="11" width="278" height="398" rx="12"/></clipPath>
 <pattern id="${p}etch" width="3.3" height="3.3" patternUnits="userSpaceOnUse" patternTransform="rotate(34)"><path d="M0 0H4" stroke="#fff" stroke-opacity=".34" stroke-width=".9"/></pattern>
 </defs>
 <rect x="1" y="1" width="298" height="418" rx="19" fill="${paint('edge')}" stroke="white" stroke-width="2"/>
 <rect x="5" y="5" width="290" height="410" rx="16" fill="${paint('foil')}" stroke="#141539" stroke-width="2"/>
 <g clip-path="${paint('crop')}">
 <rect width="300" height="420" fill="${paint('field')}"/>
 <g fill="${paint('foil')}">${cuts}</g>
 <g opacity=".49" fill="${paint('foil')}">
 ${repeat(11,j=>`<path d="M${j*53-206} 0h${j%3===0?19:3}l-170 390h-${j%3===0?19:3}Z" opacity=".32" transform="translate(127 0)"/>`)}
 </g>
 <rect width="300" height="420" fill="${paint('etch')}"/>
 ${flakes}
 <g fill="none" stroke="${paint('edge')}" stroke-width="1.7"><circle cx="150" cy="177" r="111"/>${rays}
 <path d="M20 105V44L45 19H255L280 44V105M20 244V366L45 399H255L280 366V244"/></g>
 <ellipse cx="150" cy="279" rx="57" ry="6" opacity=".26" fill="#161132"/>
 ${face(i,150,174,199)}
 ${sparkle(54,115,1,'#fff7cd')}${sparkle(245,248,.98,'#fffce6')}
 <path fill="#111233" d="M10 319L74 305H226L290 319V411H10Z"/>
 <path fill="${paint('foil')}" d="M10 315L74 304H226L290 315V321L226 308H74L10 321Z"/>
 <path fill="none" stroke="${paint('edge')}" stroke-width="1.4" d="M23 364H277M24 370V383L41 399H259L276 383V370"/>
 <path d="M10 11H85L42 54H10ZM290 11H215L258 54H290Z" fill="#141537" stroke="${paint('edge')}" stroke-width="2"/>
 <path transform="translate(33 32)" fill="${paint('edge')}" fill-rule="evenodd" d="${sign}"/>
 <text x="266" y="40" font-family="Arial,sans-serif" font-size="22" font-weight="900" text-anchor="middle" fill="${paint('edge')}">0${number}</text>
 <text x="150" y="347" font-family="Arial,sans-serif" font-size="${i===0?24:29}" font-weight="900" letter-spacing="${i===0?-.48:1}" text-anchor="middle" fill="${paint('edge')}">${names[i].toUpperCase()}</text>
 <g fill="${paint('edge')}">${repeat(3,j=>sparkle(128+j*22,381,j===1?1:.53,paint('edge')))}</g>
 <path fill="${paint('edge')}" d="M45 379H108L101 383H52ZM255 379H192L199 383H248Z"/>
 </g>
 <rect x="11" y="11" width="278" height="398" rx="12" stroke="#141430" stroke-width="2.7" fill="none"/>
 </svg><span class="prism"></span><span class="shine"></span></span></span>`;
}


const sky = document.createElement("span"), deck = document.createElement("span");
sky.className = "cs-sky";
deck.className = "cs-deck";
art.append(sky, deck);
sky.innerHTML=`<svg viewBox="0 0 800 630" preserveAspectRatio="xMidYMid slice">
<defs><radialGradient id="night" cy=".55" r=".7"><stop stop-color="#785ad4"/><stop offset=".53" stop-color="#392682"/><stop offset="1" stop-color="#101237"/></radialGradient>
<radialGradient id="ground"><stop stop-color="#090923"/><stop offset="1" stop-color="#19134a" stop-opacity="0"/></radialGradient></defs>
<rect width="800" height="630" fill="url(#night)"/>
<g opacity=".16" fill="#7d6aee">${repeat(20,j=>'<path transform="rotate('+j*18+' 400 334)" d="M400 332L380 '+(-100+(j*79)%255)+'L416 '+(-85+(j*51)%188)+'Z"/>')}</g>
${repeat(47,j=>j%9?sparkle(10+(j*177)%780,4+(j*51)%608,.1+j%6*.05,'#c0b6ff'):sparkle(18+(j*163)%767,32+(j*159)%562,1.1,j%2?'#ffde6f':'#86faff'))}
<ellipse cx="400" cy="562" rx="392" ry="59" fill="url(#ground)"/>
<g class="cs-caption">${title(185,13,430)}</g>
${sparkle(161,83,1.63,'#ffdb6f')}${sparkle(638,66,1.55,'#ffe489')}
</svg>`;

const initial=[4,2,1,3,0],slots=[[140,391,-24,.598],[234,355,-13,.71],[400,363,0,1.01],[566,355,13,.71],[660,391,24,.598]];

let order = initial.slice(), zoom = false;
const cards = names.map((name, i) => {
  const item = document.createElement("span");
  item.className = "cs-card";
  item.innerHTML = card(i);
  deck.append(item);
  return item;
});

// The sleeve and the five real cards share an 800 by 630 design space.
// A 330 x 452 x 82 tuck box surrounds the 300 x 420 cards.
const rig = document.createElement("span");
rig.className = "cs-rig";
art.append(rig);
rig.append(deck);
function panel(name, html = "") {
  const el = document.createElement("span");
  el.className = "cs-" + name;
  el.innerHTML = html;
  rig.append(el);
  return el;
}
panel("rear");
panel("base");
for (const side of ["left","right"]) {
  panel("ear cs-ear-" + side);
  panel("spine cs-" + side, `
    <svg viewBox="0 0 82 452">
      <path d="M10 12H72V440H10Z" stroke="#f9cf85" fill="none" stroke-width="3"/>
      <path d="M16 18H66V434H16Z" stroke="#e1affc" fill="none"/>
      <g transform="translate(41 226) rotate(-90)">${title(-129,-36,258)}</g>
      ${sparkle(41,57,1.65,"#ffe3a4")}${sparkle(41,395,1.65,"#ffe3a4")}
    </svg>`);
}
panel("lid", `<span class="cs-tuck"></span><span class="cs-seal">✦ ✦ ✦</span>`);
panel("cover", `<svg viewBox="0 0 330 452">
    <defs>
      <linearGradient id="cs-gilt" x2=".73" y2="1">
        <stop stop-color="#ffd680"/><stop offset=".21" stop-color="#fff6cc"/><stop offset=".47" stop-color="#f4a946"/>
        <stop offset=".67" stop-color="#fff4ab"/><stop offset="1" stop-color="#ffbc58"/>
      </linearGradient>
      <linearGradient id="cs-wrap" x1=".18" y1="0" x2=".78" y2="1">
        <stop stop-color="#4637a2"/><stop offset=".54" stop-color="#241954"/><stop offset="1" stop-color="#121338"/>
      </linearGradient>
      <radialGradient id="cs-orbit"><stop stop-color="#90fbff"/><stop offset=".45" stop-color="#5a78e6"/><stop offset="1" stop-color="#382582"/></radialGradient>
      <linearGradient id="cs-film" x2=".93" y2=".28">
        <stop stop-color="#ffdf93"/><stop offset=".35" stop-color="#ff91cc"/><stop offset=".7" stop-color="#a9baff"/><stop offset="1" stop-color="#92fff9"/>
      </linearGradient>
    </defs>
    <path fill="url(#cs-wrap)" stroke="#9b8feb" stroke-width="3" d="M1 1H124Q165 50 206 1H329V451H1Z"/>
    <path fill="none" stroke="url(#cs-gilt)" stroke-width="4" d="M15 41L40 15H119Q165 65 211 15H290L315 41V411L290 437H40L15 411Z"/>
    <g fill="url(#cs-gilt)">
      ${repeat(4,j=>`<g transform="translate(${j%2?330:0} ${j>1?452:0}) scale(${j%2?-1:1} ${j>1?-1:1})">
        <path d="M9 9H33L9 33Z"/><path d="M28 75V45L45 28H86L48 34L34 49Z"/></g>`)}
    </g>
    <circle cx="165" cy="238" r="109" fill="url(#cs-orbit)" stroke="url(#cs-film)" stroke-width="4"/>
    <circle cx="165" cy="238" r="117" fill="none" stroke="#f7d18a" stroke-width="3" stroke-dasharray="1 8"/>
    <ellipse cx="165" cy="238" rx="149" ry="46" fill="none" stroke="url(#cs-film)" stroke-width="4" transform="rotate(-26 165 238)"/>
    ${sparkle(54,165,1.45,"#ffdc79")}${sparkle(271,315,1.62,"#ffe6ad")}
    ${sparkle(81,187,.63,"#fff")}${sparkle(285,261,.9,"#a4ffef")}
    ${title(23,43,284)}
    ${face(1,165,237,220)}
    <path fill="url(#cs-gilt)" d="M26 375H62L70 382H260L268 375H304L267 390H63Z"/>
    <text text-anchor="middle" x="165" y="419" font-size="20" font-weight="800" font-family="Arial,sans-serif" fill="#ffe5a4" letter-spacing="4">SKILL CARDS</text>
  </svg>`);
const lid = rig.querySelector(".cs-lid"), tuck = rig.querySelector(".cs-tuck");
const caption = sky.querySelector(".cs-caption");
const unit = n => (n/8).toFixed(3) + "cqw";
const mix = (a,b,t) => a+(b-a)*t;
function ramp(value,from,to) {
  const t = Math.max(0,Math.min(1,(value-from)/(to-from)));
  return t*t*(3-2*t);
}

// One reversible playhead keeps a quick enter, leave or close continuous.
const PEEK = .42;
let progress = 0, goal = 0, halt = null, hovered = false;
let px = 0, py = 0, tx = 0, ty = 0;
function drawBox() {
  if(progress===0 && order.some((n,i)=>n!==initial[i])){
    order=initial.slice();
    layout(false);
  }
  const t = progress, open = ramp(t,0,.27), lift = ramp(t,.16,PEEK);
  const draw = ramp(t,PEEK,.72), spread = ramp(t,.63,1);
  const free = ramp(t,.45,.84);
  const size = mix(.952-.226*lift,1,free);
  const turn = (-24+lift*10+px*7)*(1-free);
  const pitch = (-24+lift*10-py*7)*(1-free);
  const yaw = (29-lift*12+px*12)*(1-free);
  const y = (2+lift*55+py*6)*(1-free);
  const exit = ramp(t,.43,.76);
  const drop = unit(exit*660);
  rig.style.transform = t === 1 ? "none" :
    `perspective(162cqw) translate3d(${unit(px*21*(1-free))},${unit(y)},0) rotateZ(${turn}deg) rotateX(${pitch}deg) rotateY(${yaw}deg) scale3d(${size},${size},${size})`;
  rig.style.setProperty("--drop",drop);
  rig.style.setProperty("--fold",(90-123*ramp(t,.065,.25))+"deg");
  rig.style.setProperty("--gleam",(60-32*px+lift*28)+"%");
  lid.style.setProperty("--hinge",(90+102*open)+"deg");
  tuck.style.transform = `rotateX(${-90+102*open}deg)`;
  caption.style.opacity = spread;
  rig.classList.toggle("dealt",t===1);
  rig.classList.toggle("empty",exit===1);
  order.forEach((i,n)=>{
    const item=cards[i], [x,y,r,s]=slots[n], offset=n-2;
    const side = Math.abs(offset)===1;
    const angle = side ? offset*11*lift : 0;
    const slip = side ? 186 : offset===0 ? 194 : 72*draw;
    const dx = side ? offset*57 : 0;
    const depth = 22-Math.abs(offset)*19;
    const cx = mix(400+dx*lift,x,spread);
    const cy = mix(315-slip*lift+(side?132:offset===0?112:0)*draw,y,spread);
    item.style.setProperty("--packed",`translate3d(${unit(cx-x)},${unit(cy-y)},${unit(depth*(1-free))}) rotate(${mix(angle,r,spread)}deg) scale(${mix(.98,s,spread)})`);
  });
}
let lastFrame=0;
function animateBox(now,dt) {
  if(lastFrame) dt = Math.min(150,now-lastFrame);
  lastFrame=now;
  const speed = goal > progress ? 1/990 : 1/785;
  progress += Math.sign(goal-progress)*Math.min(Math.abs(goal-progress),dt*speed);
  const ease = 1-Math.exp(-dt/91);
  px = Math.abs(px-tx)<.001 ? tx : mix(px,tx,ease);
  py = Math.abs(py-ty)<.001 ? ty : mix(py,ty,ease);
  drawBox();
  if(progress===goal && px===tx && py===ty){halt=null;return false;}
  return true;
}
function settle() {
  halt?.(); halt=null;
  progress=goal; px=tx; py=ty;
  drawBox();
}
function aim(next,x=0,y=0) {
  goal=next;tx=x;ty=y;
  if(!halt && (progress!==goal || px!==tx || py!==ty)){
    lastFrame=0;
    halt=ctx.loop(animateBox);
    if(!halt)settle();
  }
}
drawBox();

function clearTilt(item) {
  for (const prop of ["--rx","--ry","--px","--py","--sx","--foil"]) item.style.removeProperty(prop);
}
function stop() {
  settle();
  clearTilt(cards[order[2]]);
  for (const effect of art.getAnimations({subtree:true})) effect.cancel();
}

function layout(sweep) {
  art.classList.toggle("enlarged", zoom);
  order.forEach((i, slot) => {
    const item = cards[i], lead = slot === 2;
    clearTilt(item);
    const [x,y,r,s] = zoom && lead ? [400,315,0,1.36] : slots[slot];
    item.style.left = x/8 + "%";
    item.style.top = y/6.3 + "%";
    item.style.setProperty("--rot", r + "deg");
    item.style.setProperty("--size", s);
    item.style.zIndex = 3 - Math.abs(slot-2);
    item.classList.toggle("front", lead);
    if (lead && sweep && !ctx.reduced()) {
      item.querySelector(".shine").animate([
        {backgroundPosition:"0% 0%, 124% 50%"},
        {backgroundPosition:"0% 0%, -20% 50%"},
        {backgroundPosition:"0% 0%, 66% 50%"}
      ], {duration:1020,easing:"ease-in-out"});
      item.querySelector(".prism").animate([
        {backgroundPosition:"100% 50%"}, {backgroundPosition:"0% 50%"}, {backgroundPosition:"48% 50%"}
      ], {duration:930});
    }
  });
}

const status = () => names[order[2]] + (zoom ? " · Close-up" : "");
function change() {
  layout(true);
  ctx.update();
  return status();
}
function turn(dir) {
  if (ctx.mode === "tile") { peek(0,0); return "CStacK card box"; }
  settle();
  ctx.sfx("card");
  if (dir > 0) order.push(order.shift());
  else order.unshift(order.pop());
  return change();
}
function inspect() {
  settle();
  ctx.sfx("card",{gain:.52});
  zoom = !zoom;
  return change();
}

// The shell owns the button, keyboard and horizontal touch gestures.
// Ignore the click browsers also dispatch after a mouse drag.
let down = null;
function start(event) {
  down = event.pointerType === "mouse" ? [event.clientX,event.clientY] : null;
}
function click(event) {
  if (down && event.detail && Math.hypot(event.clientX-down[0],event.clientY-down[1]) > 7) {
    event.stopImmediatePropagation();
  }
  down = null;
}
function blur() {
  if (ctx.mode === "tile" && hovered) {hovered=false;aim(0);}
}
ctx.surface.addEventListener("blur", blur);
ctx.surface.addEventListener("pointerdown", start);
ctx.surface.addEventListener("click", click, true);

function press(x,y) {
  if(progress<1){settle();return status();}
  if (!x && !y) return inspect();
  const r = art.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left+(x+1)*r.width/2, r.top+(y+1)*r.height/2);
  const slot = order.indexOf(cards.indexOf(hit?.closest(".cs-card")));
  if (slot === 2 || (zoom && slot < 0)) return inspect();
  if (slot < 0) return;
  ctx.sfx("card");
  [order[2],order[slot]] = [order[slot],order[2]];
  return change();
}

function peek(x,y) {
  if (!hovered) ctx.sfx("pack", {gain:.57});
  hovered = true;
  aim(PEEK,x,y);
}
layout(false);
return {
  hint: "Move to tilt · Click the centre to inspect · ← → change cards",
  hintTouch: "Drag to tilt · Tap the centre to inspect or a side card to swap",
  pose(x,y) {
    if (ctx.reduced()) return;
    if (ctx.mode === "tile") { peek(x,y); return; }
    if (progress < 1) return;
    const item = cards[order[2]];
    const clamp = n => Math.min(1, Math.max(0,n));
    const sx = zoom ? 1.36 : slots[2][3];
    const u = clamp(.5 + x * 400/(300*sx));
    const v = clamp(.5 + (315*(y+1)-(zoom ? 315 : slots[2][1]))/(420*sx));
    item.style.setProperty("--rx", ((.5-v)*14)+"deg");
    item.style.setProperty("--ry", ((u-.5)*20)+"deg");
    item.style.setProperty("--px", u*100+"%");
    item.style.setProperty("--py", v*100+"%");
    item.style.setProperty("--foil", (u*70+v*30)+"%");
    item.style.setProperty("--sx", (94-74*u-14*v)+"%");
  },
  rest() {
    clearTilt(cards[order[2]]);
    if(ctx.mode==="tile"){hovered=false;aim(0);}
  },
  step: turn,
  press,
  key(event) {
    if (event.key !== "Escape" || !zoom) return false;
    ctx.announce(inspect());
    return true;
  },
  mode(m) {
    hovered = false;
    if (m === "stage") {
      ctx.sfx("deal");
      aim(1);
    } else {
      if(goal===1) ctx.sfx("shut");
      aim(0);
      zoom = false;
      layout(false);
    }
  },
  get actions() {
    return [
      {id:"previous",label:"←",ariaLabel:"Previous card",onClick:()=>turn(-1)},
      {id:"inspect",label:zoom ? "Show deck" : "Inspect card",onClick:inspect},
      {id:"next",label:"→",ariaLabel:"Next card",onClick:()=>turn(1)}
    ];
  },
  status,
  stop,
  destroy() {
    stop();
    ctx.surface.removeEventListener("blur", blur);
    ctx.surface.removeEventListener("pointerdown", start);
    ctx.surface.removeEventListener("click", click, true);
  }
};
});
