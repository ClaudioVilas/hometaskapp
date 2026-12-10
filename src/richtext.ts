// Formato liviano para los detalles de las tareas, compatible con texto plano.
// El texto se guarda tal cual (estilo Markdown) y se convierte a HTML solo al mostrarlo.
// Seguridad: todo el texto se escapa ANTES de generar etiquetas, y las únicas etiquetas,
// clases y enlaces que aparecen en la salida los produce este módulo.

export const colors = {rojo:'Rojo',naranja:'Naranja',verde:'Verde',azul:'Azul',violeta:'Violeta',gris:'Gris'} as const;
export type Color = keyof typeof colors;
const colorNames = Object.keys(colors).join('|');

const escape = (s:string) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');

function inline(raw:string):string{
 // Enlaces http(s) se apartan antes de escapar para que el formato no altere la URL.
 const links:string[] = [];
 let s = raw.replace(/\u0000/g,'').replace(/\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g, url => {links.push(`<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(url)}</a>`);return `\u0000${links.length-1}\u0000`;});
 s = escape(s);
 s = s.replace(/\*\*(?=\S)([\s\S]*?\S)\*\*/g,'<strong>$1</strong>')
  .replace(/(^|[^\w*])\*(?=\S)([^*]*?\S)\*(?!\w)/g,'$1<em>$2</em>')
  .replace(/(^|[^\w])_(?=\S)([^_]*?\S)_(?!\w)/g,'$1<em>$2</em>')
  .replace(/~~(?=\S)([\s\S]*?\S)~~/g,'<s>$1</s>')
  .replace(/==(?=\S)([\s\S]*?\S)==/g,'<mark>$1</mark>');
 // {color}texto{/color}: hasta 3 niveles anidados de colores distintos.
 const color = new RegExp(`\\{(${colorNames})\\}([\\s\\S]*?)\\{\\/\\1\\}`,'g');
 for(let i=0;i<3;i++)s = s.replace(color,'<span class="rt-$1">$2</span>');
 return s.replace(/\u0000(\d+)\u0000/g,(_,i)=>links[Number(i)]);
}

type Block = {kind:'ul'|'ol'|'check';items:string[]};

export function renderRichText(source:string):string{
 const out:string[] = [];
 let list:Block|null = null, para:string[] = [];
 const flushPara = () => {if(para.length){out.push(`<p>${para.map(inline).join('<br>')}</p>`);para=[];}};
 const flushList = () => {if(list){const tag=list.kind==='ol'?'ol':'ul';out.push(`<${tag}${list.kind==='check'?' class="rt-checklist"':''}>${list.items.join('')}</${tag}>`);list=null;}};
 const addItem = (kind:Block['kind'],html:string) => {flushPara();if(list?.kind!==kind){flushList();list={kind,items:[]};}list!.items.push(html);};
 for(const line of source.replace(/\r\n?/g,'\n').split('\n')){
  let m:RegExpMatchArray|null;
  if(!line.trim()){flushPara();flushList();continue;}
  if((m=line.match(/^(#{1,3})\s+(.+)$/))){flushPara();flushList();const level=m[1].length+3;out.push(`<h${level}>${inline(m[2])}</h${level}>`);continue;}
  if(/^\s*(-{3,}|\*{3,})\s*$/.test(line)){flushPara();flushList();out.push('<hr>');continue;}
  if((m=line.match(/^\s*[-*]\s+\[( |x|X)\]\s*(.*)$/))){const done=m[1]!==' ';addItem('check',`<li class="${done?'done':''}"><span class="rt-box" aria-hidden="true">${done?'✓':''}</span><span>${inline(m[2])}</span></li>`);continue;}
  if((m=line.match(/^\s*[-*•]\s+(.*)$/))){addItem('ul',`<li>${inline(m[1])}</li>`);continue;}
  if((m=line.match(/^\s*\d+[.)]\s+(.*)$/))){addItem('ol',`<li>${inline(m[1])}</li>`);continue;}
  flushList();para.push(line);
 }
 flushPara();flushList();
 return out.join('');
}

// Texto sin marcas, para búsquedas.
export function plainText(source:string):string{
 return source.replace(new RegExp(`\\{\\/?(${colorNames})\\}`,'g'),'').replace(/\*\*|~~|==/g,'').replace(/^\s*#{1,3}\s+/gm,'').replace(/^\s*[-*]\s+\[[ xX]\]\s*/gm,'');
}
