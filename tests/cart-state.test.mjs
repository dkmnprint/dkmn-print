import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
const code=readFileSync(new URL("../cart-state.js",import.meta.url),"utf8");
function load(initial,blocked=false){
 const data=new Map(Object.entries(initial||{})),events=[];
 const window={dispatchEvent:e=>events.push(e.type)};
 const storage={getItem:k=>{if(blocked)throw Error("denied");return data.get(k)??null;},setItem:(k,v)=>{if(blocked)throw Error("denied");data.set(k,v);},removeItem:k=>data.delete(k)};
 vm.runInNewContext(code,{localStorage:storage,window,Event:class{constructor(type){this.type=type;}}});
 return {cart:window.dkmnCart,data,events};
}
const product={id:12,name:"Örnek",price:15.5,stock:3};
test("malformed and non-array storage are recovered",()=>{
 for(const value of ["{","null","{}","[null,1,{}]"]){const {cart}=load({dkmn_sepet:value});assert.equal(cart.count(),0);}
});
test("invalid identities, prices, counts and duplicate rows are rejected",()=>{
 const {cart}=load({dkmn_sepet:JSON.stringify([{...product,quantity:2},{...product,quantity:1},{...product,id:-1,quantity:1},{...product,id:13,price:-1,quantity:1},{...product,id:14,quantity:4},{...product,id:15,quantity:1.5}])});
 assert.equal(cart.count(),2);
});
test("legacy addresses and free-text personalization are not retained",()=>{
 const {cart,data}=load({dkmn_address:"private",dkmn_sepet:JSON.stringify([{...product,quantity:1,custom:{color:"Mor",name:"private"},customer_email:"private"}])});
 assert.equal(data.has("dkmn_address"),false);
 assert.equal(cart.read()[0].custom.color,"Mor");
 assert.equal(data.get("dkmn_sepet").includes("private"),false);
});
test("adding products updates quantity, current price and respects stock",()=>{
 const {cart,events}=load();
 assert.equal(cart.add(product),"");
 assert.equal(cart.add({...product,price:20}),"");
 assert.equal(cart.read()[0].price,20);
 assert.equal(cart.count(),2);
 assert.equal(cart.add(product),"");
 assert.notEqual(cart.add(product),"");
 assert.equal(cart.count(),3);
 assert.equal(events.length,3);
});
test("different personalization choices preserve existing cart",()=>{
 const {cart}=load();
 assert.equal(cart.add(product,{color:"Mor"}),"");
 assert.notEqual(cart.add(product,{color:"Mavi"}),"");
 assert.equal(cart.count(),1);
});
test("blocked browser storage fails without crashing or falsely succeeding",()=>{
 const {cart}=load({},true);
 assert.equal(cart.count(),0);
 assert.notEqual(cart.add(product),"");
});
