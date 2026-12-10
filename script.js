'use strict';
const $=id=>document.getElementById(id);
const notes={
'Paper and cardboard':['Check paper collection','Clean and dry paper or cardboard may be accepted. Ask about coated, greasy, or shredded paper.'],
'Plastic bottle or tub':['Check accepted rigid plastics','Only put it in your recycling if your local service accepts this item type. A resin code alone does not establish acceptance.'],
'Plastic film or bag':['Check a separate film collection','Do not assume film or shopping bags belong in your household recycling. Ask your local service whether a designated collection exists.'],
'Glass bottle or jar':['Check glass bottle collection','Ask whether glass containers are collected separately or in the same stream. This does not cover mirrors or drinking glasses.'],
'Metal can':['Check metal packaging collection','Ask whether emptied food and beverage cans are accepted. This guidance does not cover pressurized or chemical containers.'],
'Food scraps':['Check organics or compost rules','Accepted ingredients vary by service. Check the local collection or compost rules before adding food.'],
'Battery or electronics':['Use a designated collection point','Do not place batteries in regular recycling. Ask your local waste service or a designated battery/e-waste collector about the correct route.'],
'Mixed or unknown':['Check before sorting','If you cannot identify the item or separate its parts safely, ask your local waste service. Do not guess.']};
const conditions=['Clean, empty and dry','Dirty or has contents','Not sure'],key='greensort-guide-v1';
let list=[],current=null,change=0;
try{const data=JSON.parse(localStorage.getItem(key)??'[]');if(!Array.isArray(data)||!data.every(x=>Object.hasOwn(notes,x.material)&&conditions.includes(x.condition)))throw Error();list=data.slice(0,24);}catch{$('status').textContent='Your saved checklist could not be read.';}
const element=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
function clear(){current=null;$('save').hidden=true;$('result').replaceChildren(element('p','Choose a material and show guidance.'));}
function draw(){const box=$('saved');box.replaceChildren();$('empty').hidden=!!list.length;
 list.forEach((x,i)=>{const li=element('li',x.material+' · '+x.condition),del=element('button','Remove');del.setAttribute('aria-label','Remove '+x.material+' '+x.condition);del.onclick=()=>persist(list.filter((_,j)=>j!==i),'Removed checklist item.');li.append(' ',del);box.append(li);});}
function persist(next,msg){try{localStorage.setItem(key,JSON.stringify(next));}catch{$('status').textContent='The browser did not save this change.';return;}list=next;draw();$('status').textContent=msg;}
$('guide').onsubmit=e=>{e.preventDefault();const material=$('material').value,condition=$('condition').value;if(!Object.hasOwn(notes,material)||!conditions.includes(condition))return;
 let [title,body]=notes[material];const ordinary=['Paper and cardboard','Plastic bottle or tub','Glass bottle or jar','Metal can'].includes(material);
 if(ordinary&&condition!=='Clean, empty and dry')body+=' Check the packaging condition with your local service before placing it in recycling.';
 $('result').replaceChildren(element('h3',title),element('p',body),element('p','Your selection: '+material+' · '+condition));current={material,condition};$('save').hidden=false;
};
$('material').onchange=clear;$('condition').onchange=clear;
$('save').onclick=()=>{if(!current)return;if(list.some(x=>x.material===current.material&&x.condition===current.condition)){$('status').textContent='Already in your checklist.';return;}persist([current,...list].slice(0,24),'Guidance saved locally.');};
$('photo').onchange=async e=>{
 const token=++change,f=e.target.files[0],img=$('preview');img.hidden=true;img.removeAttribute('src');if(!f)return;
 if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>5_000_000){$('status').textContent='Choose a JPEG, PNG or WebP under 5 MB.';return;}
 let bmp;try{bmp=await createImageBitmap(f,{resizeWidth:300,resizeQuality:'high'});if(token!==change)return;const c=document.createElement('canvas');c.width=300;c.height=Math.min(300,Math.round(bmp.height*300/bmp.width))||1;const ctx=c.getContext('2d');const scale=Math.min(c.width/bmp.width,c.height/bmp.height);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bmp,(c.width-bmp.width*scale)/2,0,bmp.width*scale,bmp.height*scale);img.src=c.toDataURL('image/jpeg',.72);img.hidden=false;$('status').textContent='Photo shown for reference only. Select the material yourself.';}catch{if(token===change)$('status').textContent='The photo could not be opened.';}finally{bmp?.close();}
};
draw();
