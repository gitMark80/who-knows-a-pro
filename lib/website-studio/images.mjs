// The image provider sees only a trade and design direction, never prospect contact
// data, a private URL, an existing photo or a claim that the business did this work.
export const imageModel = "gpt-image-2.6-flare";
export const imageQuality = "medium";
export const dayLimit = 10;
export const monthLimit = 200;
export const maxImageBytes = 480000;
export const maxImageBase64 = 4*Math.ceil(maxImageBytes/3);

export function imagePeriod(now=Date.now()) {
  const format=new Intl.DateTimeFormat("en-US",{timeZone:"America/Chicago",year:"numeric",month:"2-digit",day:"2-digit",weekday:"short",hour:"2-digit",hourCycle:"h23"});
  const p=Object.fromEntries(format.formatToParts(now).map(({type,value})=>[type,value]));
  return {day:[p.year,p.month,p.day].join("-"),month:[p.year,p.month].join("-"),automatic:p.weekday!=="Sun"&&Number(p.hour)>=8&&Number(p.hour)<11};
}

const directions={
  industrial:"A grounded editorial architectural or trade photograph with strong shapes and natural contrast.",
  professional:"A bright, calm, uncluttered editorial photograph with a polished practical service aesthetic.",
  elegant:"A refined interior or architectural photograph, subtle material detail and soft natural light.",
  organic:"A natural outdoor photograph, lush texture, balanced greenery and warm daylight.",
  minimal:"A clean, modern editorial photograph, precise details, restrained colors and simple framing.",
  premium:"A refined visual-first architectural or outdoor lifestyle photograph with rich detail and natural light.",
};
const scenes=["a broad environmental view","a three-quarter angle","a material-focused composition","a balanced medium-wide composition","a warm morning-light composition","a clean overcast-light composition"];
const subject=(s)=>String(s.category||"local home services").replace(/[^a-z0-9 &-]/gi," ").trim().slice(0,80)||"local home services";
export function heroPrompt(s) {
  const family=Object.hasOwn(directions,s.design?.family)?s.design.family:"professional";
  const variant=Number.isInteger(s.design?.variant)?Math.max(0,s.design.variant):0;
  return [
    "Create one landscape photorealistic stock-style concept image for a fictional local business website in the category: "+subject(s)+".",
    directions[family],
    "Use "+scenes[variant%scenes.length]+". Show a plausible generic example of the trade, not an identifiable business, person, property, real customer or portfolio project.",
    "No text, lettering, brand marks, logos, signs, license plates, watermarks or graphic overlays. No identifiable faces. If people are visible, show only anonymous background figures or hands using safe practices.",
    "Professional photography, realistic materials, natural lighting, clean composition, and a central subject that can be cropped to a responsive hero image.",
  ].join(" ");
}
export function validHero(b64) {
  if(typeof b64!=="string"||!b64.length||b64.length>maxImageBase64||b64.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))return false;
  const bytes=Buffer.from(b64,"base64");
  return bytes.length>=64&&bytes.length<=maxImageBytes&&bytes.toString("base64")===b64&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes.at(-2)===255&&bytes.at(-1)===217;
}
export function heroMarkup(b64) {
  if(!validHero(b64))return "";
  return '<figure class="art ai-hero"><img width="1536" height="1024" alt="AI-generated illustrative concept for the trade" src="data:image/jpeg;base64,'+b64+'"><figcaption>AI-generated concept image · not actual company work</figcaption></figure>';
}
export class ImageFailure extends Error {
  constructor(message,uncertain=false){super(message);this.uncertain=uncertain;}
}
export async function requestHero(snapshot,key,fetcher=fetch) {
  let r;
  try{
    r=await fetcher("https://api.openai.com/v1/images/generations",{
      method:"POST",redirect:"error",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},
      body:JSON.stringify({model:imageModel,prompt:heroPrompt(snapshot),n:1,size:"1536x1024",quality:imageQuality,output_format:"jpeg",output_compression:70,background:"opaque"}),
      signal:AbortSignal.timeout(125000),
    });
  }catch{throw new ImageFailure("Image request could not be confirmed. Check OpenAI usage before trying again.",true);}
  if(!r.ok){
    // Do not expose provider responses, credentials or internal details to the client.
    if(r.status===401||r.status===403)throw new ImageFailure("OpenAI rejected access. Check the project API key, permissions and organization verification.");
    if(r.status===429)throw new ImageFailure("OpenAI rate limit or credit limit reached. Check the project balance and limits.");
    if(r.status>=500)throw new ImageFailure("OpenAI did not confirm the request. Check usage before trying again.",true);
    throw new ImageFailure("OpenAI declined the image request. Check the image model and project settings.");
  }
  let body;
  try{body=await r.json();}catch{throw new ImageFailure("Image response was unreadable. A request may have been billed.",true);}
  const b64=body?.data?.[0]?.b64_json;
  if(!validHero(b64))throw new ImageFailure("Generated image was not a supported, size-limited JPEG. The request may have been billed.");
  const usage=body.usage||{};
  const tokens=(n)=>Number.isSafeInteger(n)&&n>=0?n:null;
  return {b64,inputTokens:tokens(usage.input_tokens),outputTokens:tokens(usage.output_tokens)};
}
