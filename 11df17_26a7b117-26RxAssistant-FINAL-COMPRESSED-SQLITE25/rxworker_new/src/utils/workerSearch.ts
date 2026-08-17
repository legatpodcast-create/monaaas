export function createDrugSearchWorker(){
 return new Worker(new URL('../workers/drugSearchWorker.ts', import.meta.url), {type:'module'});
}
