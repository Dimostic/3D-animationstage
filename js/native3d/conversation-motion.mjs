// Native acting phrases: preparation, two distinct strokes/holds, relaxation.
// FK angles drive free arms; metre-space descriptors remain for pose inspection.
// No frame history or random noise; scrubbing stays reversible.
export const soften=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
export const phraseEnvelope=p=>soften(p/.38)*soften((1-p)/.38);
const pulse=(p,a,b,c,d)=>soften((p-a)/(b-a))*(1-soften((p-c)/(d-c)));
export const conversationArmPose=(secondary,stroke)=>({abduction:(secondary?12:15)+stroke*3,pitch:(secondary?9:14)+stroke*5,flexion:(secondary?58:76)+stroke*10,wristFlex:-2+stroke*5,palmForward:secondary?.08:.18});
export function conversationFrame(p,hand,{alternate=false,lead='right'}={}){
 const side=hand==='left'?1:-1,secondary=hand!==lead,delay=secondary?.055:0,q=(p-delay)/(1-delay),weight=phraseEnvelope(q);
 const first=pulse(q,.22,.34,.43,.52),second=pulse(q,.51,.63,.72,.82),stroke=alternate?(secondary?second:first):first*.65+second*(secondary?.35:.85);
 const active=alternate?stroke:1;
 return {hand,weight,beat:stroke,shape:'conversation',fk:conversationArmPose(secondary,stroke),
  offset:[side*(secondary?.075:.045)+side*.055*stroke,-(secondary?.255:.205)+.04*stroke+(alternate?.035*active:0),(secondary?.245:.31)+.055*stroke],
  normal:[-side,.08,.20+stroke*.08],fingerDirection:[side*.08,.32+stroke*.08,.95],
  pole:[side*.18,-1,.20],control:[side*.10,-.28,.32]};
}
