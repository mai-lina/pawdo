const { ipcRenderer } = require('electron');
window.katze = { open: async () => {}, close: async () => {}, onToggle: () => {}, onBlur: () => {}, getSound: async () => false, onSound: () => {} };

    (()=>{const R=Date,off=new R(2026,11,9,10,30).getTime()-R.now();
    class F extends R{constructor(...a){a.length?super(...a):super(R.now()+off)} static now(){return R.now()+off}}
    window.Date=F;
    const T='2026-12-09';
    if(!sessionStorage.seeded){sessionStorage.seeded=1;localStorage.clear();
     localStorage.setItem('todo-katze',JSON.stringify([
      {id:1,date:T,text:'Präsentation vorbereiten',done:false,from:'2026-12-07',order:1},
      {id:2,date:T,text:'Mama anrufen',done:false,order:2},
      {id:3,date:T,text:'Wäsche waschen',done:false,order:3},
      {id:4,date:T,text:'Pflanzen gießen',done:true,order:5},
      {id:5,date:'2026-12-10',text:'Steuererklärung anfangen',done:false},
      {id:6,date:'2026-12-10',text:'Zahnarzttermin machen',done:false},
      {id:7,date:'2026-12-11',text:'Pizzaabend mit Freunden',done:false},
      {id:8,date:'2026-12-12',text:'Wochenmarkt',done:false},
      {id:9,date:'2026-12-12',text:'Fenster putzen',done:false},
      {id:10,date:'2026-12-16',text:'Geburtstagskarte schreiben',done:false}]));
     localStorage.setItem('todo-katze-series',JSON.stringify([{id:20,wd:2,text:'Yoga',start:'2026-11-04',skip:[],done:[],order:4}]));
     localStorage.setItem('todo-katze-carry',T);}})();