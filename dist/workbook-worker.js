import {readWorkbookSheets,projectFromWorkbookSheets} from './workbook-import.js';
self.onmessage=async e=>{try{const {bytes,catalogue,filename}=e.data;self.postMessage({project:projectFromWorkbookSheets(await readWorkbookSheets(new Uint8Array(bytes)),catalogue,filename)});}catch(error){self.postMessage({error:error.message});}};
