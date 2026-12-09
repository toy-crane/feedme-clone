export const THEME_STORAGE_KEY = "theme";

// 첫 페인트 전에 실행해 깜빡임을 막는다. 저장된 선택이 없으면 OS 설정을 따른다.
export const themeInitScript = `(function(){try{var s=localStorage.getItem("${THEME_STORAGE_KEY}");var d=s?s==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
