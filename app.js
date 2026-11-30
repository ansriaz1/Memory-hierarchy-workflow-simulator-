(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const capacities = {L1:4,L2:8,L3:16};
  const levels = ["L1","L2","L3","RAM","SSD"];
  const labels = {CPU:"CPU",L1:"L1 Cache",L2:"L2 Cache",L3:"L3 Cache",RAM:"RAM",SSD:"SSD"};
  let memory, steps=[], cursor=0, timer=null, activeAddress="5";

  function freshMemory(){
    return {L1:[],L2:[],L3:[],RAM:["5","8","12","20","21","22","30","40"],SSD:["5","8","12","20","21","22","30","40","100","200","300"]};
  }
  function put(arr,key,cap){arr=arr.filter(x=>x!==key);arr.unshift(key);if(cap&&arr.length>cap)arr.pop();return arr;}
  function seed(which,address){
    memory=freshMemory();
    if(which==="l1"){memory.L1=["5"];memory.L2=["5"];memory.L3=["5"];}
    if(which==="l2"){memory.L2=["12","5"];memory.L3=["12","5"];}
    if(which==="l3"){memory.L3=["20","5"];}
    if(which==="ssd"){memory.RAM=memory.RAM.filter(x=>x!==address);}
    renderMemory();
  }
  function addStep(level,status,title,explain,why,extra={}){
    steps.push({level,status,title,explain,why,...extra});
  }
  function build(which,address){
    steps=[];
    addStep("CPU","active","The CPU asks for data",`The CPU needs block ${address} to continue an instruction. It sends a read request for that address.`,`The processor works on instructions, but the data it needs may be stored at different levels.`);
    if(which==="ssd"){
      addStep("L1","miss","L1 cache: not found",`The CPU checks L1 for block ${address}. It is not there, so the search continues.`,`L1 is checked first because it is the smallest and fastest cache.`);
      addStep("L2","miss","L2 cache: not found",`L2 is checked next. Block ${address} is not there either.`,`A miss means only that this cache does not contain the requested block.`);
      addStep("L3","miss","L3 cache: not found",`L3 is the last cache level. Block ${address} is not found here.`,`After all cache levels miss, the system checks main memory (RAM).`);
      addStep("RAM","miss","RAM: page is not resident",`The required page is not currently in RAM. This causes a page fault; it is different from an ordinary cache miss.`,`The operating system handles the page fault and arranges to bring the page in from storage.`);
      addStep("SSD","active","Operating system reads the page from SSD",`The operating system requests page ${address} from secondary storage. This is much slower than reading RAM.`,`SSD is not checked after every cache miss. It is used here because the page is absent from RAM.`);
      addStep("SSD","hit","Page arrives from SSD",`The page containing block ${address} has been read from the SSD.`,`The page must be placed in RAM before the CPU can use its data.`);
      addStep("RAM","active","Page is loaded into RAM",`The operating system places page ${address} into RAM. The page is now resident in main memory.`,`RAM is the working area for running programs. SSD is persistent storage.`);
      addStep("L3","fill","Copy block into L3",`A copy of block ${address} is placed in the last-level cache.`,`Caches keep copies of recently used data so future access can be faster.`);
      addStep("L2","fill","Copy block into L2",`A copy of block ${address} is placed in L2.`,`The teaching model fills the cache levels after retrieving the block.`);
      addStep("L1","fill","Copy block into L1",`A copy of block ${address} is placed in L1, ready for quick reuse.`,`This is why a later access to the same block may be an L1 hit.`);
    } else {
      const hit = which==="ram" ? "RAM" : which.toUpperCase();
      const searched = hit==="RAM"?["L1","L2","L3"]:hit==="L2"?["L1"]:hit==="L3"?["L1","L2"]:[];
      searched.forEach(level=>{
        addStep(level,"miss",`${labels[level]}: not found`,`The CPU checks ${labels[level]} for block ${address}. It is not there, so it moves to the next level.`,`A cache miss sends the search to the next level; it does not mean the data is lost.`);
      });
      if(hit!=="RAM"){
        addStep(hit,"hit",`${labels[hit]}: data found`,`Block ${address} is found in ${labels[hit]}. The search stops here; lower levels are not checked for this read.`,`A cache hit avoids the slower access to lower memory levels.`);
        if(hit==="L2") addStep("L1","fill","Copy the block into L1",`The block is copied into L1 so the next request can be even faster.`,`This is called promotion / filling an upper cache in this simplified model.`);
        if(hit==="L3"){addStep("L2","fill","Copy the block into L2",`The block is copied into L2.`,`A copy in a closer cache can speed up later access.`);addStep("L1","fill","Copy the block into L1",`The block is copied into L1.`,`The next access may now be an L1 hit.`);}
      } else {
        addStep("RAM","hit","RAM: data found","The requested block is in RAM. The CPU can get it without a page fault or SSD access.","RAM is slower than cache, but much faster than secondary storage.");
        addStep("L3","fill","Copy block into L3","The retrieved block is copied into L3 in this teaching model.","The cache keeps a copy to help future requests.");
        addStep("L2","fill","Copy block into L2","The retrieved block is copied into L2.","The data is moving into progressively closer cache levels.");
        addStep("L1","fill","Copy block into L1","The retrieved block is copied into L1.","A repeat request can now be served by the fastest cache.");
      }
    }
    addStep("CPU","done","Data is delivered to the CPU",`The requested data block ${address} is now available to the CPU. The CPU can continue its work.`,`The goal of the hierarchy is to give the CPU fast access to frequently needed data.`,{final:true});
  }
  function current(which){return steps[cursor]||null;}
  function clearStates(){
    ["CPU",...levels].forEach(k=>{const card=$("card"+k),state=$("state"+k);card.classList.remove("active","hit","miss","done");state.textContent=k==="CPU"?"READY":"WAITING";});
    ["CPU","L1","L2","L3","RAM","SSD"].forEach(k=>{$("data"+k).classList.remove("requested");});
  }
  function renderMemory(){
    ["L1","L2","L3","RAM"].forEach(k=>{
      const arr=memory[k], target=$("tiles"+k);target.innerHTML="";
      (arr.length?arr:["Empty"]).forEach(v=>{const tile=document.createElement("span");tile.className="tile"+(v==="Empty"?" empty":"")+(v===activeAddress?" requested":"");tile.textContent=v==="Empty"?"Empty":`Block ${v}`;target.appendChild(tile);});
      $( "use"+k).textContent=k==="RAM"?`${arr.length} resident`:`${arr.length} / ${capacities[k]}`;
      const slot=$("data"+k);slot.textContent=arr.length?arr.slice(0, k==="RAM"?8:6).join(" · ")+(arr.length>(k==="RAM"?8:6)?" …":""):"Empty";
    });
    $("dataSSD").textContent=memory.SSD.slice(0,8).join(" · ")+" …";
  }
  function applyEffect(s){
    const a=activeAddress;
    if(s.level==="SSD"&&s.title==="Page arrives from SSD"){}
    if(s.level==="RAM"&&s.status==="active"&&s.title==="Page is loaded into RAM"){memory.RAM=put(memory.RAM,a,32);}
    if(s.status==="fill"&&["L1","L2","L3"].includes(s.level))memory[s.level]=put(memory[s.level],a,capacities[s.level]);
    if(s.level==="RAM"&&s.status==="hit")memory.RAM=put(memory.RAM,a,32);
    if(s.level==="L1"&&s.status==="hit")memory.L1=put(memory.L1,a,capacities.L1);
    if(s.level==="L2"&&s.status==="hit")memory.L2=put(memory.L2,a,capacities.L2);
    if(s.level==="L3"&&s.status==="hit")memory.L3=put(memory.L3,a,capacities.L3);
    renderMemory();
  }
  function renderStep(){
    const s=current();if(!s)return;
    clearStates();
    const card=$("card"+s.level),state=$("state"+s.level);
    card.classList.add("active");
    state.textContent=s.status==="active"?"PROCESSING":s.status.toUpperCase();
    if(s.status==="hit"||s.status==="done"||s.status==="fill")card.classList.add("hit");
    if(s.status==="miss")card.classList.add("miss");
    if(s.level==="CPU")$("dataCPU").textContent=`Request: block ${activeAddress}`;
    if(s.status==="hit"||s.status==="fill"||s.status==="done")$("data"+s.level).textContent=`Block ${activeAddress} ✓`;
    $("explainKicker").textContent=`STEP ${cursor+1} OF ${steps.length} · ${s.level}`;
    $("explainTitle").textContent=s.title;
    $("explainText").textContent=s.explain;
    $("whyText").textContent="WHY? "+s.why;
    $("explainIcon").textContent=s.status==="miss"?"×":s.status==="hit"||s.status==="done"?"✓":s.status==="fill"?"⇧":"↻";
    const story=$("story");story.innerHTML="";
    steps.slice(0,cursor+1).forEach((item,i)=>{const li=document.createElement("li");li.textContent=item.title+". "+item.explain; if(i===cursor)li.className="current";story.appendChild(li);});
    $("progressText").textContent=`${cursor+1} / ${steps.length}`;
    $("progressBar").style.width=`${((cursor+1)/steps.length)*100}%`;
    $("next").disabled=cursor>=steps.length-1;
    if(cursor>=steps.length-1){$("next").textContent="Completed ✓";$("auto").disabled=true;stopAuto();}
    applyEffect(s);
  }
  function stopAuto(){if(timer){clearInterval(timer);timer=null;}$("auto").textContent="▶ Auto play";}
  function advance(){if(cursor<steps.length-1){cursor++;renderStep();}else stopAuto();}
  function start(){
    stopAuto();const which=$("scenario").value;activeAddress=$("address").value.trim()||"5";
    if(which==="l1")activeAddress="5";if(which==="l2")activeAddress="12";if(which==="l3")activeAddress="20";if(which==="locality")activeAddress="21";if(which==="ssd"&&!activeAddress)activeAddress="100";
    $("address").value=activeAddress;seed(which,activeAddress);build(which,activeAddress);cursor=0;
    $("next").disabled=false;$("auto").disabled=false;$("next").textContent="Next step →";
    $("story").innerHTML="";renderStep();
  }
  function reset(){stopAuto();memory=freshMemory();activeAddress=$("address").value.trim()||"5";steps=[];cursor=0;renderMemory();clearStates();$("progressText").textContent="Not started";$("progressBar").style.width="0";$("next").disabled=true;$("auto").disabled=true;$("next").textContent="Next step →";$("explainKicker").textContent="READY TO LEARN";$("explainTitle").textContent="Start an example";$("explainText").textContent="The CPU asks for data. The system checks the fastest cache first, then moves to slower levels only when needed.";$("whyText").textContent="Why this matters: faster memory is closer to the CPU, but it is smaller and more expensive per byte.";$("story").innerHTML='<li class="empty-story">Your steps will appear here in plain English.</li>';}
  const hints={ram:"A first request: caches are empty, but block 5 is already in RAM.",l1:"Block 5 is already in L1. The CPU should find it immediately.",l2:"Block 12 is in L2 but deliberately absent from L1.",l3:"Block 20 is in L3 but deliberately absent from L1 and L2.",ssd:"Page 100 is stored on SSD but is not currently resident in RAM."};
  $("scenario").addEventListener("change",()=>{const k=$("scenario").value;$("scenarioHint").textContent=hints[k];$("address").value=({ram:"5",l1:"5",l2:"12",l3:"20",ssd:"100"})[k];reset();});
  $("start").addEventListener("click",start);
  $("next").addEventListener("click",advance);
  $("auto").addEventListener("click",()=>{if(timer){stopAuto();return;}if(!steps.length)start();$("auto").textContent="Ⅱ Pause";timer=setInterval(advance,1250);});
  $("reset").addEventListener("click",reset);
  memory=freshMemory();renderMemory();clearStates();
})();