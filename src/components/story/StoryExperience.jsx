import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, Feather, Lightbulb, LoaderCircle, RefreshCw, Sparkles, WandSparkles } from "lucide-react";
import "./story.css";

const starters=[
 {label:"Uzay kaşifi",character:"Mira, meraklı ve cesur genç bir uzay kaşifi",setting:"Yüzyıllardır terk edilmiş, yıldızlarla çevrili bir uzay istasyonu"},
 {label:"Orman büyücüsü",character:"Lorin, doğayla konuşabilen utangaç bir çırak büyücü",setting:"Dev mantarların ve ışıldayan nehirlerin bulunduğu büyülü bir orman"},
 {label:"Deniz kâşifi",character:"Ada, eski haritalar toplayan genç bir deniz kâşifi",setting:"Gün batımında, su altı şehri kalıntılarının yakınındaki küçük bir ada"}
];

export default function StoryExperience(){
 const [character,setCharacter]=useState(""); const [setting,setSetting]=useState("");
 const [scene,setScene]=useState(null); const [chapters,setChapters]=useState([]);
 const [previousResponseId,setPreviousResponseId]=useState(null); const [customIdea,setCustomIdea]=useState("");
 const [loading,setLoading]=useState(false); const [error,setError]=useState("");
 const requestScene=async(choice="",restart=false)=>{
  setLoading(true);setError("");
  try{
   const res=await fetch("/api/story",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    character:character.trim(),setting:setting.trim(),choice,previousResponseId:restart?null:previousResponseId,
    history:restart?[]:chapters.slice(-5).map(({title,story})=>({title,story})),mode:restart||!scene?"start":"continue"
   })});
   const data=await res.json();if(!res.ok)throw new Error(data.error||"Sahne oluşturulamadı.");
   setScene(data.scene);setPreviousResponseId(data.responseId||null);
   setChapters(old=>restart||!scene?[data.scene]:[...old,data.scene]);setCustomIdea("");
  }catch(e){setError(e.message||"Bir hata oluştu.");}finally{setLoading(false);}
 };
 const begin=e=>{e.preventDefault();if(!character.trim()||!setting.trim()||loading)return;setScene(null);setChapters([]);setPreviousResponseId(null);requestScene("",true);};
 const restart=()=>{setScene(null);setChapters([]);setPreviousResponseId(null);setCustomIdea("");setError("");};
 const continueWith=idea=>{if(idea.trim()&&!loading)requestScene(idea.trim());};
 return <main className="story-shell">
  <div className="story-orb story-orb-one"/><div className="story-orb story-orb-two"/>
  <header className="story-topbar">
   <Link to="/" className="story-back"><ArrowLeft size={16}/> APEX ANADOLU'YA DÖN</Link>
   <div className="story-brand"><span className="story-brand-mark"><BookOpen size={17}/></span><span>HİKÂYE ATÖLYESİ</span></div>
   <div className="story-topnote"><span className="story-live-dot"/> YARATICI MOD</div>
  </header>
  <div className="story-layout">
   <section className="story-intro">
    <div className="story-kicker"><Sparkles size={14}/> HAYAL ET · KEŞFET · DEVAM ET</div>
    <h1>Bir dünya kur.<br/><em>Hikâyeni yaşa.</em></h1>
    <p className="story-lead">Bir karakter seç, onu hayalindeki dünyaya bırak. Her kararın yeni bir sahneye, her sahnen yeni bir maceraya dönüşsün.</p>
    {!scene&&<form className="story-form" onSubmit={begin}>
     <label className="story-field"><span><Feather size={14}/> KARAKTERİN KİM?</span><textarea value={character} onChange={e=>setCharacter(e.target.value)} maxLength={500} rows={2} placeholder="Örn. Kayıp yıldızları arayan cesur bir gezgin..." required/></label>
     <label className="story-field"><span><WandSparkles size={14}/> HİKÂYE NEREDE GEÇİYOR?</span><textarea value={setting} onChange={e=>setSetting(e.target.value)} maxLength={700} rows={2} placeholder="Örn. Gökyüzünde yüzen, unutulmuş bir şehir..." required/></label>
     <div className="story-starters"><div className="story-starters-title"><Lightbulb size={13}/> İLHAM AL</div><div className="story-starter-list">{starters.map(s=><button type="button" key={s.label} onClick={()=>{setCharacter(s.character);setSetting(s.setting);}}>{s.label}<ArrowRight size={12}/></button>)}</div></div>
     <button className="story-primary" type="submit" disabled={loading||!character.trim()||!setting.trim()}>{loading?<><LoaderCircle className="spin" size={17}/> İlk sahne hazırlanıyor</>:<><Sparkles size={17}/> Hikâyemi başlat <ArrowRight size={16}/></>}</button>
    </form>}
    {scene&&<div className="story-progress"><div className="story-progress-head"><span>YOLCULUĞUN</span><strong>{String(chapters.length).padStart(2,"0")} SAHNE</strong></div><div className="story-progress-track"><span style={{width:Math.min(100,chapters.length*14)+"%"}}/></div><p>Her seçim hikâyenin yönünü değiştirir. İstersen kendi fikrini de yazabilirsin.</p><button className="story-reset" onClick={restart}><RefreshCw size={14}/> Baştan başla</button></div>}
   </section>
   <section className="story-stage" aria-live="polite">
    {!scene&&!loading&&<div className="story-empty"><div className="story-empty-art"><div className="story-empty-moon"/><div className="story-empty-hill hill-a"/><div className="story-empty-hill hill-b"/><span className="story-empty-star star-a">✦</span><span className="story-empty-star star-b">✧</span><span className="story-empty-star star-c">✦</span></div><div className="story-empty-copy"><span>SONSUZ OLASILIKLAR</span><h2>Boş bir sayfa,<br/>binlerce ihtimal.</h2><p>İlk sahnen burada hayat bulacak.</p></div></div>}
    {loading&&<div className="story-loading"><div className="story-loading-art"><div className="story-loading-glow"/><Sparkles size={34}/></div><span className="story-loading-label">HİKÂYE DOKUNUYOR...</span><h2>{scene?"Yeni bir yol açılıyor":"Dünyan yaratılıyor"}</h2><p>Karakterin, dünya ve bir sonraki an resmediliyor.</p><div className="story-skeleton"><i/><i/><i/></div></div>}
    {scene&&!loading&&<article className="story-scene">
     <div className="story-scene-meta"><span>BÖLÜM {String(chapters.length).padStart(2,"0")}</span><span className="story-scene-line"/><span>RESİMLİ HİKÂYE</span></div>
     {scene.image?<img className="story-illustration" src={scene.image} alt={scene.imageAlt||scene.title||"Hikâye sahnesi"}/>:<div className="story-image-fallback"><Sparkles size={26}/><span>Bu sahnenin görseli oluşturulamadı.</span></div>}
     <div className="story-scene-copy"><div className="story-scene-eyebrow">ŞİMDİ NE OLUYOR?</div><h2>{scene.title}</h2><p>{scene.story}</p>
      <div className="story-choices-title"><span>YOLUNU SEÇ</span><small>3 OLASILIK</small></div>
      <div className="story-choices">{(scene.choices||[]).slice(0,3).map((c,i)=><button type="button" className="story-choice" key={i} onClick={()=>continueWith(c)} disabled={loading}><span className="story-choice-number">0{i+1}</span><span>{c}</span><ArrowRight size={16}/></button>)}</div>
      <form className="story-own-idea" onSubmit={e=>{e.preventDefault();continueWith(customIdea);}}><label htmlFor="story-idea">YA DA KENDİ FİKRİNİ YAZ</label><div><input id="story-idea" value={customIdea} onChange={e=>setCustomIdea(e.target.value)} maxLength={500} placeholder="Peki ya karakterim gizli bir kapı bulursa..."/><button type="submit" disabled={!customIdea.trim()||loading} aria-label="Fikri gönder"><ArrowRight size={17}/></button></div></form>
     </div>
    </article>}
    {error&&<div className="story-error" role="alert">{error}<button type="button" onClick={()=>requestScene("Önceki sahneden devam et.")}>Tekrar dene</button></div>}
   </section>
  </div>
  <footer className="story-footer"><span>HER HİKÂYE BİR MERAKLA BAŞLAR.</span><span>AI DESTEKLİ ANLATI DENEYİMİ</span></footer>
 </main>;
}
