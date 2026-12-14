/* Direct editor geometry and type size. Software: LICENSE-MIT.txt. */
(()=>{
'use strict';
const panel=document.getElementById('floatingEditor'),out=document.getElementById('out'),api=window.esaPanelGeometry,divider=document.getElementById('inputHeightHandle'),widthSlider=document.getElementById('panelWidthSlider');
// Clip the existing outside hit areas without adding their 5px overflow to the panel's scroll range.
const resizeLayer=document.createElement('div');resizeLayer.className='editor-resize-layer';panel.appendChild(resizeLayer);
const handles=[['panelResizeN','n'],['panelResizeW','w'],['panelResizeE','e'],['panelResizeS','s'],['panelResizeNW','nw'],['panelResizeNE','ne'],['panelResizeSW','sw'],['panelResizeSE','se']].map(([id,axis])=>{const b=document.createElement('button');b.type='button';b.id=id;b.className='editor-size-handle';b.dataset.axis=axis;resizeLayer.appendChild(b);return b;});
widthSlider.step='1';
let active=null,pinch=null,gesture=null,range=null;
const heightKey=()=>`esakits.ipa.input-height.${api.profile()}.v1`;
const heightFontKey=()=>`esakits.ipa.input-height-font.${api.profile()}.v1`;
function savedHeight(){try{const n=Number(localStorage.getItem(heightKey()));return n>=36&&n<=1200?n:null;}catch(e){return null;}}
function apply(){
 const saved=savedHeight();if(saved===null){delete out.dataset.manualHeight;return false;}
 const b=api.bounds(),scale=b.scale,chrome=panel.getBoundingClientRect().height*scale-out.getBoundingClientRect().height*scale;
 const style=getComputedStyle(out),line=parseFloat(style.lineHeight)||parseFloat(style.fontSize)*1.35;
 const readable=Math.ceil(line+parseFloat(style.paddingTop)+parseFloat(style.paddingBottom)+parseFloat(style.borderTopWidth)+parseFloat(style.borderBottomWidth));
 let reference;try{reference=Number(localStorage.getItem(heightFontKey()));if(!(reference>0)){reference=parseFloat(style.fontSize);localStorage.setItem(heightFontKey(),String(reference));}}catch(e){reference=parseFloat(style.fontSize);}
 const desired=saved*parseFloat(style.fontSize)/reference;
 // Keep the active font slider under the pointer when upward growth reaches
 // the viewport edge. Release restores the full font-linked height.
 const pr=panel.getBoundingClientRect(),or=out.getBoundingClientRect();
 const trackCapacity=range?.freezeWidth?or.height*scale+(range.top-range.control.getBoundingClientRect().top+pr.top-b.y)*scale:Infinity;
 const height=Math.max(api.profile()==='phone'?36:44,Math.min(Math.max(desired,readable),Math.max(readable,trackCapacity),b.h*scale-chrome));
 out.dataset.manualHeight='true';if(Math.abs(parseFloat(out.style.height)-height)>.5)out.style.height=height+'px';return true;
}
function setHeight(n){try{localStorage.setItem(heightFontKey(),String(parseFloat(getComputedStyle(out).fontSize)));localStorage.setItem(heightKey(),String(Math.round(Math.max(api.profile()==='phone'?36:44,Math.min(1200,n)))));}catch(e){}apply();}
function setWidth(n){const max=Math.min(api.profile()==='phone'?640:1200,Number(widthSlider.max));const width=Math.round(Math.max(240,Math.min(max,n)));try{localStorage.setItem(`esakits.ipa.panel-width.${api.profile()}.v1`,String(width));}catch(e){}api.setWidthReference();widthSlider.value=String(width);panel.style.width=width+'px';panel.classList.toggle('input-panel-compact',width<316);}
window.esaEditorGeometry={apply,get range(){return range;},get active(){return !!active;}};
for(const control of document.querySelectorAll('#settingsPanel input[type="range"]:not(#panelWidthSlider)'))control.addEventListener('pointerdown',e=>{const r=control.getBoundingClientRect();range={id:e.pointerId,control,freezeWidth:control.id==='inputSizeSlider',left:r.left,top:r.top,width:panel.getBoundingClientRect().width*api.bounds().scale};});
function endRange(e){if(range?.id!==e.pointerId||range.widthDrag)return;range=null;requestAnimationFrame(()=>{apply();const r=panel.getBoundingClientRect();api.move(r.left,r.top,true);api.place();});}
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,endRange,true);
let widthFrame=0,pendingWidthX=0;
function updateWidthFromPointer(){
 widthFrame=0;
 // Resizing the panel also resizes its slider. Keep the gesture mapped to its
 // original track so the new layout cannot feed back into the next value.
 const {trackLeft,trackWidth,min,max,rtl}=range;
 const progress=Math.max(0,Math.min(1,(pendingWidthX-trackLeft)/trackWidth));
 const width=String(Math.round(min+(max-min)*(rtl?1-progress:progress)));
 if(width===widthSlider.value)return;
 widthSlider.value=width;
 widthSlider.dispatchEvent(new Event('input',{bubbles:true}));
}
widthSlider.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||range)return;
 e.preventDefault();
 api.endInputStep();
 const r=widthSlider.getBoundingClientRect(),scale=api.bounds().scale;
 const min=Number(widthSlider.min),max=Number(widthSlider.max),rtl=getComputedStyle(widthSlider).direction==='rtl';
 const padding=7/scale,trackWidth=Math.max(1,r.width-2*padding),left=r.left+padding;
 const fraction=(Number(widthSlider.value)-min)/Math.max(1,max-min);
 const thumb=left+trackWidth*(rtl?1-fraction:fraction);
 const grabOffset=Math.abs(e.clientX-thumb)<=padding?e.clientX-thumb:0;
 range={id:e.pointerId,control:widthSlider,widthDrag:true,top:r.top,left:r.left,trackLeft:left,trackWidth,min,max,rtl,grabOffset};
 panel.classList.toggle('input-width-stacked',getComputedStyle(widthSlider.closest('.setting-row')).gridTemplateColumns.split(' ').length===1);
 panel.classList.add('input-width-dragging');
 widthSlider.focus({preventScroll:true});
 widthSlider.setPointerCapture(e.pointerId);
 pendingWidthX=e.clientX-grabOffset;
 updateWidthFromPointer();
});
widthSlider.addEventListener('pointermove',e=>{
 if(range?.id!==e.pointerId||!range.widthDrag)return;
 pendingWidthX=e.clientX-range.grabOffset;
 if(!widthFrame)widthFrame=requestAnimationFrame(updateWidthFromPointer);
});
function endWidthDrag(e){
 if(range?.id!==e.pointerId||!range.widthDrag)return;
 if(widthFrame)cancelAnimationFrame(widthFrame);
 if(e.type==='pointerup')pendingWidthX=e.clientX-range.grabOffset;
 updateWidthFromPointer();
 const before=widthSlider.getBoundingClientRect();
 range=null;
 panel.classList.remove('input-width-dragging','input-width-stacked');
 apply();
 api.place();
 const after=widthSlider.getBoundingClientRect(),r=panel.getBoundingClientRect();
 api.move(r.left+before.left-after.left,r.top+before.top-after.top,true);
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])widthSlider.addEventListener(type,endWidthDrag);
function begin(e,axis){
 if(e.button!==0||active)return;e.preventDefault();e.stopPropagation();api.endInputStep();
 const b=api.bounds(),r=panel.getBoundingClientRect();active={id:e.pointerId,axis,x:e.clientX,y:e.clientY,left:r.left,top:r.top,panelHeight:r.height,width:r.width*b.scale,height:out.getBoundingClientRect().height*b.scale,scale:b.scale};e.currentTarget.setPointerCapture(e.pointerId);document.body.classList.add('editor-resizing');
}
function moving(e){if(!active||active.id!==e.pointerId)return;e.preventDefault();const a=active,dx=(e.clientX-a.x)*a.scale,dy=(e.clientY-a.y)*a.scale;if(/[ew]/.test(a.axis))setWidth(a.width+(a.axis.includes('w')?-dx:dx));if(/[ns]/.test(a.axis))setHeight(a.height+(a.axis.includes('n')?-dy:dy));const r=panel.getBoundingClientRect();api.move(a.left+(a.axis.includes('w')?a.width/a.scale-r.width:0),a.top+(a.axis.includes('n')?a.panelHeight-r.height:0));}
function end(e){if(!active||active.id!==e.pointerId)return;const r=panel.getBoundingClientRect();active=null;document.body.classList.remove('editor-resizing');api.move(r.left,r.top,true);api.place();}
function autoHeight(){try{localStorage.removeItem(heightKey());localStorage.removeItem(heightFontKey());}catch(e){}delete out.dataset.manualHeight;out.style.height='auto';const phone=api.profile()==='phone';out.style.height=Math.min(phone?120:420,Math.max(phone?36:44,out.scrollHeight+2))+'px';window.dispatchEvent(new Event('esa-panel-layout'));}
for(const h of[...handles,divider]){
 const axis=h.dataset.axis||'s';h.addEventListener('pointerdown',e=>begin(e,axis));h.addEventListener('pointermove',moving);for(const type of['pointerup','pointercancel','lostpointercapture'])h.addEventListener(type,end);
 h.addEventListener('keydown',e=>{if(e.key==='Home'){e.preventDefault();autoHeight();return;}const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];if(!delta)return;e.preventDefault();api.endInputStep();const step=delta*(e.shiftKey?40:10),r=panel.getBoundingClientRect(),scale=api.bounds().scale;if(/[ew]/.test(axis)&&/Left|Right/.test(e.key))setWidth(r.width*scale+step);if(/[ns]/.test(axis)&&/Up|Down/.test(e.key))setHeight(out.getBoundingClientRect().height*scale+step);api.move(r.left,r.top,true);api.place();});
}
divider.addEventListener('dblclick',autoHeight);
const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
out.addEventListener('touchstart',e=>{if(e.touches.length!==2)return;if(e.cancelable)e.preventDefault();e.stopPropagation();pinch={distance:Math.max(1,distance(e.touches)),size:parseFloat(getComputedStyle(out).fontSize)};},{passive:false});
out.addEventListener('touchmove',e=>{if(!pinch)return;if(e.cancelable)e.preventDefault();e.stopPropagation();if(e.touches.length===2)window.esaSetInputPixels(pinch.size*distance(e.touches)/pinch.distance);},{passive:false});
function endPinch(e){if(!pinch)return;if(e.cancelable)e.preventDefault();e.stopPropagation();if(e.touches.length<2)pinch=null;}
out.addEventListener('touchend',endPinch,{passive:false});out.addEventListener('touchcancel',endPinch,{passive:false});
out.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();e.stopPropagation();window.esaSetInputPixels(parseFloat(getComputedStyle(out).fontSize)*Math.exp(-e.deltaY*.01));},{passive:false});
out.addEventListener('gesturestart',e=>{e.preventDefault();gesture=parseFloat(getComputedStyle(out).fontSize);},{passive:false});
out.addEventListener('gesturechange',e=>{e.preventDefault();if(gesture&&!pinch)window.esaSetInputPixels(gesture*e.scale);},{passive:false});out.addEventListener('gestureend',e=>{e.preventDefault();gesture=null;},{passive:false});
function labels(){const lang=document.getElementById('languageSelect').value,t=k=>window.esaI18n.t(k,lang,'panel');for(const h of handles){h.title=t('パネルのサイズを変更');h.setAttribute('aria-label',h.title);}divider.title=t('入力領域の高さを変更');divider.setAttribute('aria-label',divider.title);}
let queued=0;function refresh(){if(queued||active)return;queued=requestAnimationFrame(()=>{queued=0;if(savedHeight()!==null)apply();else{delete out.dataset.manualHeight;}api.place();});}
new ResizeObserver(refresh).observe(panel);window.addEventListener('resize',refresh);window.visualViewport?.addEventListener('resize',refresh);window.addEventListener('esa-panel-layout',refresh);document.getElementById('languageSelect').addEventListener('change',labels);window.esaI18n.ready.then(labels);labels();apply();api.place();
})();
