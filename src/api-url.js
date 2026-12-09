export function apiURL(path, configuredBase = '') {
 const base=configuredBase.trim().replace(/\/$/,'');
 if(base){const url=new URL(base);if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw new Error('The study API must use HTTPS.');if(url.username||url.password||url.search||url.hash)throw new Error('The study API URL must not contain credentials, query parameters or fragments.');}
 return `${base}/api/${path}`;
}
