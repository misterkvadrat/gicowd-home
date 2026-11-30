(()=>{'use strict';
const root=document.documentElement,topbar=document.querySelector('.topbar');
if(!topbar)return;
const options=[
 ['lavender','Лавандовый'],
 ['sunset','Закатный'],
 ['ocean','Океанский'],
 ['forest','Лесной']
];
let saved='lavender';
try{const value=localStorage.getItem('gicowd.gradient');if(options.some(([key])=>key===value))saved=value}catch{}
root.dataset.gradient=saved;
const label=document.createElement('label');label.className='palette-control';
const select=document.createElement('select');select.id='gradient-theme';select.setAttribute('aria-label','Цветовая гамма');select.title='Цветовая гамма';
for(const [value,name] of options){const option=document.createElement('option');option.value=value;option.textContent=name;select.append(option)}
select.value=saved;
select.addEventListener('change',()=>{const value=select.value;if(!options.some(([key])=>key===value))return;root.dataset.gradient=value;try{localStorage.setItem('gicowd.gradient',value)}catch{}});
label.append(select);topbar.append(label);
})();
