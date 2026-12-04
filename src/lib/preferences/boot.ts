export const THEME_KEY = "qm-theme";
export const SIDEBAR_KEY = "qm-sidebar";

/** Runs before first paint to apply saved preferences without a flash. */
export const PREFS_BOOT_SCRIPT = `(function(){try{var d=document.documentElement;if(localStorage.getItem('${THEME_KEY}')==='light')d.classList.add('light');if(localStorage.getItem('${SIDEBAR_KEY}')==='collapsed')d.classList.add('sb-collapsed');}catch(e){}})();`;
