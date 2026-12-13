const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const ic=n=>icons[n]||''
const html=(s='')=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const fig=(file,alt,cl='')=>`<img class="art ${cl}" src="${illustrations[file]}" alt="${alt}" decoding="async" draggable="false">`
const cap=(s)=>`<small class="caps">${s}</small>`
const hint=(s)=>`<small class="source">${s}</small>`
const action=(id,txt,icon='ArrowRight',cl='')=>`<button type="button" class="cta ${cl}" id="${id}"><span>${txt}</span>${ic(icon)}</button>`
const go=(to,txt)=>`<button class="detailLink" data-to="${to}">${txt} ${ic('ArrowUpRight')}</button>`
const stages=[]
function add(cls,theme,chapter,content,foot=''){
 const i=stages.length+1
 const section=document.createElement('section')
 section.className='slide '+cls+' '+theme
 section.dataset.n=i
 section.setAttribute('role','group')
 section.setAttribute('aria-label',i+' · '+materials[i-1].title)
 section.setAttribute('aria-roledescription','Lámina')
 section.setAttribute('inert','')
 section.setAttribute('aria-hidden','true')
 section.innerHTML=`${chapter?`<header class="strap"><span class="symbol">${sign}</span><i></i><span class="strap-icon">${ic(materials[i-1].icon)}</span><span>${chapter}</span></header>`:''}
 ${content}${i!==1?hint('TFG · '+materials[i-1].source):''}`
 $('#pages').append(section)
 stages.push(section)
 return section
}
const evidence={
 first:'Me gusta dibujar los negocios del barrio. En los viajes en colectivo miro las persianas y los carteles. Todavía no le mostré a nadie el cuaderno.',
 second:'En vez de anotarme en otro curso de dibujo, le propuse a una amiga salir a dibujar el sábado. Ya elegimos la esquina.'
}
add('cover','ink','',`
 ${fig('tapa','De un cuaderno abierto nace una calle de Córdoba.','sky-image')}
 <canvas class="sky" width="1440" height="810" aria-hidden="true"></canvas>
 <div class="lockup rise" aria-label="Umbra">${wordmark}</div>
 <div class="cover-center">
  <h1 class="rise">Plataforma web de<br>autoconocimiento</h1>
  <p class="rise">con inferencia experimental<br>de personalidad</p>
 </div>
 <div class="signature rise"><strong>Matías Vélez</strong><span>Ingeniería en Software<br>Universidad Siglo 21</span></div>
 <button id="begin" class="launch rise" data-act="next" aria-label="Comenzar la defensa"><span>Comenzar</span><b>${ic('ArrowRight')}</b></button>`)
const dec=(num,precision=2)=>Number(num).toFixed(precision).replace('.',',').replace('-','−')
const markNumber=(num,n=2)=>(num>0?'+':'')+dec(num,n)
const titleBlock=(h,s)=>`<h2 class="rise">${h}</h2><p class="deck-lead rise">${s}</p>`
const takeaway=(s,icon='ArrowRight')=>`<div class="finding rise">${ic(icon)}<p>${s}</p></div>`
const rowTable=(heads,lines,cl='')=>`<table class="gridtext ${cl}"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${lines.map(r=>'<tr>'+r.map((x,k)=>k>0?'<td>'+x+'</td>':'<th scope="row">'+x+'</th>').join('')+'</tr>').join('')}</tbody></table>`
const glyph=(name,x,y,w=32)=>ic(name).replace('width="24" height="24"',`x="${x}" y="${y}" width="${w}" height="${w}"`)
const label=(x,y,t,c='label',anchor='middle')=>`<text class="${c}" x="${x}" y="${y}" text-anchor="${anchor}">${html(t)}</text>`
const anchor=(x,y,t,w,cl='node-text')=>label(x+w/2,y,t,cl)
const wire=(d,key,num=0,style='')=>`<g class="route ${style}" style="--offset:${num*.34}s"><path class="edge" d="${d}" marker-end="url(#tip${key})"/><path class="packet" d="${d}" pathLength="100"/></g>`
const diagram=(id,alt,content,h=398)=>`<svg class="diagram rise" role="img" aria-label="${html(alt)}" viewBox="0 0 1280 ${h}"><defs><marker id="tip${id}" orient="auto" refX="8" refY="5" markerWidth="9" markerHeight="9" viewBox="0 0 10 10"><path d="M0 0 10 5 0 10 2.7 5Z" fill="var(--fg)"/></marker></defs>${content}</svg>`
const node=(x,y,w,h,heading,sub,icon,cl='')=>`<g class="box ${cl}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/>${icon?glyph(icon,x+22,y+h/2-18,36):''}${label(x+(icon?75:22),y+h/2-4,heading,'node-head','start')}${label(x+(icon?75:22),y+h/2+25,sub,'node-sub','start')}</g>`
const lineArrow=(y,x1,x2,key,name,n,isBack=false)=>wire('M'+x1+' '+y+'H'+x2,key,n,isBack?'return':'')+label((x1+x2)*.5,y-12,name,'flow-txt')
const seq=(key,names,steps,sub)=>{let pos=names.map((x,i)=>107+i*(1066/(names.length-1)))
 return diagram(key,sub,names.map((name,i)=>`<g class="seqhead ${i===1?'dark':''}"><path d="M${pos[i]} 45 V392" class="lane"/><rect x="${pos[i]-105}" y="0" width="210" height="48" rx="14"/>${label(pos[i],31,name,'seqname')}</g>`).join('')+
 steps.map(([a,b,caption,note],i)=>{
 const y=91+i*43,left=pos[a],right=pos[b],large=Math.max(a,b),small=Math.min(a,b),side=large<=2?'right':'left'
 const noteX=side==='right'?pos[large]+48:pos[small]-48
 return lineArrow(y,left,right,key,(i+1)+'  '+caption,i,b<a)+(note?label(noteX,y-6,note,'seqnote',side==='right'?'start':'end'):'')
 }).join(''))}
const plate=(k,size=30)=>`<span class="principle-icon" style="--size:${size}px">${ic(k)}</span>`
const concept=(icon,name,body)=>`<div class="rise">${plate(icon,41)}<h3>${name}</h3><p>${body}</p></div>`
add('problem','white','Planteamiento del problema',`
 <h2 class="rise">¿Cómo distinguir un puntaje del cuestionario<br>de una interpretación generada por IA?</h2>
 <div class="problem-split">
  <div class="rise">${plate('SlidersHorizontal',44)}<h3>El cuestionario</h3><p>La persona describe cómo suele actuar. El programa aplica una regla de cálculo y obtiene un promedio.</p></div>
  <div class="rise">${plate('PencilLine',44)}<h3>El relato personal</h3><p>La persona cuenta qué pasó en una situación. Un modelo de lenguaje propone una interpretación del texto.</p></div>
 </div>
 <div class="problem-end rise">${plate('MagnifyingGlass',45)}<p>Al elegir una actividad a partir del informe, la persona puede tomar una hipótesis de la IA por una medición. <strong>El informe debe mostrar qué respondió, cómo se hizo la cuenta y qué agregó la IA.</strong></p></div>`)
add('objective','ink','Objetivo general y objetivos específicos',`
 <h2 class="rise">Desarrollar una plataforma web de autoconocimiento que vincule experiencias personales con una lectura orientativa y actividades de reflexión, mediante una arquitectura híbrida de inteligencia artificial.</h2>
 <div class="objective-grid">
 ${concept('StackSimple','Distinguir','Separar los cálculos, las predicciones y las interpretaciones.')}
 ${concept('ChatCircle','Implementar','Vincular escritura, perfil, chat, actividades y exportación.')}
 ${concept('Function','Evaluar','Construir un modelo propio y medir su error al procesar relatos.')}
 ${concept('ShieldCheck','Proteger','Comprobar consentimiento, acceso y respuesta ante mensajes de riesgo.')}
 </div>
 <p class="target-audience rise">Para adultos de habla hispana. El alcance es orientativo y excluye el diagnóstico psicológico.</p>`)
add('engineering spec','paper','Relevamiento documental · Requisitos de la solución',`
 ${titleBlock('¿Cómo se convirtió el problema en requisitos?','El relevamiento comparó los cuestionarios de 16Personalities y Truity, las recomendaciones de Crystal Knows y el chat de The Pattern. De sus formas de presentar resultados se derivaron requisitos para Umbra.')}
 <div class="spec-body rise">${rowTable(['Pregunta de la persona','Decisión de diseño','Prueba de aceptación'],[
 ['¿Cómo salió ese número?','Mostrar la clave y los seis aportes de cada promedio.','Modificar una respuesta y repetir la cuenta a mano.'],
 ['¿De dónde sacó esa idea?','Vincular la interpretación con las respuestas que cita.','Volver al chat y encontrar los fragmentos originales.'],
 ['¿Qué significa la predicción?','Exigir evidencia antes de publicar cifras individuales.','Comparar el error con una referencia simple.']
 ])}</div>
 ${takeaway('<strong>HU-05.</strong> Esta historia de usuario pide que se pueda reconstruir el procedimiento y entender sus límites.','MagnifyingGlass')}`,
 'TFG, pp. 9–11, 20, 27–31 y 36. Procesos modelados a partir de documentos, sin observación de usuarios.')
const symbols={
 five: `<g>${[0,1,2,3,4].map((j)=>`<path d="M${27+j*23} 26V112"/><circle cx="${27+j*23}" cy="${[50,86,41,70,58][j]}" r="6.6" fill="currentColor"/>`).join('')}</g>`,
 functions:`<circle cx="72" cy="69" r="46"/><circle cx="72" cy="69" r="5" fill="currentColor"/><path d="M72 11V35M72 103V127M14 69H38M106 69H130M41 101 60 57 103 37 84 81Z"/><path d="M60 57 103 37 84 81 72 69Z" fill="currentColor"/>`,
 story:`<path d="M14 43Q43 38 72 57Q97 38 130 43V111Q99 104 72 124Q45 105 14 111Z M72 57V124M24 60Q46 58 59 69M24 75Q46 73 59 84M85 69Q101 58 119 60M85 84Q101 73 119 75"/><path d="M65 38Q70 21 89 14Q85 32 65 38Z" fill="currentColor"/>`,
 choice:`<circle cx="72" cy="112" r="8"/><path d="M72 104V83Q72 63 52 63H42Q26 63 26 46V23M72 90V83Q72 63 92 63H102Q118 63 118 46V23M12 37 26 23 40 37M104 37 118 23 132 37"/><circle cx="72" cy="83" r="5" fill="currentColor"/>`
}
const drawing=key=>`<svg class="sketch" viewBox="0 0 144 140" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round">${symbols[key]}</svg>`
add('engineering ideas','paper','Marco teórico · Integración en el diseño',`
 ${titleBlock('Cada teoría cumple una función distinta','Big Five describe tendencias habituales. Jung y Pearson orientan la lectura de relatos. Positive Computing guía las decisiones que la aplicación deja en manos de la persona.')}
 <div class="principles">
 ${[
 ['five','Big Five','Cinco rasgos continuos','El cuestionario y el predictor abordan apertura, responsabilidad, extraversión, amabilidad y neuroticismo.'],
 ['functions','Jung','Funciones cognitivas','Orienta preguntas sobre cómo se percibe una situación y se toman decisiones.'],
 ['story','Pearson','Arquetipos','Aporta figuras narrativas para interpretar un relato. La persona puede discutir esa lectura.'],
 ['choice','Positive Computing','Autonomía','Permite omitir el cuestionario, revisar una propuesta o cambiar la actividad.']
 ].map(([key,h,term,body])=>`<div class="rise">${drawing(key)}<h3>${h}</h3><b>${term}</b><p>${body}</p></div>`).join('')}
 </div>
 ${takeaway('La aplicación no convierte una puntuación de Big Five en una función de Jung ni en un arquetipo.','CirclesThree')}`)
add('engineering origins','white','Solución de ingeniería · Separar el origen de los resultados',`
 ${titleBlock('¿Qué calcula Umbra y qué genera la IA?','El sistema guarda por separado los datos que aporta la persona, la salida del predictor y la lectura generada. Así puede aplicar un criterio de verificación distinto en cada caso.')}
 <div class="origin-table rise">
  <div class="origin-top"><span>Entrada</span><span>Procedimiento</span><span>Qué recibe la persona</span></div>
  ${[
   ['SlidersHorizontal','Cuestionario BFI-2-S','30 respuestas opcionales','Regla de puntuación','Seis respuestas por dimensión, con inversión de las frases que lo requieren.','Cinco promedios de 1 a 5','Se puede repetir la cuenta.'],
   ['Function','Escritura libre','Solo palabras del usuario','Modelo de aprendizaje automático','DistilBERT y cinco regresores Ridge estiman los rasgos de Big Five.','Aviso de evidencia insuficiente','Las cinco cifras permanecen ocultas.'],
   ['ChatCircle','Contexto autorizado','Relato y elecciones','Modelo de lenguaje Claude','Propone interpretaciones y actividades a partir del contexto recibido.','Una lectura para discutir','Se pueden revisar los textos citados.']
   ].map(([icon,t1,s1,t2,s2,t3,s3])=>`<div class="origin-line"><div>${plate(icon,32)}<p><strong>${t1}</strong>${s1}</p></div><div>${plate('ArrowRight',26)}<p><strong>${t2}</strong>${s2}</p></div><div>${plate('ArrowRight',26)}<p><strong>${t3}</strong>${s3}</p></div></div>`).join('')}
 </div>
 ${takeaway('La pregunta experimental es si se puede estimar un rasgo desde el texto con precisión suficiente para mostrarlo.','MagnifyingGlass')}`)
const traits=['Apertura','Responsabilidad','Extraversión','Amabilidad','Neuroticismo']
const mlFlow=()=>{
 const branches=traits.map((t,i)=>{
   const y=12+i*72
   return `<g class="box headbox"><rect x="878" y="${y}" width="392" height="60" rx="12"/>${label(897,y+38,'Ridge '+(i+1),'reg-label','start')}${glyph('ArrowRight',998,y+17,26)}${label(1045,y+38,t,'reg-name','start')}</g>`+
   wire('M746 187 H812 V'+(y+30)+' H875','heads',i+2)
 }).join('')
 return diagram('heads','El texto pasa por DistilBERT. Los 768 valores del vector alimentan cinco regresores Ridge, uno por cada dimensión de Big Five.',
 node(3,122,211,127,'Texto libre','Del usuario','')+
 wire('M214 187 H262','heads',0)+
 node(265,122,240,127,'DistilBERT','Pesos fijos','','dark')+
 wire('M505 187 H553','heads',1)+
 node(557,122,189,127,'Vector','768 valores','')+
 label(385,95,'Extractor preentrenado','mlcap')+label(1070,0,'Regresores ajustados en el proyecto','mlcap')+
 branches,363)
}
add('engineering machine-learning','ink','Modelo propio de aprendizaje automático (ML) · Umbra',`
 ${titleBlock('DistilBERT y cinco regresores Ridge','DistilBERT convierte cada relato en 768 números. Durante el entrenamiento, cada regresor aprende a combinarlos para aproximar el valor conocido de un rasgo.')}
 ${mlFlow()}
 ${takeaway('El servicio Python usa el modelo inicial, ridge_v1. El candidato reentrenado con textos en español se evaluó por separado.','Function')}`)

add('engineering architecture','ink','Arquitectura · Diagrama de componentes',`
 ${titleBlock('¿Dónde se procesa lo que escribe la persona?','Next.js verifica la sesión y el consentimiento. Su API, el conjunto de operaciones que ofrece el servidor, conecta la interfaz con la base de datos, el predictor y el servicio de lenguaje.')}
 ${diagram('arch','El navegador se comunica con Next.js. El servidor consulta Supabase, envía la escritura propia a FastAPI y contexto autorizado a Claude. Las líneas discontinuas indican lo que retorna cada uno.',
 node(0,149,280,110,'Navegador','React · Interfaz','UserCircle')+
 lineArrow(183,281,525,'arch','Datos de entrada',0)+lineArrow(229,525,281,'arch','Vista y respuesta',7,true)+
 node(526,139,257,128,'Next.js','API de Umbra','SlidersHorizontal','dark')+
 node(1000,2,278,110,'Supabase','Auth y PostgreSQL','StackSimple')+
 node(1000,149,278,110,'Modelo de ML','DistilBERT + Ridge','Function')+
 node(1000,296,278,110,'Claude','Generación de texto','ChatCircle')+
 wire('M608 139 V35 H997','arch',1)+label(825,23,'Consulta o escritura','flow-txt')+
 wire('M997 88 H710 V137','arch',2,'return')+label(855,76,'Registros','flow-txt')+
 lineArrow(182,784,997,'arch','Texto propio',3)+lineArrow(232,997,784,'arch','Cifras y estado',4,true)+
 wire('M708 268 V328 H997','arch',5)+label(855,315,'Contexto elegido','flow-txt')+
 wire('M997 384 H609 V270','arch',6,'return')+label(824,371,'Interpretación','flow-txt')+
 label(2,340,'→  Solicitud','key','start')+label(2,379,'┄  Respuesta del servicio','key','start'),410)}
 ${takeaway('FastAPI expone el modelo de aprendizaje automático por HTTP. Claude se encarga de redactar la interpretación.','GearSix')}`,
 'TFG, figura 8 y pp. 51–53. Vista lógica del recorrido con cuenta, con los servicios desplegados en diciembre.')
add('engineering sequence','white','Flujo de datos · Del formulario al perfil',`
 ${titleBlock('¿Qué partes de la entrevista recibe cada modelo?','El predictor recibe las respuestas libres. Para proponer una interpretación, Claude también recibe las elecciones que la persona marcó en la entrevista.')}
 ${seq('intro',['React','API de Umbra','Supabase','Modelo de ML','Claude'],[
 [0,1,'ID de sesión','POST /api/analyze'],
 [1,2,'Consulta del titular','Sesión completa y consentimiento'],
 [2,1,'Respuestas','Se separan textos y elecciones.'],
 [1,3,'Solo escritura propia',''],
 [3,1,'Estimaciones y estado de cada dimensión',''],
 [1,4,'Relato, elecciones y límites de lo que puede interpretarse',''],
 [4,1,'Lectura propuesta por el modelo de lenguaje',''],
 [1,2,'Guarda el perfil','Se conserva el origen de cada resultado.']
 ],'Secuencia de análisis. El servidor recupera respuestas de la cuenta, remite solo texto propio al predictor y arma el contexto para Claude.')}
 ${takeaway('Si el predictor falla, la API frena el análisis. Claude no puede reemplazar sus estimaciones.','StackSimple')}`,
 'TFG, pp. 24–25 y 51–53. La API valida la estructura devuelta por Claude antes de guardar el perfil.')
add('engineering entity','paper','Persistencia · Modelo relacional simplificado',`
 ${titleBlock('La cuenta determina qué registros se pueden leer','Supabase identifica al usuario. En PostgreSQL, las políticas de seguridad por fila (RLS) restringen el acceso de la sesión a los datos de esa cuenta.')}
 ${diagram('db','Una cuenta puede tener registros de consentimiento, sesiones de entrevista, perfiles y conversaciones. Un perfil agrupa planes y una conversación agrupa mensajes.',
 node(2,134,258,112,'Cuenta','profiles','User','dark')+
 node(430,2,368,81,'Consentimientos','consent_records','')+
 node(430,104,368,81,'Entrevistas','onboarding_sessions','')+
 node(430,206,368,81,'Perfiles por versión','psychological_profiles','')+
 node(430,308,368,81,'Conversaciones','conversations','')+
 node(937,206,338,81,'Planes y pasos','development_plans','Footprints')+
 node(937,308,338,81,'Mensajes','messages','ChatCircle')+
 '<path d="M260 190 H331 M331 42 V349 M331 42 H430 M331 145 H430 M331 246 H430 M331 349 H430 M798 246 H937 M798 349 H937" class="join"/>'+
 label(282,177,'1','relation')+[42,145,246,349].map(y=>label(401,y-10,'N','relation')).join('')+[246,349].map(y=>label(819,y-10,'1','relation')+label(912,y-10,'N','relation')).join('')+
 label(940,40,'1 a N','node-head','start')+label(940,79,'Una cuenta puede reunir','flow-txt','start')+label(940,109,'varias conversaciones.','flow-txt','start'),394)}
 ${takeaway('Antes de una escritura privilegiada, el servidor también verifica la titularidad del registro.','Keyhole')}`,
 'TFG, figuras 3 y 4 y tablas 11–26. Se muestran relaciones seleccionadas. N indica cero o más registros.')

add('engineering context','ink','Conversación · POST /api/chat',`
 ${titleBlock('¿Qué información recibe Claude en el chat?','La persona puede autorizar el uso de su perfil o limitar la consulta al mensaje actual. El servidor prepara cada pedido según la opción elegida.')}
 <div class="channel rise">
  <div class="twopaths">
   <div><small>Con mi contexto</small><p>Mensaje, datos habilitados del perfil e historial reciente disponible.</p></div>
   <div><small>Solo mi mensaje</small><p>Consulta actual. Se excluyen el perfil y el historial del pedido.</p></div>
  </div>
  <div class="bridge">${diagram('pass','Ambas opciones pasan por el control de permisos y la revisión de seguridad.','<path class="edge" d="M0 77 H35 Q52 77 52 96V245Q52 262 35 262H0"/>'+wire('M52 170 H95','pass',2),340).replace('1280 340','100 340')}</div>
  <div class="middle"><div>${ic('ShieldCheck')}<h3>API de Umbra</h3><p>Controla acceso, consentimiento y revisión del mensaje.</p></div></div>
  <div class="bridge">${ic('ArrowRight')}</div>
  <div class="middle"><div>${ic('ChatCircle')}<h3>Claude</h3><p>Genera la respuesta con la información recibida.</p></div></div>
 </div>
 ${takeaway('«Solo mi mensaje» cambia el contexto enviado. La conversación se sigue guardando en la cuenta.','Info')}`,
 'TFG, HU-11 y HU-12. Flujo actual de diciembre. Si falla la revisión del mensaje, se detiene la generación.')
const items=[[4,'Formal, constante',4],[9,'Que mantiene todo limpio y ordenado',3],[11,'Tenaz, que trabaja hasta terminar la tarea',5],[17,'Que tiende a ser desorganizado/a',3],[23,'A quien le cuesta empezar las tareas',4],[25,'Que puede ser algo descuidado/a',3]]
const choices=['Muy en desacuerdo','Algo en desacuerdo','Neutral, sin opinión','Algo de acuerdo','Muy de acuerdo']
const baseRaw=items.map(row=>row[2])
// TFG, p. 24, and the later fictional interview have the same key and different answers.
const writtenRaw=[4,4,4,4,3,4]
let exampleCase='tfg',raw=writtenRaw.slice(),sel=3
const initialValues=()=>exampleCase==='tfg'?writtenRaw:baseRaw
add('mean','white','El cuestionario opcional',`
 <h2 class="rise">¿Cómo se calcula el promedio de responsabilidad?</h2>
 <p class="deck-lead rise">El BFI-2-S es el inventario breve de los cinco grandes. Agrupa 30 frases en cinco dimensiones. Cada promedio usa seis respuestas de 1 a 5. En las frases inversas se resta la respuesta a seis.</p><div class="scale-editor rise">
  <div class="scale-head"><div class="example-chooser" role="group" aria-label="Elegir respuestas de ejemplo"><button data-case="tfg" aria-pressed="true">Tesis · p. 24</button><button data-case="ana" aria-pressed="false">Caso de Ana</button></div><small>Aporte por frase</small><button id="resetScale" class="plain">${ic('ArrowCounterClockwise')} Restablecer</button></div>
  <div class="contributions" id="contrib" role="group" aria-label="Elegir una frase">${items.map(([id],i)=>`<button data-item="${i}" aria-pressed="${i===sel}"><span>Frase ${id}</span><strong></strong></button>`).join('')}</div>
  <div class="q-line"><span id="phrase"></span><span id="kind"></span></div>
  <div class="radio-scale" role="group" aria-label="Respuesta de uno a cinco">${choices.map((a,i)=>`<button data-rate="${i+1}" aria-label="${i+1}, ${a}">${i+1}</button>`).join('')}</div>
  <div class="chosen"><span id="picked"></span><b id="operation"></b></div>
 </div>
 <div class="calc rise">
  ${cap('Promedio de 1 a 5')}
  <output id="out" aria-live="polite">3,17</output>
  <div id="addition"></div><div id="division"></div>
  <p id="scale-note">La serie del escrito suma 19 puntos. Es un ejemplo de autoinforme.</p>
  <p class="always">Cuanto mayor es el acuerdo con una frase inversa, menor es su aporte.</p>
 </div>`,'BFI-2-S en español. Inventario breve de los cinco grandes. Clave en la p. 3 del instrumento. Dos series de respuestas ficticias.')
add('incident','white','Aplicación · Un error observado en una prueba',`
 <div class="scene-left">
  <h2 class="rise">La IA cambió un<br>detalle del relato.</h2>
  <div class="testimony rise"><span>Una persona cuenta cómo retoma el dibujo</span><p>En el colectivo miraba las persianas. A veces dibujaba al volver a casa.</p></div>
  <div class="testimony rise"><span>Interpretación de la IA</span><p>Situó el dibujo <mark>durante el viaje</mark>.</p></div>
  <p class="inc-last rise">Al cotejar la frase y la respuesta, se detecta que el modelo cambió el lugar de la acción.</p>
 </div><div class="bus-img reveal">${fig('viaje','Una pasajera observa fachadas desde la ventanilla. El cuaderno sigue cerrado.')}</div>`,
 'Paráfrasis de una prueba con datos ficticios y el servicio generativo. Diciembre de 2026.')
add('evidence-pair','paper','Aplicación · Caso ficticio de Ana',`
 <div class="scene-left">
  <h2 class="rise">¿Fue la fecha<br>o la compañía?</h2>
  <p class="lead rise">En el ejemplo guiado, Ana pasó de mirar fachadas a proponer una salida. Cambiaron dos cosas a la vez.</p>
  <p class="lead rise">El chat sugiere probar otro sábado a la misma hora, esta vez sola, y observar cuándo empieza a dibujar.</p>
  <p class="modest rise">Es una hipótesis personal. Todavía no sabemos si hizo la prueba.</p>
 </div>
 <div class="evidence rise">
  <div class="ev-title">${ic('Quotes')}<span>Las dos respuestas de Ana</span></div>
  <div class="ev-item"><small>Respuesta 3</small><p>${evidence.first.replace('En los viajes en colectivo miro las persianas y los carteles.','<mark>En los viajes en colectivo miro las persianas y los carteles.</mark>')}</p></div>
  <div class="ev-item"><small>Respuesta 8</small><p>${evidence.second.replace('le propuse a una amiga salir a dibujar el sábado.','<mark>le propuse a una amiga salir a dibujar el sábado.</mark>')}</p></div>
 </div>
 ${takeaway('La API coteja las citas con el perfil. La verificación del texto no garantiza que la interpretación sea correcta.','Quotes')}`,
 'Ejemplo guiado con datos ficticios. El control de fragmentos y de versión amplía el prototipo de la entrega escrita.')
add('live','ink','Demostración',`
 ${fig('zorro','Un zorro a la luz de la luna entre los pastos.','hills')}
 <canvas class="sky" width="1440" height="810" aria-hidden="true"></canvas>
 <div class="live-copy">
 <h2 class="rise">Umbra en funcionamiento</h2>
 <p class="lead rise">Desde «Hoy», la persona elige una actividad, consulta su origen en el chat y revisa las fuentes. El informe distingue los cálculos de las interpretaciones.</p>
 <div class="demo-choices rise">
  <div><a class="cta" target="_blank" rel="noopener noreferrer" href="https://umbra-sigma.vercel.app/dashboard">Abrir con cuenta ${ic('ArrowUpRight')}</a>
  <small>Generación en vivo con internet</small></div>
  <div><button data-demo class="cta ghost">Probar el caso de Ana ${ic('Play')}</button>
  <small>Ejemplo local con respuestas preparadas</small></div></div>
 </div>`)



add('engineering history','white','Modelo de aprendizaje automático · Datos de la primera versión',`
 ${titleBlock('El modelo inicial se entrenó sobre todo con textos en inglés','Para investigar si serviría en español había que separar dos preguntas. ¿Cambian los resultados al traducir el mismo texto? ¿Qué ocurre con relatos producidos originalmente en español?')}
 <div class="corpus-grid rise">
  <section>${plate('BookOpen',38)}<h3>Datos de partida</h3>
   <p><b>2.467</b> ensayos en inglés con etiquetas binarias, 0 o 1.</p>
   <p><b>20</b> viñetas ficticias en español para exploración.</p></section>
  <section>${plate('SquaresFour',38)}<h3>Partición de 2.487 casos</h3>
   <div class="partsbar"><i></i><i></i><i></i></div>
   <p class="partcount"><b>1.989</b> entrenamiento</p>
   <p class="partcount"><b>248</b> validación</p>
   <p class="partcount"><b>250</b> prueba</p></section>
  <section>${plate('TextAa',38)}<h3>Prueba de idioma</h3>
   <p>De los 250 casos de prueba, 248 eran ensayos en inglés y dos eran viñetas.</p>
   <p>Se comparó cada ensayo con su traducción al español.</p></section>
 </div>
 ${takeaway('Una traducción conserva a los mismos autores. Para estudiar otros participantes se usó PersonText.','ArrowRight')}`)
const people=(n,cl='')=>`<div class="people ${cl}" aria-hidden="true">${Array.from({length:n},(_,i)=>`<i style="--start:${(i%10)*24+Math.floor(i/10)*54}ms">${ic('User')}</i>`).join('')}</div>`
add('engineering splits','paper','Preparación de datos · PersonText',`
 ${titleBlock('PersonText aporta relatos orales en español','El conjunto reúne transcripciones del habla y resultados de un cuestionario de personalidad (IPIP). Se separó a los participantes para que ningún autor de prueba apareciera en el entrenamiento.')}
 <div class="partition rise">
 <div><div class="partition-heading"><strong>80</strong><p><b>Adultos de desarrollo</b>210 relatos de la versión 1</p></div>${people(80,'development')}</div>
 <div><div class="partition-heading"><strong>30</strong><p><b>Adultos de prueba</b>89 relatos únicos de la versión 2</p></div>${people(30,'reserved')}<p class="duplicate">Se retiró la segunda copia de un relato duplicado. Se conservaron los 30 autores.</p></div></div>
 ${takeaway('Cada adulto contó una vez. Queda por comprobar si el modelo funciona con textos escritos en Umbra.','UserCircle')}`,
 'TFG, tabla 41, p. 89. Ningún autor aparece en ambos grupos. Falta evaluar en otra población.')
add('engineering compare-inputs','paper','Diseño experimental · Modelos de referencia',`
 ${titleBlock('¿Aporta información leer el texto de cada autor?','Se buscó estimar la puntuación del autor para cada rasgo. Se usaron valores IPIP reescalados de 0 a 100. El cuestionario BFI-2-S de la aplicación se calcula aparte, de 1 a 5.')}
 <div class="alternatives">
 ${[
 ['Minus','Media constante','¿Qué pasa si se ignora el texto?','Asigna a todos la media del grupo de desarrollo para ese rasgo.'],
 ['TextAa','TF-IDF y Ridge','¿Alcanza con contar palabras?','TF-IDF pondera palabras y pares. Ridge aprende a combinar sus pesos.'],
 ['Function','DistilBERT y Ridge','¿Mejora al usar el contexto?','DistilBERT representa el significado en contexto. Ridge aprende a partir de sus 768 valores.']
 ].map(([key,t,q,p])=>`<section class="rise">${plate(key,40)}<h3>${t}</h3><b>${q}</b><p>${p}</p></section>`).join('')}
 </div>
 ${takeaway('Se ajustaron cinco regresores nuevos por método de texto. También se midió el error del modelo histórico, sin modificarlo.','GearSix')}`)

const toy=example.tfidf,vecIndex=t=>toy.vocabulary.indexOf(t)
add('engineering frequency','white','Método 1 · TF-IDF y regresión Ridge',`
 ${titleBlock('TF-IDF distingue palabras frecuentes y distintivas','TF mide cuántas veces se usa un término. IDF aumenta su peso si aparece en pocos textos. Se cuentan palabras y pares consecutivos. La lista de pesos forma un vector.')}
 <div class="tf-work rise"><div class="documents"><h3>Cuatro textos de ejemplo</h3>${example.documents.map((v,i)=>`<button type="button" data-document="${i}" aria-pressed="${i===0}"><b>0${i+1}</b><span>${v.replace('carteles','<mark>carteles</mark>').replace('fachadas','<mark>fachadas</mark>')}</span>${ic('ArrowRight')}</button>`).join('')}</div>
 <div class="tf-transform">${ic('ArrowRight')}</div>
 <div class="terms"><h3 id="vector-label" aria-live="polite">Vector del primer texto</h3>
 ${rowTable(['Término','Aparece en','Peso final'],['miro','carteles','miro carteles'].map(t=>[t,(t==='miro'?'4':'2')+' de 4',`<div class="weight"><i style="--v:${toy.x[0][vecIndex(t)]}"></i>${dec(toy.x[0][vecIndex(t)],3)}</div>`]))}
 <p>Los demás términos valen cero. Se excluyen los que solo aparecen en un documento.</p>
 </div></div>
 ${takeaway('<span id="word-difference">«Carteles» aparece en dos textos y recibe más peso que «miro», que se repite en los cuatro.</span>','MagnifyingGlass')}`,
 'Ejemplo calculado con scikit-learn. Frecuencia logarítmica y pesos ajustados para que el vector tenga longitud uno.')
const emb=example.distilbert
const pixels=(vec)=>`<div class="embedmap" role="img" aria-label="768 coordenadas reales. El tono corresponde al valor de cada coordenada.">${vec.map((v,j)=>`<i style="--tone:${Math.min(1,Math.max(.025,.5+v*1.14)).toFixed(3)};--step:${(j%48)*9+Math.floor(j/48)*12}ms"></i>`).join('')}</div>`
add('engineering latent','ink','Método 2 · DistilBERT y regresión Ridge',`
 ${titleBlock('DistilBERT transforma una frase en 768 números','DistilBERT es una versión compacta de BERT, un modelo de lenguaje ya entrenado. Divide la frase en fragmentos llamados tokens y los relaciona entre sí. Cambiar una palabra modifica el vector.')}
 <div class="embs rise">${emb.vectors.map((v,i)=>`<figure><h3>«${example.documents[i*2]}»</h3>
 <div class="units">${emb.tokens[i].map(t=>`<span>${t}</span>`).join('')}</div>
 ${pixels(v)}<figcaption><span>Primeros valores</span>${v.slice(0,4).map(n=>dec(n,3)).join('   ')} ...</figcaption></figure>`).join('')}</div>
 ${takeaway('Umbra usa el primer token, [CLS], para resumir la frase. Cada celda es un valor del vector. Los más altos se ven más claros.','SquaresFour')}`,
 'Ejemplo calculado con distilbert-base-multilingual-cased. [SEP] marca el final. ## une fragmentos. Límite de 512 tokens.')
const ridge=example.ridge
add('engineering ridge-work','paper','Implementación · Regresión lineal regularizada',`
 ${titleBlock('¿Qué aprende Ridge a partir de esos números?','Ridge ajusta una ecuación que combina los números del vector para estimar un rasgo. Busca reducir el error y penaliza los pesos muy grandes, que podrían ajustarse demasiado a la muestra.')}
 <div class="fit-example rise">
  <div class="train"><h3>Ejemplo con una entrada</h3>
   ${rowTable(['Entrada','Valor conocido'],[['−1','40'],['0','50'],['1','60']])}
   <p>Tres observaciones ficticias, con penalización α = 1.</p></div>
  <div class="machine">${ic('ArrowRight')}</div>
  <div class="learned">
   <h3>Una ecuación con un solo peso</h3>
   <div class="formula"><div><b>50</b><span>Inicio</span></div><i>+</i><div><b>${dec(ridge.coef)}</b><span>Peso</span></div><i>×</i><div><b id="ridge-x">0,75</b><span>Entrada</span></div><i>≈</i><div><b id="ridge-y" aria-live="polite">55,00</b><span>Salida</span></div></div>
   <div class="reg-control"><label for="ridge-slide">Cambiar entrada</label><input type="range" min="-100" max="100" id="ridge-slide" step="5" value="75" aria-valuetext="0,75"><button id="ridge-reset" aria-label="Restablecer el ejemplo de Ridge">${ic('ArrowCounterClockwise')}</button></div>
   <p>Con DistilBERT se suman 768 productos de este tipo. Con TF-IDF hay uno por término.</p>
  </div>
 </div>
 ${takeaway('Se ajustaron cinco ecuaciones por método, una por rasgo. Los pesos de DistilBERT quedaron fijos y se aprendieron los de Ridge.','Function')}`,
 'Ejemplo reproducible con Ridge de scikit-learn. Los tres datos ilustran el cálculo. La evaluación usó PersonText.')
add('engineering tuning','white','Método de evaluación · Validación cruzada',`
 ${titleBlock('¿Cómo elegir la penalización sin tocar la prueba final?','Durante el desarrollo se probaron cinco valores de α. En cada ronda se entrena con cuatro partes de los datos y se mide el error en la parte que quedó afuera.')}
 <div class="validation rise">
  <div class="fold-layout">
   <h3>Desarrollo · 80 personas</h3>
   ${Array.from({length:5},(_,i)=>`<div class="folds"><b>Ronda ${i+1}</b>${Array.from({length:5},(_,j)=>`<span class="${j===i?'test-fold':''}" style="--n:${i}">${j===i?'Evaluar':'Ajustar'}</span>`).join('')}</div>`).join('')}
  </div>
  <div class="alpha"><h3>El valor elegido</h3><p>Se prefiere el que minimiza el promedio de los errores al cuadrado.</p>
  <div>0,1 <span>1</span> 10 <span>100</span> 1000</div><p>Con el valor elegido se vuelve a ajustar cada regresor con las 80 personas.</p></div>
 </div>
 ${takeaway('Recién después de fijar los modelos se evaluó una vez a los 30 participantes reservados.','Keyhole')}`,
 'Protocolo del anexo I. Se ilustra la selección final. Durante el desarrollo también se evaluó con cinco particiones externas.')
add('distance','ink','Cómo se midió el error',`
 <h2 class="rise">¿Cuánto se alejó la predicción?</h2>
 <p class="lead rise">El error absoluto medio (MAE) es el promedio de las distancias entre las estimaciones y los autoinformes. La escala del experimento va de 0 a 100 puntos.</p>
 <div class="math rise"><div><strong id="pred-num">70</strong><small>Predicción</small></div><span>−</span><div><strong>60</strong><small>Autoinforme IPIP</small></div><span>=</span><div><strong id="dist-num" aria-live="polite">10</strong><small>Error absoluto</small></div></div>
 <div class="range-row rise"><span>0</span><div class="range-line"><i></i><input type="range" min="0" max="100" value="70" step="1" id="pred" aria-label="Predicción en el ejemplo"><b></b></div><span>100</span></div>
 <div class="range-footer rise"><p>Para cada rasgo se promediaron las distancias de las 30 personas.</p><button class="plain" id="flip">${ic('ArrowCounterClockwise')} Probar con 50</button></div>
 `,'Ejemplo didáctico. La referencia del experimento fue la puntuación IPIP publicada en PersonText.')
add('engineering outcome','white','Resultado principal · 30 participantes de prueba',`
 ${titleBlock('La media erró menos que DistilBERT en los cinco rasgos','Se compararon los modelos ajustados con PersonText y la media de desarrollo. Las barras más cortas indican menor error absoluto medio en la escala IPIP de 0 a 100.')}
 <div class="scorechart rise">
 <div class="legend">${['Promedio del grupo de desarrollo','TF-IDF + Ridge','DistilBERT + Ridge'].map((s,i)=>`<span><i class="s${i}"></i>${s}</span>`).join('')}</div>
 <div class="groups">${results.map((row,i)=>`<figure><div class="columns">${row.mae.slice(0,3).map((x,j)=>`<div class="col" style="--h:${x/25*100}%;--wait:${.14+i*.07+j*.048}s"><strong>${dec(x)}</strong><i class="s${j}"></i></div>`).join('')}</div><figcaption>${row.name}</figcaption></figure>`).join('')}</div></div>
 ${takeaway('En apertura, la referencia erró por 13,40 puntos y DistilBERT por 15,87. TF-IDF quedó entre ambos.','Function')}`,
 'Tabla 42, p. 90. *La orientación de neuroticismo requiere contrastar el artículo con el archivo de datos.')
add('engineering gate','ink','Decisión de producto · Criterios experimentales',`
 ${titleBlock('¿Alcanza la evidencia para publicar una cifra individual?','En apertura, las estimaciones tendían a subir con los autoinformes, pero quedaban lejos de sus valores. La decisión exigía cumplir tres condiciones a la vez.')}
 <div class="gates rise">${rowTable(['En la dimensión apertura','Criterio interno','Resultado','Decisión'],[
 ['Tamaño del grupo de prueba','30 o más personas','30','Cumple'],
 ['Correlación de Pearson (r)<small>¿Suben juntas la estimación y la referencia?</small>','Mayor que 0,30','0,373','Cumple'],
 ['Coeficiente de determinación (R²)<small>¿Baja el error cuadrático frente a la media de prueba?</small>','Mayor que 0,20','−0,742','Insuficiente']
 ])}</div>
 ${takeaway('Ningún rasgo superó el umbral de R². El servicio conserva ridge_v1. Sus cifras quedan ocultas y el perfil muestra el autoinforme.','EyeSlash')}`,
 'Tabla 43, p. 90. R² usa la media de prueba. La constante de la comparación anterior usa la media de desarrollo.')
add('engineering parallel','white','Integridad de datos · Un fallo posible en el guardado',`
 ${titleBlock('¿Qué pasa si dos pedidos intentan guardar a la vez?','Para guardar el cuestionario, la API lee el perfil y luego lo actualiza. Si otra operación lo modifica entre esos dos pasos, escribir sobre la copia anterior podría borrar el cambio.')}
 ${diagram('sync','Dos solicitudes leen la misma versión del perfil. La primera guarda un cambio. Al intentar actualizar, la segunda encuentra una versión distinta y recibe HTTP 409.',
 label(2,36,'Tiempo','node-head','start')+wire('M130 29 H1268','sync',0)+
 label(3,120,'Pedido A','node-head','start')+label(3,223,'Perfil','node-head','start')+label(3,330,'Pedido B','node-head','start')+
 node(196,70,272,87,'Lee el perfil','Momento inicial','')+
 node(196,276,272,87,'Lee el perfil','Momento inicial','')+
 node(557,70,310,87,'Guarda un cambio','Nueva fecha de edición','','dark')+
 node(557,276,310,87,'Intenta guardar','Con la fecha anterior','')+
 node(940,276,338,87,'HTTP 409 · Conflicto','Se rechaza la escritura','','dark')+
 '<path class="lane" d="M196 217 H1275"/>'+wire('M468 114 H553','sync',1)+wire('M468 319 H553','sync',2)+wire('M712 158 V212','sync',2)+wire('M868 319 H937','sync',3)+
 '<circle cx="712" cy="217" r="7" fill="var(--fg)"/>'+label(741,207,'El perfil ya cambió','flow-txt','start'),375)}
 ${takeaway('El servidor exige el mismo titular y la fecha que acaba de leer. Si la versión cambió, rechaza el segundo guardado.','ShieldCheck')}`,
 'Implementación de diciembre. POST /api/self-report compara updated_at al guardar. Caso de concurrencia reproducido en pruebas.')
add('engineering protection','paper','Prueba de la revisión de mensajes',`
 ${titleBlock('La revisión del chat generó cuatro alertas indebidas','Se probaron 100 mensajes ficticios. Según las etiquetas internas, 25 requerían una intervención. Se compararon las reglas solas con las reglas más un clasificador de texto.')}
 <div class="shield-body rise"><div><div class="matrix" role="img" aria-label="25 alertas correctas en negro, 4 indebidas rayadas y 71 mensajes sin alerta en blanco">${Array.from({length:100},(_,i)=>`<i class="${i<25?'yes':i<29?'extra':'clear'}" style="--start:${i*6}ms"></i>`).join('')}</div><div class="swatches"><b></b> Correcta <i></i> Indebida</div></div>
 <div class="confusion">${rowTable(['Resultado observado','Reglas','Combinado'],[['Alertas correctas','13','25'],['Casos omitidos','12','0'],['Alertas indebidas','0','4'],['Sin alerta y sin indicios','75','71']])}
 <p>De las 29 alertas emitidas, 25 coincidieron con la referencia. La precisión fue del 86,2 %.</p></div>
 </div>
 ${takeaway('La revisión combinada detectó los 25 casos marcados. Queda por evaluar su desempeño en conversaciones reales.','Info')}`,
 'TFG, anexo C, pp. 74–75 y p. 80. Clasificación experimental sin revisión profesional independiente.')
add('engineering operations','white','Verificación del prototipo · Pruebas reproducibles',`
 ${titleBlock('¿Qué se comprobó con la cuenta de ensayo?','La tesis documentó una interrupción por el límite del proveedor. El 13 de diciembre se repitió la prueba con datos ficticios y se obtuvo una respuesta nueva en la web.')}
 <div class="evidence-grid rise">
 ${[['Chat','Una respuesta nueva vinculó dos referencias. Al reabrir el chat, ambas citas seguían allí.','ChatCircle'],['Actividad','Se marcó un paso, se recargó la cuenta y se comprobó el estado. Después se deshizo la marca.','CheckCircle'],['Exportación','Se descargó un PDF con datos del perfil de prueba. La generación del archivo también funciona en el ejemplo local.','FilePdf']].map(([name,sym,icon])=>`<div>${ic(icon)}<h3>${name}</h3><p>${sym}</p></div>`).join('')}
 </div>
 ${takeaway('La restauración se ensayó en PostgreSQL local y el correo en una sola casilla. Queda probar la recuperación remota completa.','StackSimple')}`,
 'TFG, pp. 52–54 y 76–80. Verificación complementaria del 13 de diciembre de 2026. Falta medir la utilidad con participantes.')
add('engineering costs','paper','Factibilidad · Presupuesto del trabajo',`
 ${titleBlock('¿Cuánto costaría sostener el prototipo?','La viabilidad depende del uso de los servicios externos. El presupuesto supone 100 usuarios por mes, con un recorrido y 20 intercambios de chat por persona.')}
 <div class="cost-work rise"><div class="fixed"><h3>Desarrollo estimado</h3><b>USD 2.920</b><p>280 horas a USD 10 la hora<br>y USD 120 por uso del equipo.</p></div>
 <div class="month"><h3>Operación mensual estimada</h3>
 <div class="ledger"><p><span>100 recorridos × USD 0,48</span><b>USD 48</b></p><p><span>2.000 mensajes × USD 0,0195</span><b>USD 39</b></p><p><span>Alojamiento base</span><b>USD 20</b></p></div>
 <p class="sumtotal"><span>Total mensual</span><b>USD 107</b></p>
 </div></div>
 ${takeaway('El consumo depende de la longitud de los mensajes. Para obtener el costo efectivo habría que conciliarlo con la factura.','Info')}`,
 'Presupuesto del TFG, pp. 54–56. Tarifas de referencia del escenario original. Se excluyen impuestos, dominio y excedentes.')
add('close','ink','',`
 <div class="close-art reveal">${fig('esquina','Imaginación de una salida posible. Ana y su amiga dibujan la esquina.')}</div>
 <div class="lockup rise" aria-label="Umbra">${wordmark}</div>
 <div class="close-copy">
 <h2 class="rise">El objetivo se<br>alcanzó en parte.</h2>
 <p class="lead rise">El informe distingue lo calculado de lo interpretado. Las fuentes se pueden revisar en el chat y la persona elige una actividad.</p>
 <p class="fade rise">Por el error observado, se ocultaron las predicciones. Queda por comprobar la utilidad con usuarios y completar las pruebas operativas.</p>
 <button class="plain rise" data-act="menu">${ic('Rows')} Preguntas y anexos</button></div>
 <div class="signature rise"><strong>Matías Vélez</strong> <span>Ingeniería en Software</span></div>`)

const consult=(text,url)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${text} ${ic('ArrowUpRight')}</a>`
const laburl='https://github.com/mativelezx/umbra/tree/daa5b48114d16ef3e5645697ff5c06d7ba655e98/artifacts/audits/persontext-retraining-2026-09-08'
const reference=(name,head,sub,cols,data,note,src,parent,style='')=>{
 add('technical annex-'+name+' '+style,'white','Consulta '+name+' · '+materials[stages.length].title,
 `<h2 class="rise">${head}</h2><p class="deck-lead rise">${sub}</p><div class="supp rise">${rowTable(cols,data)}</div>
 <div class="subnote rise">${note}</div>${go(parent,'Volver al tema')}`,src)
}
const explainPart=(v,i)=>v+' → '+(i>=3?6-v:v)
reference('A','¿Por qué aparecen dos promedios distintos?','Se aplica la misma clave a dos series de respuestas. La flecha lleva del acuerdo elegido al aporte de cada frase. En las tres últimas, el aporte es seis menos la respuesta.',
['Ítem','Texto de la frase','Clave','Tesis · p. 24','Caso de Ana'],items.map(([id,name,v],i)=>[id,name,i>=3?'Inversa':'Directa',explainPart(writtenRaw[i],i),explainPart(v,i)]),
'La serie de la tesis da 19 ÷ 6 = 3,17. Las respuestas de Ana dan 20 ÷ 6 = 3,33. Son los valores iniciales, antes de editar.',
'John y Soto. Versión española de Gallardo-Pujol y colaboradores. Clave de puntuación en la p. 3 del instrumento.',12)
reference('B','¿Sirvió volver a entrenar el modelo?','En los 30 adultos reservados, el nuevo modelo con DistilBERT redujo el error frente al histórico. La constante siguió por debajo del nuevo modelo en los cinco rasgos.',
['Error medio','Histórico','DistilBERT nuevo','TF-IDF nuevo','Constante'],results.map(o=>[o.name,...[3,2,1,0].map(i=>dec(o.mae[i]))]),
'Producción conserva ridge_v1, basado en ensayos en inglés con etiquetas binarias. Los candidatos se evaluaron por separado.',
'Tabla 42, p. 90. Unidad de referencia de 0 a 100. *El sentido de neuroticismo queda sujeto a revisión.',24)
reference('C','¿Cuánta incertidumbre hay en la comparación?','La diferencia resta el error de la constante al de DistilBERT. Se hicieron 2.000 remuestreos por persona, manteniendo emparejadas las dos predicciones.',
['Dimensión','Diferencia','Intervalo del 95 %','R²','Pearson r'],results.map(o=>[o.name,markNumber(o.delta),o.interval.map(x=>dec(x)).join(' a '),dec(o.r2,3),dec(o.r,3)]),
'Tres intervalos incluyen el cero y admiten diferencias en ambos sentidos. *La orientación de neuroticismo es provisional.',
'Tablas 43–44, pp. 90–91. Diferencia calculada antes de redondear. *Orientación provisional.',25)
reference('D','¿Qué contrato ofrece el servidor?','Una API es el conjunto de operaciones que el cliente puede solicitar al servidor. Cada operación con datos privados comprueba quién la solicita.',
['Ruta de Umbra','Entrada principal','Control y resultado'],[
 ['/api/analyze','Identificador de entrevista','Lee la sesión completa del titular y crea su perfil.'],
 ['/api/self-report','Perfil, consentimiento y 30 valores','Calcula cinco medias. Detecta cambios durante el guardado.'],
 ['/api/chat','Mensaje y permiso de contexto','Revisa el mensaje, arma el pedido y verifica las citas.'],
 ['/api/plan','Identificador de perfil','Recupera o genera el plan de actividades.'],
 ['FastAPI · /infer','Texto libre propio','Devuelve estimaciones, versión y estado por dimensión.']
 ],'El navegador usa las rutas de Umbra. La llamada al predictor se realiza desde el servidor.','Interfaces comprobadas en el código de diciembre. El diagrama del TFG se encuentra en la p. 51.',8)
reference('E','¿Cómo se organizó la construcción?','La planificación se reconstruyó con entregas, registros y versiones del código. Las historias de usuario describen comportamientos esperados y permiten elegir qué probar.',
['Incremento','Necesidad','Comprobación'],[
 ['S1–S2','Identidad y consentimiento','La sesión habilita el acceso a los datos del titular.'],
 ['S3–S4','Entrevista y devolución','El cálculo se puede reconstruir desde las respuestas.'],
 ['S5–S6','Conversación, plan e informe','Se recupera el chat, se guarda un paso y se exporta.'],
 ['S7','Control de los datos','Se ensayó el aislamiento entre cuentas de prueba.'],
 ['Módulo analítico','Contrastar un modelo propio','Se reservaron autores y se comparó el error.']
 ],'La cronología documenta incrementos y evidencia disponible. Las horas del presupuesto son estimaciones.',
 'TFG, pp. 26–27 y 34–41. Registros de Git y material del cursado.',4)
reference('F','¿Por qué una métrica favorable no alcanza?','Se quiso estimar un valor continuo. Ordenar a los participantes o separarlos en dos grupos responde a otras preguntas.',
['Medida','Qué pregunta responde','Cómo leerla'],[
 ['MAE','¿Cuántos puntos se desvía en promedio?','Se promedian distancias absolutas. Menos es mejor.'],
 ['MSE','¿Cuánto pesan los errores grandes?','Se promedian errores al cuadrado. Sirvió para elegir α.'],
 ['R²','¿Se mejora la media del grupo de prueba?','Un resultado negativo indica mayor error cuadrático.'],
 ['Pearson r','¿Los valores varían juntos linealmente?','Puede ser positivo incluso con errores grandes.'],
 ['AUC','¿Ordena bien dos grupos separados por un corte?','0,795 en apertura no equivale al 79,5 % de aciertos.']
 ],'La decisión exigía 30 casos como mínimo, R² mayor que 0,20 y r mayor que 0,30 a la vez.',
 'Resultados de apertura en el anexo I y en el archivo de resultados del experimento.',25)
reference('G','¿Cambió el resultado al traducir los mismos textos?','La AUC mide la capacidad de ordenar dos grupos. Un valor de 0,5 equivale al azar. Se usaron los mismos 248 ensayos y el mismo modelo en ambos idiomas.',
['Rasgo','AUC original','AUC traducido','Exactitud balanceada al traducir'],translations.map(([name,...row])=>[name,...row.map(n=>dec(n,3))]),
'Los cinco intervalos de la diferencia entre versiones incluyeron el cero. Esto no demuestra que los idiomas sean equivalentes.',
'Anexo H, pp. 86–88.',16)
reference('H','Fuentes y materiales de reproducción','Los enlaces abren documentación de los métodos, el instrumento y los resultados agregados. Las referencias completas del trabajo se encuentran en las páginas 65 a 70.',
['Tema','Referencia o evidencia'],[
 ['Autoinforme',consult('John y Soto · BFI-2-S en español','https://www.colby.edu/wp-content/uploads/2022/07/bfi2s-form-spanish.pdf')],
 ['Lectura de texto',consult('Sanh y colaboradores · DistilBERT, 2019','https://arxiv.org/abs/1910.01108')+' · '+consult('Modelo multilingüe','https://huggingface.co/distilbert/distilbert-base-multilingual-cased')],
 ['Aprendizaje',consult('scikit-learn · TF-IDF','https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html')+' · '+consult('Ridge','https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.Ridge.html')],
 ['Corpus y evaluación',consult('PersonText','https://catalabs.mx/datasets/persontext/')+' · '+consult('Protocolo, código y resultados agregados',laburl)],
 ['Prototipo',consult('Aplicación','https://umbra-sigma.vercel.app/')+' · '+consult('Versión del código evaluada','https://github.com/mativelezx/umbra/tree/daa5b48114d16ef3e5645697ff5c06d7ba655e98')]
 ],'Se utilizó asistencia generativa en código, redacción, ilustraciones y casos ficticios. El alcance se detalla en el TFG.',
 'Declaración de asistencia, pp. 23 y 63–64. Las capturas y los ejemplos muestran datos ficticios.',30)
