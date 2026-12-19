import { createFileRoute } from "@tanstack/react-router";
import { secrets } from "base44:runtime";

const json=(body,status=200)=>Response.json(body,{status});
function responseText(response){
 if(response.output_text)return response.output_text;
 for(const item of response.output||[]){
  if(item.type==="message"){const part=(item.content||[]).find(x=>x.type==="output_text");if(part?.text)return part.text;}
 }
 return "";
}
function parseScene(value){
 const cleaned=value.trim().replace(/^\u0060{3}(?:json)?\s*/i,"").replace(/\s*\u0060{3}$/i,"");
 const scene=JSON.parse(cleaned);
 if(!scene.title||!scene.story||!Array.isArray(scene.choices)||scene.choices.length!==3)throw new Error("Invalid scene format");
 return {title:String(scene.title).slice(0,120),story:String(scene.story).slice(0,5000),choices:scene.choices.map(x=>String(x).slice(0,300)),imageAlt:String(scene.imageAlt||scene.title).slice(0,180),characterAppearance:String(scene.characterAppearance||"").slice(0,600)};
}
async function generateStory({request}){
 try{
  const body=await request.json();
  const character=typeof body.character==="string"?body.character.trim().slice(0,500):"";
  const setting=typeof body.setting==="string"?body.setting.trim().slice(0,700):"";
  const choice=typeof body.choice==="string"?body.choice.trim().slice(0,500):"";
  const history=Array.isArray(body.history)?body.history.slice(-5):[];
  const previousResponseId=typeof body.previousResponseId==="string"&&/^resp_[\w-]{8,}$/i.test(body.previousResponseId)?body.previousResponseId:null;
  const isStart=body.mode==="start"||!previousResponseId;
  if(!character||!setting)return json({error:"Karakterini ve hikâye ortamını yazmalısın."},400);
  if(!isStart&&!choice)return json({error:"Devam etmek için bir seçim veya kendi fikrini yaz."},400);
  const apiKey=await secrets.get("OPENAI_API_KEY");
  if(!apiKey)return json({error:"Sunucu yapılandırmasında OPENAI_API_KEY bulunamadı. Base44 Secrets bölümüne eklenmeli."},503);
  const continuity=history.map((item,i)=>"Sahne "+(i+1)+" — "+String(item.title||"").slice(0,120)+": "+String(item.story||"").slice(0,900)).join("\n\n");
  const input=isStart
   ?"Create the opening scene. CHARACTER: "+character+"\nSETTING: "+setting
   :"Continue the same adventure. CHARACTER (preserve appearance): "+character+"\nORIGINAL SETTING: "+setting+"\nSTORY SO FAR:\n"+continuity+"\nUSER'S NEXT ACTION: "+choice+"\nContinue from the exact last moment and preserve all established facts.";
  const instructions=[
   "You are an imaginative, warm, visually descriptive interactive story author.",
   "Return ONLY a valid JSON object with keys title, story, choices, imageAlt, characterAppearance.",
   "Write in the same language as the user's character and setting; default to Turkish.",
   "story: 2 to 4 vivid paragraphs. choices: exactly 3 distinct, specific next actions, one sentence each.",
   "characterAppearance: concise visual reference for face, hair, clothing, colors and distinctive details. Keep identical across scenes unless explicitly changed.",
   "You MUST invoke image_generation for every scene. Generate a cinematic illustrated-book image of THIS scene with the same established character appearance and world. No text, captions, UI, borders or watermark.",
   "The final response text must still be the required JSON object."
  ].join("\n");
  const upstream=await fetch("https://api.openai.com/v1/responses",{
   method:"POST",headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json"},
   body:JSON.stringify({
    model:"gpt-5.5",...(previousResponseId&&!isStart?{previous_response_id:previousResponseId}:{}),
    instructions,input,tools:[{type:"image_generation",model:"gpt-image-2.5-flare",action:"generate",size:"1536x1024",quality:"high"}],
    tool_choice:{type:"image_generation"},text:{format:{type:"json_object"}}
   })
  });
  const payload=await upstream.json();
  if(!upstream.ok)return json({error:payload?.error?.message||"OpenAI isteği başarısız oldu."},upstream.status===429?429:502);
  const text=responseText(payload);if(!text)return json({error:"Hikâye metni üretilemedi. Lütfen yeniden dene."},502);
  const scene=parseScene(text);
  const imageCall=(payload.output||[]).find(item=>item.type==="image_generation_call"&&item.result);
  if(imageCall?.result)scene.image="data:image/png;base64,"+imageCall.result;
  return json({scene,responseId:payload.id||null});
 }catch(error){
  console.error("Story generation failed:",error?.message||error);
  return json({error:error instanceof SyntaxError?"Hikâye yanıtı okunamadı. Tekrar deneyebilirsin.":"Hikâye oluşturulurken bir hata oluştu. Lütfen tekrar dene."},500);
 }
}
export const Route=createFileRoute("/api/story")({server:{handlers:{POST:generateStory}}});
