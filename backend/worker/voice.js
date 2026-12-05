import {boundedProviderJSON} from './assistant.js';
export async function voiceBudget(env,userId){
 const day=new Date().toISOString().slice(0,10),one=await env.DB.prepare('INSERT INTO portal_assistant_usage (id,used) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET used=used+1 WHERE used<5 RETURNING used').bind('voice:'+day+':'+userId).first();
 if(!one)return false;return !!await env.DB.prepare('INSERT INTO portal_assistant_usage (id,used) VALUES (?,1) ON CONFLICT(id) DO UPDATE SET used=used+1 WHERE used<20 RETURNING used').bind('voice:'+day+':site').first();
}
export function validVoiceFile(bytes,type){
 const head=new TextDecoder().decode(bytes.slice(0,12));
 return type==='audio/wav'&&head.startsWith('RIFF')&&head.slice(8,12)==='WAVE'||type==='audio/webm'&&bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3||type==='audio/ogg'&&head.startsWith('OggS')||type==='audio/mp4'&&head.slice(4,8)==='ftyp';
}
export async function sarvamOperation(env,operation,payload,providerFetch=fetch){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
 try{
  const response=await providerFetch('https://api.sarvam.ai/'+(operation==='stt'?'speech-to-text':'text-to-speech'),{method:'POST',signal:controller.signal,headers:operation==='stt'?{'api-subscription-key':env.SARVAM_API_KEY}:{'api-subscription-key':env.SARVAM_API_KEY,'Content-Type':'application/json'},body:operation==='stt'?payload:JSON.stringify({text:payload.text,language_code:payload.language,model:'bulbul:v3',speaker:'shubh',output_audio_codec:'wav',speech_sample_rate:22050})});
  if(!response.ok)throw new Error('Voice provider unavailable');
  const data=await boundedProviderJSON(response,operation==='stt'?32768:2*1024*1024);
  if(operation==='stt'){if(typeof data.transcript!=='string'||!data.transcript.trim()||data.transcript.length>4000)throw new Error('Invalid transcript');return {transcript:data.transcript.slice(0,500)};}
  if(!Array.isArray(data.audios)||data.audios.length!==1||typeof data.audios[0]!=='string'||data.audios[0].length>1400000)throw new Error('Invalid audio');
  const bytes=Uint8Array.from(atob(data.audios[0]),c=>c.charCodeAt(0));if(!validVoiceFile(bytes,'audio/wav'))throw new Error('Invalid WAV response');return bytes;
 }finally{clearTimeout(timer);}
}
