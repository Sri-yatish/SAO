import {retrieveGuide} from './knowledge.js';
export function assistantStatus(env){
 const providers=[];if(env.GEMINI_API_KEY&&env.GEMINI_ENABLED==='true')providers.push('gemini');if(env.OPENAI_API_KEY&&env.OPENAI_ENABLED==='true')providers.push('openai');
 const provider=providers.includes(env.AI_PROVIDER)?env.AI_PROVIDER:providers[0]||null;
 return {mode:provider?provider+'_available':'guide',provider,providers,voice:!!env.SARVAM_API_KEY&&env.SARVAM_ENABLED==='true',model:provider==='openai'?(env.OPENAI_MODEL||'gpt-4.1-mini'):'gemini-3.1-flash-lite',dailyLimit:20,privacy:'Only selected reviewed guide passages are sent to the chosen provider, never your question, identity, requests or recordings.'};
}
export async function boundedProviderJSON(response,maximum=32768){
 const reader=response.body?.getReader();if(!reader)throw new Error('Empty provider response');
 const chunks=[];let length=0;while(true){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>maximum){await reader.cancel();throw new Error('Provider response too large');}chunks.push(value);}
 const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return JSON.parse(new TextDecoder().decode(bytes));
}
export async function answerAssistant(question,language,useGemini,env,userId,providerFetch=fetch){
 const articles=retrieveGuide(question),sources=articles.map(a=>({id:a.id,title:a.title,path:a.path}));
 const fallback={mode:'guide',language:'en-IN',answer:articles.length?articles.map(a=>a.body).join('\n\n'):'I could not verify that from the portal guide. I can help with portal services and workflows, but not unverified institute policies. Please contact Student Support.',sources,warning:''};
 if(!articles.length||!useGemini)return fallback;
 const provider=assistantStatus(env).provider;
 if(!provider)return {...fallback,warning:'LIVE PROVIDER NOT CONNECTED. Showing reviewed guide information.'};
 const day=new Date().toISOString().slice(0,10);
 // Counts only: neither the question nor generated answer is stored.
 const userBudget=await env.DB.prepare('INSERT INTO portal_assistant_usage (id,used) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET used=used+1 WHERE used<5 RETURNING used').bind(day+':'+userId).first();
 if(!userBudget)return {...fallback,warning:'Your daily assisted-answer limit is reached. Guide answers remain available.'};
 const siteBudget=await env.DB.prepare('INSERT INTO portal_assistant_usage (id,used) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET used=used+1 WHERE used<20 RETURNING used').bind(day+':site').first();
 if(!siteBudget)return {...fallback,warning:'The portal daily assisted-answer limit is reached. Guide answers remain available.'};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
  const instructions='Rewrite ONLY the supplied reviewed portal guide in clear '+(language==='hi-IN'?'Hindi':'English')+'. Keep all limitations and prototype boundaries. Add no contacts, dates, official policies, promises, medical advice, URLs or new facts. Do not claim to access private records. Return a short plain-text explanation, no more than 180 words. These guide passages are your entire knowledge source.';
  const input=articles.map(a=>a.id+': '+a.body).join('\n\n');
  const openaiModel=env.OPENAI_MODEL||'gpt-4.1-mini';if(!/^[a-zA-Z0-9._:-]{1,80}$/.test(openaiModel))throw new Error('Invalid model');
  const response=await providerFetch(provider==='gemini'?'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent':'https://api.openai.com/v1/responses',{method:'POST',signal:controller.signal,headers:provider==='gemini'?{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY}:{'Content-Type':'application/json','Authorization':'Bearer '+env.OPENAI_API_KEY},body:JSON.stringify(provider==='gemini'?{systemInstruction:{parts:[{text:instructions}]},contents:[{role:'user',parts:[{text:input}]}],generationConfig:{temperature:0,maxOutputTokens:500}}:{model:openaiModel,instructions,input,max_output_tokens:500,store:false})});
  if(!response.ok)return {...fallback,warning:response.status===429?'The provider quota is unavailable. Showing guide information.':'The provider could not answer. Showing guide information.'};
  const data=await boundedProviderJSON(response),candidate=data.candidates?.[0];
  const answer=(provider==='gemini'?candidate?.content?.parts?.filter(p=>!p.thought).map(p=>p.text||'').join(''):data.output?.filter(p=>p.type==='message').flatMap(p=>p.content||[]).filter(p=>p.type==='output_text').map(p=>p.text).join(''))?.trim();
  if(!answer||(provider==='gemini'?candidate.finishReason!=='STOP':data.status!=='completed')||answer.length>2400)throw new Error('Unusable provider answer');
  return {mode:provider,language,answer,sources,warning:'Generated from the cited portal guide. Check the sources; this is not official institutional advice.'};
 }catch{return {...fallback,warning:'The provider is unavailable. Showing reviewed guide information.'};}finally{clearTimeout(timer);}
}
