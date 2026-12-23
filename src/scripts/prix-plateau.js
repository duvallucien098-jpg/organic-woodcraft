// Tarifs de vente indicatifs Organic Woodcraft. Surface utile et volume fini.
export const VARNISH_RATE = 50;
export const TREATMENT_RATE = 50;
export function estimatePlateau({name,rates,length,width,thickness,finish,treated=false}){
  if(![length,width,thickness].every(n=>Number.isFinite(n)&&n>0)||!Number.isInteger(finish)||finish<0||finish>4)throw new RangeError('Dimensions ou préparation non valides');
  const area=length*width/10000,volume=area*thickness/1000;
  // Tarifs du poncé déjà définis : les deux chênes à 12 000 €/m³,
  // autres essences à 85 % de leur borne haute poncée.
  const sandRate=name.startsWith('Chêne')?12000:rates[3][1]*.85;
  const varnish=finish===4?area*VARNISH_RATE:0;
  const treatment=finish!==4&&treated?area*TREATMENT_RATE:0;
  const material=finish>=3?[volume*sandRate,volume*sandRate]:rates[finish].map(rate=>volume*rate);
  return {area,volume,varnish,treatment,amounts:material.map(a=>a+varnish+treatment)};
}

