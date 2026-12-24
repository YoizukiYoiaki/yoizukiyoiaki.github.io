import {writeFileSync} from 'node:fs';
let seed=2048;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
<defs>
<linearGradient id="night" x2="0" y2="1"><stop stop-color="#060c25"/><stop offset=".55" stop-color="#273863"/><stop offset=".91" stop-color="#827eb4"/><stop offset="1" stop-color="#ffc5bd"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#dfeaff" stop-opacity=".52"/><stop offset="1" stop-color="#a5dcff" stop-opacity="0"/></radialGradient>
<linearGradient id="sea" x2="0" y2="1"><stop stop-color="#646ea0"/><stop offset=".4" stop-color="#23365a"/><stop offset="1" stop-color="#080e26"/></linearGradient>
</defs><path fill="url(#night)" d="M0 0H1600V650H0Z"/><circle cx="993" cy="272" r="327" fill="url(#glow)"/><circle cx="993" cy="272" r="48" fill="#fffced"/>`;
for(let i=0;i<1300;i++){
  let x=rand()*1600|0,y=rand()*604|0;
  svg+=`<circle fill="white" opacity="${rand().toFixed(2)}" cx="${x}" cy="${y}" r="${(.3+rand()**6*1.7).toFixed(1)}"/>\n`;
}
svg+='<path fill="url(#sea)" d="M0 650H1600V900H0Z"/>';
for(let i=0;i<1150;i++){
  const t=rand(),x=i<320?993+(rand()-.5)*(55+t*310):rand()*1600;
  svg+=`<path stroke="${i<320?'#fff6dd':'#9faedf'}" opacity="${(rand()*(1-t)*.75).toFixed(2)}" d="M${x|0} ${650+t*250|0}h${1+rand()*38|0}"/>\n`;
}
svg+=`<path fill="#25294c" d="M0 590L95 612 135 608 196 631 320 650H0Z"/>
<g fill="#0b112a"><path d="M850 900L942 844 1080 816 1134 733 1150 656 1210 625 1250 559 1404 552 1505 496 1600 470V900Z"/>
<path d="M1250 564V469a74 74 0 0 1 148 0v95Z"/><path d="M1238 469H1410V480H1238Z"/>
<path stroke="#737fa8" fill="none" stroke-width="3" d="M1252 469H1395M1314 396Q1280 423 1292 467"/>
<path fill="#ffdb9a" d="M1268 512h11v22h-11zM1292 512h11v22h-11zM1316 512h11v22h-11z"/>
<path d="M1160 601v-30h4v30zm31-10v-30h4v30zm31-14v-26h4v26z"/><path stroke="#0b112a" stroke-width="3" d="M1160 575L1253 545"/></g></svg>`;
writeFileSync('public/sky.svg',svg);
