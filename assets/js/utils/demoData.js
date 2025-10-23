export function generarDatosDemo(label, tIni, tFin){
  const eventos=['Temperatura','Presión','Nivel','Flujo','pH'];
  const filas=[]; const total=20;
  for(let i=0;i<total;i++){
    const ts=new Date(tIni.getTime()+Math.random()*(tFin.getTime()-tIni.getTime()));
    const evento=eventos[Math.floor(Math.random()*eventos.length)];
    const valor=(Math.random()*100).toFixed(2);
    filas.push([ts.toLocaleString(), `${evento} (${label})`, valor]);
  }
  filas.sort((a,b)=>new Date(a[0])-new Date(b[0]));
  return filas;
}

export function generarDatosTPDDemo(tIni,tFin){
  const filas=[]; const total=20;
  for(let i=0;i<total;i++){
    const ts=new Date(tIni.getTime()+Math.random()*(tFin.getTime()-tIni.getTime()));
    const presiones=Array.from({length:22},()=> (Math.random()*100).toFixed(2));
    filas.push([ts.toLocaleString(), ...presiones]);
  }
  filas.sort((a,b)=>new Date(a[0])-new Date(b[0]));
  return filas;
}

export function generarResumenCOPDemo(copName,lote){
  const ahora=new Date();
  const inicio=new Date(ahora.getTime()-90*60*1000);
  return {
    empresa:'Nombre de la empresa', fecha:ahora.toLocaleDateString(),
    receta: copName==='COP 1' ? 'REC-001' : copName==='COP 2' ? 'REC-002':'REC-003',
    inicio: inicio.toLocaleString(), fin: ahora.toLocaleString(),
    abortado: Math.random()<0.15?'Sí':'No', lote, usuario:'operador01', tanque:'02-62-001'
  };
}

export function generarDatosCOPDemo(){
  const n=18+Math.floor(Math.random()*6); const filas=[];
  const rnd=(min,max,dec=2)=> (min+Math.random()*(max-min)).toFixed(dec);
  for(let i=0;i<n;i++){
    const t0=new Date(Date.now()-(n-i)*5*60*1000);
    const t1=new Date(t0.getTime()+5*60*1000);
    filas.push([ t0.toLocaleTimeString(), t1.toLocaleTimeString(), rnd(1.0,4.0), rnd(0.50,2.00), rnd(0.50,2.00),
      rnd(10,50,0), rnd(10,50,0), rnd(18,65,1), rnd(0,1,0), rnd(0,1,0), rnd(20,120,0), rnd(1,10,0) ]);
  }
  return filas;
}

export function generarResumenCIPDemo(lote){
  const ahora=new Date(); const inicio=new Date(ahora.getTime()-80*60*1000);
  return {
    empresa:'Nombre de la empresa', fecha:ahora.toLocaleDateString(), receta:'CIP-001',
    inicio: inicio.toLocaleString(), fin: ahora.toLocaleString(), abortado: Math.random()<0.1?'Sí':'No',
    lote, usuario:'operadorCIP', tanque:'CIP-AREA-01'
  };
}

export function generarDatosCIPDemo(){
  const n=16+Math.floor(Math.random()*8); const filas=[];
  const rnd=(min,max,dec=2)=> (min+Math.random()*(max-min)).toFixed(dec);
  for(let i=0;i<n;i++){
    const t0=new Date(Date.now()-(n-i)*4*60*1000);
    const t1=new Date(t0.getTime()+4*60*1000);
    filas.push([ t0.toLocaleTimeString(), t1.toLocaleTimeString(), rnd(1.0,4.0), rnd(0.50,2.00), rnd(0.50,2.00),
      rnd(10,50,0), rnd(10,50,0), rnd(18,65,1), rnd(0,1,0), rnd(0,1,0), rnd(20,120,0), rnd(1,10,0) ]);
  }
  return filas;
}

export function generarDatosAreaDemo(tIni,tFin){
  const out=[]; const steps=40;
  for(let i=0;i<steps;i++){
    const ts=new Date(tIni.getTime()+(i/(steps-1))*(tFin.getTime()-tIni.getTime()));
    out.push([ts.toLocaleString(), (Math.random()*80).toFixed(2)]);
  }
  return out;
}

export function generarDatosAuditDemo(tIni,tFin,tagFiltro){
  const usuarios=['operador01','operador02','supervisor','admin'];
  const descripciones=['Cambio de setpoint','Ajuste manual','Alarma reconocida','Parámetro actualizado','Creación de receta'];
  const comentarios=['OK','Validado por QA','Ajuste por desviación','—','Revisión'];
  const tags=['PDIT 110_03','PDIT 110_06','TANK_02-01-0003','VALVE_A12','LINE_B07'];
  const total=40; const out=[];
  for(let i=0;i<total;i++){
    const ts=new Date(tIni.getTime()+Math.random()*(tFin.getTime()-tIni.getTime()));
    const tag=tagFiltro || tags[Math.floor(Math.random()*tags.length)];
    const v1=(Math.random()*80).toFixed(2);
    const v2=(Math.random()*80).toFixed(2);
    out.push([ ts.toLocaleString(), usuarios[Math.floor(Math.random()*usuarios.length)], descripciones[Math.floor(Math.random()*descripciones.length)], tag, comentarios[Math.floor(Math.random()*comentarios.length)], v1, v2 ]);
  }
  out.sort((a,b)=>new Date(a[0])-new Date(b[0]));
  return tagFiltro ? out.filter(r=> r[3].toLowerCase().includes(tagFiltro.toLowerCase())) : out;
}
