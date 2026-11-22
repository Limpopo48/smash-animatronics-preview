// android_perf_v237.js
(()=>{'use strict';
if(window.__FNAF_DISTRIBUTION!=='crazygames')return;
const marks=[];const frameMs=[];const longTasks=[];let last=0,frameCount=0,started=performance.now();
function mark(label){marks.push({label,t:Math.round(performance.now()-started)});if(marks.length>80)marks.shift()}
function frame(t){if(last){const d=t-last;if(d>=0&&d<400){frameMs.push(d);if(frameMs.length>900)frameMs.shift()}}last=t;frameCount++}
try{new PerformanceObserver(entries=>{for(const e of entries.getEntries()){longTasks.push({at:Math.round(e.startTime),duration:Math.round(e.duration)});if(longTasks.length>120)longTasks.shift()}}).observe({type:'longtask',buffered:true})}catch{}
function percentile(p){if(!frameMs.length)return null;const sorted=frameMs.slice().sort((a,b)=>a-b);return Math.round(sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*p))]*10)/10}
function report(){return {durationSec:Math.round((performance.now()-started)/1000),frameCount,fpsApprox:frameMs.length?Math.round(1000/(frameMs.reduce((a,b)=>a+b,0)/frameMs.length)):0,frameP50Ms:percentile(.5),frameP95Ms:percentile(.95),frameP99Ms:percentile(.99),longTasks:lastN(longTasks,20),marks:marks.slice(),canvasCount:document.querySelectorAll('canvas').length,assets:window.__FNAF_ANDROID_ASSETS?.stats?.(),heapUsedMB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null}}
function lastN(a,n){return a.slice(-n)}
mark('startup');window.__FNAF_PERF={mark,frame,report};
})();

;
