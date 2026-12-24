import {estimatePlateau} from './prix-plateau.js';

export const CUSTOM_MARKUP = .10;
export const creations = {
  decoupe: {label:'Planche à découper',minimum:20,accessory:0,accessoryLabel:'Sans accessoire',defaults:[35,25,20],photo:'/showroom/thumbs/planche-chataignier-huilee.webp',wood:['Bouleau','Châtaignier','Chêne de pays','Hêtre','Merisier','Peuplier']},
  service: {label:'Plateau de service',minimum:30,accessory:5,accessoryLabel:'Deux poignées',defaults:[45,25,20],photo:'/showroom/thumbs/photo-20261221-9602.webp'},
  lit: {label:'Plateau de lit',minimum:65,accessory:15,accessoryLabel:'Quatre pieds',defaults:[60,35,20],photo:'/showroom/thumbs/photo-20261221-9605.webp'},
  apero: {label:'Planche d’apéro',minimum:20,accessory:0,accessoryLabel:'Sans accessoire',defaults:[35,20,20],photo:'/showroom/thumbs/photo-20261221-9601.webp',wood:['Bouleau','Châtaignier','Chêne de pays','Hêtre','Merisier','Peuplier']}
};
export const finishes = ['Poncé sans traitement','Huilé','Verni'];
const cents = n => Math.round((n+Number.EPSILON)*100)/100;
export function estimateCreation({kind,name,rates,length,width,thickness,finish,accessories=true,quantity=1}){
  const type=creations[kind];
  if(!Object.hasOwn(creations,kind)||!type||!Array.isArray(rates)||!rates[3]||!rates[3].every(x=>Number.isFinite(x)&&x>0)||!name||type.wood&&!type.wood.includes(name))throw new RangeError('Création ou essence à confirmer sur devis');
  if(![length,width,thickness].every(Number.isFinite)||length<10||length>120||width<8||width>60||thickness<10||thickness>80||!Number.isInteger(quantity)||quantity<1||quantity>20)throw new RangeError('Dimensions ou quantité hors estimation');
  if(!finishes.includes(finish)||(type.wood&&finish==='Verni'))throw new RangeError('Finition à confirmer sur devis');
  const plateau=estimatePlateau({name,rates,length,width,thickness,finish:finish==='Verni'?4:3,treated:finish==='Huilé'});
  const finishing=cents(plateau.varnish+plateau.treatment);
  const wood=cents(plateau.amounts[0]-plateau.varnish-plateau.treatment);
  const custom=cents(Math.max(type.minimum,wood*(1+CUSTOM_MARKUP)));
  const accessory=accessories?type.accessory:0;
  const unit=cents(custom+finishing+accessory);
  return {area:plateau.area,volume:plateau.volume,wood,custom,finishing,accessory,unit,total:cents(unit*quantity)};
}
