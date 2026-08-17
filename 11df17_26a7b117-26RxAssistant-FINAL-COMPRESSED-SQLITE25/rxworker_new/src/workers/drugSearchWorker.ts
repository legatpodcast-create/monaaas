import { normalizeText } from '../utils/searchEngine';
self.onmessage = (e: MessageEvent<any>) => {
 const {id, query, index}=e.data;
 const q=normalizeText(query);
 const result=q?index.filter((x:any)=>normalizeText(x.text).includes(q)).map((x:any)=>x.drug):index.map((x:any)=>x.drug);
 self.postMessage({id,result});
};
export {};
