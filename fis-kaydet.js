/* Legacy script: receipts stay on the server; address persistence is disabled. */
(() => {const b=document.getElementById("saveReceipt");if(b)b.hidden=true;
const use=document.getElementById("useAddress");if(use)use.hidden=true;
try{localStorage.removeItem("dkmn_address");}catch{}
})();
