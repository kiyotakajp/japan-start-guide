import {accountCityPhoto,accountStepStates} from './visuals-model';
/** Legacy sibling panels retain their DOM helpers until their own migration.
 * React panels borrow the pure DTO methods; no native node enters their trees. */
function cityImage(city:unknown,className='account-city-image'){
  const photo=accountCityPhoto(city);if(!photo)return null;
  const image=document.createElement('img');image.className=className;image.src=photo.src;
  image.alt='';image.width=photo.width;image.height=photo.height;image.loading='lazy';image.decoding='async';return image;
}
function steps(completed:readonly (boolean|undefined)[]){
  const rail=document.createElement('div');rail.className='account-step-rail';rail.setAttribute('aria-hidden','true');
  for(const item of accountStepStates(completed)){const step=document.createElement('span');step.textContent=item.label;step.dataset.state=item.state;rail.append(step);}return rail;
}
const host=globalThis as typeof globalThis & {JSGAccountVisuals?:unknown};
if(host.JSGAccountVisuals)throw Error('Account visuals are already installed');
host.JSGAccountVisuals=Object.freeze({cityImage,steps,photo:accountCityPhoto,states:accountStepStates});
