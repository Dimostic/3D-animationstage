const str=(v,max)=>typeof v==='string'&&v.length<=max,finite=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export const questionTypes=['single','multiple','boolean','short','explain','match','label'];
export const viewerActions=['note','show','hide','toggle','play','pause','seek','question','scene'];
export function removeLearningNodes(project,ids){
 const lesson=project.lesson;if(!lesson)return;
 lesson.rules=lesson.rules.filter(r=>!(r.trigger==='click'&&ids.has(r.sourceId))&&!(['show','hide','toggle'].includes(r.action)&&ids.has(r.targetId)));
 if(lesson.question?.type==='label'){lesson.question.targets=lesson.question.targets.filter(t=>!ids.has(t.nodeId));if(!lesson.question.targets.length){lesson.question=null;lesson.rules=lesson.rules.filter(r=>r.action!=='question');}}
}
export function validateLearning(project){
 const ids=new Set(project.nodes.map(n=>n.id)),lesson=project.lesson;if(lesson===undefined)return;
 if(!lesson||!Array.isArray(lesson.rules)||lesson.rules.length>100)throw Error('Use at most 100 viewer rules');
 const used=new Set();for(const rule of lesson.rules){if(!rule||!str(rule.id,160)||!rule.id||used.has(rule.id)||!['click','time'].includes(rule.trigger)||!viewerActions.includes(rule.action)||rule.trigger==='click'&&!ids.has(rule.sourceId)||rule.trigger==='time'&&!finite(rule.at,0,project.duration)||['show','hide','toggle'].includes(rule.action)&&!ids.has(rule.targetId)||rule.action==='note'&&(!str(rule.message,2000)||!rule.message.trim())||rule.action==='seek'&&!finite(rule.time,0,project.duration)||rule.action==='scene'&&(!str(rule.sceneId,160)||!rule.sceneId))throw Error('Viewer rules need valid triggers, targets and actions');if(rule.trigger==='time'&&rule.action==='seek'&&rule.time<=rule.at)throw Error('Timed jumps must move forward; use click rules for replay');used.add(rule.id);}
 const q=lesson.question;if(q===null||q===undefined){if(lesson.rules.some(r=>r.action==='question'))throw Error('Add a question before using a Show question rule');return;}
 if(!str(q.id,160)||!q.id||!questionTypes.includes(q.type)||!str(q.prompt,2000)||!q.prompt.trim()||!(q.at===null||finite(q.at,0,project.duration))||!str(q.correctFeedback??'',1000)||!str(q.incorrectFeedback??'',1000)||q.correctScene!==undefined&&!str(q.correctScene,160)||q.incorrectScene!==undefined&&!str(q.incorrectScene,160))throw Error('Question needs a prompt, type and valid timing');
 if(['single','multiple','boolean'].includes(q.type)){if(!Array.isArray(q.choices)||q.choices.length<2||q.choices.length>8||q.choices.some(c=>!str(c,300)||!c.trim())||!Array.isArray(q.answers)||!q.answers.length||new Set(q.answers).size!==q.answers.length||q.answers.some(i=>!Number.isInteger(i)||i<0||i>=q.choices.length)||q.type!=='multiple'&&q.answers.length!==1||q.type==='boolean'&&q.choices.length!==2)throw Error('Choose 2–8 options and valid correct answer numbers');}
 if(q.type==='short'&&(!Array.isArray(q.accept)||!q.accept.length||q.accept.length>20||q.accept.some(a=>!str(a,300)||!a.trim())))throw Error('Give acceptable short answers');
 if(q.type==='explain'&&(!str(q.rubric,3000)||!q.rubric.trim()))throw Error('Give a rubric for explanation review');
 if(['match','label'].includes(q.type)){if(!Array.isArray(q.targets)||!q.targets.length||q.targets.length>8||q.targets.some(t=>!t||!str(t.label,300)||!t.label.trim()||!str(t.answer,300)||!t.answer.trim()||q.type==='label'&&!ids.has(t.nodeId))||q.type==='label'&&new Set(q.targets.map(t=>t.nodeId)).size!==q.targets.length)throw Error('Give up to 8 matching/3D-label targets with answers');}
}
const normalize=v=>String(v??'').trim().toLocaleLowerCase().replace(/\s+/g,' ');
export function gradeQuestion(q,response){
 if(['single','multiple','boolean'].includes(q.type)){const selected=[...new Set(response||[])].sort((a,b)=>a-b),expected=[...q.answers].sort((a,b)=>a-b);return selected.length===expected.length&&selected.every((v,i)=>v===expected[i]);}
 if(q.type==='short')return q.accept.some(a=>normalize(a)===normalize(response));
 if(['match','label'].includes(q.type))return q.targets.every((t,i)=>normalize(response?.[i])===normalize(t.answer));
 return null;
}
