import {fsrs,createEmptyCard,Rating} from 'ts-fsrs';
const scheduler=fsrs();
const dateKeys=['due','last_review'];
export function review(previous,understood,now=Date.now()){
 const card=previous?{...previous}:createEmptyCard(new Date(now));
 for(const key of dateKeys)if(card[key]!=null)card[key]=new Date(card[key]);
 const result=scheduler.repeat(card,new Date(now))[understood?Rating.Good:Rating.Again].card;
 return {card:result,due:result.due.getTime()};
}
