import {actionTrack,seatForActions} from './project.mjs';

export function seatedHold(project,actor){
 const s=seatForActions(actor);if(!s)return null;const start=s.start+s.sitDuration;
 return {id:'seat-hold-'+actor.id,name:'Seated',start,duration:(s.standAt??project.duration)-start,autoStand:!!s.autoStand};
}

// Seated is the interval between two transitions, not an independent action.
export function editSeatedHold(project,actor,{start,duration,extendScene=false}){
 const effective=seatForActions(actor),seat={...actor.seat},stop=start+duration;
 if(!effective||!Number.isFinite(start)||!Number.isFinite(duration)||duration<.1-1e-6||start<seat.sitDuration-1e-6||stop>600)throw Error('Seated must start after a complete Sit transition and last at least 0.1 seconds.');
 seat.start=Math.max(0,start-seat.sitDuration);
 const keepToEnd=effective.standAt===null&&Math.abs(stop-project.duration)<1e-6;
 const standDuration=Math.max(.2,effective.standDuration);
 const required=keepToEnd?stop:stop+standDuration;
 if(required>600+1e-6)throw Error('Leave room for Stand within the 600-second scene limit.');
 if(required>project.duration+1e-6&&!extendScene)throw Error('Leave room for Stand, or enable Extend scene to fit.');
 const walks=actionTrack(actor,Math.max(project.duration,required)).filter(c=>['walk','natural','stroll','strut','jog','run'].includes(c.name));
 if(walks.some(c=>c.start<start-1e-6&&c.start+c.duration>seat.start+1e-6))throw Error('The adjusted Sit transition overlaps Walk. Move Sit after Walk finishes.');
 const next=walks.find(c=>c.start>=start-1e-6);
 if(next&&(keepToEnd||required>next.start+1e-6))throw Error('Stand must finish before Walk starts. Move Walk later or shorten Seated.');
 seat.standAt=keepToEnd?null:stop;if(!keepToEnd)seat.standDuration=standDuration;
 actor.seat=seat;project.duration=Math.max(project.duration,required);
}
