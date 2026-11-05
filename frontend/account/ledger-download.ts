/** Ephemeral download effect only; never a UI builder or persistence owner. */
export function ledgerDownloads(doc:Document,win:Window & typeof globalThis){
 const urls=new Map<string,number>();
 return{save(text:string,name:string){const url=win.URL.createObjectURL(new win.Blob([text],{type:'text/csv;charset=utf-8'})),link=doc.createElement('a');link.href=url;link.download=name;doc.body.append(link);try{link.click();}finally{link.remove();urls.set(url,win.setTimeout(()=>{win.URL.revokeObjectURL(url);urls.delete(url);},1000));}},retire(){for(const[url,timer]of urls){win.clearTimeout(timer);win.URL.revokeObjectURL(url);}urls.clear();}};
}
