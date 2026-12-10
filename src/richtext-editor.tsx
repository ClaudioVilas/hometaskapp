import {useRef,useState} from 'react';
import type {KeyboardEvent,ReactNode} from 'react';
import {colors,renderRichText} from './richtext';
import type {Color} from './richtext';

export function RichText({source,className}:{source:string;className?:string}){
 // renderRichText escapa todo el texto y solo genera etiquetas propias.
 return <div className={'rich-text'+(className?' '+className:'')} dangerouslySetInnerHTML={{__html:renderRichText(source)}}/>;
}

type Props={value:string;onChange:(value:string)=>void;maxLength:number;placeholder?:string;label:ReactNode};

export function RichTextEditor({value,onChange,maxLength,placeholder,label}:Props){
 const ref=useRef<HTMLTextAreaElement>(null);
 const [preview,setPreview]=useState(false);
 const [palette,setPalette]=useState(false);
 const apply=(next:string,start:number,end:number)=>{
  if(next.length>maxLength)return;
  onChange(next);
  requestAnimationFrame(()=>{const el=ref.current;if(el){el.focus();el.setSelectionRange(start,end);}});
 };
 const wrap=(before:string,after=before,sample='texto')=>{
  const el=ref.current;if(!el)return;
  const {selectionStart:a,selectionEnd:b}=el,selected=value.slice(a,b);
  if(selected&&value.slice(a-before.length,a)===before&&value.slice(b,b+after.length)===after){
   apply(value.slice(0,a-before.length)+selected+value.slice(b+after.length),a-before.length,b-before.length);return;
  }
  const inner=selected||sample;
  apply(value.slice(0,a)+before+inner+after+value.slice(b),a+before.length,a+before.length+inner.length);
 };
 const prefix=(make:(i:number)=>string,pattern:RegExp)=>{
  const el=ref.current;if(!el)return;
  const start=value.lastIndexOf('\n',el.selectionStart-1)+1;
  let end=value.indexOf('\n',el.selectionEnd);if(end<0)end=value.length;
  const lines=value.slice(start,end).split('\n');
  const all=lines.every(l=>pattern.test(l));
  const changed=lines.map((l,i)=>all?l.replace(pattern,''):make(i)+l.replace(/^\s*(#{1,3}\s+|[-*]\s+\[[ xX]\]\s*|[-*•]\s+|\d+[.)]\s+)/,'')).join('\n');
  apply(value.slice(0,start)+changed+value.slice(end),start,start+changed.length);
 };
 const color=(c:Color)=>{setPalette(false);wrap(`{${c}}`,`{/${c}}`);};
 const keys=(e:KeyboardEvent<HTMLTextAreaElement>)=>{
  if(!(e.metaKey||e.ctrlKey))return;
  const k=e.key.toLowerCase();
  if(k==='b'){e.preventDefault();wrap('**');}else if(k==='i'){e.preventDefault();wrap('*');}
 };
 // onMouseDown evita que el textarea pierda la selección (en especial en iPhone).
 const keep=(e:{preventDefault:()=>void})=>e.preventDefault();
 const tool=(title:string,content:ReactNode,action:()=>void,cls='')=><button type="button" className={'rt-tool '+cls} title={title} aria-label={title} disabled={preview} onMouseDown={keep} onClick={action}>{content}</button>;
 return <div className="rt-field">
  <div className="rt-label"><span>{label}</span><span className="rt-count">{value.length.toLocaleString('es-AR')} / {maxLength.toLocaleString('es-AR')}</span></div>
  <div className={'rt-editor'+(preview?' previewing':'')}>
   <div className="rt-toolbar" role="toolbar" aria-label="Formato del texto">
    {tool('Negrita',<b>B</b>,()=>wrap('**'))}
    {tool('Cursiva',<i>I</i>,()=>wrap('*'))}
    {tool('Tachado',<s>S</s>,()=>wrap('~~'))}
    {tool('Resaltar',<span className="rt-mark-icon">ab</span>,()=>wrap('=='))}
    <span className="rt-palette-wrap">{tool('Color del texto',<span className="rt-color-icon">A</span>,()=>setPalette(!palette))}
     {palette&&!preview&&<span className="rt-palette" role="menu">{(Object.keys(colors) as Color[]).map(c=><button key={c} type="button" role="menuitem" title={colors[c]} aria-label={'Color '+colors[c]} className={'rt-swatch rt-bg-'+c} onMouseDown={keep} onClick={()=>color(c)}/>)}</span>}
    </span>
    <span className="rt-sep"/>
    {tool('Título','T',()=>prefix(()=>'## ',/^##\s+/),'rt-heading')}
    {tool('Lista con viñetas','•',()=>prefix(()=>'- ',/^\s*[-*•]\s+(?!\[[ xX]\])/))}
    {tool('Lista numerada','1.',()=>prefix(i=>`${i+1}. `,/^\s*\d+[.)]\s+/))}
    {tool('Lista de chequeo','☐',()=>prefix(()=>'- [ ] ',/^\s*[-*]\s+\[[ xX]\]\s*/))}
    <button type="button" className={'rt-preview-toggle'+(preview?' active':'')} aria-label={preview?'Editar':'Vista previa'} onClick={()=>{setPreview(!preview);setPalette(false);}}>{preview?'Editar':<><span className="rt-long">Vista previa</span><span className="rt-short">Ver</span></>}</button>
   </div>
   {preview?<div className="rt-preview">{value.trim()?<RichText source={value}/>:<p className="rt-empty">Todavía no hay detalles.</p>}</div>
    :<textarea ref={ref} aria-label="Detalles" maxLength={maxLength} value={value} onKeyDown={keys} onChange={e=>onChange(e.target.value)} placeholder={placeholder}/>}
  </div>
  {!preview&&<small className="rt-hint">También podés escribir **negrita**, *cursiva*, ==resaltado==, - listas o - [ ] pendientes.</small>}
 </div>;
}
