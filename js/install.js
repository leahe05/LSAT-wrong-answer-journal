// Chrome and Edge hand over an install prompt early, so keep it until someone clicks Get the app
let appPrompt=null;const inApp=()=>document.documentElement.classList.add('installed');
if(navigator.standalone||matchMedia('(display-mode:standalone)').matches)inApp();
addEventListener('beforeinstallprompt',e=>{e.preventDefault();appPrompt=e});
addEventListener('appinstalled',()=>{appPrompt=null;inApp()});
